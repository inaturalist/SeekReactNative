import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ViewToken } from "react-native";
import {
  FlatList,
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";

import badgeImages from "../../assets/badges";
import icons from "../../assets/icons";
import i18n from "../../i18n";
import { imageStyles, textStyles, viewStyles } from "../../styles/modals/badgeModal";
import { baseTextStyles } from "../../styles/textStyles";
import BannerHeader from "../UIComponents/BannerHeader";
import GreenText from "../UIComponents/GreenText";
import LargeProgressCircle from "../UIComponents/LargeProgressCircle";
import WhiteModal from "../UIComponents/Modals/WhiteModal";
import StyledText from "../UIComponents/StyledText";

interface Badge {
  earned: boolean;
  earnedIconName: string | null;
  intlName: string;
  iconicTaxonName: string | null;
  count: number;
  infoText: string | null;
}
interface Props {
  badges: Badge[];
  iconicSpeciesCount: number;
  closeModal: () => void;
}

// iconic taxon badges always set earnedIconName; a null name gets no image, as indexing with null did
const earnedImage = ( name: string | null ) => ( name ? badgeImages[name] : undefined );

const viewabilityConfig = {
  waitForInteraction: true,
  viewAreaCoveragePercentThreshold: 95,
};

const BadgeModal = ( { badges, iconicSpeciesCount, closeModal }: Props ) => {
  const flatList = useRef<FlatList>( null );
  const [scrollIndex, setScrollIndex] = useState( 0 );

  const scroll = ( index: number ) => {
    setScrollIndex( index );
    if ( flatList && flatList.current !== null ) {
      flatList.current.scrollToIndex( { index, animated: true } );
    }
  };
  
  useEffect( () => {
    const earnedBadges = badges.filter( ( badge ) => badge.earned );
    // Assuming the badges are sorted by count
    const highestCount = earnedBadges[earnedBadges.length - 1]?.count;
    const index = earnedBadges.findIndex(
      ( badge ) => badge.count === highestCount
    );
    // If no badges are earned, we don't want to scroll
    if ( index === -1 ) {
      return;
    }
    // The scroll did not fire immediately, so we need to have a short timeout
    setTimeout( () => {
      scroll( index );
    }, 100 );
  }, [badges] );

  const length = badges.length - 1;
  const nextIndex = scrollIndex < length ? scrollIndex + 1 : length;
  const prevIndex = scrollIndex > 0 ? scrollIndex - 1 : 0;

  const scrollRight = ( ) => scroll( nextIndex );
  const scrollLeft = ( ) => scroll( prevIndex );

  const onViewableItemsChanged = useCallback( ( { changed }: { changed: ViewToken[] } ) => {
    const { index } = changed[0];
    if ( index === null || index === undefined ) {
      return;
    }
    setScrollIndex( index );
  }, [] );

  const renderLeftArrow = ( ) => (
    <TouchableOpacity
      accessibilityLabel={i18n.t( "accessibility.scroll_left" )}
      accessible
      onPress={scrollLeft}
      style={viewStyles.leftArrow}
    >
      <Image source={icons.badgeSwipeRight} />
    </TouchableOpacity>
  );

  const renderRightArrow = ( ) => (
    <TouchableOpacity
      accessibilityLabel={i18n.t( "accessibility.scroll_right" )}
      accessible
      onPress={scrollRight}
      style={viewStyles.arrow}
    >
      <Image source={icons.badgeSwipeRight} />
    </TouchableOpacity>
  );

  const renderBulletsAndSmallImages = ( ) => [0, 1, 2].map( ( item, index ) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={i18n.t( badges[item].intlName )}
      key={item}
      onPress={() => scroll( index )}
    >
      <Image
        source={badges[item].earned
          ? earnedImage( badges[item].earnedIconName )
          : badgeImages.badge_empty}
        style={imageStyles.smallImage}
      />
      <StyledText style={[textStyles.bullets, index !== scrollIndex && textStyles.transparent]}>
        &#8226;
      </StyledText>
    </TouchableOpacity>
  ) );

  const renderBadge = ( { item }: { item: Badge } ) => (
    <View
      key={`badge${item.earnedIconName}`}
      style={viewStyles.carousel}
    >
      {item.earned ? (
        <Image source={earnedImage( item.earnedIconName )} style={imageStyles.badgeIcon} />
      ) : (
        <ImageBackground
          imageStyle={imageStyles.imageStyle}
          source={badgeImages.badge_empty}
          style={imageStyles.badgeIcon}
        >
          <LargeProgressCircle badge={item} iconicSpeciesCount={iconicSpeciesCount} />
        </ImageBackground>
      )}
      <GreenText
        text={item.earned
          ? item.intlName
          : "badges.to_earn"}
        allowFontScaling={false}
      />
      <View style={viewStyles.margin} />
      <StyledText allowFontScaling={false} style={[baseTextStyles.body, textStyles.nameText]}>
        {i18n.t( "badges.observe_species" )}
        {" "}
        {i18n.t( item.infoText ?? "" )}
      </StyledText>
    </View>
  );

  const extractKey = useCallback( ( item: Badge, index: number ) => `${item}${index}`, [] );

  return (
    <WhiteModal closeModal={closeModal}>
      <BannerHeader
        modal
        text={i18n.t( badges[0].iconicTaxonName ?? "" ).toLocaleUpperCase()}
      />
      <FlatList
        ref={flatList}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        data={badges}
        keyExtractor={extractKey}
        horizontal
        pagingEnabled
        renderItem={renderBadge}
        showsHorizontalScrollIndicator={false}
      />
      {scrollIndex > 0 && renderLeftArrow( )}
      {scrollIndex < 2 && renderRightArrow( )}
      <View style={viewStyles.marginLarge} />
      <View style={viewStyles.row}>
        {renderBulletsAndSmallImages( )}
      </View>
      <View style={viewStyles.marginBottom} />
    </WhiteModal>
  );
};

export default BadgeModal;
