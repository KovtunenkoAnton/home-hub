import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema } from 'mongoose';

export type HaEntityStateDocument = HaEntityState & Document;

@Schema({ _id: false })
class HaContext {
  @Prop({ type: String, required: true })
  id!: string;

  @Prop({ type: String, default: null })
  parent_id!: string | null;

  @Prop({ type: String, default: null })
  user_id!: string | null;
}

@Schema({ collection: 'ha_entity_states' })
export class HaEntityState {
  @Prop({ type: String, required: true, unique: true })
  entity_id!: string;

  @Prop({ type: String })
  state!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  attributes!: Record<string, unknown>;

  @Prop({ type: Date, required: true })
  last_changed!: Date;

  @Prop({ type: Date, required: true })
  last_reported!: Date;

  @Prop({ type: Date, required: true })
  last_updated!: Date;

  @Prop({ type: SchemaFactory.createForClass(HaContext), required: true })
  context!: HaContext;
}

export const HaEntityStateSchema = SchemaFactory.createForClass(HaEntityState);