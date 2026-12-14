import EnvConfig from "../utility/envConfig";
import createUserAgent from "../utility/userAgent";
import { createJwtToken } from "./jwt";

export enum LogLevels {
  INFO = "info",
  WARN = "warn",
  ERROR = "error"
}
interface Log {
  level: LogLevels;
  message: string;
  context: string;
  // Currently, on the API error_type is only used if log level is "error"
  errorType?: string;
  backtrace?: string;
}
const logToApi = async ( { level, message, context, errorType, backtrace }: Log ): Promise<Response | string> => {
  const site = `${EnvConfig.apiHost}/v2/log`;

  const formData = {
    timestamp: new Date().toISOString(),
    level,
    message,
    context,
    error_type: errorType,
    backtrace,
  };

  const options = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": createUserAgent( ),
      "Authorization": createJwtToken( ),
    },
    body: JSON.stringify( formData ),
  };

  try {
    const response = await fetch( site, options );
    return response;
  } catch ( _e ) {
    return "unknown";
  }
};

export { logToApi };
