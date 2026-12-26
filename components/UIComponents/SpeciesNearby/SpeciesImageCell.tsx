import { useNavigation, useRoute } from "@react-navigation/native";
import * as React from "react";
import { Image, TouchableOpacity } from "react-native";

import iconicTaxa from "../../../assets/iconicTaxa";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { baseTextStyles } from "../../../styles/textStyles";
import { textStyles, viewStyles } from "../../../styles/uiComponents/speciesNearby/speciesObservedCell";
import { loadedOr } from "../../../utility/asyncResult";
import { useCommonName } from "../../../utility/customHooks/useCommonName";
import { useSeenTaxa } from "../../../utility/customHooks/useSeenTaxa";
import { setRoute, StoredRoutes } from "../../../utility/deviceSettings";
import type { TaxonId } from "../../../utility/taxonId";
import type { DrawerParamList, DrawerStackScreenProps } from "../../Navigation/types";
import { useSpeciesDetail } from "../../Providers/SpeciesDetailProvider";
import StyledText from "../StyledText";

export interface ImageCellTaxon {
  id: TaxonId;
  name: string;
  iconic_taxon_id: number | null;
  default_photo: {
    medium_url: string;
    license_code: string | null;
  } | null;
}

interface Props {
  readonly item: ImageCellTaxon;
}

const SpeciesImageCell = ( { item }: Props ) => {
  const { setId } = useSpeciesDetail( );
  const navigation = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );
  const { navigate } = navigation;
  const route = useRoute<DrawerStackScreenProps<keyof DrawerParamList>["route"]>( );
  const { name } = route;

  const seenTaxa = loadedOr( useSeenTaxa( item.id ), null );
  const commonName = loadedOr( useCommonName( item.id ), undefined );

  const renderSpeciesImage = ( ) => {
    const photo = item.default_photo;
    if ( !photo ) {
      return null;
    }
    let source = item.iconic_taxon_id !== null ? iconicTaxa[item.iconic_taxon_id] : undefined;

    if ( photo.medium_url ) {
      source = { uri: photo.medium_url };
    }

    return <Image source={source} style={viewStyles.cellImage} />;
  };

  const navToNextScreen = ( ) => {
    setId( item.id );
    if ( name === "Species" ) {
      navigation.push( "Drawer", { screen: "Species" } );
    } else {
      // Match is for common ancestor match screen with species nearby card
      if ( name === "ChallengeDetails" ) {
        setRoute( StoredRoutes.ChallengeDetails );
      } else if ( name === "Match" ) {
        setRoute( StoredRoutes.Match );
      } else {
        setRoute( StoredRoutes.Home );
      }
      navigate( "Species" );
    }
  };

  return (
    <TouchableOpacity accessibilityRole="button" onPress={navToNextScreen} style={viewStyles.gridCell}>
      {renderSpeciesImage( )}
      {seenTaxa && <Image source={icons.speciesObserved} style={[viewStyles.checkbox, viewStyles.speciesImageCheckbox]} />}
      <StyledText
        numberOfLines={3}
        style={[
          name === "ChallengeDetails" ? baseTextStyles.body : baseTextStyles.bodyWhite,
          textStyles.speciesNameText,
          !commonName && baseTextStyles.italicWhite,
        ]}
      >
      {commonName
          ? i18n.locale === "de" ? commonName.replace( /(- |-)/g, "-\n" ) : commonName
          : item.name}
      </StyledText>
    </TouchableOpacity>
  );
};

export default SpeciesImageCell;
