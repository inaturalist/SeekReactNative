import { useNavigation } from "@react-navigation/native";
import React from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";
import { getBuildNumber, getVersion } from "react-native-device-info";

import logos from "../../assets/logos";
import i18n from "../../i18n";
import { imageStyles, textStyles, viewStyles } from "../../styles/about";
import { baseTextStyles } from "../../styles/textStyles";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import { useUser } from "../Providers/UserLoginProvider";
import PrivacyAndTerms from "../UIComponents/PrivacyAndTerms";
import ScrollWithHeader from "../UIComponents/Screens/ScrollWithHeader";
import StyledText from "../UIComponents/StyledText";
import EmailText from "./EmailText";

const AboutScreen = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"About">["navigation"]>( );
  const appVersion = getVersion();
  const buildVersion = getBuildNumber();
  const { login } = useUser( );
  const { isTablet } = useAppOrientation( );

  const navToDebug = () => navigation.navigate( "DebugEmailScreen" );
  const disabled = !login;

  return (
    <ScrollWithHeader header="about.header" footer>
      <View style={[viewStyles.textContainer, isTablet && viewStyles.tabletContainer]}>
        <Image source={logos.iNat} />
        <View style={viewStyles.marginSmall} />
        <StyledText style={[baseTextStyles.bodyBold, textStyles.boldText]}>{i18n.t( "about.seek_designed_by" )}</StyledText>
        <StyledText style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "about.inat_team_credits_5" )}</StyledText>
        <View style={viewStyles.marginSmall} />
        <StyledText style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "about.support_from" )}</StyledText>
        <View style={viewStyles.block} />
        <Image source={logos.casNatGeo} style={imageStyles.image} />
        <View style={viewStyles.marginSmall} />
        <Image source={logos.wwfop} style={imageStyles.wwfop} />
        <View style={viewStyles.marginSmall} />
        <Image source={logos.hhmi} />
        <View style={viewStyles.margin} />
        <StyledText style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "about.translators" )}</StyledText>
        <View style={viewStyles.marginSmallest} />
        <StyledText style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "about.join_crowdin" )}</StyledText>
        <PrivacyAndTerms login={!!login} />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={navToDebug}
          style={viewStyles.debug}
          disabled={disabled}
          testID="debug"
        >
          <StyledText style={baseTextStyles.highlight}>
            {i18n.t( "about.version" ).toLocaleUpperCase()}
            {` ${appVersion} (${buildVersion})`}
          </StyledText>
        </TouchableOpacity>
        <EmailText />
        <View style={viewStyles.block} />
      </View>
    </ScrollWithHeader>
  );
};

export default AboutScreen;
