import { Body, Controller, Delete, Get, Param, ParseBoolPipe, Post, Put, Query } from "@nestjs/common";
import { IsObjectIdPipe } from "@nestjs/mongoose";
import { RulesService } from "./rules.service.js";
import { Rule } from "./schemas/rule.schems.js";
import { ApiBadRequestResponse, ApiBody, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ruleResponseSchema } from './rule.validation.js';
import { ERuleTriggerType } from "../../enums.js";

@Controller('rules')
export class RulesController {
    constructor(
        private readonly rulesService: RulesService
    ) { }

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
                    type: ERuleTriggerType.CrossesAbove,
                    threshold: 26,
                },
                action: {
                    type: 'turn_on',
                    entityId: 'fan.bedroom',
                },
            },
        },
    })
    async createRule(@Body() rule: Omit<Rule, 'id'>): Promise<Rule> {
        return this.rulesService.create(rule);
    }

    @ApiOperation({ summary: 'Изменить статус правила' })
    @Put(':id')
    @ApiBody({ schema: { type: 'object', required: ['status'], properties: { status: { type: 'boolean' } } } })
    @ApiOkResponse({ description: 'Статус правила сохранён' })
    @ApiBadRequestResponse({ description: 'Некорректный идентификатор или статус правила' })
    @ApiNotFoundResponse({ description: 'Правило не найдено' })
    async updateStatus(
        @Param('id', IsObjectIdPipe) id: string,
        @Body('status', ParseBoolPipe) status: boolean,
    ): Promise<void> {
        await this.rulesService.update(id, status);
    }

    @ApiOperation({ summary: 'Удаление правила' })
    @Delete(':id')
    @ApiOkResponse({ description: 'Правило удалено' })
    @ApiBadRequestResponse({ description: 'Некорректный идентификатор' })
    @ApiNotFoundResponse({ description: 'Правило не найдено' })
    async deleteRule(@Param('id', IsObjectIdPipe) id: string): Promise<void> {
        await this.rulesService.delete(id);
    }
}
