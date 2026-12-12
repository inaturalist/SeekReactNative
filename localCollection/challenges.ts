import Realm from "realm";

import realmConfig from "../models";
import type { ChallengePOJO } from "../models/ChallengeRealm";
import ChallengeRealm, { challengeToPOJO } from "../models/ChallengeRealm";
import type { ObservationPOJO } from "../models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "../models/ObservationRealm";
import { yearRange } from "./observations";

// oldest first
const challenges = async ( ): Promise<ChallengePOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( ChallengeRealm ).sorted( "availableDate" ).map( challengeToPOJO );
};

// calls onChange with every challenge, newest first, now and after each change; returns the unsubscribe
const watchChallenges = ( onChange: ( challenges: ChallengePOJO[] ) => void ): ( ) => void => {
  let results: Realm.Results<ChallengeRealm> | null = null;
  let unsubscribed = false;
  const listener: Realm.CollectionChangeCallback<ChallengeRealm, [number, ChallengeRealm]> = ( newData ) => (
    onChange( newData.map( challengeToPOJO ) )
  );

  Realm.open( realmConfig ).then( ( realm ) => {
    if ( unsubscribed ) { return; }
    results = realm.objects( ChallengeRealm ).sorted( "availableDate", true );
    results.addListener( listener );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to watch challenges: ", err );
  } );

  return ( ) => {
    unsubscribed = true;
    results?.removeListener( listener );
  };
};

const challenge = async ( index: number ): Promise<ChallengePOJO | null> => {
  const realm = await Realm.open( realmConfig );
  const found = realm.objects( ChallengeRealm ).filtered( "index == $0", index )[0];
  return found ? challengeToPOJO( found ) : null;
};

// the newest challenge not yet completed, started or not
const latestIncompleteChallenge = async ( ): Promise<ChallengePOJO | null> => {
  const realm = await Realm.open( realmConfig );
  const latest = realm.objects( ChallengeRealm )
    .filtered( "percentComplete != 100" )
    .sorted( "availableDate", true )[0];
  return latest ? challengeToPOJO( latest ) : null;
};

// observations since the challenge started, oldest first; none for a challenge not started
const observationsSinceStart = async ( { startedDate }: { startedDate: Date | null } ): Promise<ObservationPOJO[]> => {
  if ( !startedDate ) { return []; }
  const realm = await Realm.open( realmConfig );
  return realm.objects( ObservationRealm )
    .filtered( "date >= $0", startedDate )
    .sorted( "date" )
    .map( observationToPOJO );
};

// oldest first
const challengesCompletedInYear = async ( year: number ): Promise<ChallengePOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( ChallengeRealm )
    .filtered( "completedDate >= $0 && completedDate < $1", ...yearRange( year ) )
    .sorted( "availableDate" )
    .map( challengeToPOJO );
};

// resolves once the challenge is started with no progress
const startChallenge = async ( index: number ): Promise<void> => {
  try {
    const realm = await Realm.open( realmConfig );
    realm.write( ( ) => {
      realm.objects( ChallengeRealm ).filtered( "index == $0", index ).forEach( ( started ) => {
        started.startedDate = new Date();
        started.numbersObserved.splice( 0, started.numbersObserved.length, 0, 0, 0, 0, 0 );
      } );
    } );
  } catch ( err ) {
    console.log( "[DEBUG] Failed to start challenge: ", err );
  }
};

export {
  challenge,
  challenges,
  challengesCompletedInYear,
  latestIncompleteChallenge,
  observationsSinceStart,
  startChallenge,
  watchChallenges,
};
