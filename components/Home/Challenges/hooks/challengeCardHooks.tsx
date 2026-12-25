import { latestIncompleteChallenge } from "../../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../../localCollection/types";
import type { AsyncResult, LocalCollectionError } from "../../../../types/asyncResult";
import { settleLocal } from "../../../../utility/asyncResult";
import { useAsyncResult } from "../../../../utility/customHooks/useAsyncResult";

const loadLatestChallenge = ( ) => settleLocal( latestIncompleteChallenge( ), "latest challenge" );

// data is null when every challenge is completed
const useLatestChallenge = ( ): AsyncResult<ChallengePOJO | null, LocalCollectionError> => useAsyncResult( loadLatestChallenge );

export default useLatestChallenge;
