import { useIsFocused } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../../models";
import type { ChallengePOJO } from "../../../models/ChallengeRealm";
import ChallengeRealm, { challengeToPOJO } from "../../../models/ChallengeRealm";
import { useChallenge } from "../../Providers/ChallengeProvider";
import ScrollNoHeader from "../../UIComponents/Screens/ScrollNoHeader";
import ChallengeDetailsContainer from "./ChallengeDetailsContainer";
import ChallengeDetailsHeader from "./ChallengeDetailsHeader";

const ChallengeDetailsScreen = ( ) => {
  const { challengeIndex } = useChallenge( );
  const isFocused = useIsFocused( );
  const [challenge, setChallenge] = useState<ChallengePOJO | null>( null );

  const fetchChallenge = ( index: number | null ) => {
    Realm.open( realmConfig )
      .then( ( realm ) => {
        const fetched = realm.objects( ChallengeRealm ).filtered( `index == ${String( index )}` )[0];
        setChallenge( fetched ? challengeToPOJO( fetched ) : null );
      } ).catch( ( err ) => {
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
