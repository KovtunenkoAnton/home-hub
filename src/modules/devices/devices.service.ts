import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { HaRestService } from '../home-assistant/ha-rest.service.js';

@Injectable()
export class Devices {
  constructor(private readonly haRestService: HaRestService) {}

  async getDevicesList() {
    try {
      return await this.haRestService.getStates();
    } catch (cause) {
      throw new ServiceUnavailableException(
        'Не удалось получить состояния сущностей Home Assistant',
        { cause },
      );
    }
  }
}
