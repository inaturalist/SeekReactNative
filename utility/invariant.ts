import { log } from "../react-native-logs.config";

const logger = log.extend( "invariant" );

// Checks something the code relies on. A violation throws in development and tests. In release it goes to the app log
// on the device and returns false, so the caller can fall back:
// if ( !invariant( percent <= 100, `progress is ${percent}%` ) ) { return 100; }
const invariant = ( condition: boolean, message: string ): boolean => {
  if ( condition ) { return true; }
  const error = new Error( `Invariant violation: ${message}` );
  if ( __DEV__ ) { throw error; }
  // the logger prints only the message of an Error object
  logger.error( error.stack );
  return false;
};

export { invariant };
