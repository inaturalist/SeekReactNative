import { useFocusEffect, useNavigation } from "@react-navigation/native";
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";
import { BackHandler } from "react-native";

import { checkForNumSuccessfulUploads, markUploadsAsSeen, pendingUploads } from "../../localCollection/uploads";
import { checkIfCardShown } from "../../utility/deviceSettings";
import { cleanupLogFiles } from "../../utility/logManagementHelpers";
import GetStarted from "../Modals/GetStarted";
import type { DrawerStackScreenProps } from "../Navigation/types";
import DonateCard from "../UIComponents/Cards/DonateCard";
import RNModal from "../UIComponents/Modals/Modal";
import ScrollNoHeader from "../UIComponents/Screens/ScrollNoHeader";
import Announcements from "./Announcements/Announcements";
import ChallengeCard from "./Challenges/ChallengeCard";
import INatCard from "./INatCard/iNatCard";
import SeekYearInReviewCard from "./SeekYearInReview/SeekYearInReviewCard";
import SpeciesNearby from "./SpeciesNearby/SpeciesNearby";
import UploadStatus from "./UploadStatus";

const HomeScreen = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Home">["navigation"]>( );
  const [showModal, setModal] = useState( false );
  const [showUploadCard, setShowUploadCard] = useState( false );
  const [successfulUploads, setSuccessfulUploads] = useState( 0 );
  const [numPendingUploads, setNumPendingUploads] = useState( 0 );
  const [uploadCardKey, setUploadCardKey] = useState( 0 );

  const openModal = ( ) => setModal( true );
  const closeModal = ( ) => setModal( false );
  const closeCard = useCallback( ( ) => setShowUploadCard( false ), [] );

  const updateSuccessfulUploads = ( num: number ) => setSuccessfulUploads( num );

  useEffect( ( ) => {
    const checkForFirstLaunch = async ( ) => {
      // also adding some other app startup type things in here
      // that don't need to run in App.js or Splash.js
      void cleanupLogFiles( );
      const isFirstLaunch = await checkIfCardShown( );
      if ( isFirstLaunch ) {
        openModal( );
      }
    };
    void checkForFirstLaunch( );
  }, [] );

  useFocusEffect(
    useCallback( ( ) => {
      const onBackPress = ( ) => {
        // Do not react to back button press => let react-navigation handle it, i.e. since we are on home srceen it closes the app
        return false;
      };

      const backHandler = BackHandler.addEventListener( "hardwareBackPress", onBackPress );

      return ( ) => backHandler.remove();
    }, [] )
  );

  // need to do this on home screen since it changes the styling of SpeciesNearby and status bar
  const checkUploads = useCallback( async ( ) => {
    const numUnseenUploads = await checkForNumSuccessfulUploads( );

    if ( numUnseenUploads > 0 ) {
      setShowUploadCard( true );
      setNumPendingUploads( 0 );
      setSuccessfulUploads( numUnseenUploads );
      // the card marks only the uploads it finishes itself
      void markUploadsAsSeen( );
    } else {
      const numPending = ( await pendingUploads( ) ).length;
      if ( numPending > 0 ) {
        // reset the card, since it may still show the result of an earlier upload
        setShowUploadCard( true );
        setSuccessfulUploads( 0 );
        setNumPendingUploads( numPending );
        setUploadCardKey( key => key + 1 );
      }
    }
  }, [] );

  const recountUploads = useCallback( ( ) => {
    // stays closed when there is nothing left to tell
    setShowUploadCard( false );
    void checkUploads( );
  }, [checkUploads] );

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      void checkUploads( );
    } );

    return unsubscribe;
  }, [navigation, checkUploads] );

  return (
    <ScrollNoHeader showUploadCard={showUploadCard}>
      <RNModal
        showModal={showModal}
        closeModal={closeModal}
        modal={<GetStarted closeModal={closeModal} />}
      />
      {showUploadCard && (
        <UploadStatus
          key={uploadCardKey}
          successfulUploads={successfulUploads}
          numPendingUploads={numPendingUploads}
          updateSuccessfulUploads={updateSuccessfulUploads}
          closeCard={closeCard}
          recountUploads={recountUploads}
        />
      )}
      <SpeciesNearby />
      <Announcements />
      <SeekYearInReviewCard />
      <ChallengeCard />
      <INatCard />
      <DonateCard />
    </ScrollNoHeader>
  );
};

export default HomeScreen;
