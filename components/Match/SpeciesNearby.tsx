import React, { useEffect, useState } from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import { colors } from "../../styles/global";
import { textStyles, viewStyles } from "../../styles/match/speciesNearby";
import { baseTextStyles } from "../../styles/textStyles";
import { fetchSpeciesNearby } from "../../utility/apiCalls";
import LoadingWheel from "../UIComponents/LoadingWheel";
import type { NearbyTaxon } from "../UIComponents/SpeciesNearby/SpeciesNearbyList";
import SpeciesNearbyList from "../UIComponents/SpeciesNearby/SpeciesNearbyList";
import TapToLoad from "../UIComponents/SpeciesNearby/TapToLoad";
import StyledText from "../UIComponents/StyledText";

interface Props {
  readonly ancestorId: number | undefined;
  readonly latitude: number;
  readonly longitude: number;
}

const SpeciesNearbyMatch = ( { ancestorId, latitude, longitude }: Props ) => {
  const [taxa, setTaxa] = useState<NearbyTaxon[]>( [] );
  const [loading, setLoading] = useState( false );
  const [loaded, setLoaded] = useState( false );

  useEffect( ( ) => {
    const params = {
      lat: latitude,
      lng: longitude,
      taxon_id: ancestorId,
    };

    const fetchTaxa = async ( ) => {
      const results = await fetchSpeciesNearby( params );
      // results is "unknown" when the fetch failed
      setTaxa( Array.isArray( results ) ? results : [] );
      setLoaded( true );
    };

    if ( loading ) {
      fetchTaxa( );
    }
  }, [loading, latitude, longitude, ancestorId] );

  const startLoading = ( ) => setLoading( true );

  const renderSpecies = ( ) => {
    if ( loaded ) {
      return (
        <View style={[viewStyles.speciesNearbyContainer, viewStyles.center]}>
          <SpeciesNearbyList taxa={taxa} />
        </View>
      );
    } else if ( loading ) {
      return (
        <View style={[viewStyles.speciesNearbyContainer, viewStyles.center]}>
          <LoadingWheel color={colors.white} />
        </View>
      );
    }
    return <TapToLoad handlePress={startLoading} />;
  };

  return (
    <>
      <StyledText style={[baseTextStyles.highlightTeal, textStyles.headerText]}>
        {i18n.t( "results.nearby" ).toLocaleUpperCase( )}
      </StyledText>
      {renderSpecies( )}
    </>
  );
};

export default SpeciesNearbyMatch;
