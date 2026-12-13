import type { Rule } from './schemas/rule.schems.js';

export function matchesTrigger(
  trigger: Pick<Rule['trigger'], 'type' | 'threshold'>,
  oldState: string | null | undefined,
  newState: string | null | undefined,
): boolean {
  if (!oldState?.trim() || !newState?.trim()) return false;

  const before = Number(oldState);
  const after = Number(newState);
  if (!Number.isFinite(before) || !Number.isFinite(after)) return false;

  switch (trigger.type) {
    case 'crossesAbove':
      return before <= trigger.threshold && after > trigger.threshold;
    case 'crossesBelow':
      return before >= trigger.threshold && after < trigger.threshold;
    default:
      return false;
  }
}
