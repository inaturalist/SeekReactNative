// include this line for mocking react-native-gesture-handler
import "react-native-gesture-handler/jestSetup";
import "@shopify/flash-list/jestSetup";
// Recommendation from the uuid library is to import get-random-values before
// uuid, so we're importing it first thing in the entry point.
// https://www.npmjs.com/package/uuid#react-native--expo
import "react-native-get-random-values";

import mockAsyncStorage from "@react-native-async-storage/async-storage/jest/async-storage-mock";
import mockRNCNetInfo from "@react-native-community/netinfo/jest/netinfo-mock";
import type * as Navigation from "@react-navigation/native";
import mockRNDeviceInfo from "react-native-device-info/jest/react-native-device-info-mock";
import type { GeoPosition } from "react-native-geolocation-service";
import type * as Reanimated from "react-native-reanimated";
import mockSafeAreaContext from "react-native-safe-area-context/jest/mock";
import type Realm from "realm";

jest.mock( "react-native-reanimated", () => jest.requireActual<typeof Reanimated>( "react-native-reanimated/mock" ) );

jest.mock( "@react-native-async-storage/async-storage", () => mockAsyncStorage );
jest.mock( "react-native-device-info", () => mockRNDeviceInfo );
jest.mock( "react-native-localize" );
jest.mock( "@react-native-community/netinfo", () => mockRNCNetInfo );
jest.mock( "react-native-safe-area-context", () => mockSafeAreaContext );

jest.mock( "vision-camera-plugin-inatvision" );
jest.mock( "@bam.tech/react-native-image-resizer" );
jest.mock( "@react-native-clipboard/clipboard" );
jest.mock( "@lodev09/react-native-exify" );

jest.mock( "react-native-restart", () => ( {
  restart: jest.fn(),
} ) );

jest.mock( "../react-native-logs.config" );
jest.mock( "inaturalistjs" );

jest.mock( "@dr.pogodin/react-native-fs" );
jest.mock( "react-native-webview" );
jest.mock( "react-native-maps" );
jest.mock( "react-native-exception-handler" );

jest.mock( "@react-navigation/native", () => {
  const actualNav = jest.requireActual<typeof Navigation>( "@react-navigation/native" );
  return {
    ...actualNav,
    useNavigation: () => ( {
      navigate: jest.fn(),
      dispatch: jest.fn(),
      // To intercept on focus listener
      addListener: ( event: string, callback: () => void ) => {
        if ( event === "focus" ) {
          callback();
        }
        return jest.fn();
      },
      openDrawer: jest.fn(),
    } ),
    useRoute: () => ( {} ),
    useScrollToTop: () => jest.fn(),
  };
} );

// the app reads only these coordinates
interface MockPosition { coords: Pick<GeoPosition["coords"], "latitude" | "longitude" | "accuracy"> }

jest.mock( "react-native-geolocation-service", () => ( {
  getCurrentPosition: jest.fn().mockImplementation( ( successCallback: ( position: MockPosition ) => void ) => {
    const position: MockPosition = {
      coords: {
        latitude: 42.42,
        longitude: 42.42,
        accuracy: 42,
      },
    };
    successCallback( position );
  } ),
  requestAuthorization: jest.fn().mockImplementation( () => Promise.resolve( true ) ),
} ) );

jest.mock( "react-native-geocoder", () => ( {
  geocodePosition: jest.fn().mockImplementation( ( { lat: _lat, lng: _lng }: { lat: number | null; lng: number | null } ) => {
    return new Promise( ( resolve, _reject ) => {
      resolve( [
        {
          adminArea: "CA",
          country: "United States",
          countryCode: "US",
          feature: "771 Bush St",
          formattedAddress:
            "771 Bush St, San Francisco, CA  94108, United States",
          locality: "San Francisco",
          position: { lat: 37.79, lng: -122.41 },
          postalCode: "94108",
          streetName: "Bush St",
          streetNumber: "771",
          subAdminArea: "San Francisco",
          subLocality: "Union Square",
        },
      ] );
    } );
  } ),
} ) );

jest.mock( "realm", () => {
  const actualRealm = jest.requireActual<typeof Realm>( "realm" );
  // the stub database is not a Realm instance, so open() is swapped in outside the class type
  return Object.assign( actualRealm, { open: jest.fn(
    ( _config: unknown ) =>
      new Promise( ( resolve ) => {
        resolve( {
          objects: jest.fn( ( table: string | { schema: { name: string } } ) => {
            switch ( typeof table === "string" ? table : table.schema.name ) {
              case "BadgeRealm":
                return {
                  filtered: jest.fn( () => {
                    return new Array<unknown>( 0 );
                  } ),
                };
              case "LoginRealm":
                return [{ observationCount: 42 }];
              case "NotificationRealm":
                return [
                  {
                    challengeIndex: 36,
                    iconName: "badge_empty",
                    index: 0,
                    message: "notifications.view_challenges",
                    nextScreen: "ChallengeDetails",
                    seen: true,
                    title: "notifications.new_challenge",
                    viewed: true,
                  },
                ];
              case "TaxonRealm":
                return new Array<unknown>( 42 );
              case "ObservationRealm":
                return [
                  {
                    date: new Date( "2022-12-02T10:19:54.000Z" ),
                    latitude: 42,
                    longitude: 42,
                    taxon: {
                      ancestorIds: [1, 2, 3],
                      defaultPhoto: {
                        backupUri: "some_uri",
                        lastUpdated: null,
                        mediumUrl: "some_medium_url",
                      },
                      iconicTaxonId: 1,
                      id: 4242,
                      name: "some_name_1",
                      preferredCommonName: "some_common_name_1",
                    },
                    uuidString: "some_uuid_2",
                  },
                  {
                    date: new Date( "2022-12-02T10:19:54.000Z" ),
                    latitude: 42,
                    longitude: 42,
                    taxon: {
                      ancestorIds: [1, 2, 3],
                      defaultPhoto: {
                        backupUri: "some_uri",
                        lastUpdated: null,
                        mediumUrl: "some_medium_url",
                      },
                      iconicTaxonId: 1,
                      id: 4242,
                      name: "some_name_2",
                      preferredCommonName: null,
                    },
                    uuidString: "some_uuid_2",
                  },
                ];
              default:
                break;
            }
          } ),
          write: jest.fn( () => {} ),
        } );
      } )
  ) } );
} );

jest.mock( "react-native-vision-camera" );
jest.mock( "react-native-vision-camera-location" );

jest.mock( "@react-native-camera-roll/camera-roll" );

