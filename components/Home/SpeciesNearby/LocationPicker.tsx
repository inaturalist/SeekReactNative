import React, { useState } from "react";
import {
  Image,
  Platform,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import posting from "../../../assets/posting";
import i18n from "../../../i18n";
import { colors } from "../../../styles/global";
import { imageStyles, textStyles, viewStyles } from "../../../styles/home/locationPicker";
import { baseTextStyles } from "../../../styles/textStyles";
import { loadedOr } from "../../../utility/asyncResult";
import type { Coordinates } from "../../../utility/coordinates";
import { parsePlace, truncateCoordinates } from "../../../utility/coordinates";
import { createAlertUserLocationOnMaps, fetchCoordsByLocationName, fetchLocationName, fetchTruncatedUserLocation } from "../../../utility/locationHelpers";
import { useSpeciesNearby } from "../../Providers/SpeciesNearbyProvider";
import BackArrow from "../../UIComponents/Buttons/BackArrowModal";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import StyledText from "../../UIComponents/StyledText";
import LocationMap from "./LocationMap";

const latitudeDelta = 0.2;
const longitudeDelta = 0.2;

// the map gives plain numbers
interface PickerRegion {
  latitude: number | null;
  longitude: number | null;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface Props {
  updateLatLng: ( coordinates: Coordinates ) => void;
  closeLocationPicker: ( ) => void;
}

const LocationPicker = ( {
  updateLatLng,
  closeLocationPicker,
}: Props ) => {
  const { speciesNearby } = useSpeciesNearby( );
  const { latitude, longitude, location } = speciesNearby;

  const [region, setRegion] = useState<PickerRegion>( {
    latitudeDelta,
    longitudeDelta,
    latitude,
    longitude,
  } );
  const [inputLocation, setInputLocation] = useState( loadedOr( location, null ) );

  const setCoordsByLocationName = async ( newLocation: string ) => {
    const place = await fetchCoordsByLocationName( newLocation );
    if ( !place ) { return; }

    setInputLocation( place.placeName );
    setRegion( {
      latitude: place.latitude,
      longitude: place.longitude,
      latitudeDelta,
      longitudeDelta,
    } );
  };

  const reverseGeocodeLocation = ( lat: number, lng: number ) => {
    fetchLocationName( lat, lng ).then( ( newLocation ) => {
      if ( newLocation === null ) {
        setInputLocation( i18n.t( "location_picker.undefined" ) );
      } else if ( inputLocation !== newLocation ) {
        setInputLocation( newLocation );
      }
    } ).catch( ( e ) => {
      console.log( e, "error" );
    } );
  };

  const handleRegionChange = ( newRegion: {
    latitudeDelta: number;
    longitudeDelta: number;
    latitude: number;
    longitude: number;
  } ) => {
    if ( Platform.OS === "android" ) {
      reverseGeocodeLocation( newRegion.latitude, newRegion.longitude );
    }

    setRegion( newRegion );
  };

  const returnToUserLocation = ( ) => {
    fetchTruncatedUserLocation( ).then( ( coords ) => {
      if ( coords ) {
        const lat = coords.latitude;
        const long = coords.longitude;
        reverseGeocodeLocation( lat, long );

        setRegion( {
          latitude: lat,
          longitude: long,
          latitudeDelta,
          longitudeDelta,
        } );
      }
    } ).catch( e => createAlertUserLocationOnMaps( e ) );
  };

  const searchNearLocation = ( ) => {
    const picked = parsePlace( region.latitude, region.longitude, "the map" );
    if ( picked ) { updateLatLng( truncateCoordinates( picked ) ); }
    closeLocationPicker( );
  };

  const changeText = ( text: string ) => setCoordsByLocationName( text );

  return (
    <SafeAreaView style={viewStyles.container} edges={["top"]}>
      <View style={viewStyles.header}>
        <BackArrow handlePress={closeLocationPicker} />
        <View style={viewStyles.marginLarge} />
        <StyledText style={[baseTextStyles.button, textStyles.headerText]}>
          {i18n.t( "location_picker.species_nearby" ).toLocaleUpperCase()}
        </StyledText>
        <View style={[viewStyles.row, viewStyles.inputRow]}>
          <Image source={posting.location} tintColor={colors.white} style={imageStyles.white} />
          <TextInput
            accessibilityLabel={inputLocation ?? undefined}
            accessible
            autoCapitalize="words"
            onChangeText={changeText}
            placeholder={inputLocation || i18n.t( "species_nearby.no_location" )}
            placeholderTextColor={colors.placeholderGray}
            style={[baseTextStyles.inputField, textStyles.inputField]}
            textContentType="addressCity"
          />
        </View>
      </View>
      <LocationMap
        onRegionChange={handleRegionChange}
        region={region}
        returnToUserLocation={returnToUserLocation}
      />
      <View style={viewStyles.footer}>
        <SafeAreaView edges={["bottom"]}>
          <GreenButton
            handlePress={searchNearLocation}
            letterSpacing={0.68}
            text="location_picker.button"
          />
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
};

export default LocationPicker;
