import * as React from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import { deleteObservation } from "../../localCollection/observations";
import { colors } from "../../styles/global";
import { textStyles, viewStyles } from "../../styles/modals/flagModal";
import { baseTextStyles } from "../../styles/textStyles";
import type { MatchTaxon } from "../../types/domain";
import { useObservation } from "../Providers/ObservationProvider";
import Button from "../UIComponents/Buttons/Button";
import ModalWithGradient from "../UIComponents/Modals/ModalWithGradient";
import StyledText from "../UIComponents/StyledText";

interface Props {
  taxon: MatchTaxon | undefined;
  closeModal: ( misidentified: boolean ) => void;
  scientificNames: boolean;
  commonName: string | null | undefined;
}

const FlagModal = ( {
  taxon,
  closeModal,
  scientificNames,
  commonName,
}: Props ) => {
  const { observation } = useObservation();
  // the buttons do nothing while the observation is being deleted
  const [isDeleting, setIsDeleting] = React.useState( false );
  if ( !observation ) {
    return null;
  }
  const { image } = observation;
  const { scientificName, taxaId, isSeen } = taxon || {};
  const showScientificName = !commonName || scientificNames;

  const handlePress = async () => {
    if ( isDeleting ) { return; }
    if ( !isSeen && taxaId !== undefined ) {
      setIsDeleting( true );
      await deleteObservation( taxaId );
      setIsDeleting( false );
    }
    closeModal( true );
  };

  const keepObservation = () => {
    if ( !isDeleting ) { closeModal( false ); }
  };

  return (
    <ModalWithGradient
      color="gray"
      closeModal={keepObservation}
      userImage={image.uri}
      originalImage={( taxon && taxon.speciesSeenImage ) ? taxon.speciesSeenImage : null}
    >
      <StyledText allowFontScaling={false} style={[baseTextStyles.species, textStyles.speciesText, showScientificName && baseTextStyles.italic]}>
        {showScientificName ? scientificName : commonName}
      </StyledText>
      <StyledText allowFontScaling={false} style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "results.incorrect" )}</StyledText>
      <View style={viewStyles.marginSmall} />
      <Button
        handlePress={handlePress}
        text={isSeen
          ? "results.yes_resighted"
          : "results.yes"}
        large
      />
      <View style={viewStyles.marginSmall} />
      <Button
        handlePress={keepObservation}
        text="results.no"
        color={colors.grayGradientLight}
      />
    </ModalWithGradient>
  );
};

export default FlagModal;
