import { useNavigation } from "@react-navigation/native";
import React, {
  useCallback,
  useEffect,
  useReducer,
} from "react";
import Modal from "react-native-modal";

import { checkForNewBadges } from "../../localCollection/badges";
import { checkForChallengesCompleted } from "../../localCollection/challenges";
import { speciesCount } from "../../localCollection/observations";
import { showStoreReview } from "../../localCollection/reviews";
import type { BadgePOJO, ChallengePOJO } from "../../localCollection/types";
import type { Observation } from "../../types/domain";
import assertNever from "../../utility/assertNever";
import { loadedOr } from "../../utility/asyncResult";
import { useCommonName } from "../../utility/customHooks/useCommonName";
import { setChallengeProgress, setRoute, StoredRoutes } from "../../utility/deviceSettings";
import ChallengeEarnedModal from "../Modals/ChallengeEarnedModal";
import FlagModal from "../Modals/FlagModal";
import LevelModal from "../Modals/LevelModal";
import ReplacePhotoModal from "../Modals/ReplacePhotoModal";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useSpeciesDetail } from "../Providers/SpeciesDetailProvider";
import Toasts from "../Toasts/Toasts";
import RNModal from "../UIComponents/Modals/Modal";

interface State {
  latestLevel: BadgePOJO | null;
  levelShown: boolean | null;
  badge: BadgePOJO | null;
  challenge: ChallengePOJO | null;
  challengeInProgress: ChallengePOJO | null;
  challengeShown: boolean;
  challengeModal: boolean;
  levelModal: boolean;
  replacePhotoModal: boolean | undefined;
}

enum ACTION_TYPE {
  SET_BADGES = "SET_BADGES",
  SET_CHALLENGES = "SET_CHALLENGES",
  SET_CHALLENGE_MODAL = "SET_CHALLENGE_MODAL",
  SET_LEVEL_MODAL = "SET_LEVEL_MODAL",
  CLOSE_REPLACE_PHOTO_MODAL = "CLOSE_REPLACE_PHOTO_MODAL",
  OPEN_REPLACE_PHOTO_MODAL = "OPEN_REPLACE_PHOTO_MODAL",
}

type Action =
  | { type: ACTION_TYPE.SET_BADGES; latestLevel: BadgePOJO | null; latestBadge: BadgePOJO | null }
  | { type: ACTION_TYPE.SET_CHALLENGES; challenge: ChallengePOJO | null; challengeInProgress: ChallengePOJO | null }
  | { type: ACTION_TYPE.SET_CHALLENGE_MODAL; challengeModal: boolean; challengeShown: boolean }
  | { type: ACTION_TYPE.SET_LEVEL_MODAL; levelModal: boolean; levelShown: boolean }
  | { type: ACTION_TYPE.CLOSE_REPLACE_PHOTO_MODAL }
  | { type: ACTION_TYPE.OPEN_REPLACE_PHOTO_MODAL };

interface Props {
  observation: Observation;
  screenType: string;
  closeFlagModal: ( misidentified: boolean ) => void;
  setNavigationPath: ( path: string | null ) => void;
  flagModal: boolean;
  navPath: string | null;
  scientificNames: boolean;
}

function reducer( state: State, action: Action ): State {
  switch ( action.type ) {
    case ACTION_TYPE.SET_BADGES:
      return {
        ...state,
        latestLevel: action.latestLevel,
        badge: action.latestBadge,
        replacePhotoModal: false,
      };
    case ACTION_TYPE.SET_CHALLENGES:
      return {
        ...state,
        challenge: action.challenge,
        challengeInProgress: action.challengeInProgress,
        replacePhotoModal: false,
      };
    case ACTION_TYPE.SET_CHALLENGE_MODAL:
      return {
        ...state,
        challengeModal: action.challengeModal,
        challengeShown: action.challengeShown,
        replacePhotoModal: false,
      };
    case ACTION_TYPE.SET_LEVEL_MODAL:
      return {
        ...state,
        levelModal: action.levelModal,
        levelShown: action.levelShown,
        replacePhotoModal: false,
      };
    case ACTION_TYPE.CLOSE_REPLACE_PHOTO_MODAL:
      return {
        ...state,
        replacePhotoModal: false,
      };
    case ACTION_TYPE.OPEN_REPLACE_PHOTO_MODAL:
      return {
        ...state,
        replacePhotoModal: true,
      };
    default:
      return assertNever( action );
  }
}

const initialState = {
  latestLevel: null,
  levelShown: null,
  badge: null,
  challenge: null,
  challengeInProgress: null,
  challengeShown: false,
  challengeModal: false,
  levelModal: false,
  replacePhotoModal: undefined,
};

