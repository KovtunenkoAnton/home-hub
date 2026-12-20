import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Devices } from './devices.service.js';

@ApiTags('Устройства')
@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: Devices) {}

  @Get()
  @ApiOperation({
    summary: 'Получение текущих состояний сущностей Home Assistant',
  })
  @ApiOkResponse({
    description: 'Список состояний из /api/states, по одной записи на сущность',
  })
  @ApiServiceUnavailableResponse({
    description: 'Не удалось получить состояния сущностей Home Assistant',
  })
  getDevices() {
    return this.devices.getDevicesList();
  }
}
