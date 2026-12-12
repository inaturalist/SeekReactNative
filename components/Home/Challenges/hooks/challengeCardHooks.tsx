import { useEffect, useState } from "react";

import { latestIncompleteChallenge } from "../../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../../models/ChallengeRealm";

const useLatestChallenge = ( ) => {
  const [challenge, setChallenge] = useState<ChallengePOJO | null>( null );

  useEffect( ( ) => {
    latestIncompleteChallenge( ).then( ( latest ) => {
      if ( latest ) { setChallenge( latest ); }
    } ).catch( ( err ) => {
      console.log( "[DEBUG] Failed to open realm, error: ", err );
    } );
  }, [] );

  return challenge;
};

export default useLatestChallenge;
