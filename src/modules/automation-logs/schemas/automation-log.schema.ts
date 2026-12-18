import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ collection: 'automation_logs', versionKey: false })
export class AutomationLog {
    @Prop({ type: Types.ObjectId, required: true })
    ruleId!: Types.ObjectId;

    @Prop({ type: String, required: true })
    entityId!: string;

    @Prop({ type: String, required: true, enum: ['success', 'failed', 'skipped'] })
    status!: 'success' | 'failed' | 'skipped';

    @Prop({ type: String, required: true })
    message!: string;

    @Prop({ type: Date, required: true })
    timestamp!: Date;
}

export const AutomationLogSchema = SchemaFactory.createForClass(AutomationLog);
AutomationLogSchema.index({ ruleId: 1, timestamp: -1, _id: -1 });
AutomationLogSchema.index({ entityId: 1, timestamp: -1, _id: -1 });
