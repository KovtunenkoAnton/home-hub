import { HassEntityState } from 'home-assistant-js-websocket';

export const ensureWebSocket = async (): Promise<void> => {
  if (typeof globalThis.WebSocket !== 'undefined') return;

  const { WebSocket } = await import('ws');
  Object.defineProperty(globalThis, 'WebSocket', {
    value: WebSocket,
    writable: true,
    configurable: true,
  });
};

export const createStateUpdate = (
  entity: HassEntityState,
  lastReported?: Date,
) => {
  return {
    updateOne: {
      filter: { entity_id: entity.entity_id },
      update: {
        $set: {
          state: entity.state,
          attributes: entity.attributes,
          context: entity.context,
          last_changed: entity.last_changed,
          last_updated: entity.last_updated,
          ...(lastReported && { last_reported: lastReported }),
        },
      },
      upsert: true,
    },
  };
};
