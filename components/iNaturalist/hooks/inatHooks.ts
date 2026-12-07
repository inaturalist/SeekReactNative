import { useNetInfo } from "@react-native-community/netinfo";
import inatjs from "inaturalistjs";
import { useEffect, useState } from "react";

import i18n from "../../../i18n";
import { capitalizeNames, shuffleList } from "../../../utility/helpers";
import { localizeAttributions } from "../../../utility/photoHelpers";

interface ProjectPhoto {
  photoUrl: string;
  commonName: string | undefined;
  attribution: string;
}

interface ObservationTaxon {
  preferred_common_name?: string;
  iconic_taxon_name: string;
  defaultPhoto?: {
    medium_url: string;
    attribution: string;
    license_code: string;
    // some original dimensions can be null
    original_dimensions: { width: number; height: number } | null;
  };
}

const useFetchPhotos = ( ): ProjectPhoto[] => {
  const netInfo = useNetInfo();
  const { isConnected } = netInfo;

  const [photos, setPhotos] = useState<ProjectPhoto[]>( [] );

  useEffect( ( ) => {
    if ( !isConnected ) {return;}
    let isCurrent = true;

    const fetchProjectPhotos = ( ) => {
      const params = {
        project_id: 29905,
        photos: true,
        quality_grade: "research",
        lrank: "species",
        hrank: "species",
        locale: i18n.locale,
      };

      inatjs.observations.search( params ).then( ( { results }: { results: { taxon: ObservationTaxon }[] } ) => {
        const taxa = results.map( ( r ) => r.taxon );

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

        const randomEightPhotos = shuffleList( projectPhotos ).splice( 0, 8 );
        if ( isCurrent ) {
          setPhotos( randomEightPhotos );
        }
      } ).catch( ( e: unknown ) => console.log( e, "couldn't fetch project photos" ) );
    };

    fetchProjectPhotos( );

    return ( ) => {
      isCurrent = false;
    };
  }, [isConnected] );

  return photos;
};

export {
  useFetchPhotos,
};
