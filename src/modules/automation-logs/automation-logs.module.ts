import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RulesModule } from '../rules/rules.module.js';
import { AutomationLogsController } from './automation-logs.controller.js';
import { AutomationLogsService } from './automation-logs.service.js';
import { AutomationLog, AutomationLogSchema } from './schemas/automation-log.schema.js';

@Module({
    imports: [MongooseModule.forFeature([{ name: AutomationLog.name, schema: AutomationLogSchema }])],
    controllers: [AutomationLogsController],
    providers: [AutomationLogsService],
    exports: [AutomationLogsService],
})
export class AutomationLogsModule {}
