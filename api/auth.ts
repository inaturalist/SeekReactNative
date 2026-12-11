// Account calls to the Rails app (oauthApiURL), which inaturalistjs does not wrap
import i18n from "../i18n";
import EnvConfig from "../utility/envConfig";
import createUserAgent from "../utility/userAgent";
import { createJwtToken } from "./jwt";

const site = EnvConfig.oauthApiURL;

const post = ( path: string, body: object, authorization?: string ): Promise<Response> => fetch( `${site}${path}`, {
  method: "POST",
  body: JSON.stringify( body ),
  headers: {
    "Content-Type": "application/json",
    "User-Agent": createUserAgent( ),
    ...( authorization && { Authorization: authorization } ),
  },
} );

interface OAuthTokenResponse {
  // shortcut: absent when error_description is set, typed as the sign-up screen read it; make optional when that screen stops saving it on error
  access_token: string;
  error?: number;
  error_description?: string;
}

// Rejects with a SyntaxError when the server answers with HTML
// undefined fields are left out of the request body
const fetchOAuthToken = async ( username: string | undefined, password: string | undefined ): Promise<OAuthTokenResponse> => {
  const response = await post( "/oauth/token", {
    client_id: EnvConfig.appId,
    client_secret: EnvConfig.appSecret,
    grant_type: "password",
    username,
    password,
    locale: i18n.locale,
  } );
  return response.json( );
};

interface CreateUserResponse {
  errors: string[];
  id?: number;
  message: string;
  status: number;
}

const createUser = async ( user: object ): Promise<CreateUserResponse> => {
  const response = await post( "/users.json", { user }, createJwtToken( ) );
  return response.json( );
};

// Resolves with the HTTP status
const requestPasswordReset = async ( email: string ): Promise<number> => {
  const { status } = await post( "/users/password", { user: { email } }, createJwtToken( ) );
  return status;
};

// Resolves with the HTTP status
const requestParentalConsent = async ( email: string ): Promise<number> => {
  const { status } = await post( "/users/parental_consent", { email }, createJwtToken( ) );
  return status;
};

export {
  createUser,
  fetchOAuthToken,
  requestParentalConsent,
  requestPasswordReset,
};
