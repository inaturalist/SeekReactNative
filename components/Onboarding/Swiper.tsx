import React, { useCallback, useRef, useState } from "react";
import type { ListRenderItemInfo, ViewToken } from "react-native";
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

const viewabilityConfig = {
  waitForInteraction: true,
  viewAreaCoveragePercentThreshold: 95,
};

const Swiper = ( { children }: { children: React.ReactNode[] } ) => {
  const flatList = useRef( null );
  const [scrollIndex, setScrollIndex] = useState( 0 );

  const onViewableItemsChanged = useCallback( ( { changed }: { changed: ViewToken[] } ) => {
    const { index } = changed[0];
    if ( typeof index === "number" ) {
      setScrollIndex( index );
    }
  }, [] );

  const renderPage = useCallback( ( { item, index }: ListRenderItemInfo<React.ReactNode> ) => (
    <View key={`page-${index.toString()}`} style={viewStyles.contentContainer}>
      {item}
    </View>
  ), [] );

  const renderScrollView = ( pages: React.ReactNode[] ) => (
    <FlatList
      ref={flatList}
      bounces={false}
      viewabilityConfig={viewabilityConfig}
      onViewableItemsChanged={onViewableItemsChanged}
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
