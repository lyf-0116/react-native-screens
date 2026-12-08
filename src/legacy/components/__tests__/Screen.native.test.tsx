import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { InnerScreen } from '../Screen';

jest.mock('react-freeze', () => ({
  Freeze: ({ children }: { children: React.ReactNode }) => children,
}));

const renderers: TestRenderer.ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    renderers.forEach(renderer => renderer.unmount());
  });
  renderers.length = 0;
});

function renderScreen(activityState: 0 | 1 | 2) {
  let renderer: TestRenderer.ReactTestRenderer;

  act(() => {
    renderer = TestRenderer.create(
      <InnerScreen
        enabled
        isNativeStack
        screenId="test-screen"
        activityState={activityState}
        freezeOnBlur={false}>
        Native screen content
      </InnerScreen>,
    );
  });

  renderers.push(renderer!);
  return renderer!;
}

function findNativeScreenProps(renderer: TestRenderer.ReactTestRenderer) {
  const nodes = renderer.root.findAll(
    node =>
      node.props != null &&
      Object.prototype.hasOwnProperty.call(node.props, 'activityState') &&
      Object.prototype.hasOwnProperty.call(node.props, 'screenId'),
  );

  const nativeNode = nodes.find(node => {
    const typeName =
      typeof node.type === 'string'
        ? node.type
        : (node.type as { displayName?: string } | null)?.displayName;
    return typeName === 'RNSScreen' || typeName === 'Animated(RNSScreen)';
  });

  return (nativeNode ?? nodes[nodes.length - 1])?.props as Record<
    string,
    unknown
  >;
}

describe('InnerScreen activity wiring', () => {
  it.each([0, 1, 2] as const)(
    'passes the canonical activity state %s to the native screen',
    activityState => {
      const renderer = renderScreen(activityState);
      const props = findNativeScreenProps(renderer);

      expect(props.activityState).toBe(activityState);
      expect(props.screenId).toBe('test-screen');
    },
  );

  it('renders both inactive and top tiers through the same wiring', () => {
    const inactiveRenderer = renderScreen(0);
    const inactiveProps = findNativeScreenProps(inactiveRenderer);
    expect(inactiveProps.activityState).toBe(0);

    const activeRenderer = renderScreen(2);
    const activeProps = findNativeScreenProps(activeRenderer);
    expect(activeProps.activityState).toBe(2);
  });
});
