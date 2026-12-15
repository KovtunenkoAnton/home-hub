import { Injectable, Logger } from '@nestjs/common';
import { callService, type Connection, type StateChangedEvent } from 'home-assistant-js-websocket';
import { ERuleActionType } from '../../constants.js';
import { HaRestService } from './ha-rest.service.js';
import { entryRuleSchema } from '../rules/rule.validation.js';
import { RulesService } from '../rules/rules.service.js';
import type { Rule } from '../rules/schemas/rule.schems.js';

@Injectable()
export class HaRuleActionsService {
  constructor(
    private readonly rulesService: RulesService,
    private readonly haRestService: HaRestService,
  ) {}

  private readonly logger = new Logger(HaRuleActionsService.name);
  private actionQueue: Promise<void> = Promise.resolve();
  private unsubscribe?: () => Promise<void>;
  private stopping = false;

  async subscribe(connection: Connection): Promise<void> {
    this.unsubscribe = await connection.subscribeEvents<StateChangedEvent>(({ data }) => {
      if (this.stopping) return;
      const before = data.old_state?.state;
      const after = data.new_state?.state;
      const matches = this.rulesService.matchStateChange(data.entity_id, before, after);
      if (!matches.length) return;

      matches.forEach(rule => {
        this.logger.log(
          `Сработало правило «${rule.name}»: ${data.entity_id} ${before} → ${after}`,
        );
        this.actionQueue = this.actionQueue
          .then(() => this.executeRule(connection, rule))
          .catch((error: unknown) => {
            this.logger.error(`Ошибка команды правила «${rule.name}» (${rule.action?.entityId})`, error);
          });
      });
    }, 'state_changed');
  }

  private async executeRule(connection: Connection, rule: Rule): Promise<void> {
    const action = entryRuleSchema.shape.action.parse(rule.action);
    const [domain] = action.entityId.split('.');

    const desiredState = action.type === ERuleActionType.TurnOn ? 'on' : 'off';
    if (await this.haRestService.getState(action.entityId) === desiredState) {
      this.logger.log(`Команда правила «${rule.name}» пропущена: ${action.entityId} уже в состоянии ${desiredState}`);
      return;
    }

    await callService(connection, domain, action.type, undefined, { entity_id: action.entityId });

    this.logger.log(`HA подтвердил вызов ${domain}.${action.type} для ${action.entityId} по правилу «${rule.name}»`);
  }

  async stop(): Promise<void> {
    this.stopping = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const unsubscribe = this.unsubscribe?.().catch((error: unknown) => {
        this.logger.warn('Не удалось отписаться от событий HA', error);
      });
      await Promise.race([
        Promise.all([unsubscribe, this.actionQueue]),
        new Promise<void>((resolve) => {
          timer = setTimeout(() => {
            this.logger.warn('HA не ответил за 5 секунд при остановке. Закрываю соединение.');
            resolve();
          }, 5000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
}
