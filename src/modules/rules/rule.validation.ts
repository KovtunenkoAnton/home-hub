
import { z } from 'zod';
import { ERuleActionType } from '../../constants.js'

export const entryRuleSchema = z.object({
    name: z.string().min(1),
    enabled: z.boolean().default(true),
    trigger: z.object({
        entityId: z.string().min(1),
        type: z.enum(['crossesAbove', 'crossesBelow']),
        threshold: z.number()
    }),
    action: z.object({
        type: z.enum(ERuleActionType),
        entityId: z.string().min(1),
    })
});