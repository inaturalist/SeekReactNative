import { useNavigation } from "@react-navigation/native";
import { getUnixTime } from "date-fns";
import React, { useState } from "react";
import {
  Image,
  Platform,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "react-native-image-picker";

import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { log } from "../../../react-native-logs.config";
import { viewStyles } from "../../../styles/camera/arCameraOverlay";
import { requestGalleryMediaPermissions } from "../../../utility/androidHelpers.android";
import { LogLevels, logToApi } from "../../../utility/apiCalls";
import { dirGeomodel, dirModel, dirTaxonomy } from "../../../utility/dirStorage";
import readExifFromMultiplePhotos from "../../../utility/parseExif";
import { checkForPhotoMetaData } from "../../../utility/photoHelpers";
import type { RootStackScreenProps } from "../../Navigation/types";
import type { ObservationImage } from "../../Providers/ObservationProvider";
import { useObservation } from "../../Providers/ObservationProvider";
import { useUser } from "../../Providers/UserLoginProvider";
import LoadingWheel from "../../UIComponents/LoadingWheel";
import InatVision from "./helpers/visionPluginWrapper";

const logger = log.extend( "GalleryButton.tsx" );

interface ExifLocation {
  latitude?: number;
  longitude?: number;
}

interface Props {
  setIsActive: ( arg0: boolean ) => void;
}

const GalleryButton = ( { setIsActive }: Props ) => {
  const { startObservationWithImage } = useObservation();
  const { login } = useUser( );
  const navigation = useNavigation<RootStackScreenProps<"Camera">["navigation"]>( );
  const [imageSelected, setImageSelected] = useState( false );

  const navigateToResults = (
    uri: string,
    time: number,
    location: ExifLocation,
    predictions: InatVision.Prediction[],
  ) => {
    const image: ObservationImage = {
      time,
      uri,
      predictions: [],
      errorCode: 0,
      latitude: null,
      longitude: null,
    };

    if ( checkForPhotoMetaData( location ) ) {
      const { latitude, longitude } = location;
      image.latitude = latitude || null;
      image.longitude = longitude || null;

      if ( login ) {
        image.preciseCoords = {
          latitude: latitude ?? null,
          longitude: longitude ?? null,
          accuracy: null,
        };
      }
    } else if ( login ) {
      image.preciseCoords = {
        latitude: null,
        longitude: null,
        accuracy: null,
      };
    }

    if ( predictions && predictions.length > 0 ) {
      image.predictions = predictions;
      const rankLevel = predictions.sort( ( a, b ) => a.rank_level - b.rank_level )[0]?.rank_level || 100;
      logToApi( {
        level: LogLevels.INFO,
        message: `rankLevel ${rankLevel}`,
        context: "getPredictionsForImage rankLevel",
      } ).catch( ( logError ) => logger.error( "logToApi failed:", logError ) );
      startObservationWithImage( image, () => {
        navigation.navigate( "Drawer", {
          screen: "Match",
        } );
      } );
    } else {
      logToApi( {
        level: LogLevels.INFO,
        message: "Online vision would have been used here, but fetching online results has been removed, " +
          "if you see this message it means that some device was not able to get offline vision.",
        context: "GalleryButton",
      } ).catch( ( logError ) => logger.error( "logToApi failed:", logError ) );
    }
  };

  const getPredictions = ( uri: string, timestamp: number, location: ExifLocation ) => {
    const path = uri.split( "file://" );
    const reactUri = Platform.OS === "android" ? path[1] : uri;

    const { latitude, longitude } = location;
    const hasLocation = latitude != null && longitude != null;
    InatVision.getPredictionsForImage( {
      version: "2.13",
      uri: reactUri,
      modelPath: dirModel,
      taxonomyPath: dirTaxonomy,
      useGeomodel: hasLocation,
      geomodelPath: dirGeomodel,
      location: hasLocation
        ? { latitude, longitude }
        : undefined,
    } )
      .then( ( result ) => {
        const { predictions } = result;
        navigateToResults( uri, timestamp, location, predictions );
      } )
      .catch( ( err ) => {
        console.log( "Error", err );
      } );
  };

  const showPhotoGallery = async () => {
    setIsActive( false );
    // Android: ACCESS_MEDIA_LOCATION must be granted before the picker copies photos,
    // or GPS EXIF is redacted from the cached copy we read later (MOB-1656).
    if ( Platform.OS === "android" ) {
      await requestGalleryMediaPermissions();
    }
    // According to the native code of the image picker library, it never rejects the promise,
    // just returns a response object with errorCode
    const response = await ImagePicker.launchImageLibrary( {
      selectionLimit: 1,
      mediaType: "photo",
      includeBase64: false,
      forceOldAndroidPhotoPicker: true,
      chooserTitle: i18n.t( "gallery.import_photos_from" ),
      presentationStyle: "overFullScreen",
    } );

    if ( !response || response.didCancel || !response.assets || response.errorCode ) {
      // User cancelled selection of photos - nothing to do here
      setIsActive( true );
      return;
    }

    setImageSelected( true );

    const asset = response.assets[0];
    const { timestamp, uri } = asset;
    if ( !uri ) {
      throw new Error( "No URI in pick photo response" );
    }

    const exif = await readExifFromMultiplePhotos( [uri] );
    const { latitude, longitude, observed_on_string } = exif;
    const location = { latitude, longitude };
    const unixTimestamp = getUnixTime( new Date( observed_on_string ?? 0 ) );
    // the picker only returns an ISO timestamp with includeExtra, Match expects unix seconds
    getPredictions( uri, timestamp ? getUnixTime( new Date( timestamp ) ) : unixTimestamp, location );
  };

  if ( imageSelected ) {
    return <View
      style={viewStyles.galleryButton}
    >
      <LoadingWheel color="white" />
    </View>;
  }

  return (
    <TouchableOpacity
        accessibilityLabel={i18n.t( "accessibility.open_gallery" )}
        accessible
        onPress={showPhotoGallery}
        style={viewStyles.galleryButton}
      >
      <Image source={icons.gallery} />
    </TouchableOpacity>
  );
};

export default GalleryButton;
