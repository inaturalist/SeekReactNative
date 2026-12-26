import { useNavigation } from "@react-navigation/native";
import * as React from "react";
import { Platform, View } from "react-native";

import i18n from "../../i18n";
import { baseTextStyles } from "../../styles/textStyles";
import { viewStyles } from "../../styles/uiComponents/cards/donateCard";
import EnvConfig from "../../utility/envConfig";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import Button from "./Buttons/Button";
import StyledText from "./StyledText";

const AccountDeletion = ( ) => {
  const { navigate } = useNavigation<DrawerStackScreenProps<"Settings">["navigation"]>( );
  const { isLandscape } = useAppOrientation( );

  const navToDelete = ( ) => navigate( "FullAnnouncement", {
    uri: `${EnvConfig.oauthApiURL}/users/delete`,
    loggedIn: true,
  } );

  if ( Platform.OS === "android" ) {
    return null;
  }

  return (
    <View style={viewStyles.whiteContainer}>
      <StyledText style={baseTextStyles.header}>
        {i18n.t( "settings.danger_zone" ).toLocaleUpperCase( )}
      </StyledText>
      <View style={viewStyles.paddingAboveText}>
        <StyledText
          style={[
            baseTextStyles.body,
            isLandscape && viewStyles.landscapeContainerRestrictedWidth,
          ]}
        >
          {i18n.t( "settings.delete_account" )}
        </StyledText>
      </View>
      <View style={viewStyles.marginGreenButton} />
      <Button
        handlePress={navToDelete}
        text="settings.delete"
        login
      />
      <View style={viewStyles.marginBottom} />
    </View>
  );
};

export default AccountDeletion;
