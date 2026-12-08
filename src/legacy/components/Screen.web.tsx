'use client';

import { ScreenProps } from '../types';
import { Animated, View } from 'react-native';
import React from 'react';

import { screensEnabled } from '../../core';
import {
  getScreenDisplayValue,
  isInactiveScreenActivityState,
  resolveScreenActivityState,
} from './helpers/activityState';

export const InnerScreen = View;

// We're using class component here because of the error from reanimated:
// createAnimatedComponent` does not support stateless functional components; use a class component instead.
// NOTE: React Server Components do not support class components.
export class NativeScreen extends React.Component<ScreenProps> {
  render(): React.JSX.Element {
    const {
      active,
      activityState,
      style,
      enabled = screensEnabled(),
      ...rest
    } = this.props;

    if (enabled) {
      const resolvedActivityState = resolveScreenActivityState({
        activityState,
        active,
      });
      return (
        <View
          // @ts-expect-error: hidden exists on web, but not in React Native
          hidden={isInactiveScreenActivityState(resolvedActivityState)}
          style={[
            style,
            { display: getScreenDisplayValue(resolvedActivityState) },
          ]}
          {...rest}
        />
      );
    }

    return <View style={style} {...rest} />;
  }
}

const Screen = Animated.createAnimatedComponent(
  NativeScreen,
) as unknown as React.ComponentType<ScreenProps & React.RefAttributes<View>>;

export const ScreenContext = React.createContext(Screen);

export default Screen;
