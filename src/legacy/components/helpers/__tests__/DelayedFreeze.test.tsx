import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { Freeze } from 'react-freeze';

import DelayedFreeze from '../DelayedFreeze';

jest.mock('react-freeze', () => ({
  Freeze: jest.fn(
    (_props: { freeze: boolean; children: React.ReactNode }) => null,
  ),
}));

const mockedFreeze = jest.mocked(Freeze);

function lastFreezeProp(): boolean {
  return mockedFreeze.mock.calls.at(-1)?.[0].freeze as boolean;
}

describe('DelayedFreeze', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the screen interactive until the freeze request is stable for two frames', () => {
    let renderer: TestRenderer.ReactTestRenderer;

    act(() => {
      renderer = TestRenderer.create(
        <DelayedFreeze freeze={false}>
          <React.Fragment>screen</React.Fragment>
        </DelayedFreeze>,
      );
    });

    expect(lastFreezeProp()).toBe(false);

    act(() => {
      renderer!.update(
        <DelayedFreeze freeze={true}>
          <React.Fragment>screen</React.Fragment>
        </DelayedFreeze>,
      );
    });

    expect(lastFreezeProp()).toBe(false);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    expect(lastFreezeProp()).toBe(true);
  });

  it('cancels a transient freeze request before the stable delay elapses', () => {
    let renderer: TestRenderer.ReactTestRenderer;

    act(() => {
      renderer = TestRenderer.create(
        <DelayedFreeze freeze={true}>
          <React.Fragment>screen</React.Fragment>
        </DelayedFreeze>,
      );
    });

    act(() => {
      renderer!.update(
        <DelayedFreeze freeze={false}>
          <React.Fragment>screen</React.Fragment>
        </DelayedFreeze>,
      );
    });

    act(() => {
      jest.advanceTimersByTime(100);
    });

    expect(
      mockedFreeze.mock.calls.every(call => call[0].freeze === false),
    ).toBe(true);
  });
});
