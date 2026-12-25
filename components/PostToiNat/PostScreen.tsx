import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useCallback, useEffect, useReducer } from "react";
import { Alert, View } from "react-native";

import i18n from "../../i18n";
import styles from "../../styles/posting/postToiNat";
import type { EditedObservation, ObservationImage, PostTaxon } from "../../types/domain";
import assertNever from "../../utility/assertNever";
import { loadedOr } from "../../utility/asyncResult";
import { useLocationName } from "../../utility/customHooks";
import { formatGMTTimeWithTimeZone, isAndroidDateInFuture, setISOTime } from "../../utility/dateHelpers";
import { savePostingSuccess } from "../../utility/deviceSettings";
import { saveObservationToRealm } from "../../utility/uploadHelpers";
import type { RootStackScreenProps } from "../Navigation/types";
import { useObservation } from "../Providers/ObservationProvider";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import ScrollWithHeader from "../UIComponents/Screens/ScrollWithHeader";
import Notes from "./Notes";
import CaptivePicker from "./Pickers/CaptivePicker";
import DatePicker from "./Pickers/DateTimePicker";
import GeoprivacyPicker from "./Pickers/GeoprivacyPicker";
import LocationPickerCard from "./Pickers/LocationPickerCard";
import PostingHeader from "./PostingHeader";
import type { UpdateObservation, UpdateTaxon } from "./types";

interface State {
  editedObservation: EditedObservation;
  taxon: PostTaxon;
  disabled: boolean;
  displayDate: string | null;
}

type Action =
  | {
    type: "SELECT_SPECIES";
    selectedSpecies: {
      id: PostTaxon["taxaId"];
      updatedCommonName: PostTaxon["preferredCommonName"];
      name: PostTaxon["name"];
    };
    editedObservation: EditedObservation;
  }
  | { type: "UPDATE_OBSERVATION"; editedObservation: EditedObservation }
  | { type: "BUTTON_DISABLED" }
  | { type: "UPDATE_DISPLAY_DATE"; displayDate: string | null };

