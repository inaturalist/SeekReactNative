import { DocumentDirectoryPath, MainBundlePath } from "@dr.pogodin/react-native-fs";
import { Platform } from "react-native";

import modelFiles from "../constants/modelFileNames";

export const dirHome = `${DocumentDirectoryPath}/Seek`;

export const dirModel: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSMODEL}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDMODEL}`,
} );

export const dirGeomodel: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSGEOMODEL}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDGEOMODEL}`,
} );

export const dirTaxonomy: string = Platform.select( {
  ios: `${MainBundlePath}/${modelFiles.IOSTAXONOMY}`,
  default: `${DocumentDirectoryPath}/${modelFiles.ANDROIDTAXONOMY}`,
} );

// legacy single-file log path; kept as a code reference for cleanup on update
export const fileNameLogs = "seek-log.txt";
export const dirLogs = `${DocumentDirectoryPath}`;
export const pathLogs = `${dirLogs}/${fileNameLogs}`;

export const dirPictures: string = Platform.select( {
  ios: `${dirHome}/Pictures`,
  default: `${dirHome}/SeekPictures`,
} );

export const dirPhotosForUpload = `${DocumentDirectoryPath}/SeekUploads`;
