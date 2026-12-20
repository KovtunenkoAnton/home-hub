import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MongooseModule } from '@nestjs/mongoose';

import { DevicesModule } from './modules/home-assistant/devices/devices.module.js';
import { HomeAssistantModule } from './modules/home-assistant/home-assistant.module.js';
import { RulesModule } from './modules/rules/rules.module.js';

@Module({
  imports: [
    HomeAssistantModule,
    DevicesModule,
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/homehub-mongodb',
    ),
    RulesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
