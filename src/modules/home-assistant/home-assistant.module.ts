import { Module } from '@nestjs/common';
import { HaRestService } from './ha-rest.service.js';
import { HomeAssistantService } from './home-assistant.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { HaEntityState, HaEntityStateSchema } from './schemas/ha-status.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{
    name: HaEntityState.name, schema: HaEntityStateSchema
  }])],
  providers: [HaRestService, HomeAssistantService],
  exports: [HaRestService],
})
export class HomeAssistantModule {}
