import React, { useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";

import badgeImages from "../../assets/badges";
import i18n from "../../i18n";
import { imageStyles, viewStyles } from "../../styles/badges/achievements";
import { loadedOr } from "../../utility/asyncResult";
import { createBadgeSetList } from "../../utility/badgeHelpers";
import ChallengeModal from "../Modals/ChallengeEarnedModal";
import ChallengeUnearnedModal from "../Modals/ChallengeUnearnedModal";
import BadgeContainer from "../UIComponents/BadgeContainer";
import Modal from "../UIComponents/Modals/Modal";
import type { ChallengeBadge } from "./hooks/achievementHooks";
import { useFetchChallenges } from "./hooks/achievementHooks";

const ChallengeBadges = ( ) => {
  const challengeBadges = loadedOr( useFetchChallenges( ), [] );
  const [showModal, setModal] = useState( false );
  const [selectedChallenge, setChallenge] = useState<ChallengeBadge | null>( null );

  const sets = createBadgeSetList( challengeBadges );

  const openModal = ( ) => setModal( true );
  const closeModal = ( ) => setModal( false );

  const renderChallengesGrid = ( ) => sets.map( ( set, index ) => {
    const setOfFive = challengeBadges.slice( sets[index], sets[index + 1] );

    const renderChallengeBadge = ( item: ChallengeBadge ) => {
      const openChallengeBadgeModal = ( ) => {
        openModal();
        setChallenge( item );
      };

      return (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={item.name ? i18n.t( item.name ) : undefined}
          onPress={openChallengeBadgeModal}
        >
          <Image
            source={"percentComplete" in item && item.percentComplete === 100
              ? badgeImages[item.earnedIconName ?? ""]
              : badgeImages.badge_empty}
            style={imageStyles.badgeIcon}
          />
        </TouchableOpacity>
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
  } );

  return (
    <>
      {selectedChallenge && (
        <Modal
          showModal={showModal}
          closeModal={closeModal}
          modal={"percentComplete" in selectedChallenge && selectedChallenge.percentComplete === 100 ? (
            <ChallengeModal
              challenge={selectedChallenge}
              closeModal={closeModal}
            />
          ) : (
            <ChallengeUnearnedModal
              challenge={selectedChallenge}
              closeModal={closeModal}
            />
          )}
        />
      )}
      {challengeBadges.length > 0 && renderChallengesGrid( )}
      <View style={viewStyles.marginLarge} />
    </>
  );
};

export default ChallengeBadges;