const PostForm = ( { image }: { image: ObservationImage } ) => {
  const navigation = useNavigation<RootStackScreenProps<"Post">["navigation"]>( );
  const { params } = useRoute<RootStackScreenProps<"Post">["route"]>( );

  const { preciseCoords } = image;
  const { taxaId, scientificName, commonName } = params;
  const preciseLat = preciseCoords?.latitude ?? null;
  const preciseLong = preciseCoords?.longitude ?? null;
  const accuracy = preciseCoords?.accuracy;

  const date = formatGMTTimeWithTimeZone( setISOTime( image.time ) );

  const initialDate = date.dateForServer;
  const initialDisplayDate = date.dateForDisplay;

  const [state, dispatch] = useReducer( ( prevState: State, action: Action ): State => {
    switch ( action.type ) {
      case "SELECT_SPECIES":
        return {
          ...prevState,
          taxon: {
            name: action.selectedSpecies.name,
            taxaId: action.selectedSpecies.id,
            preferredCommonName: action.selectedSpecies.updatedCommonName,
          },
          editedObservation: action.editedObservation,
        };
      case "UPDATE_OBSERVATION":
        return { ...prevState, editedObservation: action.editedObservation };
      case "BUTTON_DISABLED":
        return { ...prevState, disabled: true };
      case "UPDATE_DISPLAY_DATE":
        return { ...prevState, displayDate: action.displayDate };
      default:
        return assertNever( action );
    }
  }, {
    editedObservation: {
      captive_flag: false,
      description: null,
      geoprivacy: "open",
      latitude: preciseLat,
      longitude: preciseLong,
      observed_on_string: initialDate,
      place_guess: null,
      // NaN until a location is picked when the photo came without precise coordinates
      positional_accuracy: Math.trunc( Number( accuracy ) ),
      taxon_id: taxaId ?? null,
      // this shows that the id is recommended by computer vision
      vision: true,
    },
    taxon: {
      preferredCommonName: commonName,
      name: scientificName,
      taxaId,
    },
    disabled: false,
    displayDate: initialDisplayDate,
  } );

  const { editedObservation, taxon, disabled, displayDate } = state;

  const location = loadedOr( useLocationName( editedObservation.latitude, editedObservation.longitude ), null );

  const setLocation = useCallback( ( coords: {
    latitude: number | null;
    longitude: number | null;
    accuracy: number;
  } ) => {
    dispatch( { type: "UPDATE_OBSERVATION", editedObservation: {
      ...editedObservation,
      latitude: coords.latitude,
      longitude: coords.longitude,
      positional_accuracy: Math.trunc( coords.accuracy ),
    } } );
  }, [editedObservation] );

  const updateLocation = ( latitude: number | null, longitude: number | null, newAccuracy: number ) => {
    const coords = { latitude, longitude, accuracy: newAccuracy };
    setLocation( coords );
  };

  const updateTaxon: UpdateTaxon = useCallback( ( id, updatedCommonName, name ) => {
    const selectedSpecies = { id, updatedCommonName, name };
    dispatch( {
      type: "SELECT_SPECIES",
      selectedSpecies,
      editedObservation: {
        ...editedObservation,
        taxon_id: id ?? null,
        vision: false,
      },
    } );

  }, [editedObservation] );

  const updateObservation: UpdateObservation = useCallback( ( key, value ) => dispatch( {
    type: "UPDATE_OBSERVATION",
    editedObservation: {
      ...editedObservation,
      [key]: value,
    },
  } ), [editedObservation] );

  useEffect( ( ) => {
    if ( location !== editedObservation.place_guess && location !== i18n.t( "location_picker.undefined" ) ) {
      updateObservation( "place_guess", location );
    } else if ( location === i18n.t( "location_picker.undefined" )  && editedObservation.place_guess !== null ) {
      updateObservation( "place_guess", null );
    }
  }, [location, editedObservation, updateObservation] );

  const handleDatePicked = ( selectedDate: Date ) => {
    if ( selectedDate ) {
      const isFuture = isAndroidDateInFuture( selectedDate );
      const formattedDate = formatGMTTimeWithTimeZone( isFuture ? new Date( ) : selectedDate );
      const newDate = formattedDate.dateForServer;
      updateObservation( "observed_on_string", newDate );
      dispatch( { type: "UPDATE_DISPLAY_DATE", displayDate: formattedDate.dateForDisplay } );
    }
  };

  const saveObservation = ( ) => {
    // If the location ended up with 0,0 coordinates. Not sure how but we do have som eobservations on null island.
    if (
      editedObservation.latitude === 0 ||
      editedObservation.longitude === 0
    ) {
      Alert.alert(
        i18n.t( "posting.error_title_2" ),
        i18n.t( "posting.error_message_2" )
      );
      return;
    }
    // If the location ended up with null as its observed_on_string.
    if ( editedObservation.observed_on_string === null ) {
      Alert.alert(
        i18n.t( "posting.error_title_no_date" ),
        i18n.t( "posting.error_message_no_date" ),
      );
      return;
    }
    // If the location is undefined, i.e. location permissions were not granted
    if ( !editedObservation.latitude || !editedObservation.longitude ) {
      Alert.alert(
        i18n.t( "posting.error_title_no_location" ),
        i18n.t( "posting.error_message_no_location" ),
      );
      return;
    }
    dispatch( { type: "BUTTON_DISABLED" } );
    saveObservationToRealm( editedObservation, image.uri );
    savePostingSuccess( true );
    navigation.navigate( "PostStatus" );
  };

  return (
    <ScrollWithHeader header="posting.header">
      <PostingHeader
        taxon={taxon}
        image={image}
        updateTaxon={updateTaxon}
      />
      <Notes updateObservation={updateObservation} />
      <View style={styles.divider} />
      <DatePicker dateToDisplay={displayDate} handleDatePicked={handleDatePicked} />
      <View style={styles.divider} />
      <LocationPickerCard updateLocation={updateLocation} location={location} observation={editedObservation} />
      <View style={styles.divider} />
      <GeoprivacyPicker updateObservation={updateObservation} geoprivacy={editedObservation.geoprivacy} />
      <View style={styles.divider} />
      <CaptivePicker updateObservation={updateObservation} captive={editedObservation.captive_flag} />
      <View style={styles.divider} />
      <View style={styles.textContainer}>
        <GreenButton
          handlePress={saveObservation}
          text="posting.header"
          disabled={disabled}
        />
      </View>
    </ScrollWithHeader>
  );
};

const PostScreen = ( ) => {
  const { observation } = useObservation( );
  // only reachable from a match, which always sets the observation
  if ( !observation ) {
    return null;
  }
  return <PostForm image={observation.image} />;
};

export default PostScreen;
