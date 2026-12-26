import { useFocusEffect, useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import Modal from "react-native-modal";

import { getTaxonCommonName } from "../../localCollection/commonNames";
import * as localCollection from "../../localCollection/observations";
import type { ObservationPOJO, TaxonPOJO } from "../../localCollection/types";
import { colors } from "../../styles/global";
import styles from "../../styles/observations/observations";
import { getRoute, StoredRoutes } from "../../utility/deviceSettings";
import { resetRouter } from "../../utility/navigationHelpers";
import { createSectionList } from "../../utility/observationHelpers";
import type { TaxonId } from "../../utility/taxonId";
import DeleteModal from "../Modals/DeleteModal";
import type { DrawerStackScreenProps } from "../Navigation/types";
import LoadingWheel from "../UIComponents/LoadingWheel";
import ViewWithHeader from "../UIComponents/Screens/ViewWithHeader";
import ObsList from "./ObsList";

type Section = ReturnType<typeof createSectionList>[number];
type Photo = { uri: string } | null;

interface ItemToDelete extends Pick<TaxonPOJO, "id" | "preferredCommonName" | "name" | "iconicTaxonId"> {
  photo: Photo;
}

const Observations = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Observations">["navigation"]>( );
  const [observations, setObservations] = useState<Section[]>( [] );
  const [showModal, setModal] = useState<boolean>( false );
  const [itemToDelete, setItemToDelete] = useState<ItemToDelete | null>( null );
  const [loading, setLoading] = useState<boolean>( true );
  const [searchText, setSearchText] = useState<string>( "" );

  useFocusEffect(
    useCallback( ( ) => {
      const onBackPress = ( ) => {
        resetRouter( navigation );
        return true; // following custom Android back behavior template in React Navigation
      };

      const backHandler = BackHandler.addEventListener( "hardwareBackPress", onBackPress );

      return ( ) => backHandler.remove();
    }, [navigation] )
  );

  const openModal = useCallback( ( photo: Photo, taxon: TaxonPOJO ) => {
    const { id, preferredCommonName, name, iconicTaxonId } = taxon;
    setItemToDelete( {
      id,
      photo,
      preferredCommonName,
      name,
      iconicTaxonId,
    } );
    setModal( true );
  }, [] );

  const closeModal = ( ) => setModal( false );

  const setupObsList = ( species: ObservationPOJO[], hideSections: boolean = false ) => {
    const obs = createSectionList( species, hideSections );
    setObservations( obs );
    setLoading( false );
  };

  const fetchObservations = async ( ) => {
    try {
      const species = await localCollection.observations( );
      if ( species.length === 0 ) {
        setLoading( false );
        return;
      }
      const names = await Promise.all( species.flatMap( ( { taxon } ) => ( taxon
        ? [getTaxonCommonName( taxon.id ).then( ( name ): [TaxonId, string | null] => [taxon.id, name] )]
        : [] ) ) );
      await localCollection.saveCommonNames( names );
      // wait until all commonNames are saved before setting up obsList
      setupObsList( await localCollection.observations( ) );
    } catch {
      // console.log( "Err: ", err )
    }
  };

  const resetObservations = useCallback( ( ) => {
    localCollection.observations( ).then( ( species ) => setupObsList( species ) ).catch( ( ) => {
      // console.log( "Err: ", err )
    } );
  }, [] );

  const fetchFilteredObservations = useCallback( ( text: string ) => {
    setSearchText( text );

    // otherwise hard to use search in languages with characters
    if ( text.length >= 1 ) {
      localCollection.observations( text ).then( ( species ) => setupObsList( species, true ) ).catch( ( ) => {
        // console.log( "Err: ", err )
      } );
    } else {
      resetObservations( );
    }
  }, [resetObservations] );

  const fetchRoute = async ( ) => {
    const routeName = await getRoute( );
    // don't fetch if user is toggling back and forth from SpeciesDetail screens
    if ( routeName !== StoredRoutes.Observations ) {
      setSearchText( "" );
      setLoading( true );
      await fetchObservations( );
    }
  };

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      void fetchRoute( );
    } );

    return unsubscribe;
  } );

  const deleteObservation = async ( id: TaxonId ) => {
    await localCollection.deleteObservation( id );
    setObservations( [] );
    await fetchObservations( );
  };

  const clearText = useCallback( ( ) => {
    setSearchText( "" );
    resetObservations( );
  }, [resetObservations] );

  const updateObs = useCallback( ( obs: Section[] ) => setObservations( obs ), [] );

  return (
    <ViewWithHeader header="observations.header">
      <Modal
        isVisible={showModal}
        useNativeDriverForBackdrop
        useNativeDriver
        // the following two lines prevent flickering
        // while modal is closing
        backdropTransitionOutTiming={0}
        hideModalContentWhileAnimating
      >
        {itemToDelete && (
          <DeleteModal
            deleteObservation={deleteObservation}
            itemToDelete={itemToDelete}
            closeModal={closeModal}
          />
        )}
      </Modal>
      <View style={styles.whiteContainer}>
        {loading
          ? <LoadingWheel color={colors.seekForestGreen} />
          : (
            <ObsList
              fetchFilteredObservations={fetchFilteredObservations}
              observations={observations}
              searchText={searchText}
              clearText={clearText}
              openModal={openModal}
              updateObs={updateObs}
            />
          )}
      </View>
    </ViewWithHeader>
  );
};

export default Observations;
