
import type { TokenError } from "../api/jwt";
import { fetchJSONWebToken } from "../api/jwt";
import { fetchUserMe } from "../api/users";
import type { ApiError, SettledResult } from "../types/asyncResult";
import type { INatProfile } from "../types/domain";
import { settleApi } from "./asyncResult";

const checkIsEmailValid = ( email: string ): boolean => {
  if ( email && email.length > 5 ) {
    if ( email.includes( "@" ) && email.includes( "." ) ) {
      return true;
    }
  }
  return false;
};

const formatError = ( error: string ): string => {
  let newError;

  if ( error.includes( "\n" ) ) {
    newError = error.replace( /\n/g, " " );
  }
  return newError || error;
};

const fetchUserProfile = async ( login: string ): Promise<SettledResult<INatProfile, ApiError | TokenError>> => {
  const token = await fetchJSONWebToken( login );
  if ( token.status === "failed" ) { return token; }
  // the server doesn't know this user
  if ( !token.data ) { return { status: "failed", error: { type: "login" } }; }
  return settleApi( fetchUserMe( { api_token: token.data } ).then( ( { results } ) => results[0] ), "the user's profile" );
};

export {
  checkIsEmailValid,
  fetchUserProfile,
  formatError,
};
