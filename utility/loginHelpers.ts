
import { fetchUserMe } from "../api/users";
import type { INatProfile } from "../types/domain";
import { fetchJSONWebToken } from "./tokenHelpers";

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
  fetchUserProfile,
  formatError,
};
