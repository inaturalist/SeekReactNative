import Realm from "realm";

import { calculatePercent, calculateTaxaSeenPerMission, setChallengeDetails } from "../utility/challengeHelpers";
import { checkIfChallengeAvailable, isDateInFuture, isWithinCurrentMonth, yearRange } from "../utility/dateHelpers";
import { getChallengeProgress, getChallengesCompleted, setChallengeProgress, setChallengesCompleted } from "../utility/deviceSettings";
import challengesDict from "../utility/dictionaries/challengesDict";
import missionsDict from "../utility/dictionaries/missionsDict";
import { invariant } from "../utility/invariant";
import type { TaxonId } from "../utility/taxonId";
import realmConfig from "./models";
import type { ChallengePOJO } from "./models/ChallengeRealm";
import ChallengeRealm, { challengeToPOJO } from "./models/ChallengeRealm";
import type { ObservationPOJO } from "./models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "./models/ObservationRealm";
import TaxonRealm, { taxonToPOJO } from "./models/TaxonRealm";
import { createNotification, isDuplicateNotification } from "./notifications";

// oldest first
const challenges = async ( ): Promise<ChallengePOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( ChallengeRealm ).sorted( "availableDate" ).map( challengeToPOJO );
};

// calls onChange with every challenge, newest first, now and after each change; returns the unsubscribe
const watchChallenges = (
  onChange: ( challenges: ChallengePOJO[] ) => void,
  onFail: ( ) => void,
): ( ) => void => {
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
    if ( !unsubscribed ) { onFail( ); }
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
    const found = realm.objects( ChallengeRealm ).filtered( "index == $0", index );
    invariant( found.length > 0, `challenge ${index} is in the collection` );
    realm.write( ( ) => {
      found.forEach( ( started ) => {
        started.startedDate = new Date();
        started.numbersObserved.splice( 0, started.numbersObserved.length, ...Object.keys( missionsDict[started.index] ).map( ( ) => 0 ) );
      } );
    } );
  } catch ( err ) {
    console.log( "[DEBUG] Failed to start challenge: ", err );
  }
};

const fetchIncompleteChallenges = ( realm: Realm ): Realm.Results<ChallengeRealm> => (
  realm.objects( ChallengeRealm ).filtered( "percentComplete != 100 AND startedDate != null" )
);

const fetchObservationsAfterChallengeStarted = ( realm: Realm, { startedDate }: { startedDate: Date | null } ): ObservationRealm[] => {
  const seenTaxa: ObservationRealm[] = [];
  const allObservations = realm.objects( ObservationRealm ).sorted( "date" );

  if ( startedDate ) {
    allObservations.forEach( ( observation ) => {
      if ( observation.date && observation.date >= startedDate ) {
        seenTaxa.push( observation );
      }
    } );
  }
  return seenTaxa;
};

const checkForChallengeInProgress = ( percentComplete: number, prevPercent: number, started: ChallengeRealm ): void => {
  if ( percentComplete >= 75 && prevPercent < 75 ) {
    createNotification( "challengeProgress", started.index );
  }
};

const checkForChallengeComplete = ( percentComplete: number, started: ChallengeRealm ): void => {
  if ( percentComplete === 100 ) {
    started.completedDate = new Date();
    createNotification( "challengeCompleted", started.index );
  }
};

const updateChallengePercentages = ( started: ChallengeRealm ): void => {
  const prevPercent = started.percentComplete;
  const totalSeen = started.numbersObserved.reduce( ( acc, val ) => acc + val, 0 );
  const percent = calculatePercent( totalSeen, started.totalSpecies );
  const newPercent = invariant( percent >= 0 && percent <= 100, `challenge ${started.index} is ${percent}% complete` ) ? percent : prevPercent;

  // need to round this or Realm will decide how to round to integer
  started.percentComplete = newPercent;

  if ( prevPercent < newPercent ) {
    // runs inside a synchronous Realm write, so it cannot be awaited
    void setChallengeProgress( started.index );
  }

  checkForChallengeComplete( newPercent, started );
  checkForChallengeInProgress( newPercent, prevPercent, started );
};

const updateNumberObservedPerMission = ( started: ChallengeRealm, count: number, number: number ): void => {
  started.numbersObserved.push( Math.min( count, number ) );
};

// recounts every started, incomplete challenge from the observations since it started
const recalculateChallenges = (): Promise<void> => {
  return Realm.open( realmConfig ).then( ( realm ) => {
    fetchIncompleteChallenges( realm ).forEach( ( started ) => {
      realm.write( () => {
        const seenTaxa = fetchObservationsAfterChallengeStarted( realm, started );

        // deleting numbers observed each time to update with fresh results
        realm.delete( started.numbersObserved );
        const challengeMonth = missionsDict[started.index];

        Object.keys( challengeMonth ).forEach( ( mission ) => {
          const { number, types } = challengeMonth[mission];
          updateNumberObservedPerMission( started, calculateTaxaSeenPerMission( types, seenTaxa ), number );
        } );
        updateChallengePercentages( started );
      } );
    } );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to recalculate challenges: ", err );
  } );
};

