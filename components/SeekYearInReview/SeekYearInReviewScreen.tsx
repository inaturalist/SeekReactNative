import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import LinearGradient from "react-native-linear-gradient";

import badgeImages from "../../assets/badges";
import i18n from "../../i18n";
import { colors } from "../../styles/global";
import {
  imageStyles,
  textStyles,
  viewStyles,
} from "../../styles/seekYearInReview/seekYearInReview";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import {
  useSpeciesCount,
  useUploadedObservationCount,
} from "../../utility/customHooks";
import { hasLocation } from "../../utility/observationHelpers";
// TODO: refactor into component folder
import SpeciesBadges from "../Achievements/SpeciesBadges";
import LevelModal from "../Modals/LevelModal";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import { useUser } from "../Providers/UserLoginProvider";
import BannerHeader from "../UIComponents/BannerHeader";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import GreenText from "../UIComponents/GreenText";
import Modal from "../UIComponents/Modals/Modal";
import ScrollWithHeader from "../UIComponents/Screens/ScrollWithHeader";
import StyledText from "../UIComponents/StyledText";
import type { YearStats } from "./hooks/seekYearInReviewHooks";
import {
  useCountObservationsForYear,
  useFetchChallengesForYear,
  useFetchStats,
} from "./hooks/seekYearInReviewHooks";
// TODO: this a copy from ChallengeBadges, with only the data fetching hook swaped out. Could be refactored into dumb component with only styling, and data as prop
import SeekYearInReviewChallengeBadges from "./SeekYearInReviewChallengeBadges";
// TODO: this a copy from SpeciesChart. Could be refactored into dumb component with onl styling, and data as prop
import SeekYearInReviewChart from "./SeekYearInReviewChart";
import SeekYearInReviewMap from "./SeekYearInReviewMap";
import SeekYearInReviewPhotos from "./SeekYearInReviewPhotos";

const SubstringStyledText = ( { text, greenText }: { text: string; greenText: number | null } ) => {
  // Split the text into an array using whitespace
  if ( typeof text !== "string" ) {
    return null;
  }
  const substringsArray = text.split( " " );
  return (
    <StyledText style={[baseTextStyles.emptyState, textStyles.center]}>
      {substringsArray.map( ( t, index ) => {
        if ( greenText && t === greenText.toString() ) {
          return <GreenText key={`${t}_${index}`} noTranslation small text={`${t} `} />;
        }
        return (
          <StyledText key={`${t}_${index}`} style={[baseTextStyles.emptyState, textStyles.center]}>
            {index === substringsArray.length ? t : `${t} `}
          </StyledText>
        );
      } )}
    </StyledText>
  );
};

const noChallenges = { challengeBadges: [], challengeCount: 0 };
const noStats: YearStats = {
  level: null,
  observationsThisYear: [],
  topThreeSpeciesBadges: [],
  randomObservations: [],
  histogram: [],
};

