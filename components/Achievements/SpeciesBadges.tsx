import React, { useCallback, useState } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import Modal from "react-native-modal";
import Realm from "realm";

import badgeImages from "../../assets/badges";
import i18n from "../../i18n";
import realmConfig from "../../models";
import type { BadgePOJO } from "../../models/BadgeRealm";
import BadgeRealm, { badgeToPOJO } from "../../models/BadgeRealm";
import { imageStyles, viewStyles } from "../../styles/badges/achievements";
import { createBadgeSetList } from "../../utility/badgeHelpers";
import BadgeModal from "../Modals/BadgeModal";
import BadgeContainer from "./BadgeContainer";

interface SpeciesBadge {
  name: string;
  earned: boolean;
  earnedIconName: string;
  intlName: string;
  iconicTaxonName: string;
  count: number;
  infoText: string;
  iconicTaxonId: number;
}

interface Props {
  speciesBadges: SpeciesBadge[];
}

const SpeciesBadges = ( { speciesBadges }: Props ) => {
  const [showModal, setModal] = useState( false );
  const [iconicSpeciesCount, setIconicSpeciesCount] = useState( 0 );
  const [iconicTaxonBadges, setIconicTaxonBadges] = useState<BadgePOJO[]>( [] );

  const sets = createBadgeSetList( speciesBadges );

  const openModal = useCallback( () => setModal( true ), [] );
  const closeModal = useCallback( () => setModal( false ), [] );

  const fetchBadgesByIconicId = ( taxaId: number ) => {
    Realm.open( realmConfig )
      .then( ( realm ) => {
        const badges = realm.objects( BadgeRealm ).filtered( `iconicTaxonId == ${taxaId}` ).sorted( "index" );
        const collectedTaxa = realm.objects( "TaxonRealm" );
        const collection = collectedTaxa.filtered( `iconicTaxonId == ${taxaId}` ).length;

        setIconicTaxonBadges( badges.map( badgeToPOJO ) );
        setIconicSpeciesCount( collection );
        openModal();
      } ).catch( () => {
        // console.log( "[DEBUG] Failed to open realm, error: ", err );
      } );
  };

  const renderSpeciesBadge = ( item: SpeciesBadge ) => {
    let imageSrc = badgeImages.badge_empty;

    if ( item && item.earned && item.earnedIconName ) {
      imageSrc = badgeImages[item.earnedIconName];
    }
    return (
      <TouchableOpacity
        onPress={() => fetchBadgesByIconicId( item.iconicTaxonId )}
      >
        <Image
          accessible
          accessibilityLabel={i18n.t( item.infoText )}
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
