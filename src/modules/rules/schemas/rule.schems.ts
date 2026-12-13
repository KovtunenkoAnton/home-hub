import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema, Document } from 'mongoose';
import { ERuleActionType } from "../../../constants.js";

export type RuleDocument = Rule & Document;

@Schema({ _id: false })
class RuleTrigger {
    @Prop({ type: String, required: true })
    entityId!: string;

    @Prop({ type: String, required: true })
    type!: 'crossesAbove' | 'crossesBelow';

    @Prop({ type: Number, required: true })
    threshold!: number;
}

@Schema({ _id: false })
class RuleAction {
    @Prop({ type: String, required: true })
    type!: ERuleActionType;

    @Prop({ type: String, required: true })
    entityId!: string;
}

@Schema({ collection: 'rules' })
export class Rule {
    @Prop({ type: String })
    id!: string;

    @Prop({ type: String, required: true })
    name!: string;

    @Prop({ type: Boolean, default: true })
    enabled: boolean

    @Prop({ type: SchemaFactory.createForClass(RuleTrigger), required: true })
    trigger: RuleTrigger;

    @Prop({ type: SchemaFactory.createForClass(RuleAction), required: true })
    action: RuleAction;
}

export const RuleSchema = SchemaFactory.createForClass(Rule);