import { Injectable, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isDeepStrictEqual } from 'node:util';
import type { Model } from 'mongoose';
import { HaRestService } from './ha-rest.service.js';
import { HaEntityState } from './schemas/ha-status.schema.js';
import {
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntityStates,
  type Connection,
  type HassEntityState,
  type HassEntityStates,
} from 'home-assistant-js-websocket';
import { createStateUpdate, ensureWebSocket } from './home-assistant.helpers.js';

@Injectable()
export class HomeAssistantService implements OnApplicationBootstrap, OnModuleDestroy {
  constructor(
    private readonly haRestService: HaRestService,
    @InjectModel(HaEntityState.name)
    private readonly statusModel: Model<HaEntityState>,
  ) {}

  private connection?: Connection;
  private unsubscribe?: () => void;

  private readonly saved = new Map<string, Pick<HaEntityState, 'state' | 'attributes'>>();
  private pending?: HassEntityStates;
  private writing?: Promise<void>;
  private retry?: ReturnType<typeof setTimeout>;
  private stopping = false;

  async onApplicationBootstrap(): Promise<void> {
    const url = process.env.HOME_ASSISTANT_URL || 'http://127.0.0.1:8123';
    const token = process.env.HOME_ASSISTANT_TOKEN?.trim();

    if (!token) throw new Error('Отсутствует токен HA');

    await this.saveInitialStates();
    await ensureWebSocket();

    const auth = createLongLivedTokenAuth(url, token);
    this.connection = await createConnection({ auth });

    this.unsubscribe = subscribeEntityStates(this.connection, (entities) => {
      this.pending = entities;
      this.startWriting();
    });
  }

  private async saveInitialStates(): Promise<void> {
    const states = await this.haRestService.getStates();
    if (!states.length) return;

    const updates = states.map((state) => ({
      updateOne: {
        filter: { entity_id: state.entity_id },
        update: { $set: state },
        upsert: true,
      },
    }));
    await this.statusModel.bulkWrite(updates);
    states.forEach((state) => this.saved.set(state.entity_id, state));
  }

  private startWriting(): void {
    if (this.writing || this.retry || this.stopping) return;
    this.writing = this.flush().catch((error) => {
      console.error('Не удалось сохранить состояния HA в БД', error);
      if (!this.stopping) {
        this.retry = setTimeout(() => {
          this.retry = undefined;
          this.startWriting();
        }, 1000);
      }
    }).finally(() => {
      this.writing = undefined;
      if (this.pending) this.startWriting();
    });
  }

  private async flush(): Promise<void> {
    const snapshot = this.pending;
    if (!snapshot) return;

    await this.saveChangedStates(snapshot);
    if (this.pending === snapshot) {
      this.pending = undefined;
    }
  }

  private hasStateChanged(entity: HassEntityState): boolean {
    const previous = this.saved.get(entity.entity_id);
    return (
      !previous ||
      previous.state !== entity.state ||
      !isDeepStrictEqual(previous.attributes, entity.attributes)
    );
  }

  private async fetchReportTimes(): Promise<Map<string, Date>> {
    const states = await this.haRestService.getStates();
    return new Map(states.map((state) => [state.entity_id, state.last_reported]));
  }

  private async saveChangedStates(snapshot: HassEntityStates): Promise<void> {
    const changed = Object.values(snapshot).filter((entity) => this.hasStateChanged(entity));
    if (!changed.length) return;

    const hasNewEntities = changed.some((entity) => !this.saved.has(entity.entity_id));
    const reported = hasNewEntities ? await this.fetchReportTimes() : undefined;
    const writable = changed.filter(
      (entity) => this.saved.has(entity.entity_id) || reported?.has(entity.entity_id),
    );

    if (!writable.length) return;

    const updates = writable.map((entity) =>
      createStateUpdate(entity, reported?.get(entity.entity_id)),
    );
    try {
      await this.statusModel.bulkWrite(updates);
    } catch (error) {
      writable.forEach((entity) => this.saved.delete(entity.entity_id));
      throw error;
    }
    writable.forEach((entity) => this.saved.set(entity.entity_id, entity));
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    clearTimeout(this.retry);
    this.unsubscribe?.();
    this.connection?.close();
    await this.writing;
    await this.flush();
  }
}
