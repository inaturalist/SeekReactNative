import { DocumentDirectoryPath, exists, readFile } from "@dr.pogodin/react-native-fs";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { dirPictures } from "../dirStorage";

const useUserPhoto = ( item: {
  taxon: {
    defaultPhoto?: {
      backupUri?: string | null;
      mediumUrl?: string | null;
      lastUpdated?: Date | null;
    } | null;
  } | null;
  uuidString?: string | null;
 } | null ): { uri: string } | null => {
   const [photo, setPhoto] = useState<{ uri: string } | null>( null );

   const checkForSeekV2Photos = useCallback( ( isCurrent: boolean ) => {
     if ( !item ) {
       return;
     }
     const defaultPhoto = item.taxon?.defaultPhoto;
     if ( !defaultPhoto ) {
       return;
     }

     const { backupUri, mediumUrl } = defaultPhoto;
     if ( backupUri ) {
       if ( Platform.OS === "ios" ) {
         const uri = backupUri.split( "Pictures/" );
         const backupFilepath = `${dirPictures}/${uri[1]}`;
         if ( isCurrent ) {
           setPhoto( { uri: backupFilepath } );
         }
       } else {
         readFile( backupUri, { encoding: "base64" } ).then( ( encodedData ) => {
           if ( isCurrent ) {
             setPhoto( { uri: `data:image/jpeg;base64,${encodedData}` } );
           }
         } ).catch( ( e ) => console.log( "Error reading backupUri file in hooks:", e ) );
       }
     } else if ( mediumUrl ) {
       if ( isCurrent ) {
         setPhoto( { uri: mediumUrl } );
       }
     }
   }, [item] );

   const checkV1 = useCallback( async ( uuidString: string | null | undefined, isCurrent: boolean ) => {
     const seekv1Photos = `${DocumentDirectoryPath}/large`;
     const photoPath = `${seekv1Photos}/${uuidString}`;

     try {
       const isv1Photo = await exists( photoPath );

       if ( isv1Photo ) {
         readFile( photoPath, { encoding: "base64" } ).then( ( encodedData ) => {
           if ( isCurrent ) {
             setPhoto( { uri: `data:image/jpeg;base64,${encodedData}` } );
           }
         } ).catch( () => checkForSeekV2Photos( isCurrent ) );
       } else {
         // this is the one being fetched in test device
         checkForSeekV2Photos( isCurrent );
       }
     } catch ( e ) {
       console.log( e, "error checking for v1 photo existence" );
     }
   }, [checkForSeekV2Photos] );

   useEffect( () => {
     let isCurrent = true;
     if ( item !== null ) {
       if ( Platform.OS === "ios" ) {
         checkV1( item.uuidString, isCurrent );
       } else {
         checkForSeekV2Photos( isCurrent );
       }
     } else {
       setPhoto( null );
     }
     return () => {
       isCurrent = false;
     };
   }, [checkForSeekV2Photos, checkV1, item] );

   return photo;
 };

export { useUserPhoto };
