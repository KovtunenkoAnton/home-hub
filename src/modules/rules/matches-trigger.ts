import { EBinarySensorValue, ERuleTriggerType } from '../../enums.js';
import type { Rule } from './schemas/rule.schems.js';

export function matchesTrigger(
  trigger: Pick<Rule['trigger'], 'type' | 'threshold'>,
  oldState: string | null | undefined,
  newState: string | null | undefined,
): boolean {
  if (trigger.type === ERuleTriggerType.TurnedOn) {
    return (
      oldState === EBinarySensorValue.Off && newState === EBinarySensorValue.On
    );
  }
  if (trigger.type === ERuleTriggerType.TurnedOff) {
    return (
      oldState === EBinarySensorValue.On && newState === EBinarySensorValue.Off
    );
  }

  if (
    typeof trigger.threshold !== 'number' ||
    !oldState?.trim() ||
    !newState?.trim()
  )
    return false;

  const before = Number(oldState);
  const after = Number(newState);
  if (!Number.isFinite(before) || !Number.isFinite(after)) return false;

  switch (trigger.type) {
    case ERuleTriggerType.CrossesAbove:
      return before <= trigger.threshold && after > trigger.threshold;
    case ERuleTriggerType.CrossesBelow:
      return before >= trigger.threshold && after < trigger.threshold;
    default:
      return false;
  }
}
