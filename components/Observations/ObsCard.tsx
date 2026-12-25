import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef } from "react";
import { Image, Pressable, ScrollView } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import icons from "../../assets/icons";
import i18n from "../../i18n";
import type { ObservationPOJO, TaxonPOJO } from "../../localCollection/types";
import styles from "../../styles/observations/obsCard";
import { loadedOr } from "../../utility/asyncResult";
import { useUserPhoto } from "../../utility/customHooks/useUserPhoto";
import { setRoute, StoredRoutes } from "../../utility/deviceSettings";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useSpeciesDetail } from "../Providers/SpeciesDetailProvider";
import SpeciesCard from "../UIComponents/SpeciesCard";

interface Props {
  readonly item: ObservationPOJO;
  readonly openModal: ( photo: { uri: string } | null, taxon: TaxonPOJO ) => void;
  readonly updateItemScrolledId: ( id: number | null ) => void;
  readonly itemScrolledId: number | null;
  readonly toAnimate: boolean;
  readonly hasAnimated: boolean;
  readonly setHasAnimated: ( hasAnimated: boolean ) => void;
}

const ObservationCard = ( {
  item,
  openModal,
  updateItemScrolledId,
  itemScrolledId,
  toAnimate,
  hasAnimated,
  setHasAnimated,
}: Props ) => {
  const { setId } = useSpeciesDetail( );
  const scrollView = useRef<ScrollView>( null );
  const { navigate } = useNavigation<DrawerStackScreenProps<"Observations">["navigation"]>( );
  const translateX = useSharedValue( 0 );
  const animatedStyle = useAnimatedStyle( ( ) => ( {
    transform: [{ translateX: translateX.value } ],
  } ) );

  const { taxon } = item;
  const id = taxon?.id;

  const photo = loadedOr( useUserPhoto( item ), null );

  useEffect( ( ) => {
    const scrollLeft = ( ) => {
      if ( scrollView.current ) {
        scrollView.current.scrollTo( {
          x: 0, y: 0,
        } );
      }
    };

    if ( itemScrolledId && itemScrolledId !== id ) {
      updateItemScrolledId( null );
      scrollLeft();
    }
  }, [updateItemScrolledId, id, itemScrolledId] );

  const animate = useCallback( ( ) => {
    translateX.set(
      withSequence(
        withTiming( -( 73 + 24 ), { duration: 200 } ),
        withDelay( 2000, withTiming( 0, { duration: 200 } ) ),
      ),
    );
  }, [translateX] );

  useEffect( ( ) => {
    if ( toAnimate && !hasAnimated ) {
      animate( );
      setHasAnimated( true );
    }
  }, [toAnimate, animate, hasAnimated, setHasAnimated] );

  // the list only holds observations grouped by their taxon's iconic taxon
  if ( !taxon ) {
    return null;
  }

  const handleDeletePress = ( ) => openModal( photo, taxon );

  const handleSpeciesCardPress = ( ) => {
    setId( taxon.id );
    setRoute( StoredRoutes.Observations );
    navigate( "Species" );
  };

  const handleHorizontalScroll = ( ) => updateItemScrolledId( taxon.id );

  return (
    <ScrollView
      testID="observation-card"
      ref={scrollView}
      contentContainerStyle={styles.card}
      horizontal
      onScrollBeginDrag={handleHorizontalScroll}
      showsHorizontalScrollIndicator={false}
    >
      <Animated.View style={[styles.row, animatedStyle]}>
        <SpeciesCard
          taxon={taxon}
          handlePress={handleSpeciesCardPress}
          photo={photo ?? undefined}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t( "accessibility.delete_species" )}
          onPress={handleDeletePress}
          style={styles.deleteButton}
        >
          <Image source={icons.delete} />
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
};

export default ObservationCard;
