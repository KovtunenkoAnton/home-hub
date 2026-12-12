import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { MongooseModule } from '@nestjs/mongoose';

import { HomeAssistantModule } from './modules/home-assistant/home-assistant.module.js';

@Module({
  imports: [
    HomeAssistantModule,
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/homehub-mongodb'),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
