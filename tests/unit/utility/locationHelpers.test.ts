import Geolocation from "react-native-geolocation-service";

import { fetchTruncatedUserLocation, fetchUserLocation } from "../../../utility/locationHelpers";

const deviceReports = ( latitude: number, longitude: number ) => jest.spyOn( Geolocation, "getCurrentPosition" )
  .mockImplementation( ( onSuccess ) => onSuccess( { coords: { latitude, longitude, accuracy: 10 } } as never ) );

describe.each( [
  ["fetchUserLocation", ( ) => fetchUserLocation( )],
  ["fetchTruncatedUserLocation", fetchTruncatedUserLocation],
] )( "%s", ( _name, fetchLocation ) => {
  it( "has no position when the device reports 0, 0", async () => {
    deviceReports( 0, 0 );

    await expect( fetchLocation( ) ).rejects.toBe( 2 );
  } );

  it( "accepts a position on the equator", async () => {
    deviceReports( 0, 32.5 );

    await expect( fetchLocation( ) ).resolves.toMatchObject( { latitude: 0, longitude: 32.5 } );
  } );
} );
