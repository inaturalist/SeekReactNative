import inatjs from "inaturalistjs";

import EnvConfig from "../utility/envConfig";
import createUserAgent from "../utility/userAgent";

const configureApi = ( ): void => inatjs.setConfig( {
  apiURL: EnvConfig.apiURL,
  writeApiURL: EnvConfig.writeApiURL,
  userAgent: createUserAgent( ),
} );

export { configureApi };
