import * as React from "react";
import type { ImageSourcePropType } from "react-native";
import {
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";

import iconicTaxa from "../../assets/iconicTaxa";
import i18n from "../../i18n";
import { baseTextStyles } from "../../styles/textStyles";
import { textStyles, viewStyles } from "../../styles/uiComponents/speciesCard";
import StyledText from "./StyledText";

interface Props {
  handlePress?: () => void;
  photo?: ImageSourcePropType;
  allowFontScaling?: boolean;
  taxon: {
    iconicTaxonId?: number | null;
    preferredCommonName?: string | null;
    name?: string | null;
  };
}

const SpeciesCard = ( {
  handlePress,
  photo,
  allowFontScaling = true,
  taxon,
}: Props ) => {
  const { preferredCommonName, name, iconicTaxonId } = taxon;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={handlePress}
      style={[
        !handlePress ? viewStyles.notTouchable : viewStyles.touchableArea,
        viewStyles.row,
      ]}
      disabled={!handlePress}
    >
      {iconicTaxonId ? (
        <ImageBackground
          imageStyle={viewStyles.image}
          source={iconicTaxa[iconicTaxonId] || iconicTaxa[1]}
          style={viewStyles.image}
        >
          <Image source={photo} style={viewStyles.image} />
        </ImageBackground>
      ) : (
        <Image source={photo} style={viewStyles.image} />
      )}
      <View style={viewStyles.speciesNameContainer}>
        {!preferredCommonName && !name && (
          <StyledText
            allowFontScaling={allowFontScaling}
            style={[baseTextStyles.regular, textStyles.commonNameText]}
          >
            {i18n.t( "posting.unknown" )}
          </StyledText>
        )}
        {preferredCommonName ? (
          <StyledText
            allowFontScaling={allowFontScaling}
            style={[baseTextStyles.regular, textStyles.commonNameText]}
          >
            {preferredCommonName}
          </StyledText>
        ) : (
          <StyledText
            allowFontScaling={allowFontScaling}
            style={[baseTextStyles.italic, textStyles.scientificNameHeaderText]}
          >
            {name}
          </StyledText>
        )}
        {name && (
          <StyledText
            allowFontScaling={allowFontScaling}
            style={[baseTextStyles.italic, textStyles.scientificNameText]}
          >
            {name}
          </StyledText>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default SpeciesCard;
