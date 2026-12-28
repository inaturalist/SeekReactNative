import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import icons from "../../assets/icons";
import logos from "../../assets/logos";
import i18n from "../../i18n";
import type { UploadObservationPOJO } from "../../localCollection/types";
import { markCurrentUploadAsSeen, pendingUploads } from "../../localCollection/uploads";
import { colors } from "../../styles/global";
import { imageStyles, textStyles, viewStyles } from "../../styles/home/uploadStatus";
import { baseTextStyles } from "../../styles/textStyles";
import assertNever from "../../utility/assertNever";
import { useInternetStatus } from "../../utility/customHooks";
import { resetRouter } from "../../utility/navigationHelpers";
import { uploadObservation } from "../../utility/uploadHelpers";
import type { UploadFailure } from "../../utility/uploadState";
import type { DrawerStackScreenProps } from "../Navigation/types";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import StyledText from "../UIComponents/StyledText";

interface Props {
  successfulUploads: number;
  numPendingUploads: number;
  updateSuccessfulUploads: ( number: number ) => void;
  closeCard: ( ) => void;
  recountUploads: ( ) => void;
}

const UploadStatus = ( {
  successfulUploads,
  numPendingUploads,
  updateSuccessfulUploads,
  closeCard,
  recountUploads,
}: Props ) => {
  // progress bar adapted from: https://blog.logrocket.com/how-to-build-a-progress-bar-with-react-native/
  const navigation = useNavigation<DrawerStackScreenProps<"Home">["navigation"]>( );
  const progress = useSharedValue( 0 );
  const animatedStyle = useAnimatedStyle( ( ) => ( {
    width: `${progress.value}%`,
  } ) );
  const uploadStarted = useRef( false );
  const [error, setError] = useState<UploadFailure | null>( null );
  const internet = useInternetStatus( );
  const isMounted = useRef( true );

  useEffect( ( ) => {
    isMounted.current = true;
    return ( ) => {
      isMounted.current = false;
    };
  }, [] );

  const setUploadText = ( ) => {
    if ( successfulUploads > 0 ) {
      return i18n.t( "post_to_inat_card.x_observations_uploaded", { count: successfulUploads } );
    } else if ( internet === true && !error ) {
      return i18n.t( "post_to_inat_card.uploading_x_observations", { count: numPendingUploads } );
    } else {
      return i18n.t( "post_to_inat_card.x_observations_to_upload", { count: numPendingUploads } );
    }
  };

  const errorText = ( failure: UploadFailure ) => {
    if ( internet === false ) {
      return i18n.t( "post_to_inat_card.error_internet" );
    }
    switch ( failure.type ) {
      case "timeout":
        return i18n.t( "post_to_inat_card.error_internet" );
      case "downtime":
        return i18n.t( "post_to_inat_card.error_downtime", { count: failure.numOfHours } );
      case "login":
        return i18n.t( "post_to_inat_card.error_login" );
      case "unknown":
        // this covers the case where a user loses internet after landing on home screen
        // when uploads have already started
        return failure.errorText === "Network request failed"
          ? i18n.t( "post_to_inat_card.error_internet" )
          : i18n.t( "post_to_inat_card.error_unknown", { errorText: failure.errorText } );
      default:
        return assertNever( failure );
    }
  };

  useEffect( ( ) => {
    let isCurrent = true;
    let completedProgress = 0;
    let currentUploads = 0;
    const tick = 100 / numPendingUploads;

    const beginUpload = async ( observation: UploadObservationPOJO ) => {
      const upload = await uploadObservation( observation );

      // the card can be replaced by a new one while uploads are in progress
      if ( !isMounted.current ) {
        return;
      }

      switch ( upload.status ) {
        case "uploaded":
          completedProgress += tick;
          currentUploads += 1;

          progress.set( withTiming( completedProgress, { duration: 100 } ) );
          void markCurrentUploadAsSeen( observation );

          if ( currentUploads === numPendingUploads ) {
            updateSuccessfulUploads( currentUploads );
          }
          break;
        case "failed":
          setError( upload.error );
          break;
        default:
          assertNever( upload );
      }
    };

    const checkUploads = async ( ) => {
      const pending = await pendingUploads( );
      // an upload ended after numPendingUploads was counted, so this card would wait for it forever
      if ( isMounted.current && pending.length !== numPendingUploads ) {
        recountUploads( );
        return;
      }
      pending.forEach( observation => beginUpload( observation ) );
    };

    if ( numPendingUploads > 0 && !uploadStarted.current ) {
      // only check uploads once
      if ( isCurrent ) {
        // no progress reset needed: HomeScreen remounts this card (key) for each new batch
        uploadStarted.current = true;
        void checkUploads( );
      }
    }

    return ( ) => {
      isCurrent = false;
    };
  }, [numPendingUploads, updateSuccessfulUploads, recountUploads, progress] );

  const retryUploads = ( ) => resetRouter( navigation );

  return (
    <View style={viewStyles.container}>
      {successfulUploads > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t( "accessibility.close" )}
          onPress={closeCard}
          style={viewStyles.closeButton}
        >
          <Image source={icons.closeWhite} style={imageStyles.closeIcon} />
        </Pressable>
      )}
      <View style={viewStyles.containerPadding}>
        <View style={[viewStyles.row, viewStyles.center]}>
          <Image source={logos.iNatAppIcon} style={viewStyles.iNatIcon} />
          <View>
            <StyledText style={baseTextStyles.headerWhite}>{i18n.t( "post_to_inat_card.post_to_inaturalist" )}</StyledText>
            <View style={viewStyles.row}>
              {internet !== null && <StyledText style={[baseTextStyles.bodyWhite, textStyles.text]}>{setUploadText( )}</StyledText>}
              {successfulUploads > 0 && <Image source={icons.checklist} style={imageStyles.checkmark} />}
            </View>
          </View>
        </View>
        {error && (
          <View style={viewStyles.greenButton}>
            <GreenButton
              color={colors.seekiNatGreen}
              handlePress={retryUploads}
              text="post_to_inat_card.upload_now"
            />
            <StyledText style={[baseTextStyles.bodyWhite, textStyles.errorText]}>{errorText( error )}</StyledText>
          </View>
        )}
        {( internet === true && !error ) && (
          <View style={viewStyles.progressBar}>
            {successfulUploads > 0
              ? <View style={[viewStyles.absoluteFill, viewStyles.fullWidth]} />
              : <Animated.View style={[viewStyles.absoluteFill, animatedStyle]} />}
          </View>
        )}
      </View>
    </View>
  );
};

export default UploadStatus;
