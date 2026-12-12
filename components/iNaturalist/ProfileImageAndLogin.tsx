import { useNetInfo } from "@react-native-community/netinfo";
import { useRoute } from "@react-navigation/native";
import React from "react";
import { Image, TouchableOpacity, View } from "react-native";

import icons from "../../assets/icons";
import logos from "../../assets/logos";
import i18n from "../../i18n";
import { imageStyles, textStyles, viewStyles } from "../../styles/iNaturalist/iNatStats";
import { baseTextStyles } from "../../styles/textStyles";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useUser } from "../Providers/UserLoginProvider";
import StyledText from "../UIComponents/StyledText";

interface Props {
  count?: number | null;
  // only called from the stats screen's offline state, so Home omits it
  reload?: ( ) => void;
}

const ProfileImageAndLogin = ( { count, reload }: Props ) => {
  const netInfo = useNetInfo();
  const { isConnected } = netInfo;

  const { userProfile } = useUser( );
  const { name } = useRoute<DrawerStackScreenProps<"Home" | "iNatStats">["route"]>( );
  const home = "Home";
  const isHomeScreen = name === home;

  const username = "@" + ( userProfile?.login ?? "" );

  const handlePress = () => {
    reload?.( );
  };

  if ( !isHomeScreen && ( !isConnected || count === null ) ) {
    return (
      <TouchableOpacity accessibilityRole="button" onPress={handlePress}>
        <View style={viewStyles.center}>
          <View
            style={[viewStyles.linearGradientTextContainer, viewStyles.row]}
          >
            <Image source={icons.internet} style={viewStyles.errorImage} />
            <StyledText
              style={[baseTextStyles.body, !isHomeScreen && textStyles.whiteText]}
            >
              {i18n.t( "about_inat.about_inat_internet_error" )}
            </StyledText>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[viewStyles.row, viewStyles.center]}>
      <View>
        <Image
          source={
            userProfile?.icon ? { uri: userProfile.icon } : icons.noProfilePhoto
          }
          style={imageStyles.profileIcon}
        />
        {userProfile?.icon && (
          <Image source={logos.iNatBadge} style={imageStyles.iNatBadge} />
        )}
      </View>
      <View style={viewStyles.linearGradientTextContainer}>
        <StyledText
          style={[baseTextStyles.smallLightHeading, textStyles.lightText, !isHomeScreen && textStyles.whiteText]}
        >
          {isHomeScreen
            ? i18n.t( "about_inat.you_are_logged_in" )
            : i18n.t( "about_inat.logged_in_as" )}
        </StyledText>
        <StyledText
          style={[
            baseTextStyles.emptyState,
            textStyles.loginNameText,
            !isHomeScreen && textStyles.whiteText,
          ]}
        >
          {isHomeScreen
            ? i18n.t( "about_inat.welcome_back", { username } )
            : username}
        </StyledText>
        {!isHomeScreen && (
          <StyledText
            style={[baseTextStyles.body, !isHomeScreen && textStyles.whiteText]}
          >
            {i18n.t( "about_inat.x_observations_posted_to_inat", { count: count ?? undefined } )}
          </StyledText>
        )}
      </View>
    </View>
  );
};

export default ProfileImageAndLogin;
