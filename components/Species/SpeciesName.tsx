import React from "react";

import { textStyles, viewStyles } from "../../styles/species/species";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import { useCommonName } from "../../utility/customHooks/useCommonName";
import type { TaxonId } from "../../utility/taxonId";
import CopyButton from "../UIComponents/Buttons/CopyButton";
import StyledText from "../UIComponents/StyledText";

interface Props {
  readonly loading: boolean;
  readonly taxon: {
    scientificName: string;
  } | null;
  readonly id: TaxonId;
  readonly selectedText: boolean;
  readonly highlightSelectedText: ( ) => void;
}

const SpeciesName = ( { loading, taxon, id, selectedText, highlightSelectedText }: Props ) => {
  const commonName = loadedOr( useCommonName( id ), undefined );
  const scientificName = taxon ? taxon.scientificName : "";

  return (
    <>
      <StyledText style={[baseTextStyles.species, textStyles.commonNameText]}>{!loading ? ( commonName || scientificName ) : null}</StyledText>
      <CopyButton stringToCopy={scientificName} handleHighlight={highlightSelectedText}>
        <StyledText
          style={[
            baseTextStyles.speciesSmall,
            selectedText && viewStyles.selectedPressableArea,
          ]}
        >
          {!loading ? scientificName : null}
        </StyledText>
      </CopyButton>
    </>
  );
};

export default SpeciesName;
