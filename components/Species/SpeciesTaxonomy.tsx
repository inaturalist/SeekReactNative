import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";

import icons from "../../assets/icons";
import i18n from "../../i18n";
import { getTaxonCommonName } from "../../localCollection/commonNames";
import { textStyles, viewStyles } from "../../styles/species/speciesTaxonomy";
import { baseTextStyles } from "../../styles/textStyles";
import { capitalizeNames } from "../../utility/helpers";
import type { TaxonId } from "../../utility/taxonId";
import SpeciesDetailCard from "../UIComponents/SpeciesDetailCard";
import StyledText from "../UIComponents/StyledText";
import type { Taxon } from "./hooks/speciesDetailHooks";

interface Props {
  readonly ancestors?: Taxon[];
  readonly id: TaxonId;
}

const SpeciesTaxonomy = ( { ancestors, id }: Props ) => {
  const [taxonomyList, setTaxonomyList] = useState<Taxon[]>( [] );

  let marginLeft = 0;

  useEffect( ( ) => {
    if ( ( ancestors && ancestors.length > 0 ) ) {
      const species = ancestors.filter( ( a ) => a.rank === "species" );
      void getTaxonCommonName( id ).then( ( name ) => {
        species[0].preferred_common_name = name || null;
        setTaxonomyList( ancestors );
      } );
    }
  }, [ancestors, id] );

  return (
    <SpeciesDetailCard text="species_detail.taxonomy" hide={taxonomyList.length === 0}>
      {taxonomyList.length > 0 && taxonomyList.map( ( ancestor, index ) => {
        marginLeft += 15;

        return (
          <View
            key={`taxon-${ancestor.rank}`}
            style={[{ marginLeft }, viewStyles.row, index !== 0 && viewStyles.marginTop]}
          >
            <Image source={icons.greenDot} style={viewStyles.bullet} />
            <View>
              <StyledText
                style={[
                  baseTextStyles.bodyBold,
                  ancestor.rank === "species" && baseTextStyles.boldItalic,
                ]}
              >
                {ancestor.rank !== "species" && `${capitalizeNames( i18n.t( `camera.${ancestor.rank}` ) ) || ""} `}
                {ancestor.name}
              </StyledText>
              <StyledText
                style={[
                  baseTextStyles.body,
                  textStyles.taxonomyText,
                  !ancestor.preferred_common_name && baseTextStyles.italic,
                ]}
              >
                {ancestor.preferred_common_name
                  ? capitalizeNames( ancestor.preferred_common_name )
                  : ancestor.name}
              </StyledText>
            </View>
          </View>
        );
      } )}
    </SpeciesDetailCard>
  );
};

export default SpeciesTaxonomy;
