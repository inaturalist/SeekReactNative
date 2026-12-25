import { useNavigation } from "@react-navigation/native";
import * as React from "react";
import {
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";

import iconicTaxa from "../../../assets/iconicTaxa";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { baseTextStyles } from "../../../styles/textStyles";
import { textStyles, viewStyles } from "../../../styles/uiComponents/speciesNearby/speciesObservedCell";
import { loadedOr } from "../../../utility/asyncResult";
import { useCommonName } from "../../../utility/customHooks/useCommonName";
import { useSeenTaxa } from "../../../utility/customHooks/useSeenTaxa";
import { useUserPhoto } from "../../../utility/customHooks/useUserPhoto";
import { setRoute, StoredRoutes } from "../../../utility/deviceSettings";
import type { TaxonId } from "../../../utility/taxonId";
import type { DrawerParamList, DrawerStackScreenProps } from "../../Navigation/types";
import { useSpeciesDetail } from "../../Providers/SpeciesDetailProvider";
import StyledText from "../StyledText";

interface ObservedTaxon {
  taxon: {
    id: TaxonId;
    name: string;
    iconicTaxonId: number;
  };
}

interface Props {
  readonly item: ObservedTaxon;
}

const SpeciesObservedCell = ( { item }: Props ) => {
  const { setId } = useSpeciesDetail();
  const { navigate } = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );
  const { taxon } = item;
  const commonName = loadedOr( useCommonName( taxon.id ), undefined );

  const seenTaxa = loadedOr( useSeenTaxa( taxon.id ), null );
  const currentUserPhoto = loadedOr( useUserPhoto( seenTaxa ), null );

  const navToSpeciesDetails = () => {
    setRoute( StoredRoutes.ChallengeDetails );
    setId( taxon.id );
    navigate( "Species" );
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={viewStyles.gridCell}
      onPress={navToSpeciesDetails}
    >
      {currentUserPhoto && (
        <>
          <ImageBackground
            source={iconicTaxa[taxon.iconicTaxonId]}
            style={viewStyles.cellImage}
            imageStyle={viewStyles.cellImage}
          >
            <Image source={{ uri: currentUserPhoto.uri }} style={viewStyles.cellImage} />
            <Image source={icons.speciesObserved} style={viewStyles.checkbox} />
          </ImageBackground>
          <View style={viewStyles.cellTitle}>
            <StyledText
              numberOfLines={3}
              style={[baseTextStyles.body, textStyles.cellTitleText, !commonName && baseTextStyles.italic]}
            >
            {commonName
              ? i18n.locale === "de" ? commonName.replace( /(- |-)/g, "-\n" ) : commonName
              : taxon.name}
            </StyledText>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
};

export type { ObservedTaxon };
export default SpeciesObservedCell;
