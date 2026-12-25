import { useNetInfo } from "@react-native-community/netinfo";
import { useCallback } from "react";

import { searchObservations } from "../../../api/observations";
import i18n from "../../../i18n";
import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import { settleApi } from "../../../utility/asyncResult";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";
import { capitalizeNames, shuffleList } from "../../../utility/helpers";
import { localizeAttributions } from "../../../utility/photoHelpers";

interface ProjectPhoto {
  photoUrl: string;
  commonName: string | undefined;
  attribution: string;
}

const fetchProjectPhotos = async ( ): Promise<ProjectPhoto[]> => {
  const { results } = await searchObservations( {
    project_id: 29905,
    photos: true,
    quality_grade: "research",
    lrank: "species",
    hrank: "species",
    locale: i18n.locale,
  } );
  const taxa = results.flatMap( ( r ) => r.taxon ?? [] );

  const projectPhotos: ProjectPhoto[] = [];

  taxa.forEach( photo => {
    const { defaultPhoto } = photo;

    if ( !defaultPhoto ) {
      return;
    }

    if ( defaultPhoto.original_dimensions ) {
      // some original dimensions can be null
      if ( defaultPhoto.original_dimensions.width > defaultPhoto.original_dimensions.height ) {
        projectPhotos.push( {
          photoUrl: defaultPhoto.medium_url,
          commonName: photo.preferred_common_name
            ? capitalizeNames( photo.preferred_common_name )
            : capitalizeNames( photo.iconic_taxon_name ),
          attribution: localizeAttributions(
            defaultPhoto.attribution,
            defaultPhoto.license_code,
            "iNatStats"
          ),
        } );
      }
    }
  } );

  return shuffleList( projectPhotos ).splice( 0, 8 );
};

const useFetchPhotos = ( ): AsyncResult<ProjectPhoto[], ApiError> => {
  const { isConnected } = useNetInfo( );

  return useAsyncResult( useCallback( ( ) => (
    isConnected ? settleApi( fetchProjectPhotos( ), "project photos" ) : null
  ), [isConnected] ) );
};

export {
  useFetchPhotos,
};
