import * as Exify from "@lodev09/react-native-exify";

import { log } from "../../../react-native-logs.config";
import readPhotoExif from "../../../utility/parseExif";

const read = jest.mocked( Exify.read );
const PHOTO = "file:///photos/1.jpg";

describe( "the place of a photo", () => {
  it.each( [
    ["N", "E", { latitude: 33.5, longitude: 70.25 }],
    ["S", "E", { latitude: -33.5, longitude: 70.25 }],
    ["N", "W", { latitude: 33.5, longitude: -70.25 }],
    ["S", "W", { latitude: -33.5, longitude: -70.25 }],
  ] )( "has the sign of its hemisphere: %s, %s", async ( GPSLatitudeRef, GPSLongitudeRef, coordinates ) => {
    read.mockResolvedValue( { GPSLatitude: 33.5, GPSLatitudeRef, GPSLongitude: 70.25, GPSLongitudeRef } );

    expect( await readPhotoExif( PHOTO ) ).toEqual( { status: "loaded", data: { coordinates, date: null } } );
  } );

  it( "is none when the photo only names the hemisphere, which is no error", async () => {
    const error = jest.spyOn( log.extend( "coordinates" ), "error" );
    read.mockResolvedValue( { GPSLatitudeRef: "S", GPSLongitudeRef: "W" } );

    expect( await readPhotoExif( PHOTO ) )
      .toEqual( { status: "loaded", data: { coordinates: { latitude: null, longitude: null }, date: null } } );
    expect( error ).not.toHaveBeenCalled();
  } );
} );

describe( "the date of a photo", () => {
  it.each( [
    ["2024:06:01 12:00:00", "2024:07:02 13:00:00", new Date( 2024, 5, 1, 12 )],
    [undefined, "2024:07:02 13:00:00", new Date( 2024, 6, 2, 13 )],
    ["2024:06:01 12:00:00", undefined, new Date( 2024, 5, 1, 12 )],
  ] )( "is when it was taken (%s), or else when it was changed (%s)", async ( DateTimeOriginal, DateTime, date ) => {
    read.mockResolvedValue( { DateTimeOriginal, DateTime } );

    expect( await readPhotoExif( PHOTO ) ).toMatchObject( { data: { date } } );
  } );
} );

describe( "reading a photo", () => {
  it.each( [
    ["/photos/1.jpg", "file:///photos/1.jpg"],
    ["file:///photos/1.jpg", "file:///photos/1.jpg"],
    ["content://media/1", "content://media/1"],
  ] )( "opens %s as %s", async ( uri, opened ) => {
    read.mockResolvedValue( {} );

    await readPhotoExif( uri );

    expect( read ).toHaveBeenLastCalledWith( opened );
  } );

  it( "says so when the photo can't be read", async () => {
    read.mockRejectedValue( new Error( "a test" ) );

    expect( await readPhotoExif( PHOTO ) ).toEqual( { status: "failed", error: { type: "noPhoto" } } );
  } );
} );
