import React, { useCallback, useState } from "react";
import {
  Image,
  TextInput,
  View,
} from "react-native";
import type { Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import posting from "../../../assets/posting";
import i18n from "../../../i18n";
import { colors, dimensions } from "../../../styles/global";
import { imageStyles, textStyles, viewStyles } from "../../../styles/home/locationPicker";
import { baseTextStyles } from "../../../styles/textStyles";
import { loadedOr } from "../../../utility/asyncResult";
import type { Coordinates, Latitude, Longitude } from "../../../utility/coordinates";
import { hasLocation, parsePlace } from "../../../utility/coordinates";
import type { Coords } from "../../../utility/locationHelpers";
import {
  fetchCoordsByLocationName,
} from "../../../utility/locationHelpers";
import LocationMap from "../../Home/SpeciesNearby/LocationMap";
import BackArrow from "../../UIComponents/Buttons/BackArrowModal";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import StyledText from "../../UIComponents/StyledText";
import { useFetchUserLocation } from "../hooks/postingHooks";

const latitudeDelta = 0.005; // closer to zoom level on iNaturalist iOS app
const longitudeDelta = latitudeDelta;
const COORD_EPSILON = 1e-6;

interface Props {
  readonly latitude: Latitude | null;
  readonly longitude: Longitude | null;
  readonly updateLocation: ( coordinates: Coordinates, accuracy: number ) => void;
  readonly closeLocationPicker: ( ) => void;
  readonly location: string | null;
}

const LocationPicker = ( {
  latitude,
  longitude,
  updateLocation,
  closeLocationPicker,
  location,
}: Props ) => {
  const initialAccuracy = 90;
  const [accuracy, setAccuracy] = useState( initialAccuracy );
  const [region, setRegion] = useState<Region | {
    latitude: null;
    longitude: null;
    latitudeDelta: number;
    longitudeDelta: number;
  }>( {
    latitude: null,
    longitude: null,
    latitudeDelta,
    longitudeDelta,
  } );
  const [inputLocation, setInputLocation] = useState<string | undefined>( undefined );
  const [initialCenter, setInitialCenter] = useState<{ latitude: number; longitude: number } | null>( null );
  const userCoords = loadedOr( useFetchUserLocation( ), null );

  // set while rendering: the first region shown is the center to compare against
  if ( hasLocation( region ) && initialCenter === null ) {
    setInitialCenter( { latitude: region.latitude, longitude: region.longitude } );
  }

  const hasUserChangedLocation = initialCenter != null
    && hasLocation( region )
    && ( Math.abs( region.latitude - initialCenter.latitude ) > COORD_EPSILON
      || Math.abs( region.longitude - initialCenter.longitude ) > COORD_EPSILON );

  const handleRegionChange = ( newRegion: Region ) => {
    const sizeOfCrossHairIcon = 127;
    const { width } = dimensions;

    const estimatedAccuracy = newRegion.longitudeDelta * 1000 * (
      ( sizeOfCrossHairIcon / width / 2 ) * 100
    );

    setRegion( newRegion );
    setAccuracy( estimatedAccuracy );
  };

  const updateRegion = ( lat: number, long: number ) => {
    setRegion( {
      latitude: lat,
      longitude: long,
      latitudeDelta,
      longitudeDelta,
    } );
  };

  const setCoords = useCallback( ( coords: Coords | null ) => {
    const downtownSFLat = 37.7749;
    const downtownSFLong = -122.4194;

    if ( coords ) {
      const lat = coords.latitude;
      const long = coords.longitude;
      const newAccuracy = coords.accuracy;

      updateRegion( lat, long );
      setAccuracy( newAccuracy );
    } else {
      updateRegion( downtownSFLat, downtownSFLong );
    }
  }, [] );

  const returnToUserLocation = useCallback( ( ) => setCoords( userCoords ), [userCoords, setCoords] );

  // update while rendering whenever the photo location or the user location changes
  const [prevInputs, setPrevInputs] = useState<{
    latitude: Props["latitude"];
    longitude: Props["longitude"];
    userCoords: Coords | null;
  } | null>( null );
  if ( prevInputs === null
    || prevInputs.latitude !== latitude
    || prevInputs.longitude !== longitude
    || prevInputs.userCoords !== userCoords ) {
    setPrevInputs( { latitude, longitude, userCoords } );
    const photoPlace = { latitude, longitude };
    if ( hasLocation( photoPlace ) ) {
      // if photo has location, set map to that location
      updateRegion( photoPlace.latitude, photoPlace.longitude );
    } else {
      // otherwise, set to user location
      setCoords( userCoords );
    }
  }

  const handleLocationChange = ( ) => {
    const picked = parsePlace( region.latitude, region.longitude, "the map" );
    if ( picked ) { updateLocation( picked, accuracy ); }
    closeLocationPicker( );
  };

  const setCoordsByLocationName = async ( newLocation: string ) => {
    const place = await fetchCoordsByLocationName( newLocation );
    if ( !place ) { return; }

    setInputLocation( place.placeName );
    updateRegion( place.latitude, place.longitude );
  };

  const changeText = ( text: string ) => setCoordsByLocationName( text );

  const displayMap = ( ) => (
    <LocationMap
      onRegionChange={handleRegionChange}
      posting
      region={region}
      returnToUserLocation={returnToUserLocation}
    />
  );

  return (
    <SafeAreaView style={viewStyles.container} edges={["top"]}>
      <View style={viewStyles.header}>
        <BackArrow handlePress={closeLocationPicker} />
        <View style={viewStyles.marginLarge} />
        <StyledText style={[baseTextStyles.button, textStyles.headerText]}>
          {i18n.t( "posting.edit_location" ).toLocaleUpperCase()}
        </StyledText>
        <View style={[viewStyles.row, viewStyles.inputRow]}>
          <Image
            source={posting.location}
            tintColor={colors.white}
            style={imageStyles.white}
          />
          <TextInput
            accessibilityLabel={inputLocation}
            accessible
            autoCapitalize="words"
            onChangeText={changeText}
            placeholder={inputLocation || location || i18n.t( "species_nearby.no_location" )}
            placeholderTextColor={colors.placeholderGray}
            style={[baseTextStyles.inputField, textStyles.inputField]}
            textContentType="addressCity"
          />
        </View>
      </View>
      {hasLocation( region ) && displayMap( )}
      <View style={viewStyles.footer}>
        <SafeAreaView edges={["bottom"]}>
          <GreenButton
            color={!hasUserChangedLocation ? colors.seekTransparent : null}
            handlePress={handleLocationChange}
            text="posting.save_location"
            disabled={!hasUserChangedLocation}
          />
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
};

export default LocationPicker;