// true when it added a challenge not yet available, which only admins get
const setupChallenges = async ( isAdmin: boolean ): Promise<boolean> => {
  let upcomingAdded = false;
  try {
    const realm = await Realm.open( realmConfig );
    const dict = Object.keys( challengesDict );

    realm.write( ( ) => {
      dict.forEach( ( challengesType: string, i: number ) => {
        const available = challengesDict[challengesType];
        const isAvailable = checkIfChallengeAvailable( available.availableDate );
        const isCurrent = isWithinCurrentMonth( available.availableDate );

        // start showing the latest challenge in developer mode for testing
        if ( isAvailable || process.env.NODE_ENV === "development" || isAdmin ) {
          const { logo, secondLogo, sponsorName } = setChallengeDetails( available.availableDate );

          if ( isAdmin && isDateInFuture( available.availableDate ) ) {
            upcomingAdded = true;
          }

          realm.create( ChallengeRealm, {
            name: available.name,
            description: available.description,
            totalSpecies: available.totalSpecies,
            backgroundName: available.backgroundName,
            earnedIconName: available.earnedIconName,
            missions: available.missions,
            availableDate: available.availableDate,
            photographer: available.photographer || null,
            action: available.action,
            logo,
            secondLogo,
            sponsorName,
            badgeName: available.badgeName || "seek_challenges.badge",
            index: i,
          }, true );

          // need to check if challenge is available within this month,
          // otherwise new users will get notifications for all past challenges

          // also checking for existing notification with the same title and challenge index
          // so we can overwrite the march challenge without duplicating this notification
          if ( isCurrent && !isDuplicateNotification( realm, i ) ) {
            createNotification( "newChallenge", i );
          }
        }
      } );
    } );
  } catch ( e ) {
    console.log( "[DEBUG] Failed to setup challenges: ", e );
  }
  return upcomingAdded;
};

// stores the challenges completed before an observation is added, so checkForChallengesCompleted can tell what is new
const checkNumberOfChallengesCompleted = (): void => {
  Realm.open( realmConfig )
    .then( ( realm: Realm ) => {
      const completed = realm.objects( ChallengeRealm ).filtered( "startedDate != null AND percentComplete == 100" ).length;

      setChallengesCompleted( completed.toString() );
      void recalculateChallenges();
    } ).catch( ( e ) => {
      console.log( e, "error checking number of badges earned" );
    } );
};

const checkForChallengesCompleted = async ( ): Promise<{
  challengeInProgress: ChallengePOJO | null;
  challengeComplete: ChallengePOJO | null;
}> => {
  const prevChallengesCompleted = await getChallengesCompleted();
  const challengeProgressIndex = await getChallengeProgress();

  try {
    const realm = await Realm.open( realmConfig );
    const completed = realm.objects( ChallengeRealm )
      .filtered( "startedDate != null AND percentComplete == 100" )
      .sorted( "completedDate", true );

    const challengeInProgress = challengeProgressIndex !== null
      ? realm.objects( ChallengeRealm )
        .filtered( "index == $0 AND percentComplete != 100", challengeProgressIndex )[0]
      : undefined;
    const challengeComplete = completed.length > Number( prevChallengesCompleted ) ? completed[0] : undefined;

    return {
      challengeInProgress: challengeInProgress ? challengeToPOJO( challengeInProgress ) : null,
      challengeComplete: challengeComplete ? challengeToPOJO( challengeComplete ) : null,
    };
  } catch {
    return { challengeInProgress: null, challengeComplete: null };
  }
};

// every taxon id in the collection
const fetchAllObservedTaxaIds = async ( ): Promise<TaxonId[]> => {
  try {
    const realm = await Realm.open( realmConfig );
    return realm.objects( TaxonRealm ).flatMap( taxon => taxonToPOJO( taxon )?.id ?? [] );
  } catch ( e ) {
    console.log( e, "couldn't fetch all observed taxa ids" );
    return [];
  }
};

export {
  challenge,
  challenges,
  challengesCompletedInYear,
  checkForChallengesCompleted,
  checkNumberOfChallengesCompleted,
  fetchAllObservedTaxaIds,
  latestIncompleteChallenge,
  observationsSinceStart,
  recalculateChallenges,
  setupChallenges,
  startChallenge,
  watchChallenges,
};
