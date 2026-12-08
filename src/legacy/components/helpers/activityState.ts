import type { Animated } from 'react-native';

export const ACTIVITY_STATE_INACTIVE = 0 as const;
export const ACTIVITY_STATE_TRANSITIONING_OR_BELOW_TOP = 1 as const;
export const ACTIVITY_STATE_ON_TOP = 2 as const;

export type ScreenActivityStateValue =
  | typeof ACTIVITY_STATE_INACTIVE
  | typeof ACTIVITY_STATE_TRANSITIONING_OR_BELOW_TOP
  | typeof ACTIVITY_STATE_ON_TOP;

export type ScreenActivityState =
  | ScreenActivityStateValue
  | Animated.AnimatedInterpolation<number>;

export type LegacyScreenActiveState =
  | 0
  | 1
  | Animated.AnimatedInterpolation<number>
  | undefined;

export interface ResolveScreenActivityStateOptions {
  activityState?: ScreenActivityState | undefined;
  active?: LegacyScreenActiveState;
}

/**
 * Resolves the public activity state used by every Screen implementation.
 *
 * `activityState` is the current three-tier API and is passed through unchanged,
 * including animated interpolations. The legacy `active` prop only carries a
 * boolean-like focus signal, so its non-zero values keep mapping to ON_TOP.
 */
export function resolveScreenActivityState({
  activityState,
  active,
}: ResolveScreenActivityStateOptions): ScreenActivityState | undefined {
  if (activityState !== undefined) {
    return activityState;
  }

  if (active === undefined) {
    return undefined;
  }

  return active !== 0 ? ACTIVITY_STATE_ON_TOP : ACTIVITY_STATE_INACTIVE;
}

export function isInactiveScreenActivityState(
  activityState: ScreenActivityState | undefined,
): activityState is typeof ACTIVITY_STATE_INACTIVE {
  return activityState === ACTIVITY_STATE_INACTIVE;
}

export function isScreenVisible(
  activityState: ScreenActivityState | undefined,
): boolean {
  return !isInactiveScreenActivityState(activityState);
}

export function getScreenDisplayValue(
  activityState: ScreenActivityState | undefined,
): 'flex' | 'none' {
  return isInactiveScreenActivityState(activityState) ? 'none' : 'flex';
}

export interface ShouldFreezeScreenOptions {
  freezeOnBlur: boolean;
  shouldFreeze?: boolean | undefined;
  activityState: ScreenActivityState | undefined;
}

export function shouldFreezeScreen({
  freezeOnBlur,
  shouldFreeze,
  activityState,
}: ShouldFreezeScreenOptions): boolean {
  if (!freezeOnBlur) {
    return false;
  }

  return shouldFreeze !== undefined
    ? shouldFreeze
    : isInactiveScreenActivityState(activityState);
}
