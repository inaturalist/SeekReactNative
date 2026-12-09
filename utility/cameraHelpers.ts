import { Alert, Platform } from "react-native";
import { getSystemVersion } from "react-native-device-info";

import type { LogMessage } from "../components/Camera/ARCamera/FrameProcessorCamera";
import i18n from "../i18n";
import { checkPhotoSize, writeToDebugLog } from "./photoHelpers";

const handleLog = ( event: LogMessage ): void => {
  console.log( event.nativeEvent.log );
  if ( Platform.OS === "android" ) {
    writeToDebugLog( event.nativeEvent.log );
  }
};

const showCameraSaveFailureAlert = async ( e: unknown, uri: string ): Promise<void> => {
  const size = await checkPhotoSize( uri );
  Alert.alert(
    i18n.t( "social.error_title" ),
    `${i18n.t( "camera.error_save" )} ${String( e )}. \nPhoto size is: ${size}`
  );
};

const checkForSystemVersion = ( ): string => {
  if ( Platform.OS === "ios" ) {
    const OS = getSystemVersion( );
    return i18n.t( "camera.error_version", { OS } );
  }
  return "";
};

export {
  checkForSystemVersion,
  handleLog,
  showCameraSaveFailureAlert,
};
