import * as React from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import { replacePhoto } from "../../localCollection/observations";
import { colors } from "../../styles/global";
import { textStyles, viewStyles } from "../../styles/modals/flagModal";
import { baseTextStyles } from "../../styles/textStyles";
import type { MatchTaxon } from "../../types/domain";
import { loadedOr } from "../../utility/asyncResult";
import { useSeenTaxa } from "../../utility/customHooks/useSeenTaxa";
import { useUserPhoto } from "../../utility/customHooks/useUserPhoto";
import { formatShortMonthDayYear } from "../../utility/dateHelpers";
import { useObservation } from "../Providers/ObservationProvider";
import Button from "../UIComponents/Buttons/Button";
import ModalWithGradient from "../UIComponents/Modals/ModalWithGradient";
import StyledText from "../UIComponents/StyledText";

interface Props {
  closeModal: () => void;
  seenDate: string | null | undefined;
  taxon: MatchTaxon | undefined;
  scientificNames: boolean;
  commonName: string | null | undefined;
}

const ReplacePhotoModal = ( {
  closeModal,
  seenDate,
  taxon,
  scientificNames,
  commonName,
}: Props ) => {
  const { observation } = useObservation();
  const seenTaxa = loadedOr( useSeenTaxa( taxon?.taxaId ), null );
  const currentUserPhoto = loadedOr( useUserPhoto( seenTaxa ), null );

  if ( !observation || !seenTaxa || !taxon ) {
    return null;
  }

  const { taxaId, scientificName } = taxon;
  const { image } = observation;
  const showScientificName = !commonName || scientificNames;
  const defaultPhoto = seenTaxa.taxon?.defaultPhoto;

  const displayDate = ( defaultPhoto && defaultPhoto.lastUpdated )
    ? formatShortMonthDayYear( defaultPhoto.lastUpdated )
    : seenDate;

  const setNewPhoto = ( ) => {
    replacePhoto( taxaId, image );
    closeModal( );
  };

  return (
    <ModalWithGradient
      color="green"
      closeModal={closeModal}
      userImage={image.uri}
      originalImage={currentUserPhoto ? currentUserPhoto.uri : null}
      displayDate={displayDate}
    >
      <StyledText allowFontScaling={false} style={[baseTextStyles.species, textStyles.speciesText, showScientificName && baseTextStyles.italic]}>
        {showScientificName ? scientificName : commonName}
      </StyledText>
      <StyledText allowFontScaling={false} style={[baseTextStyles.body, textStyles.text]}>{i18n.t( "replace_photo.description" )}</StyledText>
      <View style={viewStyles.marginMedium} />
      <Button
        testID="replacePhoto"
        handlePress={setNewPhoto}
        text="replace_photo.new"
        color={colors.seekForestGreen}
      />
      <View style={viewStyles.marginSmall} />
      <Button
        handlePress={closeModal}
        text="replace_photo.old"
        color={colors.grayGradientLight}
      />
    </ModalWithGradient>
  );
};

export default ReplacePhotoModal;
