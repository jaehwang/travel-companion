import 'react-native-gesture-handler/jestSetup';
import React from 'react';
import { Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// 라이브러리를 mock하지 않고 실제 @react-navigation/stack을 렌더링한다.
// React Native가 제거한 API(예: 0.88의 InteractionManager)를 라이브러리가 호출하면
// 로그인 직후 메인 화면에서 앱이 종료되므로, SDK 업그레이드 시 여기서 먼저 검출한다.
type ParamList = { First: undefined; Second: undefined };

const Stack = createStackNavigator<ParamList>();

describe('Stack 화면 전환', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('화면을 열고 다음 화면으로 전환해도 예외가 발생하지 않는다', () => {
    const ref = createNavigationContainerRef<ParamList>();
    render(
      <NavigationContainer ref={ref}>
        <Stack.Navigator screenOptions={{ animation: 'slide_from_right' }}>
          <Stack.Screen name="First">{() => <Text>첫 화면</Text>}</Stack.Screen>
          <Stack.Screen name="Second">{() => <Text>두 번째 화면</Text>}</Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>,
    );
    act(() => { jest.runOnlyPendingTimers(); });
    expect(screen.getByText('첫 화면')).toBeTruthy();

    act(() => { ref.navigate('Second'); });
    act(() => { jest.advanceTimersByTime(1000); });
    expect(screen.getByText('두 번째 화면')).toBeTruthy();
  });
});
