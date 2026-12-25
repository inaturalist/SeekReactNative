import * as React from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";

import icons from "../../assets/icons";
import i18n from "../../i18n";
import { colors } from "../../styles/global";
import { textStyles, viewStyles } from "../../styles/modals/deleteModal";
import { baseTextStyles } from "../../styles/textStyles";
import type { TaxonId } from "../../utility/taxonId";
import Button from "../UIComponents/Buttons/Button";
import WhiteModal from "../UIComponents/Modals/WhiteModal";
import SpeciesCard from "../UIComponents/SpeciesCard";
import StyledText from "../UIComponents/StyledText";

interface Props {
  closeModal: ( ) => void;
  deleteObservation: ( id: TaxonId ) => void;
  itemToDelete: {
    iconicTaxonId: number;
    preferredCommonName: string | null;
    name: string;
    photo: { uri: string } | null;
    id: TaxonId;
  };
}

const DeleteModal = ( {
  closeModal,
  deleteObservation,
  itemToDelete,
}: Props ) => {
  const {
    id,
    photo,
    preferredCommonName,
    name,
    iconicTaxonId,
  } = itemToDelete;

  const deleteObs = ( ) => {
    deleteObservation( id );
    closeModal( );
  };

  return (
    <WhiteModal noButton>
      <LinearGradient
        colors={[colors.grayGradientDark, colors.grayGradientLight]}
        style={viewStyles.flagHeader}
      >
        <View style={[viewStyles.flagTextContainer, viewStyles.row]}>
          <StyledText allowFontScaling={false} style={[baseTextStyles.button, textStyles.buttonText]}>
            {i18n.t( "delete.header" ).toLocaleUpperCase()}
          </StyledText>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={i18n.t( "accessibility.close" )}
            onPress={closeModal}
            style={viewStyles.flagBackButton}
          >
            <Image source={icons.closeWhite} />
          </TouchableOpacity>
        </View>
      </LinearGradient>
      <View style={viewStyles.margin} />
      <SpeciesCard
        allowFontScaling={false}
        taxon={{
          preferredCommonName,
          name,
          iconicTaxonId,
        }}
        photo={photo ?? undefined}
      />
      <View style={viewStyles.margin} />
      <StyledText allowFontScaling={false} style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "delete.description" )}</StyledText>
      <View style={viewStyles.marginSmall} />
      <Button
        handlePress={deleteObs}
        text="delete.yes"
        large
      />
      <View style={viewStyles.marginSmall} />
      <Button
        handlePress={closeModal}
        text="delete.no"
        color={colors.grayGradientLight}
      />
      <View style={viewStyles.marginLarge} />
    </WhiteModal>
  );
};

export default DeleteModal;
