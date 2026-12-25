import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  TouchableOpacity,
  View,
} from "react-native";

import i18n from "../../i18n";
import { colors } from "../../styles/global";
import { imageStyles, textStyles, viewStyles } from "../../styles/species/speciesPhotos";
import { baseTextStyles } from "../../styles/textStyles";
import { loadedOr } from "../../utility/asyncResult";
import { useSeenTaxa } from "../../utility/customHooks/useSeenTaxa";
import { useUserPhoto } from "../../utility/customHooks/useUserPhoto";
import { localizeAttributions } from "../../utility/photoHelpers";
import type { TaxonId } from "../../utility/taxonId";
import HorizontalScroll from "../UIComponents/HorizontalScroll";
import LoadingWheel from "../UIComponents/LoadingWheel";
import StyledText from "../UIComponents/StyledText";

interface Photo {
  attribution: string;
  license_code: string | null;
  medium_url: string;
}
interface Props {
  readonly loading: boolean;
  readonly photos: Photo[];
  readonly id: TaxonId;
}

const SpeciesPhotos = ( { loading, photos, id }: Props ) => {
  const seenTaxa = loadedOr( useSeenTaxa( id ), null );
  const userPhoto = loadedOr( useUserPhoto( seenTaxa ), null );
  const [photoList, setPhotoList] = useState<React.JSX.Element[]>( [] );
  // starts empty so the first render builds the list
  const [prevInputs, setPrevInputs] = useState<{ photos: Photo[] | null; userPhoto: typeof userPhoto | null }>( {
    photos: null,
    userPhoto: null,
  } );
  const [error, setError] = useState( false );

  const renderPhoto = ( photo: Photo ) => {
    const showLicense = ( ) => Alert.alert(
      i18n.t( "species_detail.license" ),
      localizeAttributions( photo.attribution, photo.license_code, "SpeciesDetail" )
    );

    return (
      <View key={`image${photo.medium_url}`}>
        <Image source={{ uri: photo.medium_url }} style={imageStyles.image} />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={showLicense}
          style={viewStyles.ccButton}
        >
          <StyledText style={baseTextStyles.button}>
            {photo.license_code
              ? i18n.t( "species_detail.cc" ).toLocaleUpperCase()
              : "\u00A9"}
          </StyledText>
        </TouchableOpacity>
      </View>
    );
  };

  const buildPhotoList = ( ) => {
    const list = [];

    if ( userPhoto ) {
      list.push(
        <View>
          <Image source={userPhoto} style={imageStyles.image} />
        </View>
      );
    }

    photos.forEach( ( photo ) => {
      if ( photo.medium_url && list.length < 9 ) {
        list.push( renderPhoto( photo ) );
      }
    } );

    return list;
  };

  // rebuild while rendering when the inputs change; with no photos at all the previous list is kept,
  // so the user photo shows instead of the loading wheel when internet is down
  if ( prevInputs.photos !== photos || prevInputs.userPhoto !== userPhoto ) {
    setPrevInputs( { photos, userPhoto } );
    if ( photos.length > 0 || userPhoto ) {
      setPhotoList( buildPhotoList( ) );
    }
  }

  useEffect( ( ) => {
    const errorState = setTimeout( ( ) => setError( true ), 1500 );

    if ( userPhoto || photos.length > 0 ) {
      // custom userPhoto hook takes a bit of time to fetch, so wrapping this in timeout
      clearTimeout( errorState );
    }

    return ( ) => {
      clearTimeout( errorState );
    };
  }, [photos, userPhoto] );

  const renderPhotoList = ( ) => {
    if ( error ) {
      return (
        <View style={viewStyles.errorContainer}>
          <StyledText style={[baseTextStyles.bodyWhite, textStyles.errorText]}>{i18n.t( "species_detail.no_photos_found" )}</StyledText>
        </View>
      );
    } else if ( loading || photoList.length === 0 ) {
      return (
        <View style={viewStyles.photoContainer}>
          <LoadingWheel color={colors.white} />
        </View>
      );
    } else {
      return <HorizontalScroll photoList={photoList} />;
    }
  };

  return renderPhotoList( );
};

export default SpeciesPhotos;
