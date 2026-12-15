import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const entityStates = z.array(z.object({
  entity_id: z.string().min(1),
  state: z.string(),
  attributes: z.record(z.string(), z.unknown()),
  last_changed: z.iso.datetime({ offset: true }).pipe(z.coerce.date()),
  last_reported: z.iso.datetime({ offset: true }).pipe(z.coerce.date()),
  last_updated: z.iso.datetime({ offset: true }).pipe(z.coerce.date()),
  context: z.object({
    id: z.string(),
    parent_id: z.string().nullable(),
    user_id: z.string().nullable(),
  }),
}));

@Injectable()
export class HaRestService {
  async getStatus(): Promise<{ message: string }> {
    return z.object({ message: z.string() }).passthrough().parse(await this.request('/api/'));
  }

  async getStates() {
    return entityStates.parse(await this.request('/api/states'));
  }

  async getState(entityId: string): Promise<string> {
    const state = await this.request('/api/states/' + encodeURIComponent(entityId));
    return z.object({ state: z.string() }).parse(state).state;
  }

  private async request(path: string): Promise<unknown> {
    const token = process.env.HOME_ASSISTANT_TOKEN?.trim();
    if (!token) {
      throw new Error('Отсутствует токен HA');
    }

    const baseUrl = process.env.HOME_ASSISTANT_URL || 'http://127.0.0.1:8123';

    const response = await fetch(baseUrl.replace(/\/+$/, '') + path, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    });

    if (!response.ok) {
      throw new Error(`Home Assistant returned HTTP ${response.status}`);
    }

    return response.json();
  }
}
