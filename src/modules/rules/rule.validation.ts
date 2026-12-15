
import { z } from 'zod';
import { ERuleActionType } from '../../constants.js';

const entityId = z.string().regex(/^[a-z0-9_]+\.[a-z0-9_]+$/, 'Ожидается entityId в формате domain.entity');

export const entryRuleSchema = z.object({
    name: z.string().min(1),
    enabled: z.boolean().default(true),
    trigger: z.object({
        entityId,
        type: z.enum(['crossesAbove', 'crossesBelow']),
        threshold: z.number()
    }),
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
