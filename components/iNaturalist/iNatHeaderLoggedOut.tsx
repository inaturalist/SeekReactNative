import { useNavigation } from "@react-navigation/native";
import React from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import { viewStyles } from "../../styles/iNaturalist/iNatStats";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import GreenText from "../UIComponents/GreenText";
import AppIconSubHeader from "./AppIconSubHeader";
import INatValueProps from "./iNatValueProps";

const INatHeaderLoggedOut = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"iNatStats">["navigation"]>( );
  const logIntoiNat = ( ) => navigation.navigate( "LoginOrSignup" );
  const { isTablet } = useAppOrientation( );

  return (
    <>
      <AppIconSubHeader
        text={i18n.t( "about_inat.log_in_to_post_observations" )}
        icon="inat"
        largeIcon
      />
      <View style={[viewStyles.textContainer, isTablet && viewStyles.tabletContainer]}>
        <View style={viewStyles.greenButtonMargins}>
          <GreenButton
            handlePress={logIntoiNat}
            text="about_inat.log_in_with_inat"
            testID="log-in-with-inat"
          />
        </View>
        <GreenText text="about_inat.use_inat_to" />
        <INatValueProps />
      </View>
    </>
  );
};

export default INatHeaderLoggedOut;
