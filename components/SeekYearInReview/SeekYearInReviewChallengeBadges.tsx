import React, { useCallback, useMemo, useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";

import badgeImages from "../../assets/badges";
import type { ChallengePOJO } from "../../localCollection/types";
import { imageStyles, viewStyles } from "../../styles/badges/achievements";
import { createBadgeSetList } from "../../utility/badgeHelpers";
import BadgeContainer from "../Achievements/BadgeContainer";
import ChallengeModal from "../Modals/ChallengeEarnedModal";
import Modal from "../UIComponents/Modals/Modal";
import type { YearChallengeBadge } from "./hooks/seekYearInReviewHooks";

const isCompleted = ( badge: YearChallengeBadge | null ): badge is ChallengePOJO => (
  badge !== null && "percentComplete" in badge && badge.percentComplete === 100
);

interface Props {
  challengeBadges: YearChallengeBadge[];
}

const SeekYearInReviewChallengeBadges = ( { challengeBadges }: Props ) => {
  const [showModal, setModal] = useState( false );
  const [selectedChallenge, setChallenge] = useState<YearChallengeBadge | null>( null );

  const sets = createBadgeSetList( challengeBadges );

  const openModal = useCallback( () => setModal( true ), [] );
  const closeModal = useCallback( () => setModal( false ), [] );

  const renderChallengesGrid = useMemo( ( ) => sets.map( ( set, index ) => {
    const setOfFive = challengeBadges.slice( sets[index], sets[index + 1] );

    const renderChallengeBadge = ( item: YearChallengeBadge ) => {
      const openChallengeBadgeModal = () => {
        openModal();
        setChallenge( item );
      };
      const earnedIcon = isCompleted( item ) ? item.earnedIconName ?? "" : null;
      const Container = earnedIcon !== null ? TouchableOpacity : View;
      return (
        <Container onPress={openChallengeBadgeModal} key={item.name}>
          <Image
            source={earnedIcon !== null ? badgeImages[earnedIcon] : badgeImages.badge_empty}
            style={imageStyles.badgeIcon}
          />
        </Container>
      );
    };

    return (
      <View key={`challenge-grid-${sets[index]}`}>
        <BadgeContainer
          data={setOfFive}
          renderItem={renderChallengeBadge}
        />
      </View>
    );
  } ), [challengeBadges, sets, openModal] );

  const completedChallenge = isCompleted( selectedChallenge ) ? selectedChallenge : null;

  return (
    <>
      {selectedChallenge && (
        <Modal
          showModal={completedChallenge ? showModal : false}
          closeModal={closeModal}
          modal={
            completedChallenge ? (
              <ChallengeModal
                challenge={completedChallenge}
                closeModal={closeModal}
              />
            ) : null
          }
        />
      )}
      {challengeBadges.length > 0 && renderChallengesGrid}
      <View style={viewStyles.marginLarge} />
    </>
  );
};

export default SeekYearInReviewChallengeBadges;
