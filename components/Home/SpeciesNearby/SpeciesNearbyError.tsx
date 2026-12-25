import * as React from "react";
import {
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";

import backgrounds from "../../../assets/backgrounds";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { colors } from "../../../styles/global";
import { textStyles, viewStyles } from "../../../styles/home/error";
import { baseTextStyles } from "../../../styles/textStyles";
import assertNever from "../../../utility/assertNever";
import type { SpeciesNearbyFailure } from "../../Providers/SpeciesNearbyProvider";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  type: Exclude<SpeciesNearbyFailure["type"], "unknown">;
  retry: ( ) => void;
  checkLocation: ( ) => void;
  openLocationPicker: ( ) => void;
}

const errorText = ( type: Props["type"] ): string => {
  switch ( type ) {
    case "offline":
      return i18n.t( "species_nearby.internet_error" );
    case "downtime":
      return i18n.t( "post_to_inat_card.error_downtime_a_few_hours" );
    case "location":
      return i18n.t( "species_nearby.species_nearby_requires_location" );
    case "androidAccuracy":
      return i18n.t( "species_nearby.species_nearby_requires_android_accuracy" );
    default:
      return assertNever( type );
  }
};

const SpeciesNearbyError = ( {
  type,
  retry,
  checkLocation,
  openLocationPicker,
}: Props ) => {
  const showButton = ( ) => (
    <View style={viewStyles.greenButton}>
      <GreenButton
        color={colors.seekGreen}
        handlePress={openLocationPicker}
        text="species_nearby.choose_location_on_map"
      />
    </View>
  );

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={type === "offline" ? retry : checkLocation}
      disabled={type === "downtime"}
    >
      <ImageBackground
        source={backgrounds.noSpeciesNearby}
        style={[viewStyles.background, viewStyles.center]}
      >
        <View style={viewStyles.row}>
          <Image source={type === "offline" ? icons.internet : icons.error} />
          <StyledText style={[baseTextStyles.bodyWhite, textStyles.text]}>
            {errorText( type )}
          </StyledText>
        </View>
        {type === "location" && showButton( )}
      </ImageBackground>
    </TouchableOpacity>
    );
};

export default SpeciesNearbyError;
