import * as React from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/species/species";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import { useSeenTaxa } from "../../utility/customHooks/useSeenTaxa";
import type { TaxonId } from "../../utility/taxonId";
import Padding from "../UIComponents/Padding";
import StyledText from "../UIComponents/StyledText";
import type { TaxonDetails } from "./hooks/speciesDetailHooks";
import SpeciesError from "./SpeciesError";
import SpeciesTaxonomy from "./SpeciesTaxonomy";

interface Props {
  readonly details?: TaxonDetails["details"];
  readonly id: TaxonId;
  readonly checkForInternet: () => void;
}

const OfflineSpeciesContainer = ( {
  id,
  details,
  checkForInternet,
}: Props ) => {
  const ancestors = details && details.ancestors;

  const seenTaxa = loadedOr( useSeenTaxa( id ), null );

  const renderHumanCard = ( ) => (
    <View style={viewStyles.textContainer}>
      <StyledText style={[baseTextStyles.bodyItalic, textStyles.humanText]}>{i18n.t( "species_detail.you" )}</StyledText>
      <Padding />
    </View>
  );

  const renderOfflineSpeciesCards = ( ) => (
    <>
      {ancestors && <SpeciesTaxonomy ancestors={ancestors} id={id} />}
    </>
  );

  return (
    <>
      <SpeciesError seenTaxa={seenTaxa} checkForInternet={checkForInternet} />
      {id !== 43584 ? renderOfflineSpeciesCards( ) : renderHumanCard( )}
    </>
  );
};

export default OfflineSpeciesContainer;
