import { useNavigation, useRoute } from "@react-navigation/native";
import * as React from "react";
import { Platform, View } from "react-native";

import i18n from "../../../i18n";
import { baseTextStyles } from "../../../styles/textStyles";
import { textStyles, viewStyles } from "../../../styles/uiComponents/cards/donateCard";
import type { DrawerParamList, DrawerStackScreenProps } from "../../Navigation/types";
import { useAppOrientation } from "../../Providers/AppOrientationProvider";
import GreenButton from "../Buttons/GreenButton";
import StyledText from "../StyledText";

const DonateCard = ( ) => {
  const { navigate } = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );
  const { name } = useRoute<DrawerStackScreenProps<keyof DrawerParamList>["route"]>( );
  const { isLandscape } = useAppOrientation( );

  const isHomeScreen = name === "Home";

  const navToDonation = ( ) => navigate( "Donation" );

  return (
    <View style={viewStyles.whiteContainer}>
      <StyledText
        style={[
          baseTextStyles.header,
          name !== "Settings" && textStyles.header,
        ]}
      >
        {i18n.t( "settings.donate_header" ).toLocaleUpperCase( )}
      </StyledText>
      <View
        style={[
          viewStyles.paddingAboveText,
          isHomeScreen && viewStyles.textContainer,
        ]}
      >
        <StyledText
          style={[
            baseTextStyles.body,
            isLandscape && viewStyles.landscapeContainerRestrictedWidth,
          ]}
        >
          {i18n.t( "settings.donate_description" )}
        </StyledText>
      </View>
      <View
        style={[
          viewStyles.marginGreenButton,
          isHomeScreen && viewStyles.marginGreenButtonLarge,
        ]}
      />
      { Platform.OS !== "ios" && <>
        <GreenButton
          text="settings.donate"
          handlePress={navToDonation}
        />
        <View style={viewStyles.marginBottom} />
      </> }
    </View>
  );
};

export default DonateCard;
