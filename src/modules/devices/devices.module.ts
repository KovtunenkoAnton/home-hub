import { Module } from '@nestjs/common';
import { HomeAssistantModule } from '../home-assistant/home-assistant.module.js';
import { DevicesController } from './devices.controller.js';
import { Devices } from './devices.service.js';

@Module({
  imports: [HomeAssistantModule],
  controllers: [DevicesController],
  providers: [Devices],
  exports: [Devices],
})
export class DevicesModule {}
