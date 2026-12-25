import { useFocusEffect, useNavigation } from "@react-navigation/native";
import React, { useCallback, useReducer, useRef } from "react";
import { BackHandler, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import styles from "../../styles/match/match";
import assertNever from "../../utility/assertNever";
import { loadedOr } from "../../utility/asyncResult";
import { useScrollToTop } from "../../utility/customHooks";
import { useFetchUserSettings } from "../../utility/customHooks/useFetchUserSettings";
import { setGradients, setScreenType } from "../../utility/matchHelpers";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useObservation } from "../Providers/ObservationProvider";
import Footer from "../UIComponents/Footer";
import Padding from "../UIComponents/Padding";
import TopSpacer from "../UIComponents/TopSpacer";
import MatchContainer from "./MatchContainer";
import MatchFooter from "./MatchFooter";
import MatchHeader from "./MatchHeader";
import MatchModals from "./MatchModals";

interface State {
  navPath: string | null;
  flagModal: boolean;
  // written on CLOSE_FLAG but never read; the screen uses the computed screenType
  screenType?: string;
}

type Action =
  | { type: "SET_NAV_PATH"; path: string | null }
  | { type: "OPEN_FLAG_MODAL" }
  | { type: "CLOSE_FLAG"; screenType: string };

const MatchScreen = ( ) => {
  const { observation } = useObservation();
  const scrollView = useRef<ScrollView>( null );
  const navigation = useNavigation<DrawerStackScreenProps<"Match">["navigation"]>( );
  const settings = loadedOr( useFetchUserSettings( ), null );
  const scientificNames = !!settings?.scientificNames;
  const taxon = observation?.taxon;
  const seenDate = taxon && taxon.seenDate;

  // move this out of state, so can navigate with .navigate instead of .push
  const screenType = setScreenType( taxon, seenDate );


  const [state, dispatch] = useReducer( ( prevState: State, action: Action ): State => {
    switch ( action.type ) {
      case "SET_NAV_PATH":
        return { ...prevState, navPath: action.path };
      case "OPEN_FLAG_MODAL":
        return { ...prevState, flagModal: true };
      case "CLOSE_FLAG":
        return { ...prevState, flagModal: false, screenType: action.screenType };
      default:
        return assertNever( action );
    }
  }, {
    navPath: null,
    flagModal: false,
  } );

  const { navPath, flagModal } = state;

  useScrollToTop( scrollView, navigation );

  const openFlagModal = ( ) => dispatch( { type: "OPEN_FLAG_MODAL" } );

  const closeFlagModal = useCallback( ( showFailure: boolean ) => {
    if ( showFailure ) {
      dispatch( { type: "CLOSE_FLAG", screenType: "unidentified" } );
    } else {
      dispatch( { type: "CLOSE_FLAG", screenType } );
    }
  }, [screenType] );

  const setNavigationPath = useCallback( ( path: string | null ) => dispatch( { type: "SET_NAV_PATH", path } ), [] );

  useFocusEffect(
    useCallback( () => {
      const onBackPress = () => {
        setNavigationPath( "Camera" );
        return true;
      };

      const backHandler = BackHandler.addEventListener( "hardwareBackPress", onBackPress );

      return () => backHandler.remove();
    }, [setNavigationPath] )
  );

  const speciesIdentified = screenType === "resighted" || screenType === "newSpecies";
  const { gradientDark } = setGradients( screenType );

  if ( !observation ) {
    return null;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: gradientDark }]} edges={["top"]}>
      <MatchModals
        observation={observation}
        screenType={screenType}
        flagModal={flagModal}
        closeFlagModal={closeFlagModal}
        navPath={navPath}
        setNavigationPath={setNavigationPath}
        scientificNames={scientificNames}
      />
      <ScrollView ref={scrollView} contentContainerStyle={styles.whiteContainer}>
        <TopSpacer backgroundColor={gradientDark} />
        <MatchHeader
          observation={observation}
          screenType={screenType}
          setNavigationPath={setNavigationPath}
        />
        <MatchContainer
          observation={observation}
          screenType={screenType}
          setNavigationPath={setNavigationPath}
          scientificNames={scientificNames}
        />
        <Padding />
      </ScrollView>
      {speciesIdentified
        ? <MatchFooter openFlagModal={openFlagModal} setNavigationPath={setNavigationPath} />
        : <Footer />}
    </SafeAreaView>
  );
};

export default MatchScreen;
