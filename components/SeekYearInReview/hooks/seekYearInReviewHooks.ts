import { addMonths, isEqual } from "date-fns";
import { useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../../models";
import BadgeRealm, { badgeToPOJO } from "../../../models/BadgeRealm";
import type { ObservationPOJO } from "../../../models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "../../../models/ObservationRealm";
import { recalculateChallenges } from "../../../utility/challengeHelpers";

const useCountObservationsForYear = ( year: number ): number | null => {
  const [countObservationsThisYear, setCountObservationsThisYear] = useState<number | null>( null );

  useEffect( () => {
    const fetchCount = async () => {
      try {
        const firstOfYear = () => new Date( year, 0, 1, 0, 0, 0, 0 );
        const lastOfYear = () => new Date( year, 11, 31, 23, 59, 59 );

        const realm = await Realm.open( realmConfig );
        const observations = realm.objects( "ObservationRealm" );
        const observationsThisYear = observations.filtered(
          "date >= $0 && date < $1",
          firstOfYear(),
          lastOfYear()
        );
        // TODO: Refactor this count out of this hook into seperate hook, because needed in home screen as well
        const count = observationsThisYear.length;
        setCountObservationsThisYear( count );
      } catch ( e ) {
        console.log( e, "couldn't open realm for counting observations for year" );
      }
    };
    fetchCount();
  }, [year] );

  return countObservationsThisYear;
};

const useObservationsForYear = ( year: number ): ObservationPOJO[] | null => {
  const [observationsForYear, setObservationsThisYear] = useState<ObservationPOJO[] | null>( null );
  useEffect( () => {
    const fetchObservations = async () => {
      try {
        const firstOfYear = () => new Date( year, 0, 1, 0, 0, 0, 0 );
        const lastOfYear = () => new Date( year, 11, 31, 23, 59, 59 );

        const realm = await Realm.open( realmConfig );
        const observations = realm.objects( ObservationRealm );
        const observationsYear = observations.filtered(
          "date >= $0 && date < $1",
          firstOfYear(),
          lastOfYear()
        );
        setObservationsThisYear( observationsYear.map( observationToPOJO ) );
      } catch ( e ) {
        console.log( e, "couldn't open realm for fetching observations for year" );
      }
    };
    fetchObservations();
  }, [year] );

  return observationsForYear;
};

interface StatsState {
  level: any;
  observationsThisYear: ObservationPOJO[];
  topThreeSpeciesBadges: any[];
  randomObservations: ObservationPOJO[];
  histogram: any[];
}

const useFetchStats = ( year: number ): StatsState => {
  const [state, setState] = useState<StatsState>( {
    level: null,
    observationsThisYear: [],
    topThreeSpeciesBadges: [],
    randomObservations: [],
    histogram: [],
  } );

  useEffect( () => {
    const fetchStatsFromRealm = async () => {
      try {
        const firstOfYear = () => new Date( year, 0, 1, 0, 0, 0, 0 );
        const lastOfYear = () => new Date( year, 11, 31, 23, 59, 59 );

        const realm = await Realm.open( realmConfig );

        // TODO: get observations from above useObservationsForYear hook
        const observations = realm.objects( ObservationRealm );
        const observationsThisYear = observations.filtered(
          "date >= $0 && date < $1",
          firstOfYear(),
          lastOfYear()
        ).map( observationToPOJO );
        const countObservationsThisYear = observationsThisYear.length;

        function getRandom<T>( arr: T[], n: number ): T[] {
          let len = arr.length;
          const result = new Array( n ),
            taken = new Array( len );
          if ( n > len )
            {throw new RangeError(
              "getRandom: more elements taken than available"
            );}
          while ( n-- ) {
            const x = Math.floor( Math.random() * len );
            result[n] = arr[x in taken ? taken[x] : x];
            taken[x] = --len in taken ? taken[len] : len;
          }
          return result;
        }
        // Get ten random observations from this year
        let randomObservations: ObservationPOJO[] = [];
        if ( countObservationsThisYear > 10 ) {
          randomObservations = getRandom( observationsThisYear, 10 );
        } else {
          randomObservations = observationsThisYear;
        }

        // Get the top three of iconicTaxa observed over the year
        const reduced = observationsThisYear.reduce(
          ( iconicTaxa: any, observation: any ) => {
            const iconicTaxonId = observation.taxon.iconicTaxonId;
            iconicTaxa[iconicTaxonId] = iconicTaxa[iconicTaxonId] + 1 || 1;
            return iconicTaxa;
          },
          {}
        );
        const topThreeIconicTaxonIds = Object.keys( reduced )
          .sort( ( a, b ) => reduced[b] - reduced[a] )
          .slice( 0, 3 );

        const _badges: any[] = [];
        const badges = realm.objects( BadgeRealm );
        topThreeIconicTaxonIds.forEach( ( id ) => {
          if ( id === null ) {
            return;
          }
          const highestEarned = badges
            .filtered( `iconicTaxonName != null AND iconicTaxonId == ${id}` )
            .sorted( "index", true )
            .sorted( "earned", true );
          const highestEarnedBadge = highestEarned[0];
          if ( !highestEarnedBadge ) {
            return;
          }
          // Add the number of observations for this year to the badge info
          _badges.push( { ...badgeToPOJO( highestEarnedBadge ), observationsThisYear: reduced[id] } );
        } );

        const topThreeSpeciesBadges = _badges
          .sort( ( a, b ) => b.count - a.count )
          .sort( ( a, b ) => b.observationsThisYear - a.observationsThisYear );

        const levelsEarned = badges
          .filtered( "iconicTaxonName == null AND earned == true" )
          .sorted( "count", true );

        // Get histogram data
        const histogram = observationsThisYear.reduce( ( data: any[], observation: any ) => {
          const month = observation.date.getMonth();
          data[month] = { count: data[month]?.count + 1 || 1, month: month + 1  };
          return data;
        }, [] );
        for ( let i = 0; i < 12; i++ ) {
          if ( histogram[i] === undefined ) {
            histogram[i] = { count: 0, month: i + 1 };
          }
        }

        const highestLevel = levelsEarned[0];
        setState( {
          level: highestLevel ? badgeToPOJO( highestLevel ) : null,
          observationsThisYear,
          topThreeSpeciesBadges,
          randomObservations,
          histogram,
        } );
      } catch ( e ) {
        console.log( e, "couldn't open realm for fetching year in review stats" );
      }
    };
    fetchStatsFromRealm();
  }, [year] );

  return state;
};

const useFetchChallengesForYear = ( year: number ): { challengeBadges: any[]; challengeCount: number | undefined } => {
  const [challengeBadges, setChallengeBadges] = useState<any[]>( [] );
  const [challengeCount, setChallengeCount] = useState<number | undefined>( undefined );

  useEffect( () => {
    recalculateChallenges( );
    const createBadge = ( latestBadge: any, numOfMonths: number ) => ( {
      name: "",
      availableDate: addMonths( latestBadge.availableDate, numOfMonths ),
      index: latestBadge.index + numOfMonths,
    } );

    const createPlaceholderBadges = ( badges: any[] ) => {
      const remainderOfBadges = badges.length % 5;

      if ( remainderOfBadges === 0 || remainderOfBadges === 3 ) {
        // no placeholders needed
        return badges;
      }

      const badgePlaceholders = badges;
      const latestBadge = badges[badges.length - 1];

      let nextBadge = createBadge( latestBadge, 1 );

      // next challenge after June 2021 will be released Aug 2021
      if ( isEqual( new Date( 2021, 5, 1 ), new Date( latestBadge.availableDate ) ) ) {
        nextBadge = createBadge( latestBadge, 2 );
      }

      const badgeAfterNext = createBadge( nextBadge, 1 );

      if ( remainderOfBadges === 2 || remainderOfBadges === 4 ) {
        badgePlaceholders.push( nextBadge );
      }

      if ( remainderOfBadges === 1 ) {
        badgePlaceholders.push( nextBadge, badgeAfterNext );
      }

      return badgePlaceholders;
    };

    const fetchChallenges = async () => {
      try {
        // TODO: refactor into useCallbacks
        const firstOfYear = () => new Date( year, 0, 1, 0, 0, 0, 0 );
        const lastOfYear = () => new Date( year, 11, 31, 23, 59, 59 );

        const realm = await Realm.open( realmConfig );
        const challenges = realm
          .objects( "ChallengeRealm" )
          .filtered(
            "completedDate >= $0 && completedDate < $1",
            firstOfYear(),
            lastOfYear()
          )
          .sorted( "availableDate", false );
        const badges = challenges.map( ( challenge: any ) => challenge );
        setChallengeCount( badges.length );
        const badgesWithPlaceholders = createPlaceholderBadges( badges );
        setChallengeBadges( badgesWithPlaceholders );
      } catch ( e ) {
        console.log( e, "couldn't open realm: for fetching challenges for year in review" );
      }
    };
    fetchChallenges();
  }, [year] );

  return {challengeBadges, challengeCount};
};

export {
  useCountObservationsForYear,
  useFetchChallengesForYear,
  useFetchStats,
  useObservationsForYear,
};
