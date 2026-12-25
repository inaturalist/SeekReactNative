import { Alert, Platform } from "react-native";

import i18n from "../i18n";
import { checkPhotoSize, writeToDebugLog } from "./photoHelpers";

export interface LogMessage {
  nativeEvent: {
    log: string;
  };
}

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

export {
  handleLog,
  showCameraSaveFailureAlert,
};
