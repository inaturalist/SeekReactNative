import { useNavigation } from "@react-navigation/native";
import React from "react";
import { TouchableOpacity, View } from "react-native";

import i18n from "../../i18n";
import styles from "../../styles/match/match";
import { baseTextStyles } from "../../styles/textStyles";
import type { Observation } from "../../types/domain";
import { loadedOr } from "../../utility/asyncResult";
import { useCommonName } from "../../utility/customHooks/useCommonName";
import { renderHeaderText, renderText, setGradients } from "../../utility/matchHelpers";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import StyledText from "../UIComponents/StyledText";
import PostToiNat from "./PostToiNat";
import SpeciesNearby from "./SpeciesNearby";

interface Props {
  observation: Observation;
  setNavigationPath: ( path: string ) => void;
  screenType: string;
  scientificNames: boolean;
}

const MatchContainer = ( {
  observation,
  screenType,
  setNavigationPath,
  scientificNames,
}: Props ) => {
  const { isLandscape } = useAppOrientation();
  const navigation = useNavigation<DrawerStackScreenProps<"Match">["navigation"]>( );
  const taxon = observation && observation.taxon;
  const seenDate = taxon && taxon.seenDate;
  const id = taxon && taxon.taxaId ? taxon.taxaId : 0;
  const commonName = loadedOr( useCommonName( id ), undefined );
  const speciesIdentified = screenType === "resighted" || screenType === "newSpecies";
  const showScientificName = !commonName || scientificNames;

  const { gradientLight } = setGradients( screenType );

  // android crashes a lot when using object destructuring
  const image = observation && observation.image;
  const taxaId = taxon && taxon.taxaId;
  const scientificName = taxon && taxon.scientificName;
  const rank = taxon && taxon.rank;
  const latitude = image && image.latitude;
  const longitude = image && image.longitude;

  const taxaInfo = {
    // don't pass taxon data in when user has flagged as misidentification
    commonName: screenType === "unidentified" ? null : commonName,
    taxaId: screenType === "unidentified" ? null : taxaId,
    scientificName: screenType === "unidentified" ? null : scientificName,
  };

  const headerText = renderHeaderText( screenType, rank );
  const text = renderText( screenType, seenDate, image );

  const handleGreenButtonPress = () => {
    if ( speciesIdentified ) {
      setNavigationPath( "Species" );
    } else {
      navigation.navigate( "Camera" );
    }
  };

  const setCameraPath = () => setNavigationPath( "Camera" );

  const greenButtonText = speciesIdentified ? "results.view_species" : "results.take_photo";

  const showSpeciesNearby = ( screenType === "commonAncestor" && rank !== undefined && rank < 60 ) && ( latitude != null && longitude != null );

  return (
    <View style={[styles.marginLarge, isLandscape && styles.marginLandscape]}>
      <View style={styles.textContainer}>
        <StyledText style={[baseTextStyles.header, styles.headerText, { color: gradientLight }]}>{headerText}</StyledText>
        {screenType !== "unidentified" && (
          <StyledText testID="taxonText" style={[baseTextStyles.species, styles.speciesText, showScientificName && baseTextStyles.italic]}>
            {showScientificName ? scientificName : commonName}
          </StyledText>
        )}
        <StyledText style={[baseTextStyles.body, styles.text]}>{text}</StyledText>
        <View style={styles.marginMedium} />
        <GreenButton
          color={gradientLight}
          handlePress={handleGreenButtonPress}
          text={greenButtonText}
        />
      </View>
      <View style={styles.marginMedium} />
      {showSpeciesNearby && (
        <>
          <SpeciesNearby ancestorId={taxaId} latitude={latitude} longitude={longitude} />
          <View style={styles.marginMedium} />
        </>
      )}
      <View style={styles.textContainer}>
        {speciesIdentified && (
          <TouchableOpacity accessibilityRole="button" testID="backToCamera" onPress={setCameraPath}>
            <StyledText style={[baseTextStyles.link, styles.linkText]}>{i18n.t( "results.back" )}</StyledText>
          </TouchableOpacity>
        )}
        <PostToiNat color={gradientLight} taxaInfo={taxaInfo} />
      </View>
    </View>
  );
};

export default MatchContainer;
