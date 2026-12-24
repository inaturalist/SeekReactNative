import * as React from "react";
import { Dimensions } from "react-native";
import DeviceInfo from "react-native-device-info";

const landscape = ( ) => {
  const dim = Dimensions.get( "screen" );
  return dim.width >= dim.height;
};

const AppOrientationContext = React.createContext<
  {
    isLandscape: boolean;
    isTablet: boolean;
    width: number;
    height: number;
  } | undefined
>( undefined );

const AppOrientationProvider = ( { children }: React.PropsWithChildren ) => {
  const [isLandscape, setIsLandscape] = React.useState( landscape );
  // isTablet is synchronous, so read it once instead of setting it after the first render
  const [isTablet] = React.useState( DeviceInfo.isTablet );

  const dim = Dimensions.get( "screen" );

  React.useEffect( ( ) => {
    // adapted from https://adrianhall.github.io/react%20native/2017/07/26/handling-orientation-changes-in-react-native/
    Dimensions.addEventListener( "change", ( ) => {
      setIsLandscape( landscape );
    } );
  }, [] );

  const value = {
    isLandscape,
    isTablet,
    width: dim.width,
    height: dim.height,
  };

  return (
    <AppOrientationContext.Provider value={value}>{children}</AppOrientationContext.Provider>
  );
};

function useAppOrientation() {
  const context = React.useContext( AppOrientationContext );
  if ( context === undefined ) {
    throw new Error( "useAppOrientation must be used within a AppOrientationProvider" );
  }
  return context;
}

export {
  AppOrientationProvider,
  useAppOrientation,
};
