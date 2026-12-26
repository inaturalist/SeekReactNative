import rs from "jsrsasign";

import type { SettledResult } from "../types/asyncResult";
import { serverBackOnlineTime } from "../utility/dateHelpers";
import EnvConfig from "../utility/envConfig";
import createUserAgent from "../utility/userAgent";

// Server downtime, timeout or login error, shared by the upload helpers, the upload card and the web view
export interface TokenError {
  type: "downtime" | "timeout" | "login";
  errorText?: string;
  numOfHours?: number;
  // the server doesn't accept the user's login, for example because the account was deleted;
  // without it the login may still be good, like when there is no internet
  isLoginRejected?: true;
}

// loginToken is null when logged out; the server then answers 401 without a body, like for any login it doesn't accept
const fetchJSONWebToken = async ( loginToken: string | null ): Promise<SettledResult<string | undefined, TokenError>> => {
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": createUserAgent(),
    Authorization: `Bearer ${loginToken}`,
  };

  const site = EnvConfig.oauthApiURL;

  try {
    const r = await fetch( `${site}/users/api_token`, { headers } );
    if ( r.status === 401 ) {
      return { status: "failed", error: { type: "login", isLoginRejected: true } };
    }
    const parsedResponse = await r.json();
    return { status: "loaded", data: parsedResponse.api_token };
  } catch ( e ) {
    const err = e as {
      message?: string;
      response?: { status: number; headers: { map: Record<string, string> } };
    };
    if ( err.response && err.response.status && err.response.status === 503 ) {
      // not 100% sure if this is working
      return {
        status: "failed",
        error: {
          type: "downtime",
          errorText: err.message,
          numOfHours: serverBackOnlineTime( err.response.headers.map["retry-after"] ),
        },
      };
    }
    if ( err.message === "timeout" ) {
      return {
        status: "failed",
        error: {
          type: "timeout",
        },
      };
    }
    return {
      status: "failed",
      error: {
        type: "login",
        errorText: err.message,
      },
    };
  }
};

/**
 * Encodes a JWT. Lifted from react-native-jwt-io
 * https://github.com/maxweb4u/react-native-jwt-io/blob/7f926da46ff536dbb531dd8ae7177ab4ff28c43f/src/jwt.js#L21
 */
const encodeJWT = ( payload: object, key: string, algorithm?: string ) => {
  algorithm = typeof algorithm !== "undefined"
    ? algorithm
    : "HS256";
  return rs.KJUR.jws.JWS.sign(
    algorithm,
    JSON.stringify( { alg: algorithm, typ: "JWT" } ),
    JSON.stringify( payload ),
    key
  );
};

const createJwtToken = ( ): string => {
  const claims = {
    application: "SeekRN",
    exp: new Date().getTime() / 1000 + 300,
  };

  const token = encodeJWT( claims, EnvConfig.jwtSecret, "HS512" );
  return token;
};

export { createJwtToken, fetchJSONWebToken };
