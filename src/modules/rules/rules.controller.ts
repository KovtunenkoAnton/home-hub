import { Body, Controller, Post } from "@nestjs/common";
import { RulesService } from "./rules.service.js";
import { Rule } from "./schemas/rule.schems.js";
import { ApiBody, ApiOperation } from '@nestjs/swagger';

@Controller('rules')
export class RulesController {
    constructor (
        private readonly rulesService: RulesService
    ) {}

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
