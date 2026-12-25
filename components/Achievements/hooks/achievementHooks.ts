import type { EarnedBadges } from "../../../localCollection/badges";
import { earnedBadges } from "../../../localCollection/badges";
import { challenges } from "../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../localCollection/types";
import type { AsyncResult, LocalCollectionError } from "../../../types/asyncResult";
import { settleLocal } from "../../../utility/asyncResult";
import type { PlaceholderBadge } from "../../../utility/badgeHelpers";
import { addPlaceholderBadges } from "../../../utility/badgeHelpers";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";

const loadAchievements = ( ) => settleLocal( earnedBadges( ), "achievements" );

const useFetchAchievements = ( ): AsyncResult<EarnedBadges, LocalCollectionError> => useAsyncResult( loadAchievements );

type ChallengeBadge = ChallengePOJO | PlaceholderBadge;

const loadChallenges = ( ) => settleLocal( challenges( ).then( addPlaceholderBadges ), "challenge badges" );

const useFetchChallenges = ( ): AsyncResult<ChallengeBadge[], LocalCollectionError> => useAsyncResult( loadChallenges );

export type { ChallengeBadge };
export {
  useFetchAchievements,
  useFetchChallenges,
};