const MatchModals = ( {
  observation,
  screenType,
  closeFlagModal,
  setNavigationPath,
  flagModal,
  navPath,
  scientificNames,
}: Props ) => {
  const { setId } = useSpeciesDetail( );
  const navigation = useNavigation<DrawerStackScreenProps<"Match">["navigation"]>( );
  const taxon = observation && observation.taxon;
  const seenDate = taxon && taxon.seenDate;
  const taxaId = taxon && taxon.taxaId;

  const commonName = loadedOr( useCommonName( taxaId ), undefined );

  const [state, dispatch] = useReducer( reducer, initialState );
  const {
    levelShown,
    latestLevel,
    badge,
    challengeInProgress,
    challenge,
    challengeShown,
    levelModal,
    challengeModal,
    replacePhotoModal,
  } = state;

  const closeChallengeModal = ( ) => dispatch( { type: ACTION_TYPE.SET_CHALLENGE_MODAL, challengeModal: false, challengeShown: true } );
  const closeReplacePhotoModal = ( ) => dispatch( { type: ACTION_TYPE.CLOSE_REPLACE_PHOTO_MODAL } );
  const closeLevelModal = ( ) => dispatch( { type: ACTION_TYPE.SET_LEVEL_MODAL, levelModal: false, levelShown: true } );

  useEffect( ( ) => {
    if ( levelModal ) {
      speciesCount( ).catch( ( ) => 0 ).then( ( count ) => {
        if ( count === 30 || count === 75 ) {
          // trigger review at 30 and 75 species
          showStoreReview( );
        }
      } );
    }
  }, [levelModal] );

  const navigateTo = useCallback( ( ) => {
    if ( navPath === "Camera" ) {
      setNavigationPath( null );
      navigation.reset( {
        index: 0,
        routes: [{ name: "Home" }],
      } );
      navigation.navigate( "Camera" );
    } else if ( navPath === "Species" ) {
      setNavigationPath( null );
      setId( taxaId ?? null );
      // return user to match screen
      setRoute( StoredRoutes.Match );
      // params are not actually working here, and I'm not sure why
      navigation.navigate( "Species" );
    } else if ( navPath === "Drawer" ) {
      setNavigationPath( null );
      navigation.openDrawer( );
    }
  }, [navPath, navigation, setNavigationPath, setId, taxaId] );

  const checkBadges = ( ) => {
    checkForNewBadges( ).then( ( { latestLevel: nextLevel, latestBadge } ) => {
      dispatch( { type: ACTION_TYPE.SET_BADGES, latestLevel: nextLevel, latestBadge } );
    } ).catch( ( ) => console.log( "could not check for badges" ) );
  };

  const checkChallenges = ( ) => {
    checkForChallengesCompleted( ).then( ( { challengeComplete, challengeInProgress: nextChallengeInProgress } ) => {
      dispatch( { type: ACTION_TYPE.SET_CHALLENGES, challenge: challengeComplete, challengeInProgress: nextChallengeInProgress } );
      setChallengeProgress( "none" );
    } ).catch( ( ) => console.log( "could not check for challenges" ) );
  };

  const checkModals = useCallback( ( ) => {
    if ( challenge && !challengeShown ) {
      dispatch( { type: ACTION_TYPE.SET_CHALLENGE_MODAL, challengeModal: true, challengeShown: false } );
    } else if ( latestLevel && !levelShown ) {
      dispatch( { type: ACTION_TYPE.SET_LEVEL_MODAL, levelModal: true, levelShown: false } );
    } else {
      navigateTo( );
    }
  }, [challenge, challengeShown, latestLevel, levelShown, navigateTo] );

  useEffect( ( ) => {
    let isCurrent = true;
    if ( navPath && isCurrent ) {
      checkModals( );
    }
    return ( ) => {
      isCurrent = false;
    };
  }, [navPath, checkModals] );

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      if ( screenType === "newSpecies" ) {
        checkChallenges( );
        checkBadges( );
      }
      if ( screenType === "resighted" ) {
        if ( replacePhotoModal === undefined ) {
          dispatch( { type: ACTION_TYPE.OPEN_REPLACE_PHOTO_MODAL } );
        }
      }
    } );

    return unsubscribe;
  }, [navigation, screenType, replacePhotoModal] );

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "blur", ( ) => {
      if ( screenType === "newSpecies" ) {
        setChallengeProgress( "none" );
      }
    } );

    return unsubscribe;
  }, [navigation, screenType] );

  return (
    <>
      <Toasts badge={badge} challenge={challengeInProgress} />
      {challenge && (
        <RNModal
          showModal={challengeModal}
          closeModal={closeChallengeModal}
          modal={
            <ChallengeEarnedModal
              challenge={challenge}
              closeModal={closeChallengeModal}
            />
          }
        />
      )}
      <RNModal
        showModal={levelModal}
        closeModal={closeLevelModal}
        modal={
          <LevelModal
            level={latestLevel!}
            speciesCount={latestLevel ? latestLevel.count : 0}
            closeModal={closeLevelModal}
          />
        }
      />
      <Modal
        isVisible={!!replacePhotoModal && !!taxon}
        useNativeDriverForBackdrop
        useNativeDriver
        // the following two lines prevent flickering
        // while modal is closing
        backdropTransitionOutTiming={0}
        hideModalContentWhileAnimating
      >
        <ReplacePhotoModal
          seenDate={seenDate}
          closeModal={closeReplacePhotoModal}
          commonName={commonName}
          scientificNames={scientificNames}
          taxon={taxon}
        />
      </Modal>
      <Modal isVisible={flagModal} useNativeDriverForBackdrop useNativeDriver>
        <FlagModal
          taxon={taxon}
          seenDate={seenDate}
          commonName={commonName}
          scientificNames={scientificNames}
          closeModal={closeFlagModal}
        />
      </Modal>
    </>
  );
};

export default MatchModals;
