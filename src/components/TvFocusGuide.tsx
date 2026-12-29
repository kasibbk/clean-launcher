import React from 'react';
import { Platform, View, ViewProps } from 'react-native';
import * as RN from 'react-native';

interface TvFocusGuideProps extends ViewProps {
  autoFocus?: boolean;
  trapFocusUp?: boolean;
  trapFocusDown?: boolean;
  trapFocusLeft?: boolean;
  trapFocusRight?: boolean;
  children?: React.ReactNode;
}

const NativeTVFocusGuideView: React.ComponentType<any> | undefined =
  Platform.OS !== 'web' ? (RN as any).TVFocusGuideView : undefined;

export function TvFocusGuide({
  autoFocus,
  trapFocusUp,
  trapFocusDown,
  trapFocusLeft,
  trapFocusRight,
  children,
  ...rest
}: TvFocusGuideProps) {
  if (NativeTVFocusGuideView) {
    return (
      <NativeTVFocusGuideView
        autoFocus={autoFocus}
        trapFocusUp={trapFocusUp}
        trapFocusDown={trapFocusDown}
        trapFocusLeft={trapFocusLeft}
        trapFocusRight={trapFocusRight}
        {...rest}
      >
        {children}
      </NativeTVFocusGuideView>
    );
  }

  return <View {...rest}>{children}</View>;
}
