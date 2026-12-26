import { FlashList } from "@shopify/flash-list";
import React, { useCallback } from "react";
import { View } from "react-native";

import styles from "../../../styles/challenges/challenges";
import { loadedOr } from "../../../utility/asyncResult";
import NoChallenges from "../../Home/Challenges/NoChallenges";
import GreenText from "../../UIComponents/GreenText";
import ViewWithHeader from "../../UIComponents/Screens/ViewWithHeader";
import type { ChallengeListItem } from "../hooks/challengeHooks";
import { useFetchChallenges } from "../hooks/challengeHooks";
import ChallengeProgressCard from "./ChallengeProgressCard";
import EmptyChallengesCard from "./EmptyChallengesCard";

const ChallengeScreen = ( ) => {
  const list = loadedOr( useFetchChallenges( ), [] );

  // every item stringifies to "[object Object]", so the index alone keeps keys unique
  const extractKey = ( item: ChallengeListItem, index: number ) => `${String( item )}${index}`;

  const renderItem = useCallback( ( { item }: { item: ChallengeListItem } ) => {
    if ( !( "type" in item ) ) {
      return <ChallengeProgressCard challenge={item} />;
    }
    if ( item.type === "header" ) {
      // Render header
      return (
        <View style={styles.header}>
          <GreenText text={item.header} />
        </View>
      );
    }
    if ( item.type === "empty" ) {
      // Render empty card
      return <EmptyChallengesCard type={item.empty} />;
    }
    // Render no challenges text
    return (
      <View style={styles.noChallenges}>
        <NoChallenges />
      </View>
    );
  }, [] );

  return (
    <ViewWithHeader testID="challenge-screen-container" header="challenges.header">
      <FlashList
        testID="challenge-list"
        scrollEventThrottle={1}
        contentContainerStyle={styles.challengeList}
        data={list}
        keyExtractor={extractKey}
        renderItem={renderItem}
        getItemType={( item ) => {
          if ( "type" in item ) {
            return item.type;
          }
          return "challenge";
        }}
        removeClippedSubviews
      />
    </ViewWithHeader>
  );
};

export default ChallengeScreen;
