import AsyncStorage from "@react-native-async-storage/async-storage";

import { fetchUserMe } from "../api/users";
import type { INatProfile } from "../components/Providers/UserLoginProvider";
import { fetchJSONWebToken } from "./tokenHelpers";

const checkIsEmailValid = ( email: string ): boolean => {
  if ( email && email.length > 5 ) {
    if ( email.includes( "@" ) && email.includes( "." ) ) {
      return true;
    }
  }
  return false;
};

const saveAccessToken = ( token: string ): Promise<void> => AsyncStorage.setItem( "access_token", token );

const fetchAccessToken = async ( ): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem( "access_token" );
    return token;
  } catch ( _error ) {
    return "";
  }
};

const removeAccessToken = async ( ): Promise<boolean | void> => {
  try {
    const token = await AsyncStorage.removeItem( "access_token" );
    return token;
  } catch ( _error ) {
    return false;
  }
};

const savePostingSuccess = ( success: boolean ): void => {
  AsyncStorage.setItem( "posting_success", success.toString() );
};

const fetchPostingSuccess = async ( ): Promise<string | boolean | null> => {
  try {
    const success = await AsyncStorage.getItem( "posting_success" );
    return success;
  } catch ( _error ) {
    return false;
  }
};

const formatError = ( error: string ): string => {
  let newError;

  if ( error.includes( "\n" ) ) {
    newError = error.replace( /\n/g, " " );
  }
  return newError || error;
};

const fetchUserProfile = async ( login: string ): Promise<INatProfile | null> => {
  try {
    const apiToken = await fetchJSONWebToken( login );
    if ( typeof apiToken !== "string" ) { return null; }
    const options = { api_token: apiToken };
    const { results } = await fetchUserMe( options );
    return results[0];
  } catch ( _e ) {
    return null;
  }
};

export {
  checkIsEmailValid,
  fetchAccessToken,
  fetchPostingSuccess,
  fetchUserProfile,
  formatError,
  removeAccessToken,
  saveAccessToken,
  savePostingSuccess,
};
