import { CameraRoll } from "@react-native-camera-roll/camera-roll";
import { useFocusEffect, useIsFocused, useNavigation } from "@react-navigation/native";
import isNumber from "lodash/isNumber";
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  Image,
  Platform,
  TouchableOpacity,
  View,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import type { CapturePhotoSettings } from "react-native-vision-camera";
import { CommonResolutions } from "react-native-vision-camera";
import type { Prediction } from "vision-camera-plugin-inatvision";

import { LogLevels, logToApi } from "../../../api/log";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { log } from "../../../react-native-logs.config";
import { imageStyles, viewStyles } from "../../../styles/camera/arCamera";
import { colors } from "../../../styles/global";
import {
  checkSavePermissions,
} from "../../../utility/androidHelpers.android";
import {
  handleLog,
  showCameraSaveFailureAlert,
} from "../../../utility/cameraHelpers";
import { createTimestamp } from "../../../utility/dateHelpers";
import { checkIfCameraLaunched, savePostingSuccess } from "../../../utility/deviceSettings";
import { resetRouter } from "../../../utility/navigationHelpers";
import { fetchImageLocationOrErrorCode } from "../../../utility/resultsHelpers";
import WarningModal from "../../Modals/WarningModal";
import type { RootStackScreenProps } from "../../Navigation/types";
import { useCameraLocationPreference } from "../../Providers/CameraLocationPreferenceProvider";
import { useObservation } from "../../Providers/ObservationProvider";
import { useUser } from "../../Providers/UserLoginProvider";
import Modal from "../../UIComponents/Modals/Modal";
import CameraError from "../CameraError";
import ARCameraOverlay from "./ARCameraOverlay";
import type { CameraFailure, CameraState } from "./cameraState";
import { isLive, loading, predictionsIn, transition } from "./cameraState";
import type { ErrorMessage } from "./FrameProcessorCamera";
import FrameProcessorCamera from "./FrameProcessorCamera";
import { useCameraDevice,
  useCameraPermission,
  useLocation,
  usePhotoOutput,
} from "./helpers/visionCameraWrapper";
import { TOAST } from "./toast";

const logger = log.extend( "ARCamera.js" );

export type SortedPrediction = Omit<Prediction, "score" | "vision_score" | "geo_score">

interface Filter {
  taxonId: string | null;
  negativeFilter: boolean;
}

interface HandledPhoto {
  predictions: SortedPrediction[];
  uri: string;
}

