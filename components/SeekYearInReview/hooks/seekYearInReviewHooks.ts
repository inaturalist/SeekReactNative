import { useCallback } from "react";

import { earnedBadges } from "../../../localCollection/badges";
import { challengesCompletedInYear, recalculateChallenges } from "../../../localCollection/challenges";
import { observationsInYear } from "../../../localCollection/observations";
import type { BadgePOJO, ChallengePOJO, DatedObservation, ObservationPOJO } from "../../../localCollection/types";
import type { AsyncResult, LocalCollectionError } from "../../../types/asyncResult";
import { settleLocal } from "../../../utility/asyncResult";
import type { PlaceholderBadge } from "../../../utility/badgeHelpers";
import { addPlaceholderBadges } from "../../../utility/badgeHelpers";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";

// a species badge with the count of observations contributing to it this year
type TopSpeciesBadge = BadgePOJO & { observationsThisYear: number };

// one month's observation count, for the year-in-review histogram
interface MonthlyCount {
  count: number;
  month: number;
}

type YearChallengeBadge = ChallengePOJO | PlaceholderBadge;

const useCountObservationsForYear = ( year: number ): AsyncResult<number, LocalCollectionError> => useAsyncResult(
  useCallback( ( ) => settleLocal(
    observationsInYear( year ).then( ( { length } ) => length ), "count of observations for year"
  ), [year] )
);

const useObservationsForYear = ( year: number ): AsyncResult<ObservationPOJO[], LocalCollectionError> => useAsyncResult(
  useCallback( ( ) => settleLocal( observationsInYear( year ), "observations for year" ), [year] )
);

interface YearStats {
  level: BadgePOJO | null;
  observationsThisYear: DatedObservation[];
  topThreeSpeciesBadges: TopSpeciesBadge[];
  randomObservations: DatedObservation[];
  histogram: MonthlyCount[];
}

const fetchStats = async ( year: number ): Promise<YearStats> => {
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
  let randomObservations: DatedObservation[] = [];
  if ( countObservationsThisYear > 10 ) {
    randomObservations = getRandom( observationsThisYear, 10 );
  } else {
    randomObservations = observationsThisYear;
  }

  // Get the top three of iconicTaxa observed over the year
  const reduced = observationsThisYear.reduce(
    ( iconicTaxa: Record<string, number>, observation: DatedObservation ) => {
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
  const histogram = observationsThisYear.reduce( ( data: MonthlyCount[], observation: DatedObservation ) => {
    const month = observation.date.getMonth();
    data[month] = { count: ( data[month]?.count ?? 0 ) + 1, month: month + 1  };
    return data;
  }, [] as MonthlyCount[] );
  for ( let i = 0; i < 12; i++ ) {
    if ( histogram[i] === undefined ) {
      histogram[i] = { count: 0, month: i + 1 };
    }
  }

  return {
    level,
    observationsThisYear,
    topThreeSpeciesBadges,
    randomObservations,
    histogram,
  };
};

const useFetchStats = ( year: number ): AsyncResult<YearStats, LocalCollectionError> => useAsyncResult(
  useCallback( ( ) => settleLocal( fetchStats( year ), "year in review stats" ), [year] )
);

const fetchChallengesForYear = async ( year: number ) => {
  // it sets the date each challenge was completed, which the next line reads
  await recalculateChallenges( );
  const badges = await challengesCompletedInYear( year );
  return { challengeBadges: addPlaceholderBadges( badges ), challengeCount: badges.length };
};

const useFetchChallengesForYear = (
  year: number
): AsyncResult<{ challengeBadges: YearChallengeBadge[]; challengeCount: number }, LocalCollectionError> => useAsyncResult(
  useCallback( ( ) => settleLocal( fetchChallengesForYear( year ), "challenges for year in review" ), [year] )
);

export type { YearChallengeBadge, YearStats };
export {
  useCountObservationsForYear,
  useFetchChallengesForYear,
  useFetchStats,
  useObservationsForYear,
};
