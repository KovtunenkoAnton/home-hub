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
  type HassEntityStates,
} from 'home-assistant-js-websocket';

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

    const states = await this.haRestService.getStates();

    if (states.length) {
      await this.statusModel.bulkWrite(states.map((state) => ({
        updateOne: {
          filter: { entity_id: state.entity_id },
          update: { $set: state },
          upsert: true,
        },
      })));

      states.forEach(state => this.saved.set(state.entity_id, state))
    }

    if (typeof globalThis.WebSocket === 'undefined') {
      const { WebSocket } = await import('ws');
      Object.defineProperty(globalThis, 'WebSocket', {
        value: WebSocket,
        writable: true,
        configurable: true,
      });
    }

    const auth = createLongLivedTokenAuth(url, token);
    this.connection = await createConnection({ auth });

    this.unsubscribe = subscribeEntityStates(this.connection, (entities) => {
      this.pending = entities;
      this.startWriting();
    });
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

    await this.saveChangestoDB(snapshot);
    if (this.pending === snapshot) {
      this.pending = undefined;
    }
  }

  private async saveChangestoDB(snapshot: HassEntityStates): Promise<void> {
    const changed = Object.values(snapshot).filter((entity) => {
      const prevEntity = this.saved.get(entity.entity_id);
      const isDifferentState = prevEntity?.state !== entity.state;
      const isDifferentAttributes = !isDeepStrictEqual(prevEntity?.attributes, entity.attributes);

      return !prevEntity || isDifferentState || isDifferentAttributes;
    });

    if (!changed.length) return;

    const reported = new Map<string, Date>();

    if (changed.some(entity => !this.saved.has(entity.entity_id))) {
      const states = await this.haRestService.getStates();
      states.forEach(state => reported.set(state.entity_id, state.last_reported));
    }

    const writable = changed.filter(entity =>
      this.saved.has(entity.entity_id) || reported.has(entity.entity_id));

    if (!writable.length) return;

    const updates = writable.map((entity) => {
      const lastReported = reported.get(entity.entity_id);
      return {
        updateOne: {
          filter: { entity_id: entity.entity_id },
          update: {
            $set: {
              state: entity.state,
              attributes: entity.attributes,
              context: entity.context,
              last_changed: entity.last_changed,
              last_updated: entity.last_updated,
              ...(lastReported && { last_reported: lastReported }),
            },
          },
          upsert: true,
        },
      };
    });
    try {
      await this.statusModel.bulkWrite(updates);
    } catch (error) {
      writable.forEach(entity => this.saved.delete(entity.entity_id));
      throw error;
    }
    writable.forEach(entity => this.saved.set(entity.entity_id, entity));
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
