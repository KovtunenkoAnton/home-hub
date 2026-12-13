import { Injectable, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import {
  createConnection,
  createLongLivedTokenAuth,
  subscribeEntityStates,
  type Connection,
} from 'home-assistant-js-websocket';
import { HaRuleActionsService } from './ha-rule-actions.service.js';
import { HaStateSyncService } from './ha-state-sync.service.js';
import { ensureWebSocket } from './home-assistant.helpers.js';

@Injectable()
export class HomeAssistantService implements OnApplicationBootstrap, OnModuleDestroy {
  constructor(
    private readonly states: HaStateSyncService,
    private readonly ruleActions: HaRuleActionsService,
  ) {}

  private connection?: Connection;
  private unsubscribeStates?: () => void;

  async onApplicationBootstrap(): Promise<void> {
    const url = process.env.HOME_ASSISTANT_URL || 'http://127.0.0.1:8123';
    const token = process.env.HOME_ASSISTANT_TOKEN?.trim();

    if (!token) throw new Error('Отсутствует токен HA');

    await this.states.saveInitialStates();
    await ensureWebSocket();

    const auth = createLongLivedTokenAuth(url, token);
    const connection = await createConnection({ auth });
    this.connection = connection;

    try {
      await this.ruleActions.subscribe(connection);
      this.unsubscribeStates = subscribeEntityStates(connection, (entities) => {
        this.states.receiveSnapshot(entities);
      });
    } catch (error) {
      connection.close();
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.states.stopRetries();
    try {
      this.unsubscribeStates?.();
      await this.ruleActions.stop();
    } finally {
      this.connection?.close();
      await this.states.drain();
    }
  }
}
