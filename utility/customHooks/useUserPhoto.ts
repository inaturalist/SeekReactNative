import { DocumentDirectoryPath, exists, readFile } from "@dr.pogodin/react-native-fs";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import type { AsyncResult, PhotoError } from "../../types/asyncResult";
import { keepLoaded } from "../asyncResult";
import { dirPictures } from "../dirStorage";

interface Item {
  taxon: {
    defaultPhoto?: {
      backupUri?: string | null;
      mediumUrl?: string | null;
      lastUpdated?: Date | null;
    } | null;
  } | null;
  uuidString?: string | null;
}

interface Photo {
  uri: string;
}

const loadSeekV2Photo = async ( item: Item ): Promise<Photo | null> => {
  const defaultPhoto = item.taxon?.defaultPhoto;
  if ( !defaultPhoto ) {
    return null;
  }

  const { backupUri, mediumUrl } = defaultPhoto;
  if ( backupUri ) {
    if ( Platform.OS === "ios" ) {
      const uri = backupUri.split( "Pictures/" );
      return { uri: `${dirPictures}/${uri[1]}` };
    }
    try {
      const encodedData = await readFile( backupUri, { encoding: "base64" } );
      return { uri: `data:image/jpeg;base64,${encodedData}` };
    } catch ( e ) {
      console.log( "Error reading backupUri file in hooks:", e );
      return null;
    }
  }
  return mediumUrl ? { uri: mediumUrl } : null;
};

const loadV1Photo = async ( item: Item ): Promise<Photo | null> => {
  const seekv1Photos = `${DocumentDirectoryPath}/large`;
  const photoPath = `${seekv1Photos}/${item.uuidString}`;

  let isv1Photo;
  try {
    isv1Photo = await exists( photoPath );
  } catch ( e ) {
    console.log( e, "error checking for v1 photo existence" );
    return null;
  }

  if ( !isv1Photo ) {
    // this is the one being fetched in test device
    return loadSeekV2Photo( item );
  }
  try {
    const encodedData = await readFile( photoPath, { encoding: "base64" } );
    return { uri: `data:image/jpeg;base64,${encodedData}` };
  } catch {
    return loadSeekV2Photo( item );
  }
};

const useUserPhoto = ( item: Item | null ): AsyncResult<Photo, PhotoError> => {
  const [photo, setPhoto] = useState<AsyncResult<Photo, PhotoError>>( { status: "loading" } );

  // reset while rendering when there is no item
  if ( item === null && photo.status !== "loading" ) {
    setPhoto( { status: "loading" } );
  }

  useEffect( () => {
    if ( item === null ) {
      return;
    }
    const load = Platform.OS === "ios" ? loadV1Photo : loadSeekV2Photo;
    // a photo that loads after the item changed is still set, as before
    void load( item ).then( ( loaded ) => {
      setPhoto( keepLoaded( loaded
        ? { status: "loaded", data: loaded }
        : { status: "failed", error: { type: "noPhoto" } } ) );
    } );
  }, [item] );

  return photo;
};

export { useUserPhoto };
