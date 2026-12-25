import React, { useCallback, useMemo } from "react";
import { View } from "react-native";

import { fetchSimilarSpecies } from "../../../api/identifications";
import i18n from "../../../i18n";
import { colors } from "../../../styles/global";
import styles from "../../../styles/species/similarSpecies";
import { withRateLimitRetry } from "../../../utility/apiRetry";
import { loadedOr, settleApi } from "../../../utility/asyncResult";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";
import { parseTaxonIds } from "../../../utility/taxonId";
import GreenText from "../../UIComponents/GreenText";
import LoadingWheel from "../../UIComponents/LoadingWheel";
import type { ImageCellTaxon } from "../../UIComponents/SpeciesNearby/SpeciesImageCell";
import SpeciesNearbyList from "../../UIComponents/SpeciesNearby/SpeciesNearbyList";

const noSpecies: ImageCellTaxon[] = [];

interface Props {
  readonly id: number | null;
}

const SimilarSpecies = ( { id }: Props ) => {
  const result = useAsyncResult( useCallback( ( ) => ( id === null ? null : settleApi(
    withRateLimitRetry( ( ) => fetchSimilarSpecies( {
      per_page: 20,
      taxon_id: id,
      without_taxon_id: 43584,
      locale: i18n.locale,
    } ) ).then( ( { results } ) => parseTaxonIds( results.map( ( r ) => r.taxon ), "the iNaturalist API" ) ),
    "similar species"
  ) ), [id] ) );

  const loading = result.status === "loading";
  // an empty list after a failure, instead of a loading wheel that never stops
  const similarSpecies = loadedOr( result, noSpecies );
  const { length } = similarSpecies;

  return useMemo( ( ) => (
    <>
      <View style={styles.similarSpeciesHeader}>
        <GreenText text="species_detail.similar" />
      </View>
      <View style={styles.similarSpeciesContainer}>
       {loading
          ? <LoadingWheel color={colors.white} />
          : <SpeciesNearbyList taxa={similarSpecies}  />}
      </View>
      <View style={[styles.bottomPadding, length === 0 && styles.empty]} />
    </>
  ), [length, similarSpecies, loading] );
};

export default SimilarSpecies;
