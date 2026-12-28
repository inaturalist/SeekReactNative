import React, { useCallback, useEffect, useState } from "react";
import { Modal, Platform, View } from "react-native";
import type { PositionError } from "react-native-geolocation-service";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { fetchSpeciesNearby } from "../../../api/taxa";
import i18n from "../../../i18n";
import { colors } from "../../../styles/global";
import { viewStyles } from "../../../styles/home/speciesNearby";
import { baseTextStyles } from "../../../styles/textStyles";
import assertNever from "../../../utility/assertNever";
import { loadedOr } from "../../../utility/asyncResult";
import type { Coordinates } from "../../../utility/coordinates";
import { hasLocation } from "../../../utility/coordinates";
import { useLocationPermission } from "../../../utility/customHooks";
import { taxonIds } from "../../../utility/dictionaries/taxonomyDicts";
import { fetchTruncatedUserLocation } from "../../../utility/locationHelpers";
import type { SpeciesNearbyFailure } from "../../Providers/SpeciesNearbyProvider";
import { useSpeciesNearby } from "../../Providers/SpeciesNearbyProvider";
import LoadingWheel from "../../UIComponents/LoadingWheel";
import SpeciesNearbyList from "../../UIComponents/SpeciesNearby/SpeciesNearbyList";
import StyledText from "../../UIComponents/StyledText";
import LocationPicker from "./LocationPicker";
import LocationPickerButton from "./LocationPickerButton";
import SpeciesNearbyError from "./SpeciesNearbyError";
import TaxonPicker from "./TaxonPicker";

const SpeciesNearby = ( ) => {
  const { speciesNearby, setSpeciesNearby } = useSpeciesNearby( );
  const { latitude, longitude, taxaType, taxa } = speciesNearby;
  const granted = useLocationPermission( );
  const [showModal, setShowModal] = useState( false );

  const updateLatLng = useCallback( ( coordinates: Coordinates ) => {
    setSpeciesNearby( current => ( {
      ...current,
      ...coordinates,
      taxa: { status: "loading" },
    } ) );
  }, [setSpeciesNearby] );

  const updateTaxaType = useCallback( ( type: string ) => {
    setSpeciesNearby( current => ( { ...current, taxaType: type, taxa: { status: "loading" } } ) );
  }, [setSpeciesNearby] );

  const retry = ( ) => setSpeciesNearby( current => ( { ...current, taxa: { status: "loading" } } ) );

  const openLocationPicker = ( ) => setShowModal( true );
  const closeLocationPicker = ( ) => setShowModal( false );

  const checkLocation = useCallback( ( ) => {
    const fail = ( type: SpeciesNearbyFailure["type"] ) => setSpeciesNearby( current => (
      // the user may have picked a place on the map in the meantime
      hasLocation( current )
        ? current
        : { ...current, taxa: { status: "failed", error: { type } } }
    ) );

    if ( Platform.OS === "android" && granted === false ) {
      fail( "location" );
      return;
    }
    fetchTruncatedUserLocation( )
      .then( updateLatLng )
      .catch( ( code: PositionError ) => fail( code === 5 ? "androidAccuracy" : "location" ) );
  }, [granted, setSpeciesNearby, updateLatLng] );

  // the provider outlives this screen; try again when the user comes back to it without species
  useEffect( ( ) => {
    setSpeciesNearby( current => (
      current.taxa.status === "loaded" && current.taxa.data.length > 0
        ? current
        : { ...current, taxa: { status: "loading" } }
    ) );
  }, [setSpeciesNearby] );

  // also runs when the status changes: a first failure gets one more try, and so does every new attempt to load
  useEffect( ( ) => {
    if ( !hasLocation( { latitude, longitude } ) ) {
      checkLocation( );
    }
  }, [checkLocation, latitude, longitude, taxa.status] );

  useEffect( ( ) => {
    const place = { latitude, longitude };
    if ( taxa.status !== "loading" || !hasLocation( place ) ) { return; }

    // false once the user picks another place or taxon, so a late answer can't replace the new one
    let isCurrent = true;
    void fetchSpeciesNearby( {
      lat: place.latitude,
      lng: place.longitude,
      ...( taxonIds[taxaType] && { taxon_id: taxonIds[taxaType] } ),
    } ).then( ( result ) => {
      if ( isCurrent ) {
        setSpeciesNearby( current => ( { ...current, taxa: result } ) );
      }
    } );
    return ( ) => {
      isCurrent = false;
    };
  }, [taxa.status, latitude, longitude, taxaType, setSpeciesNearby] );

  const renderModal = ( ) => (
    <Modal visible={showModal}>
      <SafeAreaProvider>
        <LocationPicker
          closeLocationPicker={closeLocationPicker}
          updateLatLng={updateLatLng}
        />
      </SafeAreaProvider>
    </Modal>
  );

  const renderRow = ( content: React.JSX.Element ) => (
    <>
      <View style={viewStyles.speciesNearbyContainer}>{content}</View>
      <View style={viewStyles.speciesNearbyPadding} />
    </>
  );

  const renderTaxa = ( ) => {
    switch ( taxa.status ) {
      case "loading":
        return renderRow( <LoadingWheel color={colors.white} /> );
      case "failed":
        // there is no text for an unknown error
        return taxa.error.type === "unknown"
          ? renderRow( <LoadingWheel color={colors.white} /> )
          : (
            <SpeciesNearbyError
              type={taxa.error.type}
              retry={retry}
              checkLocation={checkLocation}
              openLocationPicker={openLocationPicker}
            />
          );
      case "loaded":
        return renderRow( <SpeciesNearbyList taxa={taxa.data} /> );
      default:
        return assertNever( taxa );
    }
  };

  return (
    <View style={viewStyles.container}>
      {renderModal( )}
      <StyledText style={[baseTextStyles.headerWhite, viewStyles.header]}>
        {i18n.t( "species_nearby.header" ).toLocaleUpperCase( )}
      </StyledText>
      <LocationPickerButton
        disabled={taxa.status === "failed" && taxa.error.type === "offline"}
        location={loadedOr( speciesNearby.location, null )}
        openLocationPicker={openLocationPicker}
      />
      <TaxonPicker
        updateTaxaType={updateTaxaType}
        disabled={taxa.status === "failed" && taxa.error.type !== "unknown"}
      />
      <View style={viewStyles.marginBottom} />
      {renderTaxa( )}
    </View>
  );
};

export default SpeciesNearby;
