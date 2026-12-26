import { useFocusEffect, useNavigation } from "@react-navigation/native";
import React, { useCallback } from "react";
import { BackHandler } from "react-native";

import { viewStyles } from "../../styles/species/species";
import { getRoute, StoredRoutes } from "../../utility/deviceSettings";
import { resetRouter } from "../../utility/navigationHelpers";
import type { TaxonId } from "../../utility/taxonId";
import type { DrawerStackScreenProps } from "../Navigation/types";
import CustomBackArrow from "../UIComponents/Buttons/CustomBackArrow";
import IconicTaxaName from "./IconicTaxaName";
import SpeciesName from "./SpeciesName";
import SpeciesPhotos from "./SpeciesPhotos";

// all stored routes are screens in the drawer
const drawerScreenForRoute: Record<StoredRoutes, "Achievements" | "ChallengeDetails" | "Home" | "Match" | "Observations" | "SeekYearInReview"> = {
  [StoredRoutes.Achievements]: "Achievements",
  [StoredRoutes.ChallengeDetails]: "ChallengeDetails",
  [StoredRoutes.Home]: "Home",
  [StoredRoutes.Match]: "Match",
  [StoredRoutes.Observations]: "Observations",
  [StoredRoutes.SeekYearInReview]: "SeekYearInReview",
  // the side menu stores this route on its way to Observations
  [StoredRoutes.SideMenu]: "Observations",
};

interface Props {
  readonly loading: boolean;
  readonly photos: {
    attribution: string;
    license_code: string | null;
    medium_url: string;
  }[];
  readonly taxon: {
    scientificName: string;
    iconicTaxonId: number | null;
  } | null;
  readonly id: TaxonId;
  readonly selectedText: boolean;
  readonly highlightSelectedText: ( ) => void;
}

const SpeciesHeader = ( { loading, photos, taxon, id, selectedText, highlightSelectedText }: Props ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Species">["navigation"]>( );

  const iconicTaxonId = taxon ? taxon.iconicTaxonId : null;

  const backAction = useCallback( async ( ) => {
    const routeName = await getRoute( );
    if ( routeName ) {
      navigation.popTo( "Drawer", { screen: drawerScreenForRoute[routeName] } );
    } else {
      resetRouter( navigation );
    }
  }, [navigation] );

  useFocusEffect(
    useCallback( ( ) => {
      const onBackPress = ( ) => {
        void backAction( );
        return true; // following custom Android back behavior template in React Navigation
      };

      const backHandler = BackHandler.addEventListener( "hardwareBackPress", onBackPress );

      return ( ) => backHandler.remove();
    }, [backAction] )
  );

  return (
    <>
      <CustomBackArrow handlePress={backAction} style={viewStyles.backButton} />
      <SpeciesPhotos loading={loading} photos={photos} id={id} />
      <IconicTaxaName loading={loading} iconicTaxonId={iconicTaxonId} />
      <SpeciesName
        loading={loading}
        id={id}
        taxon={taxon}
        selectedText={selectedText}
        highlightSelectedText={highlightSelectedText}
      />
    </>
  );
};

export default SpeciesHeader;
