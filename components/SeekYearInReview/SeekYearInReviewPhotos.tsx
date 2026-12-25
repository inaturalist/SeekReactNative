import { useNavigation } from "@react-navigation/native";
import React from "react";
import {
  Image,
  Pressable,
  View,
} from "react-native";

import i18n from "../../i18n";
import type { DatedObservation } from "../../localCollection/types";
import {
  imageStyles,
  textStyles,
  viewStyles,
} from "../../styles/seekYearInReview/seekYearInReview";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import { useSeenTaxa } from "../../utility/customHooks/useSeenTaxa";
import { useUserPhoto } from "../../utility/customHooks/useUserPhoto";
import { formatDateToDisplayShort } from "../../utility/dateHelpers";
import { setRoute, StoredRoutes } from "../../utility/deviceSettings";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useSpeciesDetail } from "../Providers/SpeciesDetailProvider";
import HorizontalScroll from "../UIComponents/HorizontalScroll";
import StyledText from "../UIComponents/StyledText";

interface PhotoItemProps {
  observation: DatedObservation;
  index: number;
}

interface Props {
  observations: DatedObservation[];
}

const SeekYearInReviewPhotoItem = ( { observation, index }: PhotoItemProps ) => {
  const seenTaxa = loadedOr( useSeenTaxa( observation?.taxon?.id ), null );
  const userPhoto = loadedOr( useUserPhoto( seenTaxa ), null );

  const { setId } = useSpeciesDetail();
  const navigation = useNavigation<DrawerStackScreenProps<"SeekYearInReview">["navigation"]>( );

  const navToSpecies = () => {
    if ( !observation?.taxon?.id ) {
      return;
    }
    setId( observation.taxon.id );
    setRoute( StoredRoutes.SeekYearInReview );
    navigation.navigate( "Species" );
  };

  return (
    <Pressable
      accessibilityRole="button"
      key={index}
      style={viewStyles.center}
      onPress={() => navToSpecies()}
    >
      {userPhoto?.uri && <Image source={userPhoto} style={imageStyles.image} />}
      <StyledText style={[baseTextStyles.body, textStyles.caption]}>
        {i18n.t( "seek_year_in_review.observed_on", {
          speciesName:
            observation?.taxon?.preferredCommonName || observation?.taxon?.name,
          date: formatDateToDisplayShort( observation.date ),
        } )}
      </StyledText>
    </Pressable>
  );
};

const SeekYearInReviewPhotos = ( { observations }: Props ) => {
  const renderPhotos = () =>
    observations.map( ( obs, index ) => <SeekYearInReviewPhotoItem observation={obs} index={index} /> );
  const photoList = renderPhotos();

  return (
    <View testID="year-in-review-photos-container">
      {photoList.length === 0 ? null : (
        <HorizontalScroll photoList={photoList} />
      )}
    </View>
  );
};

export default SeekYearInReviewPhotos;
