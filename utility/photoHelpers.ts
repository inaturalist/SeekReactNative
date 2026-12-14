import ImageResizer from "@bam.tech/react-native-image-resizer";
import {
  appendFile,
  mkdir,
  moveFile,
  stat,
  unlink,
} from "@dr.pogodin/react-native-fs";

import i18n from "../i18n";
import { dimensions } from "../styles/global";
import {
  formatHourMonthSecond,
  formatYearMonthDay,
  namePhotoByTime,
} from "./dateHelpers";
import { dirPictures } from "./dirStorage";
import {
  ensureLogDirectory,
  getTodayLogFilePath,
} from "./logManagementHelpers";

interface Location {
  latitude?: number;
  longitude?: number;
}

const writeToDebugLog = ( newLine: string ): void => {
  let line = newLine;

  const date = newLine.split( " " );

  if ( date[0] !== formatYearMonthDay() ) {
    line = `${formatYearMonthDay()} ${formatHourMonthSecond()}: ${newLine}`;
  }

  ensureLogDirectory()
    .then( () => appendFile( getTodayLogFilePath(), `${line}\n` ) )
    .catch( ( e ) => {
      console.log( e, "error while appending debug log" );
    } );
};

const checkForPhotoMetaData = ( location: Location | null ): boolean => {
  if ( location ) {
    if ( Object.keys( location ).length !== 0 && location.latitude ) {
      return true;
    }
    return false;
  }
  return false;
};

const resizeImage = async ( path: string, width: number, height?: number, outputPath?: string ): Promise<string> => {
  try {
    // The resizer needs a file:// URI for bare paths on both platforms.
    // iOS: it rejects them outright (https://github.com/bamlab/react-native-image-resizer/issues/328).
    // Android: some cameras capture photos in landscape orientation and then
    // add an EXIF tag that indicates it should be rotated to portrait for display;
    // the native code uses ContentResolver, which can't open a path with no scheme and thus skips
    // rotation and strips the tag, so rotated gallery imports come out sideways.
    let uriForResize = path;
    if ( uriForResize.match( /^\// ) ) {
      uriForResize = `file://${uriForResize}`;
    }

    const { uri } = await ImageResizer.createResizedImage(
      uriForResize,
      width,
      height || width, // height
      "JPEG", // compressFormat
      100, // quality
      0, // rotation
      outputPath, // outputPath
      true // keep metadata
    );

    return uri;
  } catch ( _e ) {
    return "";
  }
};

const movePhotoToAppStorage = async ( filePath: string, newFilepath: string ): Promise<boolean | string> => (
  new Promise( ( resolve ) => {
    mkdir( dirPictures ) // doesn't throw error if directory already exists
      .then( () => {
        moveFile( filePath, newFilepath )
          .then( () => {
            resolve( true );
          } ).catch( ( error ) => {
            resolve( `${error} : error moving file from ${filePath} to: ${newFilepath}` );
          } );
      } );
  } )
);

const localizeAttributions = (
  attribution: string,
  licenseCode: string | null,
  screen: string
): string => {
  const userName = attribution.split( "," )[0];
  const name = userName.split( ") " )[1];

  let licenseText: string;

  if ( !licenseCode || licenseCode === "cc0" ) {
    licenseText = i18n.t( "attributions.all" );
  } else {
    licenseText = i18n.t( "attributions.some" );
  }

  const licenseSuffix = licenseCode ? ` (${licenseCode.toUpperCase()})` : "";

  if ( screen === "iNatStats" ) {
    return `${name} · ${licenseText}${licenseSuffix}`;
  }

  return `${userName} ${licenseText}${licenseSuffix}`;
};

const localizeAttributionsLandscape = (
  attribution: string,
  licenseCode: string | null
): string => {
  const nameAndCC = attribution.split( "," )[0];
  const userName = nameAndCC.split( ")" )[1];

  const licenseSuffix = licenseCode ? ` (${licenseCode.toUpperCase()})` : "";

  return `\u00A9${userName}${licenseSuffix}`;
};

const createBackupUri = async ( uri: string, uuid?: string | null ): Promise<string | null> => {
  let newImageName: string;

  const timestamp = namePhotoByTime();

  if ( uuid ) {
    newImageName = `${uuid}.jpg`;
  } else {
    newImageName = `${timestamp}.jpg`;
  }

  // const historicalSeekSize = 250;

  const thumbnailWidth = dimensions.width;

  try {
    const resizedImage = await resizeImage( uri, thumbnailWidth, thumbnailWidth ); // stored in cache

    if ( resizedImage ) {
      const backupFilepath = `${dirPictures}/${newImageName}`; // stored in document directory
      const imageMoved = await movePhotoToAppStorage( resizedImage, backupFilepath );
      if ( imageMoved ) {
        return backupFilepath;
      }
      return null;
    }
    return null;
  } catch ( e ) {
    console.log( e, "couldn't resize image" );
    return null;
  }
};

const deleteFile = ( filepath: string ): Promise<void> => {
  return unlink( filepath ).then( () => {
    console.log( "unused backup filepath deleted: ", filepath );
  } ).catch( ( err ) => {
    console.log( err.message );
  } );
};

const formatBytes = ( bytes: number, decimals: number = 2 ): string => {
  // https://stackoverflow.com/questions/15900485/correct-way-to-convert-size-in-bytes-to-kb-mb-gb-in-javascript
  if ( bytes === 0 ) {return "0 Bytes";}

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

  const i = Math.floor( Math.log( bytes ) / Math.log( k ) );

  return parseFloat( ( bytes / Math.pow( k, i ) ).toFixed( dm ) ) + " " + sizes[i];
};

const checkPhotoSize = async ( file: string ): Promise<string> => {
  // this returns size in bytes
  const stats = await stat( file );
  return formatBytes( Number( stats.size ) );
};

export {
  checkForPhotoMetaData,
  checkPhotoSize,
  createBackupUri,
  deleteFile,
  localizeAttributions,
  localizeAttributionsLandscape,
  movePhotoToAppStorage,
  resizeImage,
  writeToDebugLog,
};
