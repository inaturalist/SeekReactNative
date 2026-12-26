import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect } from "react";
import { Image, ImageBackground } from "react-native";

import backgrounds from "../assets/backgrounds";
import logos from "../assets/logos";
import { setupBadges } from "../localCollection/badges";
import { setupUserSettings } from "../localCollection/userSettings";
import styles from "../styles/splash";
import { addARCameraFiles } from "../utility/cameraFilesHelpers";
import { checkIfFirstLaunch, clearSpeciesNearbyLocation, setCameraLaunched } from "../utility/deviceSettings";
import { checkForColdStarts, checkForHotStarts, setQuickActions } from "../utility/navigationHelpers";
import type { RootStackParamList, RootStackScreenProps } from "./Navigation/types";
import { useAppOrientation } from "./Providers/AppOrientationProvider";

const SplashScreen = ( ) => {
  const { isTablet } = useAppOrientation( );
  const navigation = useNavigation<RootStackScreenProps<"Splash">["navigation"]>( );
  const navToCamera = useCallback( ( ) => navigation.navigate( "Camera" ), [navigation] );

  const resetRouter = useCallback( ( name: keyof RootStackParamList ) => {
    setTimeout( ( ) => navigation.reset( { routes: [{ name }] } ), 2000 );
  }, [navigation] );

  const checkForQuickAction = useCallback( ( ) => {
    checkForHotStarts( navToCamera );
    void checkForColdStarts( navToCamera, resetRouter );
  }, [resetRouter, navToCamera] );

  useEffect( ( ) => {
    const checkForNewUser = async ( ) => {
      setCameraLaunched( false );
      await clearSpeciesNearbyLocation( );
      void setupUserSettings( );

      // originally, I thought we could move AR camera files into the main bundle on first launch only,
      // but this breaks the camera for offloaded apps on iOS
      void addARCameraFiles( );
      const isFirstLaunch = await checkIfFirstLaunch( );

      if ( isFirstLaunch ) {
        setTimeout( setupBadges, 3000 );
        setQuickActions( );
        resetRouter( "Onboarding" );
      } else {
        checkForQuickAction( );
      }
    };

    void checkForNewUser( );
  }, [navigation, checkForQuickAction, resetRouter] );

  return (
    <ImageBackground
      source={isTablet ? backgrounds.splashiPad : backgrounds.splash}
      style={styles.backgroundImage}
    >
      <Image
        source={logos.seek}
        style={styles.logo}
      />
    </ImageBackground>
  );
};

export default SplashScreen;
