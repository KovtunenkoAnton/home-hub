import { Injectable, Logger } from '@nestjs/common';
import { callService, type Connection, type StateChangedEvent } from 'home-assistant-js-websocket';
import { ERuleActionType } from '../../enums.js';
import { HaRestService } from './ha-rest.service.js';
import { entryRuleSchema } from '../rules/rule.validation.js';
import { RulesService } from '../rules/rules.service.js';
import { AutomationLogsService } from '../automation-logs/automation-logs.service.js';
import type { AutomationLog } from '../automation-logs/schemas/automation-log.schema.js';
import type { RuleDocument } from '../rules/schemas/rule.schems.js';

@Injectable()
export class HaRuleActionsService {
  constructor(
    private readonly rulesService: RulesService,
    private readonly haRestService: HaRestService,
    private readonly automationLogs: AutomationLogsService,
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
          .then(() => this.executeAndRecord(connection, rule))
          .catch((error: unknown) => {
            this.logger.error(`Не удалось записать результат правила «${rule.name}»`, error);
          });
      });
    }, 'state_changed');
  }

  private async executeAndRecord(connection: Connection, rule: RuleDocument): Promise<void> {
    let result: Pick<AutomationLog, 'status' | 'message'>;
    try {
      result = await this.executeRule(connection, rule);
    } catch (error) {
      this.logger.error(`Ошибка команды правила «${rule.name}» (${rule.action?.entityId})`, error);
      result = { status: 'failed', message: 'Не удалось выполнить действие правила' };
    }
    await this.automationLogs.record({
      ...result,
      ruleId: rule._id,
      entityId: rule.action.entityId,
      timestamp: new Date(),
    });
  }

  private async executeRule(
    connection: Connection,
    rule: RuleDocument,
  ): Promise<Pick<AutomationLog, 'status' | 'message'>> {
    const action = entryRuleSchema.shape.action.parse(rule.action);
    const [domain] = action.entityId.split('.');

    const desiredState = action.type === ERuleActionType.TurnOn ? 'on' : 'off';
    if (await this.haRestService.getState(action.entityId) === desiredState) {
      this.logger.log(`Команда правила «${rule.name}» пропущена: ${action.entityId} уже в состоянии ${desiredState}`);
      return { status: 'skipped', message: `${action.entityId} уже в состоянии ${desiredState}` };
    }

    await callService(connection, domain, action.type, undefined, { entity_id: action.entityId });

    this.logger.log(`HA подтвердил вызов ${domain}.${action.type} для ${action.entityId} по правилу «${rule.name}»`);
    return { status: 'success', message: `HA подтвердил вызов ${domain}.${action.type} для ${action.entityId}` };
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
