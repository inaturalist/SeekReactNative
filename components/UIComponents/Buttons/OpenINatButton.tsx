import * as React from "react";
import { Linking, Platform } from "react-native";
import { AppInstalledChecker } from "react-native-check-app-install";
import SendIntentAndroid from "react-native-send-intent";

import { colors } from "../../../styles/global";
import GreenButton from "../../UIComponents/Buttons/GreenButton";

const OpenINatButton = ( ) => {
  const openiOS = async ( ) => {
    const iOSUrlScheme = "org.inaturalist.inaturalist" + "://";
    const appStore = "https://apps.apple.com/app/inaturalist/id421397028";

    const canOpen = await Linking.canOpenURL( iOSUrlScheme ).catch( ( ) => false );
    await Linking.openURL( canOpen ? iOSUrlScheme : appStore );
  };

  const openAndroid = async ( ) => {
    const androidPackageId = "org.inaturalist.android";
    const playStore = `https:/://play.google.com/store/apps/details?id=${androidPackageId}`;

    try {
      const canOpen = await AppInstalledChecker.isAppInstalledAndroid( androidPackageId );
      if ( canOpen ) {
        await SendIntentAndroid.openApp( androidPackageId, { } );
        return;
      }
    } catch ( _e ) {
      // open the store instead
    }
    await Linking.openURL( playStore );
  };

  const openAppOrDownloadPage = async ( ) => {
    if ( Platform.OS === "android" ) {
      await openAndroid( );
    } else {
      await openiOS( );
    }
  };

  return (
    <GreenButton
      color={colors.seekiNatGreen}
      text="about_inat.open_inaturalist"
      handlePress={openAppOrDownloadPage}
    />
  );
};

export default OpenINatButton;
