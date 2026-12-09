import * as React from "react";
import type { AlertButton } from "react-native";
import { Alert, Image, Linking, Platform, TouchableOpacity, View } from "react-native";
import type { Region } from "react-native-maps";
import MapView, { PROVIDER_DEFAULT } from "react-native-maps";

import icons from "../../../assets/icons";
import postingIcons from "../../../assets/posting";
import i18n from "../../../i18n";
import { imageStyles, textStyles, viewStyles } from "../../../styles/home/locationPicker";
import { baseTextStyles } from "../../../styles/textStyles";
import { checkLocationPermissionGranted } from "../../../utility/locationHelpers";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  region: {
    latitude: number | null;
    longitude: number | null;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  onRegionChange: ( region: Region ) => void;
  returnToUserLocation: ( ) => void;
  posting?: boolean;
}

const LocationMap = ( {
  region,
  onRegionChange,
  returnToUserLocation,
  posting = false,
}: Props ) => {
  const { latitude, longitude } = region;
  // latitude 0 has always counted as "no location yet"
  const hasCoords = !!latitude && longitude !== null;
  const onUserLocationPressed = async ( ) => {
    const granted = await checkLocationPermissionGranted();
    if ( !granted ) {
      const button: AlertButton[] = [
        { text: i18n.t( "posting.ok" ), style: "default" },
      ];
      if ( Platform.OS === "android" ) {
        button.unshift( {
          text: i18n.t( "results.enable_location_button" ),
          onPress: () => Linking.openSettings(),
        } );
      }
      Alert.alert(
        i18n.t( "species_nearby.need_location_permissions" ),
        i18n.t( "species_nearby.please_allow_location_permissions" ),
        button,
      );
      return;
    }
    returnToUserLocation( );
  };
  return (
    <View style={viewStyles.container}>
      {hasCoords ? (
        <MapView
          onRegionChangeComplete={onRegionChange}
          provider={PROVIDER_DEFAULT}
          region={{ ...region, latitude, longitude }} // need region instead of initial region for return to user location
          style={viewStyles.map}
        />
      ) : (
        <View style={viewStyles.textContainer}>
          <StyledText style={[baseTextStyles.body, textStyles.text]}>
            {i18n.t( "species_nearby.input_location_above_map" )}
          </StyledText>
        </View>
      )}
      <View pointerEvents="none" style={viewStyles.pinFixed}>
        {posting
          ? <Image source={postingIcons.crosshair} />
          : hasCoords ? <Image source={icons.locationPin} style={imageStyles.markerPin} /> : null}
      </View>
      <TouchableOpacity
        accessibilityLabel={i18n.t( "accessibility.user_location" )}
        accessible
        onPress={onUserLocationPressed}
        style={viewStyles.locationIcon}
      >
        <Image source={icons.indicator} />
      </TouchableOpacity>
    </View>
  )
};

export default LocationMap;
