import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Image, Platform, TouchableOpacity } from "react-native";
import type { Region } from "react-native-maps";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import icons from "../../assets/icons";
import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/species/rangeMap";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import { fetchTruncatedUserLocation } from "../../utility/locationHelpers";
import { hasLocation } from "../../utility/observationHelpers";
import Legend from "../Modals/LegendModal";
import type { DrawerStackScreenProps } from "../Navigation/types";
import Modal from "../UIComponents/Modals/Modal";
import ViewWithHeader from "../UIComponents/Screens/ViewWithHeader";
import StyledText from "../UIComponents/StyledText";
import { useObservationsForYear } from "./hooks/seekYearInReviewHooks";

const latitudeDelta = 0.2;
const longitudeDelta = 0.2;

const SeekYearInReviewMapScreen = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"SeekYearInReviewMapScreen">["navigation"]>( );
  const { params } = useRoute<DrawerStackScreenProps<"SeekYearInReviewMapScreen">["route"]>();
  const { year, region } = params;
  const { bottom } = useSafeAreaInsets( );
  const actualBottom = Platform.OS === "android" ? bottom : 0;
  const [showModal, setModal] = useState( false );
  const [user, setUser] = useState<Region | null>( null );
  const [mapRegion, setMapRegion] = useState( region );

  const openModal = ( ) => setModal( true );
  const closeModal = ( ) => setModal( false );

  const observationsThisYear = loadedOr( useObservationsForYear( year ), null );
  const observationsWithLocation = observationsThisYear?.filter( hasLocation );

  const getUserLocation = ( ) => {
    fetchTruncatedUserLocation()
      .then( ( coords ) => {
        if ( coords ) {
          const { latitude, longitude } = coords;

          setUser( {
            latitude,
            longitude,
            latitudeDelta,
            longitudeDelta,
          } );
        }
      } )
      .catch( ( error ) => {
        if ( error ) {
          setUser( null );
        }
      } );
  };

  const updateMap = ( ) => {
    // only show userLocation button if permissions are on
    // a user can have location off and still see range map for previous observation locations
    if ( !user?.latitude ) {
      return;
    }

    setMapRegion( {
      latitude: user.latitude,
      longitude: user.longitude,
      latitudeDelta,
      longitudeDelta,
    } );
  };

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      getUserLocation();
    } );

    return unsubscribe;
  }, [navigation] );

  if ( mapRegion.latitude === undefined ) {
    return null;
  }

  return (
    <ViewWithHeader
      testID="observations-map-container"
      header="seek_year_in_review.observations_map"
      footer={false}
    >
      <Modal
        showModal={showModal}
        closeModal={closeModal}
        modal={<Legend closeModal={closeModal} />}
      />
      <MapView
        testID="observations-map"
        provider={PROVIDER_DEFAULT}
        region={mapRegion}
        onRegionChangeComplete={setMapRegion}
        style={viewStyles.map}
        zoomEnabled
      >
        {
          // Map over observations and display a marker for each one
          observationsWithLocation?.map( ( obs ) => {
            const { latitude, longitude, uuidString } = obs;
            return (
              <Marker key={uuidString} coordinate={{ latitude, longitude }}>
                <Image source={icons.cameraOnMap} />
              </Marker>
            );
          } )
        }
        {user?.latitude && (
          <Marker
            coordinate={{ latitude: user.latitude, longitude: user.longitude }}
          >
            <Image source={icons.locationPin} />
          </Marker>
        )}
      </MapView>
      <TouchableOpacity accessibilityRole="button" onPress={openModal} style={[viewStyles.legend, { bottom: actualBottom }]}>
        <StyledText style={[baseTextStyles.modalBanner, textStyles.whiteText]}>
          {i18n.t( "species_detail.legend" ).toLocaleUpperCase()}
        </StyledText>
      </TouchableOpacity>
      {user?.latitude && (
        <TouchableOpacity
          accessibilityLabel={i18n.t( "accessibility.user_location" )}
          accessible
          testID="user-location-button"
          onPress={updateMap}
          style={[viewStyles.locationIcon, { bottom: actualBottom + 19 }]}
        >
          <Image source={icons.indicator} />
        </TouchableOpacity>
      )}
    </ViewWithHeader>
  );
};

export default SeekYearInReviewMapScreen;
