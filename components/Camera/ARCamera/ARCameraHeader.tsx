import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";

import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { getTaxonCommonName } from "../../../localCollection/commonNames";
import { textStyles, viewStyles } from "../../../styles/camera/arCameraHeader";
import { colors } from "../../../styles/global";
import { baseTextStyles } from "../../../styles/textStyles";
import { loadedOr } from "../../../utility/asyncResult";
import { useFetchUserSettings } from "../../../utility/customHooks/useFetchUserSettings";
import { ranks } from "../../../utility/dictionaries/taxonomyDicts";
import { parseTaxonId } from "../../../utility/taxonId";
import { useAppOrientation } from "../../Providers/AppOrientationProvider";
import GreenRectangle from "../../UIComponents/GreenRectangle";
import StyledText from "../../UIComponents/StyledText";
import type { SortedPrediction } from "./ARCamera";

interface Props {
  prediction?: SortedPrediction;
}

const ARCameraHeader = ( { prediction }: Props ) => {
  const { isLandscape } = useAppOrientation( );
  const rankToRender = prediction?.rank || null;
  const [commonName, setCommonName] = useState<string | void | null>( null );
  const settings = loadedOr( useFetchUserSettings( ), null );
  const scientificNames = settings?.scientificNames;
  const showScientificName = scientificNames || !commonName;

  const id = rankToRender && !scientificNames ? prediction?.taxon_id : undefined;

  const rankList = ["kingdom", "phylum", "class", "order", "family", "genus", "species"];

  useEffect( () => {
    // only update when id changes to avoid camera stutter on Android
    const taxonId = loadedOr( parseTaxonId( id, "the vision model" ), null );
    if ( taxonId !== null ) {
      void getTaxonCommonName( taxonId ).then( ( name ) => {
        setCommonName( name );
      } );
    }
  }, [id] );

  const showPortraitModeDots = ( ) => {
    return (
      <View style={viewStyles.portraitDotsRow}>
        {rankList.map( ( rank, index ) => (
          <Image
            key={rank}
            source={rankToRender && rankList.includes( rankToRender, index )
              ? icons.greenDot
              : icons.whiteDot}
          />
        ) )}
      </View>
    );
  };

  const showLandscapeModeDots = ( ) => rankList.map( ( rank, index ) => (
    <View
      key={rank}
      style={[
      rankToRender && rankList.includes( rankToRender, index )
        ? viewStyles.landscapeDots
        : viewStyles.landscapeDotsGreen,
      index === 0 && viewStyles.noLeftMargin,
      index === 6 && viewStyles.noRightMargin,
    ]}
    />
  ) );

  const setTaxonomicRankColor = ( ) => {
    if ( isLandscape ) {
      if ( rankToRender === "species" ) {
        return colors.seekGreen;
      } else {
        return colors.seekForestGreen;
      }
    }
    return null;
  };

  const setTaxonomicRankBubbleColor = ( ) => {
    if ( isLandscape ) {
      if ( rankToRender === "species" ) {
        return [viewStyles.landscapeHeader, viewStyles.landscapeHeaderSpecies];
      } else {
        return viewStyles.landscapeHeader;
      }
    }
    return null;
  };

  const scientificName = prediction?.name;
  return (
    <View style={viewStyles.header}>
      {( prediction && rankToRender ) && (
        <View testID="headerPrediction" style={setTaxonomicRankBubbleColor( )}>
          <View style={viewStyles.greenButton}>
            <GreenRectangle
              text={i18n.t( ranks[rankToRender] )}
              letterSpacing={0.94}
              color={isLandscape ? colors.white : colors.seekGreen}
              textColor={setTaxonomicRankColor( )}
            />
          </View>
          <StyledText style={[baseTextStyles.prediction, textStyles.predictions, showScientificName && baseTextStyles.boldItalic]}>
            {showScientificName ? scientificName : commonName}
          </StyledText>
          <View style={[viewStyles.row, viewStyles.center]}>
            {isLandscape ? showLandscapeModeDots( ) : showPortraitModeDots( )}
          </View>
        </View>
      )}
    </View>
  );
};

export default ARCameraHeader;
