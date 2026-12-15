import { Body, Controller, Get, ParseBoolPipe, Post, Query } from "@nestjs/common";
import { RulesService } from "./rules.service.js";
import { Rule } from "./schemas/rule.schems.js";
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ruleResponseSchema } from './rule.validation.js';

@Controller('rules')
export class RulesController {
    constructor (
        private readonly rulesService: RulesService
    ) {}

    @Get()
    @ApiOperation({ summary: 'Получение списка правил' })
    @ApiQuery({ name: 'enabled', type: Boolean, required: false, description: 'Фильтр по активности правила' })
    @ApiOkResponse({ description: 'Список правил', standardSchema: ruleResponseSchema.array() })
    getList(
        @Query('enabled', new ParseBoolPipe({ optional: true })) enabled?: boolean,
    ): Promise<Rule[]> {
        return this.rulesService.list({ enabled });
    }

    @Post()
    @ApiOperation({ summary: 'Создание нового правила' })
    @ApiBody({
        schema: {
            type: 'object',
            example: {
                name: 'Включить вентилятор при температуре выше 26 °C',
                enabled: true,
                trigger: {
                    entityId: 'input_number.bedroom_temperature',
                    type: 'crossesAbove',
                    threshold: 26,
                },
                action: {
                    type: 'turn_on',
                    entityId: 'fan.bedroom',
                },
            },
        },
    })
    async createRule (@Body() rule: Omit<Rule, 'id'>): Promise<Rule> {
        return this.rulesService.create(rule);
    }
}
