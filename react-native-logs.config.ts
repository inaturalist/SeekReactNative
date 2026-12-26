import * as RNFS from "@dr.pogodin/react-native-fs";
import {
  consoleTransport,
  fileAsyncTransport,
  logger,
} from "react-native-logs";

import { pathLogs } from "./utility/dirStorage";

// before introducing {date-today} rolling logs, we had a single logfile
// kept as a code reference so cleanup can delete leftover files on update
export const legacyLogfilePath = pathLogs;

export const logFileNamePrefix = "seek-log";
const logFileName = `${logFileNamePrefix}.{date-today}.txt`;

export const logFileDirectory = `${RNFS.DocumentDirectoryPath}/logs`;

void RNFS.exists( logFileDirectory ).then( exists => ( exists
  ? Promise.resolve()
  : RNFS.mkdir( logFileDirectory ) ) );

// Configure without transport for test. If you want to write output during
// tests, use console.log
type LogFS = NonNullable<Parameters<typeof fileAsyncTransport>[0]["options"]>["FS"];

// react-native-logs types its RNFS branch with Expo keys typed `never`/`undefined`
// that no real module has; on that branch it only reads DocumentDirectoryPath and
// calls appendFile, so only the Expo key is asserted and appendFile stays type-checked
const logFS: Extract<LogFS, { DocumentDirectoryPath: string }> = {
  DocumentDirectoryPath: RNFS.DocumentDirectoryPath,
  appendFile: ( filepath: string, contents: string ) => RNFS.appendFile( filepath, contents, "utf8" ),
  documentDirectory: undefined as never,
  writeAsStringAsync: undefined,
};

const transport = [];
if ( process?.env?.NODE_ENV !== "test" ) {
  transport.push( consoleTransport );
  transport.push( fileAsyncTransport );
}

const log = logger.createLogger( {
  transport,
  dateFormat: "iso",
  severity: __DEV__
    ? "debug"
    : "info",
  transportOptions: {
    FS: logFS,
    fileName: logFileName,
    filePath: logFileDirectory,
    // logname.{date-today}.txt => logname.2026-3-11.txt (note, no padded 0)
    fileNameDateType: "iso",
  },
} );

export { log };
