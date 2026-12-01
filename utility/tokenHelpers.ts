import EnvConfig from "./envConfig";
import { handleServerError } from "./serverHelpers";
import createUserAgent from "./userAgent";

// loginToken is null when logged out; the server then answers without an api_token
const fetchJSONWebToken = async ( loginToken: string | null ): Promise<string | {
  error: {
    type: string;
    errorText?: string;
    numOfHours?: number;
  };
}> => {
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
          numOfHours: handleServerError( e ),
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
