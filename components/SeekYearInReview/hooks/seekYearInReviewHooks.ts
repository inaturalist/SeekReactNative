import { addMonths, isEqual } from "date-fns";
import { useEffect, useState } from "react";

import { earnedBadges } from "../../../localCollection/badges";
import { challengesCompletedInYear } from "../../../localCollection/challenges";
import { recalculateChallenges } from "../../../localCollection/challenges";
import { observationsInYear } from "../../../localCollection/observations";
import type { BadgePOJO } from "../../../models/BadgeRealm";
import type { ObservationPOJO } from "../../../models/ObservationRealm";

// a species badge with the count of observations contributing to it this year
type TopSpeciesBadge = BadgePOJO & { observationsThisYear: number };

// one month's observation count, for the year-in-review histogram
interface MonthlyCount {
  count: number;
  month: number;
}

// an empty placeholder shown to pad the badge grid
interface ChallengePlaceholder {
  name: string;
  availableDate: Date;
  index: number;
}
// a stored challenge or a placeholder; challenge-only fields are absent on placeholders
interface YearChallengeBadge {
  name: string;
  availableDate: Date | null;
  index?: number;
  backgroundName?: string | null;
  sponsorName?: string | null;
  secondLogo?: string | null;
  earnedIconName?: string | null;
  badgeName?: string | null;
  percentComplete?: number;
}

const useCountObservationsForYear = ( year: number ): number | null => {
  const [countObservationsThisYear, setCountObservationsThisYear] = useState<number | null>( null );

  useEffect( () => {
    const fetchCount = async () => {
      try {
        setCountObservationsThisYear( ( await observationsInYear( year ) ).length );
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
        setObservationsThisYear( await observationsInYear( year ) );
      } catch ( e ) {
        console.log( e, "couldn't open realm for fetching observations for year" );
      }
    };
    fetchObservations();
  }, [year] );

  return observationsForYear;
};

interface StatsState {
  level: BadgePOJO | null;
  observationsThisYear: ObservationPOJO[];
  topThreeSpeciesBadges: TopSpeciesBadge[];
  randomObservations: ObservationPOJO[];
  histogram: MonthlyCount[];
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
        const observationsThisYear = await observationsInYear( year );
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
          ( iconicTaxa: Record<string, number>, observation: ObservationPOJO ) => {
            const iconicTaxonId = observation.taxon?.iconicTaxonId;
            if ( iconicTaxonId === undefined ) {
              return iconicTaxa;
            }
            iconicTaxa[iconicTaxonId] = iconicTaxa[iconicTaxonId] + 1 || 1;
            return iconicTaxa;
          },
          {} as Record<string, number>
        );
        const topThreeIconicTaxonIds = Object.keys( reduced )
          .sort( ( a, b ) => reduced[b] - reduced[a] )
          .slice( 0, 3 );

        const { speciesBadges, level } = await earnedBadges( );
        const _badges: TopSpeciesBadge[] = topThreeIconicTaxonIds.flatMap( ( id ) => {
          const highestEarnedBadge = speciesBadges.find( ( badge ) => badge.iconicTaxonId === Number( id ) );
          // Add the number of observations for this year to the badge info
          return highestEarnedBadge ? [{ ...highestEarnedBadge, observationsThisYear: reduced[id] }] : [];
        } );

        const topThreeSpeciesBadges = _badges
          .sort( ( a, b ) => b.count - a.count )
          .sort( ( a, b ) => b.observationsThisYear - a.observationsThisYear );

        // Get histogram data
        const histogram = observationsThisYear.reduce( ( data: MonthlyCount[], observation: ObservationPOJO ) => {
          const month = observation.date!.getMonth();
          data[month] = { count: ( data[month]?.count ?? 0 ) + 1, month: month + 1  };
          return data;
        }, [] as MonthlyCount[] );
        for ( let i = 0; i < 12; i++ ) {
          if ( histogram[i] === undefined ) {
            histogram[i] = { count: 0, month: i + 1 };
          }
        }

        setState( {
          level,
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

const useFetchChallengesForYear = ( year: number ): { challengeBadges: YearChallengeBadge[]; challengeCount: number } => {
  const [challengeBadges, setChallengeBadges] = useState<YearChallengeBadge[]>( [] );
  const [challengeCount, setChallengeCount] = useState( 0 );

  useEffect( () => {
    recalculateChallenges( );
    const createBadge = ( latestBadge: YearChallengeBadge, numOfMonths: number ): ChallengePlaceholder => ( {
      name: "",
      availableDate: addMonths( latestBadge.availableDate ?? new Date( ), numOfMonths ),
      index: ( latestBadge.index ?? 0 ) + numOfMonths,
    } );

    const createPlaceholderBadges = ( badges: YearChallengeBadge[] ): YearChallengeBadge[] => {
      const remainderOfBadges = badges.length % 5;

      if ( remainderOfBadges === 0 || remainderOfBadges === 3 ) {
        // no placeholders needed
        return badges;
      }

      const badgePlaceholders = badges;
      const latestBadge = badges[badges.length - 1];

      let nextBadge = createBadge( latestBadge, 1 );

      // next challenge after June 2021 will be released Aug 2021
      if ( isEqual( new Date( 2021, 5, 1 ), new Date( latestBadge.availableDate ?? 0 ) ) ) {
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
        const badges: YearChallengeBadge[] = await challengesCompletedInYear( year );
        setChallengeCount( badges.length );
        const badgesWithPlaceholders = createPlaceholderBadges( badges );
        setChallengeBadges( badgesWithPlaceholders );
      } catch ( e ) {
        console.log( e, "couldn't open realm: for fetching challenges for year in review" );
      }
    };
    fetchChallenges();
  }, [year] );

  return { challengeBadges, challengeCount };
};

export type { YearChallengeBadge };
export {
  useCountObservationsForYear,
  useFetchChallengesForYear,
  useFetchStats,
  useObservationsForYear,
};
