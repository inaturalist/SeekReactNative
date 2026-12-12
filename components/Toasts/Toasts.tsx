import React, { useCallback, useEffect, useRef } from "react";
import {
  Dimensions,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import type { BadgePOJO } from "../../models/BadgeRealm";
import type { ChallengePOJO } from "../../models/ChallengeRealm";
import { viewStyles } from "../../styles/toasts/badgeToast";
import BadgeToast from "./BadgeToast";
import ChallengeToast from "./ChallengeToast";

const { height } = Dimensions.get( "window" );

interface Props {
  badge?: BadgePOJO | null;
  challenge?: ChallengePOJO | null;
}

const ENTRANCE_SPEED = 700;
const EXIT_SPEED = 1000;
const DISPLAY_TIME = 3000;

const Toasts = ( {
  badge,
  challenge,
}: Props ) => {
  const animatedBadge = useSharedValue( -120 );
  const animatedBadgeStyle = useAnimatedStyle( () => ( {
    transform: [{ translateY: animatedBadge.value }],
  } ) );
  const animatedChallenge = useSharedValue( -120 );
  const animatedChallengeStyle = useAnimatedStyle( () => ( {
    transform: [{ translateY: animatedChallenge.value }],
  } ) );

  // only guard against showing a toast twice, never rendered
  const badgesShown = useRef( new Set<string>() );
  const challengesShown = useRef( new Set<string>() );

  const showChallengeToast = useCallback( () => {
    if ( !challenge ) {
      return;
    }
    const challengeIdentifier =
      ( challenge.startedDate?.toString() ?? "" ) + challenge.percentComplete.toString();
    if ( challengesShown.current.has( challengeIdentifier ) ) {
      return;
    }

    animatedChallenge.set(
      withSequence(
        withTiming( 0, { duration: ENTRANCE_SPEED } ),
        withDelay(
          DISPLAY_TIME,
          withTiming( height > 570 ? -170 : -120, { duration: EXIT_SPEED } ),
        ),
      ),
    );

    challengesShown.current.add( challengeIdentifier );
  }, [challenge, animatedChallenge] );

  const showBadgeToast = useCallback( () => {
    if ( !badge ) {
      return;
    }
    if ( badgesShown.current.has( badge.earnedDate?.toString() ?? "" ) ) {
      return;
    }

    animatedBadge.set(
      withSequence(
        withTiming( 0, { duration: ENTRANCE_SPEED } ),
        withDelay(
          DISPLAY_TIME,
          withTiming(
            height > 570 ? -170 : -120,
            { duration: EXIT_SPEED },
          ),
        ),
      ),
    );
    badgesShown.current.add( badge?.earnedDate?.toString() ?? "" );
    if ( challenge ) {
      setTimeout( () => {
        showChallengeToast();
      }, ENTRANCE_SPEED + EXIT_SPEED + DISPLAY_TIME + 200 );
    }
  }, [badge, challenge, animatedBadge, showChallengeToast] );

  // First, if we have a badge to show, we show it.
  useEffect( ( ) => {
    if ( badge ) {
      showBadgeToast();
      return;
    }
  }, [badge, showBadgeToast] );

  useEffect( ( ) => {
    if ( !badge && challenge ) {
      showChallengeToast();
    }
  }, [badge, challenge, showChallengeToast] );

  return (
    <View style={viewStyles.topContainer}>
      {badge && (
        <Animated.View style={[viewStyles.animatedStyle, animatedBadgeStyle]}>
          <BadgeToast badge={badge} />
        </Animated.View>
      )}
      {challenge && (
        <Animated.View
          style={[viewStyles.animatedStyle, animatedChallengeStyle]}
        >
          <ChallengeToast challenge={challenge} />
        </Animated.View>
      )}
    </View>
  );
}

export default Toasts;
