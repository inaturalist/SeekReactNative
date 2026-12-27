import React, { useCallback } from "react";
import {
  Alert,
  TouchableOpacity,
  View,
} from "react-native";

import { searchObservations } from "../../../api/observations";
import type { ApiObservation } from "../../../api/types";
import i18n from "../../../i18n";
import { textStyles, viewStyles } from "../../../styles/species/speciesStats";
import { baseTextStyles } from "../../../styles/textStyles";
import { withRateLimitRetry } from "../../../utility/apiRetry";
import { loadedOr, settleApi } from "../../../utility/asyncResult";
import { hasLocation } from "../../../utility/coordinates";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";
import type { MaybeRegion } from "../../../utility/customHooks/useRegion";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  readonly loading: boolean;
  readonly stats: {
    endangered: boolean;
  };
  readonly region: MaybeRegion;
  readonly id: number;
  readonly seenDate: string | null;
}

const tagsOf = ( taxon: ApiObservation["taxon"], endangered: boolean ) => {
  if ( !taxon ) { return []; }
  const { threatened, endemic, introduced, native } = taxon;
  const tags: Record<string, boolean | undefined> = { threatened, endemic, introduced, native, endangered };
  return Object.keys( tags ).filter( ( t ) => tags[t] === true );
};

const SpeciesStats = ( { loading, stats, region, id, seenDate }: Props ) => {
  const showAlert = ( type: string ) => {
    const title = `species_detail.${type}`;
    Alert.alert(
      i18n.t( title ),
      i18n.t( `species_detail.${type}_about` ),
      [{ text: i18n.t( "species_detail.got_it" ) }]
    );
  };

  const tagsToShow = loadedOr( useAsyncResult( useCallback( ( ) => ( hasLocation( region ) && id && stats ? settleApi(
    withRateLimitRetry( ( ) => searchObservations( {
      per_page: 1,
      lat: region.latitude,
      lng: region.longitude,
      radius: 50,
      taxon_id: id,
    } ) ).then( ( { results } ) => tagsOf( results[0]?.taxon, stats.endangered ) ),
    "native, threatened etc"
  ) : null ), [region, id, stats] ) ), [] );

  if ( loading || tagsToShow.length === 0 ) {
    return <View style={viewStyles.noTags} />;
  } else {
    return (
      <View style={[viewStyles.tagContainer, seenDate ? viewStyles.tagAndSeenDate : {}]}>
        {tagsToShow.map( tag => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => showAlert( tag )}
            style={viewStyles.tag}
            key={tag}
          >
            <StyledText style={[baseTextStyles.button, textStyles.tagText]}>{i18n.t( `species_detail.${tag}` ).toLocaleUpperCase()}</StyledText>
          </TouchableOpacity>
        ) )}
      </View>
    );
  }
};

export default SpeciesStats;
