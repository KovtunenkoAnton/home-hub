
import { z } from 'zod';
import { ERuleActionType, ERuleTriggerType } from '../../enums.js';

const entityId = z.string().regex(/^[a-z0-9_]+\.[a-z0-9_]+$/, 'Ожидается entityId в формате domain.entity');

export const entryRuleSchema = z.object({
    name: z.string().min(1),
    enabled: z.boolean().default(true),
    trigger: z.discriminatedUnion('type', [
        z.object({
            entityId,
            type: z.enum([ERuleTriggerType.CrossesAbove, ERuleTriggerType.CrossesBelow]),
            threshold: z.number(),
        }),
        z.object({
            entityId,
            type: z.enum([ERuleTriggerType.TurnedOn, ERuleTriggerType.TurnedOff]),
            threshold: z.number().optional(),
        }),
    ]),
    action: z.object({
        type: z.enum(ERuleActionType),
        entityId,
    })
});

export const ruleResponseSchema = entryRuleSchema.extend({
    _id: z.string(),
    id: z.string().optional(),
    __v: z.int().optional(),
});
