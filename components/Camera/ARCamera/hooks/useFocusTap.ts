import type { RefObject } from "react";
import {
  useCallback, useMemo, useState,
} from "react";
import type {
  GestureStateChangeEvent,
  TapGestureHandlerEventPayload,
} from "react-native-gesture-handler";
import {
  Gesture,
} from "react-native-gesture-handler";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import type { CameraRef } from "react-native-vision-camera";

export const HALF_SIZE_FOCUS_BOX = 40;

export interface Coordinates {
  x: number;
  y: number;
}

const useFocusTap = (
  cameraRef: RefObject<CameraRef | null>,
  supportsFocusMetering: boolean,
) => {
  const [tappedCoordinates, setTappedCoordinates] = useState<Coordinates | null>( null );
  const focusOpacity = useSharedValue( 0 );
  const focusLeft = useSharedValue( 0 );
  const focusTop = useSharedValue( 0 );

  const animatedStyle = useAnimatedStyle( ( ) => ( {
    left: focusLeft.value,
    top: focusTop.value,
    opacity: focusOpacity.value,
  } ) );

  type TapEvent = GestureStateChangeEvent<TapGestureHandlerEventPayload>;
  const onFocus = useCallback( async ( { x, y }: TapEvent ) => {
    if ( !supportsFocusMetering ) { return; }
    void cameraRef?.current?.focusTo( { x, y } );
    focusLeft.set( x - HALF_SIZE_FOCUS_BOX );
    focusTop.set( y - HALF_SIZE_FOCUS_BOX );
    focusOpacity.set( 1 );
    setTappedCoordinates( { x, y } );
    focusOpacity.set( withTiming( 0, { duration: 2000 } ) );
  }, [cameraRef, focusLeft, focusOpacity, focusTop, supportsFocusMetering] );

  const tapToFocus = useMemo( ( ) => Gesture.Tap( )
    .runOnJS( true )
    // eslint-disable-next-line react-hooks/refs -- onFocus reads cameraRef only when a tap fires; the compiler cannot see that the gesture builder stores it
    .onStart( onFocus ), [onFocus] );

  return {
    animatedStyle,
    tapToFocus,
    tappedCoordinates,
  };
};

export default useFocusTap;
