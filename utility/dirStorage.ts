import { DocumentDirectoryPath, MainBundlePath } from "@dr.pogodin/react-native-fs";
import { Platform } from "react-native";

import modelFiles from "../constants/modelFileNames";

export const dirHome = `${DocumentDirectoryPath}/Seek`;

export const dirModel: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSMODEL}`,
  android: `${DocumentDirectoryPath}/${modelFiles.ANDROIDMODEL}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDMODEL}`,
} );

export const dirGeomodel: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSGEOMODEL}`,
  android: `${DocumentDirectoryPath}/${modelFiles.ANDROIDGEOMODEL}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDGEOMODEL}`,
} );

export const dirTaxonomy: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSTAXONOMY}`,
  android: `${DocumentDirectoryPath}/${modelFiles.ANDROIDTAXONOMY}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDTAXONOMY}`,
} );

// legacy single-file log path; kept as a code reference for cleanup on update
export const fileNameLogs = "seek-log.txt";
export const dirLogs = `${DocumentDirectoryPath}`;
export const pathLogs = `${dirLogs}/${fileNameLogs}`;

export const dirPictures: string = Platform.select( {
  ios: `${dirHome}/Pictures`,
  android: `${dirHome}/SeekPictures`,
  default: `${dirHome}/SeekPictures`,
} );

export const dirPhotosForUpload = `${DocumentDirectoryPath}/SeekUploads`;
