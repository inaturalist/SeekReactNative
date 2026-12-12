import { useIsFocused } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";

import { challenge as fetchChallengeByIndex } from "../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../models/ChallengeRealm";
import { useChallenge } from "../../Providers/ChallengeProvider";
import ScrollNoHeader from "../../UIComponents/Screens/ScrollNoHeader";
import ChallengeDetailsContainer from "./ChallengeDetailsContainer";
import ChallengeDetailsHeader from "./ChallengeDetailsHeader";

const ChallengeDetailsScreen = ( ) => {
  const { challengeIndex } = useChallenge( );
  const isFocused = useIsFocused( );
  const [challenge, setChallenge] = useState<ChallengePOJO | null>( null );

  const fetchChallenge = ( index: number | null ) => {
    // no challenge chosen shows nothing
    ( index === null ? Promise.resolve( null ) : fetchChallengeByIndex( index ) )
      .then( setChallenge )
      .catch( ( err ) => {
        console.log( "[DEBUG] Failed to open realm, error: ", err );
      } );
  };

  const setupScreen = useCallback( ( ) => fetchChallenge( challengeIndex ), [challengeIndex] );

  // reset while rendering, necessary for race condition on iOS
  if ( !isFocused && challenge !== null ) {
    setChallenge( null );
  }

  useEffect( ( ) => {
    if ( isFocused ) { // need this for screens where challenge index must change
      setupScreen( );
    }
  }, [setupScreen, isFocused] );

  if ( !challenge ) {
    return null;
  }

  return (
    <ScrollNoHeader>
      <ChallengeDetailsHeader challenge={challenge} showMission={fetchChallenge} />
      <ChallengeDetailsContainer challenge={challenge} />
    </ScrollNoHeader>
  );
};

export default ChallengeDetailsScreen;
