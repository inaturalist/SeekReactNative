import React, { useCallback, useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import Modal from "react-native-modal";

import badgeImages from "../../assets/badges";
import i18n from "../../i18n";
import { iconicTaxonBadges as fetchIconicTaxonBadges } from "../../localCollection/badges";
import type { BadgePOJO } from "../../localCollection/types";
import { imageStyles, viewStyles } from "../../styles/badges/achievements";
import { createBadgeSetList } from "../../utility/badgeHelpers";
import BadgeModal from "../Modals/BadgeModal";
import BadgeContainer from "./BadgeContainer";

interface Props {
  speciesBadges: BadgePOJO[];
}

const SpeciesBadges = ( { speciesBadges }: Props ) => {
  const [showModal, setModal] = useState( false );
  const [iconicSpeciesCount, setIconicSpeciesCount] = useState( 0 );
  const [iconicTaxonBadges, setIconicTaxonBadges] = useState<BadgePOJO[]>( [] );

  const sets = createBadgeSetList( speciesBadges );

  const openModal = useCallback( () => setModal( true ), [] );
  const closeModal = useCallback( () => setModal( false ), [] );

  const fetchBadgesByIconicId = ( taxaId: number ) => {
    fetchIconicTaxonBadges( taxaId )
      .then( ( { badges, speciesCount } ) => {
        setIconicTaxonBadges( badges );
        setIconicSpeciesCount( speciesCount );
        openModal();
      } ).catch( () => {
        // console.log( "[DEBUG] Failed to open realm, error: ", err );
      } );
  };

  const renderSpeciesBadge = ( item: BadgePOJO ) => {
    let imageSrc = badgeImages.badge_empty;

    if ( item && item.earned && item.earnedIconName ) {
      imageSrc = badgeImages[item.earnedIconName];
    }
    return (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => fetchBadgesByIconicId( item.iconicTaxonId )}
      >
        <Image
          testID={item.earned ? "species-badge-earned" : "species-badge-empty"}
          accessible
          accessibilityLabel={i18n.t( item.infoText ?? "" )}
          source={imageSrc}
          style={imageStyles.badgeIcon}
        />
      </TouchableOpacity>
    );
  };

  const renderBadgeGrid = ( ) => sets.map( ( set, index ) => {
    const setOfFive = speciesBadges.slice( sets[index], sets[index + 1] );

    return (
      <View key={`badge-grid-${sets[index]}`}>
        <BadgeContainer
          data={setOfFive}
          renderItem={renderSpeciesBadge}
        />
      </View>
    );
  } );

  const renderBadgeModal = ( ) => (
    <Modal
      isVisible={showModal}
      onBackdropPress={closeModal}
      useNativeDriverForBackdrop
      useNativeDriver
      // the following two lines prevent flickering
      // while modal is closing
      backdropTransitionOutTiming={0}
      hideModalContentWhileAnimating
    >
      <BadgeModal
        badges={iconicTaxonBadges}
        iconicSpeciesCount={iconicSpeciesCount}
        closeModal={closeModal}
      />
    </Modal>
  );

  return (
    <>
      {iconicTaxonBadges.length > 0 && renderBadgeModal( )}
      {renderBadgeGrid( )}
      <View style={viewStyles.margin} />
    </>
  );
};

export default SpeciesBadges;
