import { serverBackOnlineTime } from "./dateHelpers";
import EnvConfig from "./envConfig";
import createUserAgent from "./userAgent";

// Server downtime, timeout or login error, shared by the upload helpers, the upload card and the web view
export interface TokenError {
  error: {
    type: "downtime" | "timeout" | "login";
    errorText?: string;
    numOfHours?: number;
  };
}

// loginToken is null when logged out; the server then answers without an api_token
const fetchJSONWebToken = async ( loginToken: string | null ): Promise<string | TokenError> => {
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": createUserAgent(),
    Authorization: `Bearer ${loginToken}`,
  };

  const site = EnvConfig.oauthApiURL;

  try {
    const r = await fetch( `${site}/users/api_token`, { headers } );
    const parsedResponse = await r.json();
    return parsedResponse.api_token;
  } catch ( e: any ) {
    if ( e.response && e.response.status && e.response.status === 503 ) {
      // not 100% sure if this is working
      return {
        error: {
          type: "downtime",
          errorText: e.message,
          numOfHours: serverBackOnlineTime( e.response.headers.map["retry-after"] ),
        },
      };
    }
    if ( e.message === "timeout" ) {
      return {
        error: {
          type: "timeout",
        },
      };
    }
    return {
      error: {
        type: "login",
        errorText: e.message,
      },
    };
  }
};

export { fetchJSONWebToken };
