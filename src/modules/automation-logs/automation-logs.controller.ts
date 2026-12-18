import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { IsObjectIdPipe } from '@nestjs/mongoose';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { AutomationLogsService } from './automation-logs.service.js';
import type { AutomationLog } from './schemas/automation-log.schema.js';

@Controller()
export class AutomationLogsController {
    constructor(private readonly automationLogs: AutomationLogsService) {}

    @Get('automation-logs/:entityId')
    @ApiOperation({ summary: 'Последние 100 записей журнала целевого устройства' })
    @ApiOkResponse({ description: 'Журнал устройства, начиная с последних записей' })
    @ApiBadRequestResponse({ description: 'Некорректный entityId' })
    getEntityLogs(@Param('entityId') entityId: string): Promise<AutomationLog[]> {
        if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(entityId)) {
            throw new BadRequestException('Ожидается entityId в формате domain.entity');
        }
        return this.automationLogs.list(entityId);
    }
}
