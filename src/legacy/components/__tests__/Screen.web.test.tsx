import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { StyleSheet, View } from 'react-native';

import Screen from '../Screen.web';

function renderWebScreen(activityState: 0 | 1 | 2) {
  let renderer: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <Screen enabled activityState={activityState} testID="web-screen">
        Middle screen
      </Screen>,
    );
  });

  const view = renderer!.root.findByType(View);
  const style = StyleSheet.flatten(view.props.style);

  return { renderer: renderer!, view, style };
}

describe('Screen.web activity state', () => {
  it.each([
    [0, true, 'none'],
    [1, false, 'flex'],
    [2, false, 'flex'],
  ] as const)(
    'renders activity state %s with hidden=%s and display=%s',
    (activityState, hidden, display) => {
      const { view, style } = renderWebScreen(activityState);

      expect(view.props.hidden).toBe(hidden);
      expect(style.display).toBe(display);
    },
  );

  it('keeps the same visibility result while cycling through a double pop', () => {
    const { renderer, view } = renderWebScreen(2);
    const sequence: (0 | 1 | 2)[] = [2, 1, 0, 1, 2, 0];

    for (const activityState of sequence) {
      act(() => {
        renderer.update(
          <Screen enabled activityState={activityState} testID="web-screen">
            Middle screen
          </Screen>,
        );
      });

      const style = StyleSheet.flatten(view.props.style);
      expect(view.props.hidden).toBe(activityState === 0);
      expect(style.display).toBe(activityState === 0 ? 'none' : 'flex');
    }
  });
});
