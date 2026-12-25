import React, { useState } from "react";
import { View } from "react-native";

import { fetchSpeciesNearby } from "../../api/taxa";
import i18n from "../../i18n";
import { colors } from "../../styles/global";
import { textStyles, viewStyles } from "../../styles/match/speciesNearby";
import { baseTextStyles } from "../../styles/textStyles";
import type { ApiError, AsyncResult } from "../../types/asyncResult";
import type { NearbyTaxon } from "../../types/domain";
import assertNever from "../../utility/assertNever";
import type { Coordinates } from "../../utility/coordinates";
import LoadingWheel from "../UIComponents/LoadingWheel";
import SpeciesNearbyList from "../UIComponents/SpeciesNearby/SpeciesNearbyList";
import TapToLoad from "../UIComponents/SpeciesNearby/TapToLoad";
import StyledText from "../UIComponents/StyledText";

interface Props extends Readonly<Coordinates> {
  readonly ancestorId: number | undefined;
}

const SpeciesNearbyMatch = ( { ancestorId, latitude, longitude }: Props ) => {
  // null until the user asks for them
  const [taxa, setTaxa] = useState<AsyncResult<NearbyTaxon[], ApiError> | null>( null );

  const loadTaxa = async ( ) => {
    setTaxa( { status: "loading" } );
    setTaxa( await fetchSpeciesNearby( { lat: latitude, lng: longitude, taxon_id: ancestorId } ) );
  };

  const renderTaxa = ( result: AsyncResult<NearbyTaxon[], ApiError> ) => {
    switch ( result.status ) {
      case "loading":
        return <LoadingWheel color={colors.white} />;
      case "failed":
        // a failure looks like no species nearby
        return <SpeciesNearbyList taxa={[]} />;
      case "loaded":
        return <SpeciesNearbyList taxa={result.data} />;
      default:
        return assertNever( result );
    }
  };

  return (
    <>
      <StyledText style={[baseTextStyles.highlightTeal, textStyles.headerText]}>
        {i18n.t( "results.nearby" ).toLocaleUpperCase( )}
      </StyledText>
      {taxa ? (
        <View style={[viewStyles.speciesNearbyContainer, viewStyles.center]}>
          {renderTaxa( taxa )}
        </View>
      ) : <TapToLoad handlePress={loadTaxa} />}
    </>
  );
};

export default SpeciesNearbyMatch;
