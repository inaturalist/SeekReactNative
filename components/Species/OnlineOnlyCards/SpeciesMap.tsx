import { useNavigation } from "@react-navigation/native";
import React, { useState } from "react";
import { Image } from "react-native";
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  UrlTile,
} from "react-native-maps";

import icons from "../../../assets/icons";
import styles from "../../../styles/species/speciesMap";
import { hasLocation } from "../../../utility/coordinates";
import type { MaybeRegion } from "../../../utility/customHooks/useRegion";
import EnvConfig from "../../../utility/envConfig";
import type { DrawerStackScreenProps } from "../../Navigation/types";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import SpeciesDetailCard from "../../UIComponents/SpeciesDetailCard";

interface Props {
  readonly region: MaybeRegion;
  readonly id: number;
  readonly seenDate: string | null;
}

const SpeciesMap = ( {
  region,
  id,
  seenDate,
}: Props ) => {
  const [mapReady, setMapReady] = useState( false );
  const navigation = useNavigation<DrawerStackScreenProps<"Species">["navigation"]>( );

  const navToRangeMap = React.useCallback( ( ) => {
    // the map is hidden without a region, so this is only reachable with one
    if ( !hasLocation( region ) ) {
      return;
    }
    navigation.navigate( "RangeMap", { region, id, seenDate } );
  }, [id, navigation, region, seenDate] );

  const displayMap = ( ) => {
    if ( !hasLocation( region ) || !id ) {
      return null;
    }

    return (
      <MapView
        maxZoomLevel={7}
        onPress={navToRangeMap}
        provider={PROVIDER_DEFAULT}
        region={region}
        rotateEnabled={false}
        scrollEnabled={false}
        style={styles.map}
        zoomEnabled={false}
        onLayout={() => setMapReady( true )}
      >
        {mapReady && (
          <UrlTile
            tileSize={512}
            urlTemplate={`${EnvConfig.apiURL}/grid/{z}/{x}/{y}.png?taxon_id=${id}&color=%2377B300&verifiable=true`}
          />
        )}
        {mapReady && (
          <Marker
            coordinate={{
              latitude: region.latitude,
              longitude: region.longitude,
            }}
          >
            <Image source={seenDate ? icons.cameraOnMap : icons.locationPin} />
          </Marker>
        )}
      </MapView>
    );
  };

  return (
    <SpeciesDetailCard text="species_detail.range_map" hide={!hasLocation( region )}>
      {displayMap( )}
      <GreenButton
        handlePress={navToRangeMap}
        text="species_detail.view_map"
      />
    </SpeciesDetailCard>
  );
};

export default SpeciesMap;
