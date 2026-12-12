import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import type { SpeciesNearbyParams } from "../../../api/taxa";
import { fetchSpeciesNearby } from "../../../api/taxa";
import i18n from "../../../i18n";
import { fetchAllObservedTaxaIds } from "../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../models/ChallengeRealm";
import { viewStyles } from "../../../styles/challenges/challengeDetails";
import { colors } from "../../../styles/global";
import { baseTextStyles } from "../../../styles/textStyles";
import type { NearbyTaxon } from "../../../types/domain";
import { fetchUnobservedChallengeTaxaIds } from "../../../utility/challengeHelpers";
import { useInternetStatus } from "../../../utility/customHooks";
import GreenText from "../../UIComponents/GreenText";
import LoadingWheel from "../../UIComponents/LoadingWheel";
import SpeciesNearbyList from "../../UIComponents/SpeciesNearby/SpeciesNearbyList";
import TapToLoad from "../../UIComponents/SpeciesNearby/TapToLoad";
import StyledText from "../../UIComponents/StyledText";
import { useFetchMissions, useFetchTruncatedUserCoords } from "../hooks/challengeHooks";
import SpeciesNearbyChallengeError from "./SpeciesNearbyChallengeError";

interface Props {
  challenge: ChallengePOJO;
}

const SpeciesNearbyChallenge = ( { challenge }: Props ) => {
  const [taxa, setTaxa] = useState<NearbyTaxon[]>( [] );
  const [loading, setLoading] = useState( false );
  const [loaded, setLoaded] = useState( false );
  const [error, setError] = useState<string | null>( null );
  const missions = useFetchMissions( challenge );
  const coords = useFetchTruncatedUserCoords( );
  const internet = useInternetStatus( );

  const { index, percentComplete } = challenge;

  const unobservedTaxaIds = fetchUnobservedChallengeTaxaIds( missions, index );

  const updateError = useCallback( ( newError: string ) => {
    if ( !error ) {
      setError( newError );
    }
  }, [error] );

  const { latitude, longitude } = coords;
  const unavailableError = latitude === null && loading
    ? "location"
    : !internet
      ? "internet"
      : null;
  // set while rendering; like updateError, an earlier error is kept
  if ( unavailableError && !error ) {
    setError( unavailableError );
  }

  useEffect( ( ) => {
    const fetchSpecies = async ( params: SpeciesNearbyParams ) => {
      try {
        const observed = await fetchObservedSpecies( );

        const taxaNearby = await fetchSpeciesNearby( { ...params, without_taxon_id: observed.join( "," ) } );

        if ( !Array.isArray( taxaNearby ) ) {
          updateError( "unknown" );
        } else if ( taxaNearby.length === 0 ) {
          updateError( "emptyList" );
        } else {
          setTaxa( taxaNearby );
        }
        setLoading( false );
        setLoaded( true );
      } catch ( _e ) {
        updateError( "unknown" );
      }
    };

    const fetchObservedSpecies = async ( ) => {
      return await fetchAllObservedTaxaIds( );
    };

    if ( unavailableError ) {
      return;
    }

    if ( unobservedTaxaIds.length > 0 && latitude !== null && loading && !loaded ) {
      fetchSpecies( {
        lat: latitude,
        lng: longitude,
        taxon_id: unobservedTaxaIds.join( "," ),
      } );
    }
  }, [unobservedTaxaIds, latitude, longitude, loading, loaded, unavailableError, updateError] );

  if ( percentComplete === 100 ) {
    return null;
  }

  const startLoading = ( ) => setLoading( true );

  const renderSpeciesNearby = ( ) => {
    if ( loaded && taxa.length > 0 ) {
      return <SpeciesNearbyList taxa={taxa} />;
    } else if ( !loading ) {
      return (
        <>
          <View style={viewStyles.marginMedium} />
          <TapToLoad handlePress={startLoading} backgroundColor="white" />
        </>
      );
    } else if ( error ) {
      return <SpeciesNearbyChallengeError error={error} />;
    } else if ( loading ) {
      return (
        <View style={viewStyles.loadingWheelContainer}>
          <LoadingWheel color={colors.seekForestGreen} />
        </View>
      );
    } else {
      return (
        <>
          <View style={viewStyles.marginMedium} />
          <View style={[
            viewStyles.center,
            viewStyles.speciesNearbyErrorContainer,
          ]}>
            <StyledText style={baseTextStyles.body}>{i18n.t( "challenges.no_species_nearby" )}</StyledText>
          </View>
        </>
      );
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