const ARCamera = ( ) => {
  useEffect( () => {
    logger.debug( "Uses vision camera" );
  }, [] );

  const isFocused = useIsFocused( );
  const navigation = useNavigation<RootStackScreenProps<"Camera">["navigation"]>( );
  const { startObservationWithImage, setObservation } = useObservation();
  const [state, setState] = useState<CameraState>( loading );
  const [{ taxonId, negativeFilter }, setFilter] = useState<Filter>( { taxonId: null, negativeFilter: false } );

  const [cameraPosition, setCameraPosition] = useState<"front" | "back">( "back" );
  const backDevice = useCameraDevice( "back", {
    physicalDevices: [
      "ultra-wide-angle",
      "wide-angle",
      "telephoto",
    ],
  } );
  const frontDevice = useCameraDevice( "front" );
  let device = cameraPosition === "back" ? backDevice : frontDevice;
  // If there is no back camera, use the front camera
  if ( !backDevice ) {
    device = frontDevice;
  }

  const hasFlash = device?.hasFlash;
  const initialPhotoOptions = {
    // We had this set to true in Seek but received many reports of it not respecting OS-wide sound
    // level and scared away wildlife. So maybe better to just disable it.
    enableShutterSound: false,
    ...( hasFlash && { flashMode: "off" } as const ),
  } as const;
  const [takePhotoOptions, setTakePhotoOptions] = useState<CapturePhotoSettings>( initialPhotoOptions );
  const [visibleToast, setVisibleToast] = useState( TOAST.NONE );
  
  const location = useLocation();
  const { hasPermission, requestPermission } = location;
  useEffect( () => {
    if ( !hasPermission ) {
      requestPermission();
    }
  }, [hasPermission, requestPermission] );

  const { userDisabledLocation, setUserDisabledLocation } = useCameraLocationPreference();
  const useLocation2 = hasPermission && !userDisabledLocation;

  const toggleLocation = () => {
    if ( !hasPermission ) {
      return;
    }
    setUserDisabledLocation( ( prev ) => !prev );
    // Always show status when button is pressed
    setVisibleToast( useLocation2 ? TOAST.LOCATION_OFF : TOAST.LOCATION_ON );
  };

  const handleToastEnd = useCallback( () => {
    setVisibleToast( TOAST.NONE );
  }, [] );

  // determines whether or not to fetch untruncated coords or precise coords for posting to iNat
  const { login } = useUser( );

  // As of react-native-worklets-core v1.3.3 there is a discrepancy in the way objects are returned from
  // worklets. The "object" returned is not possible to be used with ...spread syntax or Object.assign which
  // we are using in other places that reference these prediction objects here after thy are attached to a
  // taken photo.
  const sortedPredictions = predictionsIn( state )
    .map( ( p: Prediction ) => ( {
      name: p.name,
      rank_level: p.rank_level,
      combined_score: p.combined_score,
      taxon_id: p.taxon_id,
      ancestor_ids: p.ancestor_ids,
      rank: p.rank,
    } ) )
    .sort( ( a, b ) => b.rank_level - a.rank_level );
  const lowestRankPrediction = sortedPredictions[sortedPredictions.length - 1];

  const [showModal, setShowModal] = useState( false );
  const speciesTimeoutSet = useSharedValue( false );

  const flipCamera = () => {
    const newPosition = cameraPosition === "back" ? "front" : "back";
    setCameraPosition( newPosition );
  };

  const toggleFlash = ( ) => {
    setTakePhotoOptions( {
      ...takePhotoOptions,
      flashMode: takePhotoOptions.flashMode === "on"
        ? "off"
        : "on",
    } );
    setVisibleToast( takePhotoOptions.flashMode === "on" ? TOAST.FLASH_OFF : TOAST.FLASH_ON );
  };

  const fail = useCallback( ( error: CameraFailure ) => {
    setState( ( current ) => transition( current, { type: "fail", error } ) );
  }, [] );

  const restart = useCallback( ( ) => {
    setState( ( current ) => transition( current, { type: "restart" } ) );
  }, [] );

  const navigateToResults = useCallback( async ( uri: string, predictions: SortedPrediction[] ) => {
    const userImage = {
      time: createTimestamp( ), // add current time to AR camera photos
      uri,
      predictions,
    };

    // AR camera photos don't come with a location
    // especially when user has location permissions off
    // this is also needed for ancestor screen, species nearby
    const { image, errorCode } = await fetchImageLocationOrErrorCode( userImage, login );
    const hasCoordinates = isNumber( image?.latitude ) && isNumber( image?.longitude );
    logToApi( {
      level: LogLevels.INFO,
      message: `hasCoordinates ${hasCoordinates}`,
      context: "takePhoto",
    } ).catch( ( logError ) => logger.error( "logToApi failed:", logError ) );
    const rankLevel = image?.predictions.sort( ( a, b ) => a.rank_level - b.rank_level )[0]?.rank_level || 100;
    logToApi( {
      level: LogLevels.INFO,
      message: `rankLevel ${rankLevel}`,
      context: "takePhoto rankLevel",
    } ).catch( ( logError ) => logger.error( "logToApi failed:", logError ) );
    logger.debug( "fetchImageLocationOrErrorCode resolved" );
    startObservationWithImage( { ...image, errorCode, arCamera: true }, () => {
      navigation.navigate( "Drawer", {
        screen: "Match",
      } );
    } );
  }, [startObservationWithImage, navigation, login] );

  const handleCameraRollSaveError = useCallback( async ( uri: string, predictions: SortedPrediction[], e: unknown ) => {
    // react-native-cameraroll does not yet have granular detail about read vs. write permissions
    // but there's a pull request for it as of March 2021

    await showCameraSaveFailureAlert( e, uri );
    navigateToResults( uri, predictions );
  }, [navigateToResults] );

  const savePhoto = useCallback( async ( photo: HandledPhoto ) => {
    // One quirk of CameraRoll is that if you want to write to an album, you
    // need readwrite permission, but since version 2.17.0 we don't want to
    // ask for that anymore, and use *add only* permission only.
    CameraRoll.save( photo.uri, { } )
      .then( ( uri: string ) => {
        logger.debug( "CameraRoll.save resolved" );
        // A placeholder uri means we don't know the real URI, probably b/c we
        // only had write permission so we were able to write the photo to the
        // camera roll but not read anything about it. Keep in mind this is just
        // a hack around a bug in CameraRoll. See our fork of @react-native-camera-roll
        const uriForResults = ( uri && !uri.match( /placeholder/ ) ) ? uri : photo.uri;
        navigateToResults( uriForResults, photo.predictions );
      } )
      .catch( ( e ) => handleCameraRollSaveError( photo.uri, photo.predictions, e ) );
  }, [handleCameraRollSaveError, navigateToResults] );

  const filterByTaxonId = useCallback( ( id: string | null, filter: boolean ) => {
    setFilter( { taxonId: id, negativeFilter: filter } );
    setState( ( current ) => ( isLive( current ) ? transition( current, { type: "changeFilter" } ) : current ) );
  }, [] );

  const openGallery = ( ) => {
    setState( ( current ) => ( isLive( current ) ? transition( current, { type: "openGallery" } ) : current ) );
  };

  const closeGallery = ( ) => {
    setState( ( current ) => (
      current.status === "inGallery" ? transition( current, { type: "closeGallery" } ) : current
    ) );
  };

  const handleTaxaDetected = ( event: { predictions: Prediction[] } ) => {
    const { predictions } = event;

    // a frame can still be on its way when the user takes a photo or opens the gallery
    if ( !isLive( state ) ) {
      return;
    }
    // don't bother with trying to set predictions if a species timeout is in place
    if ( speciesTimeoutSet.value && state.status !== "loading" ) {
      return;
    }

    // not looking at kingdom or phylum as we are currently not displaying results for those ranks
    const wantedRanks = ["species", "genus", "family", "order", "class"];
    let wantedPredictions = predictions.filter( p => p.rank !== undefined && wantedRanks.includes( p.rank ) );
    const unwantedTaxa = [1044608, 1044607, 973699, 152504, 1128037];
    wantedPredictions = wantedPredictions.filter( p => !unwantedTaxa.includes( p.taxon_id ) );

    setState( ( current ) => (
      isLive( current ) ? transition( current, { type: "detect", predictions: wantedPredictions } ) : current
    ) );

    // Find species prediction
    const speciesPredictions = predictions.filter( p => p.rank === "species" );
    if ( speciesPredictions.length > 0 ) {
      // this block keeps the last species seen displayed for 2.5 seconds
      speciesTimeoutSet.value = true;
      setTimeout( () => {
        speciesTimeoutSet.value = false;
      }, 2500 );
    }
  };

  const handleCameraError = useCallback( ( event: ErrorMessage ) => {
    fail( { type: "camera", reason: event.nativeEvent.error } );
  }, [fail] );

  const handleClassifierError = ( event: ErrorMessage ) => {
    fail( { type: "classifier", reason: event.nativeEvent.error } );
  };

  const requestAndroidSavePermissions = useCallback( ( photo: HandledPhoto ) => {
    const checkPermissions = async ( ) => {
      const result = await checkSavePermissions( );
      logger.debug( `checkSavePermission resolved with: ${result}` );

      if ( result === "gallery" ) {
        savePhoto( photo );
      } else {
        savePhoto( photo );
      }
    };
    // on Android, this permission check will pop up every time; on iOS it only pops up first time a user opens camera
    checkPermissions( );
  }, [savePhoto] );

  const photoOutput = usePhotoOutput( {
    qualityPrioritization: "speed",
    targetResolution: CommonResolutions.HIGHEST_16_9,
  } );
  const visionCameraTakePhoto = useCallback( async ( callback: ( photo: HandledPhoto ) => void ) => {
    // Local copy of all predictions, so we can pass them to the photo after taking it
    const predictions = [...sortedPredictions];

    try {
      const photo = await photoOutput.capturePhotoToFile( {
        ...takePhotoOptions,
        location: location.currentLocation,
      }, {
        // pauseAfterCapture: true, would pause the classifier after taking a photo in legacy camera
        // setting the camera as inactive here is the closest thing to that, although there is a small delay visible
        // TODO: if the delay is too frustrating to users we would need to patch this into react-native-vision-camera directly
        onDidCapturePhoto: () => setState( ( current ) => (
          current.status === "capturing" ? transition( current, { type: "capture" } ) : current
        ) ),
      } );
      // Use last prediction as the prediction for the photo, in legacy camera this was given by the classifier callback
      const photoWithPredictions = {
        predictions: predictions,
        uri: photo.filePath,
      }
      callback( photoWithPredictions );
    } catch( e ) {
      const err = e instanceof Error ? e : undefined;
      logToApi( {
        level: LogLevels.ERROR,
        context: "ARCamera.tsx",
        message: err?.message ?? String( e ),
        errorType: err?.constructor.name,
        backtrace: err?.stack,
      } );
      fail( { type: "take", reason: String( e ) } );
    }
  }, [sortedPredictions, fail, takePhotoOptions, location, photoOutput] );

  const takePicture = useCallback( async () => {
    if ( state.status !== "scanning" ) {
      return;
    }
    setState( ( current ) => (
      current.status === "scanning" ? transition( current, { type: "pressShutter" } ) : current
    ) );

    if ( Platform.OS === "ios" ) {
      await visionCameraTakePhoto( ( photo: HandledPhoto ) => savePhoto( photo ) );
    } else if ( Platform.OS === "android" ) {
      await visionCameraTakePhoto( ( photo: HandledPhoto ) => requestAndroidSavePermissions( photo ) );
    }
  }, [
    savePhoto,
    requestAndroidSavePermissions,
    visionCameraTakePhoto,
    state,
  ] );

  const {
    status,
    hasPermission: hasCameraPermission,
    requestPermission: requestCameraPermission,
  } = useCameraPermission();
  useFocusEffect(
    useCallback( () => {
      // reset when camera loads, not when leaving page, for quicker transition
      restart();

      // Checking camera permission status, if granted set it and return
      console.log(
        `Camera permission status: hasCameraPermission is ${hasCameraPermission}`,
      );
      if ( !hasCameraPermission ) {
        console.log( "Requesting camera permission..." );
        requestCameraPermission();
      }
      if ( status === "denied" ) {
        // If the user has not granted permission we have to show an error message
        fail( { type: "permissions" } );
      }
    }, [
      status,
      hasCameraPermission,
      fail,
      restart,
      requestCameraPermission,
    ] ),
  );
  
  const closeModal = useCallback( ( ) => setShowModal( false ), [] );

  useEffect( ( ) => {
    const checkForFirstCameraLaunch = async ( ) => {
      const isFirstLaunch = await checkIfCameraLaunched( );
      if ( isFirstLaunch ) {
        setShowModal( true );
      }
    };

    const unsubscribe = navigation.addListener( "focus", ( ) => {
      setObservation( null );
      checkForFirstCameraLaunch( );
    } );

    return unsubscribe;
  }, [navigation, setObservation] );

  useFocusEffect(
    useCallback( ( ) => {
      let active = true;

      if ( active ) {
        // reset user ability to post to iNat from Match Screen
        savePostingSuccess( false );
      }

      return ( ) => {
        active = false;
      };
    }, [] )
  );

  const navHome = ( ) => resetRouter( navigation );
  const navToSettings = () =>
    navigation.navigate( "Drawer", {
      screen: "Settings",
    } );


  const confidenceThresholdNumber = 70;

  if ( !isFocused ) {
    // this is necessary for camera to load properly in iOS
    // if removed, it means a user will see a frozen camera preview the second
    // time they try to navigate to the camera (like, after the match screen)
    return null;
  }

  const renderCamera = () => {
    if ( !device ) {
      return null;
    }
    if ( !hasCameraPermission ) {
      return null;
    }
    return (
      <FrameProcessorCamera
        device={device}
        confidenceThreshold={confidenceThresholdNumber}
        onCameraError={handleCameraError}
        // onCameraPermissionMissing was an empty callback
        onClassifierError={handleClassifierError}
        onTaxaDetected={handleTaxaDetected}
        onLog={handleLog}
        // taxaDetectionInterval is set directly on the camera component with frameProcessorFps
        filterByTaxonId={taxonId}
        negativeFilter={negativeFilter}
        // type is replaced with logic in FrameProcessorCamera
        isActive={state.status !== "captured" && state.status !== "inGallery"}
        useLocation={useLocation2}
        hasPermission={hasPermission}
        photoOutput={photoOutput}
      />
    );
  };

  return (
    <View style={viewStyles.container}>
      {renderCamera()}
      <Modal
        showModal={showModal}
        closeModal={closeModal}
        modal={<WarningModal closeModal={closeModal} />}
      />
      {state.status === "failed" ? (
        <CameraError error={state.error} />
      ) : (
        <ARCameraOverlay
          prediction={lowestRankPrediction}
          pictureTaken={state.status === "capturing" || state.status === "captured"}
          takePicture={takePicture}
          cameraLoaded={state.status !== "loading"}
          filterByTaxonId={filterByTaxonId}
          openGallery={openGallery}
          closeGallery={closeGallery}
          flipCamera={flipCamera}
          hasFlash={hasFlash}
          takePhotoOptions={takePhotoOptions}
          toggleFlash={toggleFlash}
          visibleToast={visibleToast}
          toggleLocation={toggleLocation}
          useLocation={useLocation2}
          handleToastEnd={handleToastEnd}
        />
      )}
      <TouchableOpacity
        accessibilityLabel={i18n.t( "accessibility.back" )}
        accessible
        onPress={navHome}
        style={[viewStyles.backButton, viewStyles.shadow]}
      >
        <Image source={icons.closeWhite} />
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityLabel={i18n.t( "menu.settings" )}
        accessible
        onPress={navToSettings}
        style={[viewStyles.settingsButton, viewStyles.shadow]}
      >
        <Image
          tintColor={colors.white}
          style={imageStyles.settingsIcon}
          source={icons.menuSettings}
        />
      </TouchableOpacity>
    </View>
  );
};

export default ARCamera;
