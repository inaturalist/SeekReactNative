import { useNavigation } from "@react-navigation/native";
import React, {
  useCallback,
  useEffect,
  useReducer,
  useRef,
} from "react";
import { Platform, ScrollView, StatusBar, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { viewStyles } from "../../styles/species/species";
import styles from "../../styles/uiComponents/scrollWithHeader";
import assertNever from "../../utility/assertNever";
import { loadedOr } from "../../utility/asyncResult";
import { useInternetStatus } from "../../utility/customHooks";
import { useCommonName } from "../../utility/customHooks/useCommonName";
import { checkForInternet } from "../../utility/helpers";
import type { TaxonId } from "../../utility/taxonId";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import { useSpeciesDetail } from "../Providers/SpeciesDetailProvider";
import GreenHeader from "../UIComponents/GreenHeader";
import ScrollNoHeader from "../UIComponents/Screens/ScrollNoHeader";
import { useTaxonDetails } from "./hooks/speciesDetailHooks";
import IconicTaxaName from "./IconicTaxaName";
import OfflineSpeciesContainer from "./OfflineSpeciesContainer";
import OnlineSpeciesContainer from "./OnlineSpeciesContainer";
import SpeciesHeader from "./SpeciesHeader";
import SpeciesName from "./SpeciesName";
import SpeciesPhotosLandscape from "./SpeciesPhotosLandscape";

interface State {
  error: string | null;
  selectedText: boolean;
}

enum ACTION {
  ERROR = "ERROR",
  NO_ERROR = "NO_ERROR",
  CLEAR_SELECTION = "CLEAR_SELECTION",
  HIGHLIGHT_SELECTION = "HIGHLIGHT_SELECTION"
}

type Action =
  | { type: ACTION.ERROR }
  | { type: ACTION.NO_ERROR }
  | { type: ACTION.CLEAR_SELECTION }
  | { type: ACTION.HIGHLIGHT_SELECTION };

function reducer( state: State, action: Action ) {
  switch ( action.type ) {
    case ACTION.ERROR:
      return { ...state, error: "internet" };
    case ACTION.NO_ERROR:
      return { ...state, error: null };
    case ACTION.CLEAR_SELECTION:
      return {
        ...state,
        selectedText: false,
      };
    case ACTION.HIGHLIGHT_SELECTION:
      return {
        ...state,
        selectedText: true,
      };
    default:
      return assertNever( action );
  }
}

const SpeciesDetailContent = ( { id }: { readonly id: TaxonId } ) => {
  const internet = useInternetStatus( );
  const { isLandscape, width } = useAppOrientation( );
  const columnWidth = width / 3;
  const scrollView = useRef<ScrollView>( null );
  const navigation = useNavigation<DrawerStackScreenProps<"Species">["navigation"]>( );
  const commonName = loadedOr( useCommonName( id ), undefined );
  const taxonDetails = loadedOr( useTaxonDetails( id ), null );

  const fetchedTaxonID = taxonDetails?.taxon?.id;
  const loading = fetchedTaxonID !== id;

  const photos = taxonDetails ? taxonDetails.photos : [];
  const taxon = taxonDetails ? taxonDetails.taxon : null;
  const scientificName = taxon?.scientificName;


  const [state, dispatch] = useReducer( reducer, {
    error: internet === false ? "internet" : null,
    selectedText: false,
  } );

  const {
    error,
    selectedText,
  } = state;

  const clearSelectedText = ( ) => dispatch( { type: ACTION.CLEAR_SELECTION } );
  const highlightSelectedText = useCallback( ( ) => dispatch( { type: ACTION.HIGHLIGHT_SELECTION } ), [] );

  const checkInternetConnection = useCallback( ( ) => {
    void checkForInternet( ).then( ( network ) => {
      if ( network === "none" || network === "unknown" ) {
        dispatch( { type: ACTION.ERROR } );
      } else {
        dispatch( { type: ACTION.NO_ERROR } );
      }
    } );
  }, [] );

  const resetScreen = useCallback( ( ) => {
    const scrollToTop = ( ) => {
      if ( scrollView.current ) {
        scrollView.current.scrollTo( {
          x: 0, y: 0, animated: Platform.OS === "android",
        } );
      }
    };

    if ( Platform.OS === "android" ) {
      setTimeout( ( ) => scrollToTop( ), 1 );
      // hacky but this fixes scroll not getting to top of screen
    } else {
      scrollToTop( );
    }
  }, [] );

  useEffect( ( ) => {
    // would be nice to stop refetch when a user goes to range map and back
    // and also wikipedia and back or iNat obs and back
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      resetScreen( );
    } );

    return unsubscribe;
  }, [navigation, resetScreen] );

  const renderOnlineOrOfflineContent = ( ) => {
    if ( error ) {
      return (
        <OfflineSpeciesContainer
          checkForInternet={checkInternetConnection}
          details={taxonDetails?.details}
          id={id}
        />
      );
    }
    if ( taxonDetails ) {
      return (
        <OnlineSpeciesContainer
          loading={loading}
          details={taxonDetails.details}
          scientificName={taxonDetails.taxon.scientificName}
          id={id}
        />
      );
    }
  };

  const renderPortraitMode = ( ) => (
    <ScrollView
      ref={scrollView}
      contentContainerStyle={[viewStyles.background, error && viewStyles.bottomPadding]}
      onScrollBeginDrag={clearSelectedText}
    >
      <SpeciesHeader
        loading={loading}
        id={id}
        taxon={taxon}
        photos={photos}
        selectedText={selectedText}
        highlightSelectedText={highlightSelectedText}
      />
      {renderOnlineOrOfflineContent( )}
    </ScrollView>
  );

  const renderLandscapeMode = () => (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="light-content" />
      <GreenHeader plainText={commonName || scientificName} />
      <View style={viewStyles.twoColumnContainer}>
        <View style={{ width: columnWidth }}>
          <SpeciesPhotosLandscape loading={loading} photos={photos} id={id} />
        </View>
        <ScrollView
          ref={scrollView}
          contentContainerStyle={viewStyles.landscapeBackground}
          onScrollBeginDrag={clearSelectedText}
          bounces={false}
        >
          <IconicTaxaName
            loading={loading}
            iconicTaxonId={taxon ? taxon.iconicTaxonId : null}
          />
          <SpeciesName
            loading={loading}
            id={id}
            taxon={taxon}
            selectedText={selectedText}
            highlightSelectedText={highlightSelectedText}
          />
          {renderOnlineOrOfflineContent()}
        </ScrollView>
      </View>
    </SafeAreaView>
  );

  return isLandscape ? (
    renderLandscapeMode()
  ) : (
    <ScrollNoHeader>{renderPortraitMode()}</ScrollNoHeader>
  );
};

const SpeciesDetail = ( ) => {
  const { id } = useSpeciesDetail( );
  // every link to this screen sets the id first
  return id === null ? null : <SpeciesDetailContent id={id} />;
};

export default SpeciesDetail;
