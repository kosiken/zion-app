import { ScrollView as RNScrollView } from 'react-native';
import Animated from 'react-native-reanimated';

export function ScrollView({ ref, ...props }: ScrollViewProps) {
  return (
    <RNScrollView
      ref={ref}
      scrollEventThrottle={16.67}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      {...props}
    />
  );
}
export type ScrollView = RNScrollView;
export type ScrollViewProps = React.ComponentPropsWithRef<typeof RNScrollView>;

export function AnimatedScrollView(props: AnimatedScrollViewProps) {
  return (
    <Animated.ScrollView
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      {...props}
    />
  );
}
export type AnimatedScrollView = Animated.ScrollView;
export type AnimatedScrollViewProps = React.ComponentPropsWithRef<
  typeof Animated.ScrollView
>;
