import { Module } from '@nestjs/common';
import { RulesModule } from '../rules/rules.module.js';
import { HaRestService } from './ha-rest.service.js';
import { HaStateSyncService } from './ha-state-sync.service.js';
import { HaRuleActionsService } from './ha-rule-actions.service.js';
import { HomeAssistantService } from './home-assistant.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { HaEntityState, HaEntityStateSchema } from './schemas/ha-status.schema.js';

@Module({
  imports: [RulesModule, MongooseModule.forFeature([{
    name: HaEntityState.name, schema: HaEntityStateSchema
  }])],
  providers: [HaRestService, HaStateSyncService, HaRuleActionsService, HomeAssistantService],
  exports: [HaRestService],
})
export class HomeAssistantModule {}
