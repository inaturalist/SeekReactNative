import React, { useCallback, useState } from "react";
import {
  Image,
  Modal,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import icons from "../../../assets/icons";
import posting from "../../../assets/posting";
import i18n from "../../../i18n";
import styles from "../../../styles/posting/postToiNat";
import { baseTextStyles } from "../../../styles/textStyles";
import type { EditedObservation } from "../../../types/domain";
import type { Coordinates } from "../../../utility/coordinates";
import { hasLocation, truncateCoordinates } from "../../../utility/coordinates";
import StyledText from "../../UIComponents/StyledText";
import LocationPicker from "./LocationPicker";

interface Props {
  location: string | null;
  updateLocation: ( coordinates: Coordinates, accuracy: number ) => void;
  observation: EditedObservation;
}

const LocationPickerCard = ( { location, updateLocation, observation }: Props ) => {
  const [showModal, setShowModal] = useState( false );

  const openModal = ( ) => setShowModal( true );
  const closeModal = useCallback( ( ) => setShowModal( false ), [] );

  const coordinateString = hasLocation( observation )
    ? i18n.t( "posting.latitude_longitude", { ...truncateCoordinates( observation ) } )
    : null;

  return (
    <>
      <Modal onRequestClose={closeModal} visible={showModal}>
        <SafeAreaProvider>
          <LocationPicker
            latitude={observation.latitude}
            longitude={observation.longitude}
            closeLocationPicker={closeModal}
            updateLocation={updateLocation}
            location={location}
          />
        </SafeAreaProvider>
      </Modal>
      <TouchableOpacity accessibilityRole="button" onPress={openModal} style={styles.thinCard}>
        <Image source={posting.location} style={styles.extraMargin} />
        <View style={styles.row}>
          <StyledText style={baseTextStyles.postSectionHeader}>
            {i18n.t( "posting.location" ).toLocaleUpperCase()}
          </StyledText>
          <StyledText style={[baseTextStyles.body, styles.text]}>
            {location || i18n.t( "location_picker.undefined" )}
          </StyledText>
          {coordinateString && (
            <StyledText style={baseTextStyles.coords}>
              {coordinateString}
            </StyledText>
          )}
        </View>
        <Image
          source={icons.backButton}
          style={[styles.buttonIcon, styles.rotate]}
        />
      </TouchableOpacity>
    </>
  );
};

export default LocationPickerCard;
