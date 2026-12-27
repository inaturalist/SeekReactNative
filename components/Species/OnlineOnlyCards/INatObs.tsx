import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";

import { fetchSpeciesCounts } from "../../../api/observations";
import logos from "../../../assets/logos";
import i18n from "../../../i18n";
import { imageStyles, textStyles, viewStyles } from "../../../styles/species/iNatObs";
import { baseTextStyles } from "../../../styles/textStyles";
import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import { withRateLimitRetry } from "../../../utility/apiRetry";
import { loadedOr, settleApi } from "../../../utility/asyncResult";
import { hasLocation } from "../../../utility/coordinates";
import type { MaybeRegion } from "../../../utility/customHooks/useRegion";
import { localizeNumber } from "../../../utility/helpers";
import type { DrawerStackScreenProps } from "../../Navigation/types";
import SpeciesDetailCard from "../../UIComponents/SpeciesDetailCard";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  readonly id: number | null;
  readonly timesSeen: number | null;
  readonly region: MaybeRegion;
}

const INatObs = ( { id, timesSeen, region }: Props ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Species">["navigation"]>( );
  const [nearbyCount, setNearbyCount] = useState<AsyncResult<number, ApiError>>( { status: "loading" } );
  const nearbySpeciesCount = loadedOr( nearbyCount, null );

  useEffect( () => {
    let isFocused = true;

    const fetchNearbySpeciesCount = () => {
      if ( id === null ) { return; }
      const params = {
        // without a region the count is worldwide
        ...( hasLocation( region ) && { lat: region.latitude, lng: region.longitude } ),
        radius: 50,
        taxon_id: id,
      };

      void settleApi(
        withRateLimitRetry( ( ) => fetchSpeciesCounts( params ) )
          .then( ( { results } ) => ( results.length > 0 ? results[0].count : 0 ) ),
        "nearby species count"
      ).then( ( result ) => {
        // a failure replaces the count, which was for another region
        if ( isFocused ) { setNearbyCount( result ); }
      } );
    };

    fetchNearbySpeciesCount();
    return () => { isFocused = false; };
  }, [region, id] );

  const navToINatStats = () => navigation.navigate( "iNatStats" );

  const renderObs = () => {
    let obs = null;

    if ( timesSeen && nearbySpeciesCount ) {
      obs = (
        <SpeciesDetailCard text="species_detail.inat_obs">
          <View style={[viewStyles.center, viewStyles.row]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={i18n.t( "accessibility.iNatStats" )}
              onPress={navToINatStats}
            >
              <Image source={logos.bird} style={imageStyles.bird} />
            </TouchableOpacity>
            <View style={viewStyles.textContainer}>
              {hasLocation( region ) && (
                <>
                  <StyledText style={baseTextStyles.emptyState}>
                    {i18n.t( "species_detail.near" )}
                  </StyledText>
                  <StyledText style={[baseTextStyles.number, textStyles.number]}>
                    {localizeNumber( nearbySpeciesCount )}
                  </StyledText>
                </>
              )}
              <StyledText
                style={[
                  baseTextStyles.emptyState,
                  hasLocation( region ) ? viewStyles.margin : undefined,
                ]}
              >
                {i18n.t( "species_detail.worldwide" )}
              </StyledText>
              <StyledText style={[baseTextStyles.number, textStyles.number]}>
                {localizeNumber( timesSeen )}
              </StyledText>
            </View>
          </View>
        </SpeciesDetailCard>
      );
    }
    return obs;
  };

  return renderObs();
};

export default INatObs;
