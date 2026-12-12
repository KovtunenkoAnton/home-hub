import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { HaRestService } from './ha-rest.service.js';
import { HaEntityState } from './schemas/ha-status.schema.js';

@Injectable()
export class HomeAssistantService implements OnApplicationBootstrap {
  constructor(
    private readonly haRestService: HaRestService,
    @InjectModel(HaEntityState.name)
    private readonly statusModel: Model<HaEntityState>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const states = await this.haRestService.getStates();
    if (states.length === 0) return;

    await this.statusModel.bulkWrite(states.map((state) => ({
      updateOne: {
        filter: { entity_id: state.entity_id },
        update: { $set: state },
        upsert: true,
      },
    })));
  }
}
