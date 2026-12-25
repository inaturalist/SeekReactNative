import type { UserSettings } from "../../localCollection/userSettings";
import { userSettings } from "../../localCollection/userSettings";
import type { AsyncResult, LocalCollectionError } from "../../types/asyncResult";
import { settleLocal } from "../asyncResult";
import { useAsyncResult } from "./useAsyncResult";

const loadUserSettings = ( ) => settleLocal( userSettings( ), "user settings" );

// data is null before the settings are first saved
const useFetchUserSettings = ( ): AsyncResult<UserSettings | null, LocalCollectionError> => useAsyncResult( loadUserSettings );

export { useFetchUserSettings };
