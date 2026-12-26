import * as RNFS from "@dr.pogodin/react-native-fs";
import {
  createRNFSAdapter,
  useFileSystemDevTools,
} from "@rozenite/file-system-plugin";
import { useNetworkActivityDevTools } from "@rozenite/network-activity-plugin";
import { useRequireProfilerDevTools } from "@rozenite/require-profiler-plugin";
import { useRozeniteStoragePlugin } from "@rozenite/storage-plugin";
import React, { useEffect } from "react";
import {
  getBuildNumber,
  getVersion,
} from "react-native-device-info";
import {
  setJSExceptionHandler,
  setNativeExceptionHandler,
} from "react-native-exception-handler";

import { LogLevels, logToApi } from "../api/log";
import { log } from "../react-native-logs.config";
import { devToolsStorageAdapter } from "../utility/deviceSettings";
import RootStack from "./Navigation/RootStack";
import AppProviders from "./Providers/AppProviders";

const logger = log.extend( "App.tsx" );

const jsErrorHandler = ( e: Error, isFatal: boolean ) => {
  // not 100% sure why jsErrorHandler logs e.name and e.message as undefined sometimes,
  // but I believe it relates to this issue, which reports an unnecessary console.error
  // under the hood: https://github.com/a7ul/react-native-exception-handler/issues/143

  // possibly also related to error boundaries in React 16+:
  // https://github.com/a7ul/react-native-exception-handler/issues/60
  // if ( !e.name && !e.message ) {return;}
  if ( isFatal ) {
    logger.error( `Fatal JS Error: ${e.stack}` );
    void logToApi( {
      level: LogLevels.ERROR,
      context: "App.tsx",
      message: e.message,
      errorType: e.constructor?.name,
      backtrace: e.stack,
    } );
  } else {
    // This should get logged by ErrorBoundary. For some reason this handler
    // gets called too, so we don't want to double-report errors
  }
};

// record JS exceptions
setJSExceptionHandler( jsErrorHandler, true );

// record native exceptions
// only works in bundled mode; will show red screen in dev mode
// tested this by raising an exception in RNGestureHandler.m
// https://stackoverflow.com/questions/63270492/how-to-raise-native-error-in-react-native-app
setNativeExceptionHandler(
  async ( exceptionString ) => {
    try {
      void logToApi( {
        level: LogLevels.ERROR,
        message: exceptionString,
        context: "App.tsx",
        errorType: "native",
      } );
      logger.error( `Native Error: ${exceptionString}` );
    } catch ( e ) {
      // Last-ditch attempt to log something
      logger.error(
        `Native Error: ${exceptionString} (failed to save context)`,
        e
      );
    }
  },
  true, // Force quit the app to prevent zombie states
  true // Enable on iOS
);

const storageAdapters = [devToolsStorageAdapter];

const App = ( ) => {
  // note: automatically disabled in Production builds
  useNetworkActivityDevTools();
  useRequireProfilerDevTools();
  useFileSystemDevTools( {
    adapter: createRNFSAdapter( RNFS ),
  } );
  useRozeniteStoragePlugin( {
    storages: storageAdapters,
  } );

  useEffect( () => {
    logger.info( `App start. Version: ${getVersion()} Build: ${getBuildNumber()}` );
  }, [] );

  return (
    <AppProviders>
      <RootStack />
    </AppProviders>
  );
};

export default App;
