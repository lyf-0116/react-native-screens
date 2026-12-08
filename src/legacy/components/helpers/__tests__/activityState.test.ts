import {
  ACTIVITY_STATE_INACTIVE,
  ACTIVITY_STATE_ON_TOP,
  ACTIVITY_STATE_TRANSITIONING_OR_BELOW_TOP,
  getScreenDisplayValue,
  isInactiveScreenActivityState,
  isScreenVisible,
  resolveScreenActivityState,
  shouldFreezeScreen,
} from '../activityState';

describe('resolveScreenActivityState', () => {
  it('keeps the public three-tier activity state unchanged', () => {
    expect(resolveScreenActivityState({ activityState: 0 })).toBe(
      ACTIVITY_STATE_INACTIVE,
    );
    expect(resolveScreenActivityState({ activityState: 1 })).toBe(
      ACTIVITY_STATE_TRANSITIONING_OR_BELOW_TOP,
    );
    expect(resolveScreenActivityState({ activityState: 2 })).toBe(
      ACTIVITY_STATE_ON_TOP,
    );
  });

  it('passes animated activity values through without evaluating them', () => {
    const animatedState = { __isAnimatedInterpolation: true };

    expect(
      resolveScreenActivityState({
        activityState: animatedState as never,
      }),
    ).toBe(animatedState);
  });

  it('maps legacy active values with the previous boolean-like semantics', () => {
    expect(resolveScreenActivityState({ active: 0 })).toBe(0);
    expect(resolveScreenActivityState({ active: 1 })).toBe(2);

    const animatedActive = { __isAnimatedInterpolation: true };
    expect(
      resolveScreenActivityState({ active: animatedActive as never }),
    ).toBe(2);
  });

  it('prefers activityState over the legacy active prop', () => {
    expect(resolveScreenActivityState({ activityState: 0, active: 1 })).toBe(0);
  });

  it('returns undefined when neither state prop is provided', () => {
    expect(resolveScreenActivityState({})).toBeUndefined();
  });
});

describe('screen visibility decisions', () => {
  it('treats only the inactive tier as hidden', () => {
    expect(isInactiveScreenActivityState(0)).toBe(true);
    expect(isInactiveScreenActivityState(1)).toBe(false);
    expect(isInactiveScreenActivityState(2)).toBe(false);
    expect(isInactiveScreenActivityState(undefined)).toBe(false);
  });

  it('uses the same display value as the native fallback and web implementations', () => {
    expect(getScreenDisplayValue(0)).toBe('none');
    expect(getScreenDisplayValue(1)).toBe('flex');
    expect(getScreenDisplayValue(2)).toBe('flex');
    expect(getScreenDisplayValue(undefined)).toBe('flex');

    expect(isScreenVisible(0)).toBe(false);
    expect(isScreenVisible(1)).toBe(true);
    expect(isScreenVisible(2)).toBe(true);
  });
});

describe('shouldFreezeScreen', () => {
  it('does not freeze when freezing is disabled', () => {
    expect(
      shouldFreezeScreen({
        freezeOnBlur: false,
        activityState: 0,
      }),
    ).toBe(false);
  });

  it('freezes exactly the inactive tier when no explicit override is given', () => {
    const options = { freezeOnBlur: true };

    expect(shouldFreezeScreen({ ...options, activityState: 0 })).toBe(true);
    expect(shouldFreezeScreen({ ...options, activityState: 1 })).toBe(false);
    expect(shouldFreezeScreen({ ...options, activityState: 2 })).toBe(false);
    expect(shouldFreezeScreen({ ...options, activityState: undefined })).toBe(
      false,
    );
  });

  it('respects an explicit shouldFreeze override in both directions', () => {
    expect(
      shouldFreezeScreen({
        freezeOnBlur: true,
        shouldFreeze: false,
        activityState: 0,
      }),
    ).toBe(false);
    expect(
      shouldFreezeScreen({
        freezeOnBlur: true,
        shouldFreeze: true,
        activityState: 2,
      }),
    ).toBe(true);
  });
});

describe('rapid double-pop activity sequences', () => {
  type ActivityTier = 0 | 1 | 2;

  // Each transition starts with A (root), B (middle) and C (top). Two rapid
  // back actions can overlap before the first pop finishes. The sequence below
  // records the canonical numeric states seen by the three Screen render paths.
  const sequences: [ActivityTier, ActivityTier, ActivityTier][][] = [
    // Direct pop(2): C and B leave together, A is already the destination.
    [
      [2, 1, 2],
      [2, 0, 1],
      [2, 0, 0],
    ],
    // Two sequential pops with a short overlap: C -> B, then B -> A.
    [
      [2, 1, 2],
      [2, 0, 1],
      [2, 1, 0],
      [2, 0, 0],
    ],
    // Interrupted reverse/rollback followed by the second pop.
    [
      [2, 1, 2],
      [2, 1, 1],
      [2, 1, 2],
      [2, 0, 1],
      [2, 0, 0],
    ],
  ];

  it.each(Array.from({ length: 200 }, (_, iteration) => iteration))(
    'keeps visibility and freeze decisions consistent for run %s',
    iteration => {
      const sequence = sequences[iteration % sequences.length];

      for (const [root, middle, top] of sequence) {
        for (const activityState of [root, middle, top]) {
          const resolved = resolveScreenActivityState({ activityState });

          expect(getScreenDisplayValue(resolved)).toBe(
            activityState === 0 ? 'none' : 'flex',
          );
          expect(isScreenVisible(resolved)).toBe(activityState !== 0);
          expect(
            shouldFreezeScreen({
              freezeOnBlur: true,
              activityState: resolved,
            }),
          ).toBe(activityState === 0);
        }

        // The destination root must never be hidden while the transition settles.
        expect(isScreenVisible(root)).toBe(true);
      }

      const finalState: [ActivityTier, ActivityTier, ActivityTier] =
        sequence.at(-1) ?? [2, 0, 0];
      expect(finalState[0]).toBe(ACTIVITY_STATE_ON_TOP);
      expect(finalState[1]).toBe(ACTIVITY_STATE_INACTIVE);
      expect(finalState[2]).toBe(ACTIVITY_STATE_INACTIVE);
    },
  );
});