const SeekYearInReviewScreen = () => {
  // The year to show stats for
  const now = new Date();
  let year = now.getFullYear();
  // If it's January, show stats for the previous year
  if ( now.getMonth() === 0 ) {
    year -= 1;
  }

  const { navigate } = useNavigation<DrawerStackScreenProps<"SeekYearInReview">["navigation"]>( );

  const [showModal, setModal] = useState( false );

  const openModal = useCallback( () => setModal( true ), [] );
  const closeModal = useCallback( () => setModal( false ), [] );

  const { isTablet } = useAppOrientation();
  const { userProfile, login } = useUser( );

  const count = loadedOr( useUploadedObservationCount( { login, username: userProfile?.login, year } ), null );
  const countObservationsThisYear = loadedOr( useCountObservationsForYear( year ), null );
  const { challengeBadges, challengeCount } = loadedOr( useFetchChallengesForYear( year ), noChallenges );
  const state = loadedOr( useFetchStats( year ), noStats );
  const speciesCount = loadedOr( useSpeciesCount( ), null );

  const navToDonation = () =>
    navigate( "Donation", { utmCampaign: `${year}-year-in-review` } );

  const observationsWithLocation = state?.observationsThisYear.filter( hasLocation );

  const renderModalContent = (
    <LevelModal
      level={state.level!}
      screen="achievements"
      speciesCount={speciesCount ?? undefined}
      closeModal={closeModal}
    />
  );

  return (
    <ScrollWithHeader
      testID="seek-yir-screen-container"
      header="seek_year_in_review.header"
      footer
    >
      {!!state.level && countObservationsThisYear !== null && (
        <TouchableOpacity accessibilityRole="button" onPress={openModal}>
          <Modal
            showModal={showModal}
            closeModal={closeModal}
            modal={renderModalContent}
          />

          <LinearGradient
            colors={[colors.greenGradientDark, colors.greenGradientLight]}
            style={[viewStyles.header, viewStyles.center, viewStyles.row]}
          >
            <View style={viewStyles.levelTextContainer}>
              <StyledText style={[baseTextStyles.challengeMonth, textStyles.lightText]}>
                {i18n
                  .t( "seek_year_in_review.in_year_observed", { year } )
                  .toLocaleUpperCase()}
              </StyledText>
              <StyledText style={baseTextStyles.challengeTitle}>
                {i18n
                  .t( "seek_year_in_review.x_new_species", {
                    count: countObservationsThisYear,
                  } )
                  .toLocaleUpperCase()}
              </StyledText>
            </View>
            <Image
              source={badgeImages[state.level.earnedIconName ?? ""]}
              style={imageStyles.levelImage}
            />
          </LinearGradient>
        </TouchableOpacity>
      )}
      <View
        style={[
          viewStyles.textContainer,
          isTablet && viewStyles.tabletContainer,
        ]}
      >
        {state.topThreeSpeciesBadges.length > 0 && (
          <>
            <BannerHeader
              text={i18n
                .t( "seek_year_in_review.top_species" )
                .toLocaleUpperCase()}
            />
            <SpeciesBadges speciesBadges={state.topThreeSpeciesBadges} />
            <View style={viewStyles.badgesTextContainer}>
              <GreenText
                style={viewStyles.badgeTextContainer}
                center
                small
                noTranslation
                text={String( state.topThreeSpeciesBadges[0].observationsThisYear )}
              />
              {state.topThreeSpeciesBadges[1] && (
                <GreenText
                  style={viewStyles.badgeTextContainer}
                  center
                  small
                  noTranslation
                  text={String( state.topThreeSpeciesBadges[1].observationsThisYear )}
                />
              )}
              {state.topThreeSpeciesBadges[2] && (
                <GreenText
                  style={viewStyles.badgeTextContainer}
                  center
                  small
                  noTranslation
                  text={String( state.topThreeSpeciesBadges[2].observationsThisYear )}
                />
              )}
            </View>
            <View style={viewStyles.badgesTextContainer}>
              <StyledText
                style={[viewStyles.badgeTextContainer, baseTextStyles.emptyState, textStyles.center]}
              >
                {i18n.t( state.topThreeSpeciesBadges[0].iconicTaxonName ?? "" )}
              </StyledText>
              {state.topThreeSpeciesBadges[1] && (
                <StyledText
                  style={[viewStyles.badgeTextContainer, baseTextStyles.emptyState, textStyles.center]}
                >
                  {i18n.t( state.topThreeSpeciesBadges[1].iconicTaxonName ?? "" )}
                </StyledText>
              )}
              {state.topThreeSpeciesBadges[2] && (
                <StyledText
                  style={[viewStyles.badgeTextContainer, baseTextStyles.emptyState, textStyles.center]}
                >
                  {i18n.t( state.topThreeSpeciesBadges[2].iconicTaxonName ?? "" )}
                </StyledText>
              )}
            </View>
          </>
        )}
        <BannerHeader
          text={i18n.t( "seek_year_in_review.observations" ).toLocaleUpperCase()}
        />
        <GreenText text="seek_year_in_review.observations_by_month" />
        <View style={viewStyles.smallDivider} />
        <SeekYearInReviewChart data={state.histogram} />
        <View style={viewStyles.divider} />
        {observationsWithLocation.length > 0 && (
          <>
            <GreenText text="seek_year_in_review.observations_map" />
            <View style={viewStyles.smallDivider} />
            <SeekYearInReviewMap
              year={year}
              observations={observationsWithLocation}
            />
            <View style={viewStyles.divider} />
          </>
        )}
        {login && (
          <>
            <GreenText noTranslation text={"iNaturalist".toLocaleUpperCase()} />
            <View style={viewStyles.smallDivider} />
            <SubstringStyledText
              text={i18n.t(
                "seek_year_in_review.x_uploaded_observations_text_1",
                {
                  count: count ?? undefined,
                  year,
                }
              )}
              greenText={count}
            />
            {!!count && (
              <>
                <View style={viewStyles.smallDivider} />
                <StyledText style={[baseTextStyles.emptyState, textStyles.center]}>
                  {i18n.t( "seek_year_in_review.uploaded_observations_text_2" )}
                </StyledText>
              </>
            )}
          </>
        )}
      </View>
      <View style={viewStyles.divider} />
      <SeekYearInReviewPhotos observations={state.randomObservations} />
      <View
        style={[
          viewStyles.textContainer,
          isTablet && viewStyles.tabletContainer,
        ]}
      >
        {challengeCount > 0 ? (
          <>
            <BannerHeader
              text={i18n
                .t( "seek_year_in_review.challenges" )
                .toLocaleUpperCase()}
            />
            <SubstringStyledText
              text={i18n.t( "seek_year_in_review.x_challenges_earned_text", {
                count: challengeCount,
                year,
              } )}
              greenText={challengeCount}
            />
            <View style={viewStyles.divider} />
            <SeekYearInReviewChallengeBadges
              challengeBadges={challengeBadges}
            />
          </>
        ) : (
          <View style={viewStyles.divider} />
        )}
        <StyledText style={[baseTextStyles.body, textStyles.center]}>
          {i18n.t( "seek_year_in_review.thank_you" )}
        </StyledText>
        <View style={viewStyles.smallDivider} />
        <StyledText style={[baseTextStyles.body, textStyles.center]}>
          {i18n.t( "seek_year_in_review.consider_donation" )}
        </StyledText>
        <View style={viewStyles.divider} />
        <GreenButton text="settings.donate" handlePress={navToDonation} />
      </View>
    </ScrollWithHeader>
  );
};

export default SeekYearInReviewScreen;
