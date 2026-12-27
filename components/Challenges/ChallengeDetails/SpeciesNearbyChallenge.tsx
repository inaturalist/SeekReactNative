import React, { useEffect, useState } from "react";
import { View } from "react-native";

import { fetchSpeciesNearby } from "../../../api/taxa";
import { fetchAllObservedTaxaIds } from "../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../localCollection/types";
import { viewStyles } from "../../../styles/challenges/challengeDetails";
import { colors } from "../../../styles/global";
import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import type { NearbyTaxon } from "../../../types/domain";
import assertNever from "../../../utility/assertNever";
import { loadedOr } from "../../../utility/asyncResult";
import { fetchUnobservedChallengeTaxaIds } from "../../../utility/challengeHelpers";
import { hasLocation, noCoordinates } from "../../../utility/coordinates";
import { useInternetStatus } from "../../../utility/customHooks";
import GreenText from "../../UIComponents/GreenText";
import LoadingWheel from "../../UIComponents/LoadingWheel";
import SpeciesNearbyList from "../../UIComponents/SpeciesNearby/SpeciesNearbyList";
import TapToLoad from "../../UIComponents/SpeciesNearby/TapToLoad";
import { useFetchMissions, useFetchTruncatedUserCoords } from "../hooks/challengeHooks";
import SpeciesNearbyChallengeError from "./SpeciesNearbyChallengeError";

interface Props {
  challenge: ChallengePOJO;
}

const SpeciesNearbyChallenge = ( { challenge }: Props ) => {
  // null until the user asks for them
  const [taxa, setTaxa] = useState<AsyncResult<NearbyTaxon[], ApiError> | null>( null );
  const missions = useFetchMissions( challenge );
  const { latitude, longitude } = loadedOr( useFetchTruncatedUserCoords( ), noCoordinates );
  const internet = useInternetStatus( );

  const { index, percentComplete } = challenge;

  const unobservedTaxaIds = fetchUnobservedChallengeTaxaIds( missions, index );
  const hasUnobservedTaxa = unobservedTaxaIds.length > 0;
  // as text, so the effect below runs only when the ids change; empty for a mission that takes any species
  const taxonId = unobservedTaxaIds.join( "," );

  useEffect( ( ) => {
    const place = { latitude, longitude };
    if ( taxa?.status !== "loading" || !internet || !hasLocation( place ) || !hasUnobservedTaxa ) { return; }

    let isCurrent = true;
    const fetchSpecies = async ( ): Promise<AsyncResult<NearbyTaxon[], ApiError>> => {
      try {
        const observed = await fetchAllObservedTaxaIds( );
        return await fetchSpeciesNearby( {
          lat: place.latitude,
          lng: place.longitude,
          taxon_id: taxonId,
          without_taxon_id: observed.join( "," ),
        } );
      } catch ( _e ) {
        return { status: "failed", error: { type: "unknown" } };
      }
    };
    void fetchSpecies( ).then( ( result ) => {
      if ( isCurrent ) { setTaxa( result ); }
    } );
    return ( ) => {
      isCurrent = false;
    };
  }, [taxa?.status, internet, latitude, longitude, hasUnobservedTaxa, taxonId] );

  if ( percentComplete === 100 ) {
    return null;
  }

  const renderSpeciesNearby = ( ) => {
    if ( !taxa ) {
      return (
        <>
          <View style={viewStyles.marginMedium} />
          <TapToLoad handlePress={( ) => setTaxa( { status: "loading" } )} backgroundColor="white" />
        </>
      );
    }
    switch ( taxa.status ) {
      case "loading":
        // it starts once there is a connection and a location
        if ( !internet ) { return <SpeciesNearbyChallengeError error="offline" />; }
        if ( !hasLocation( { latitude, longitude } ) ) { return <SpeciesNearbyChallengeError error="location" />; }
        return (
          <View style={viewStyles.loadingWheelContainer}>
            <LoadingWheel color={colors.seekForestGreen} />
          </View>
        );
      case "failed":
        // there is no text for the other errors
        return <SpeciesNearbyChallengeError error="offline" />;
      case "loaded":
        return taxa.data.length > 0
          ? <SpeciesNearbyList taxa={taxa.data} />
          : <SpeciesNearbyChallengeError error="emptyList" />;
      default:
        return assertNever( taxa );
    }
  };

  return (
    <>
      <View style={viewStyles.textContainer}>
        <GreenText text="challenges.species_nearby" />
      </View>
      {renderSpeciesNearby( )}
      <View style={viewStyles.marginLarge} />
    </>
  );
};

export default SpeciesNearbyChallenge;
