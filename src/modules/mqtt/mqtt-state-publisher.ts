import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import type { StateChangedEvent } from 'home-assistant-js-websocket';
import { connect, type MqttClient } from 'mqtt';

@Injectable()
export class MqttStatePublisher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MqttStatePublisher.name);
  private client?: MqttClient;

  onModuleInit(): void {
    this.client = connect(process.env.MQTT_URL || 'mqtt://127.0.0.1:1883', {
      reconnectPeriod: 5000,
      queueQoSZero: false,
    });
    this.client.on('error', (error) => this.logger.warn(error.message));
  }

  publish({ data, time_fired }: StateChangedEvent): void {
    if (!this.client?.connected) return;
    const previous = data.old_state?.state ?? null;
    const state = data.new_state?.state ?? null;
    if (previous === state) return;

    const topic = 'homehub/state/' + data.entity_id.replace('.', '/');
    const payload = JSON.stringify({
      entity_id: data.entity_id,
      previous,
      state,
      time_fired,
    });
    this.client.publish(topic, payload, { qos: 0 }, (error) => {
      if (error) this.logger.warn(error.message);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.endAsync(true);
  }
}
