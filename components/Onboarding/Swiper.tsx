import type { PropsWithChildren } from "react";
import React, { useCallback, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import LinearGradient from "react-native-linear-gradient";

import { viewStyles } from "../../styles/onboarding";
import Button from "./Button";
import Dots from "./Dots";

const gradientColors: Record<number, string[]> = {
  "0": ["#50c49c", "#1b6537"],
  "1": ["#43b7a8", "#1d5d49"],
  "2": ["#3ab6bb", "#184b56"],
};

const Swiper = ( { children }: PropsWithChildren ) => {
  const flatList = useRef( null );
  const viewConfigRef = useRef( {
    waitForInteraction: true,
    viewAreaCoveragePercentThreshold: 95,
  } );
  const [scrollIndex, setScrollIndex] = useState( 0 );

  const onViewRef = useRef( ( { changed } ) => {
    const { index } = changed[0];
    if ( typeof index === "number" ) {
      setScrollIndex( index );
    }
  } );

  const renderPage = useCallback( ( { item, index } ) => (
    <View key={`page-${index.toString()}`} style={viewStyles.contentContainer}>
      {item}
    </View>
  ), [] );

  const renderScrollView = ( pages ) => (
    <FlatList
      ref={flatList}
      bounces={false}
      viewabilityConfig={viewConfigRef.current}
      onViewableItemsChanged={onViewRef.current}
      data={pages}
      renderItem={renderPage}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
    />
  );

  return (
    <LinearGradient
      colors={[gradientColors[scrollIndex][0], gradientColors[scrollIndex][1]]}
      style={viewStyles.container}
    >
      {renderScrollView( children )}
      <Dots index={scrollIndex} />
      <Button index={scrollIndex} />
    </LinearGradient>
  );
};

export default Swiper;
