import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AutomationLog } from './schemas/automation-log.schema.js';

@Injectable()
export class AutomationLogsService {
  constructor(
    @InjectModel(AutomationLog.name)
    private readonly logs: Model<AutomationLog>,
  ) {}

  async record(entry: AutomationLog): Promise<void> {
    await this.logs.create(entry);
  }

  async list(entityId: string): Promise<AutomationLog[]> {
    return await this.logs
      .find({ entityId })
      .sort({ timestamp: -1, _id: -1 })
      .limit(100);
  }
}
