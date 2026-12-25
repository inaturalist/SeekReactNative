jest.mock( "react-native-localize", () => jest.requireActual<object>( "react-native-localize/mock/jest" ) );

import * as Exify from "@lodev09/react-native-exify";
import * as fc from "fast-check";
import { getTimeZone } from "react-native-localize";

import { formatGMTTimeWithTimeZone, requiresParent, yearRange } from "../../../utility/dateHelpers";
import { parseObservationDate } from "../../../utility/observationDate";
import readPhotoExif from "../../../utility/parseExif";
import { setToday } from "../../helpers/setToday";
import { anyTimeZone, setTimeZone } from "../../helpers/timeZone";

// When a property fails, fast-check prints { seed, path }. Pass that to fc.assert as its second argument to replay the failure.

fc.configureGlobal( { ...fc.readConfigureGlobal( ), numRuns: 1000 } );

const DAY = 24 * 60 * 60 * 1000;
const EPOCH_RESET = "1970:01:01 00:00:00";

const wholeSeconds = ( min: number, max: number ) => (
  fc.integer( { min: min / 1000, max: max / 1000 } ).map( seconds => new Date( seconds * 1000 ) )
);

// half of them within two days of epoch zero
const anyMoment = fc.oneof(
  wholeSeconds( Date.UTC( 1901, 0, 1 ), Date.UTC( 2099, 11, 31 ) ),
  wholeSeconds( -2 * DAY, 2 * DAY ),
);

// what a camera in that zone writes, from Intl and not from the code under test
const exifText = ( date: Date, timeZone: string ) => {
  const parts = new Intl.DateTimeFormat( "en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  } ).formatToParts( date );
  const part = ( type: string ) => parts.find( p => p.type === type )?.value;
  return `${part( "year" )}:${part( "month" )}:${part( "day" )} ${part( "hour" )}:${part( "minute" )}:${part( "second" )}`;
};

// true for a time that clocks in the zone Date uses never showed, because daylight saving skipped it
const isSkipped = ( text: string | undefined, timeZone: string ) => {
  if ( !text || !/^\d{4}(:\d\d){2} \d\d(:\d\d){2}$/.test( text ) ) { return false; }
  const [year, month, day, hour, minute, second] = text.split( /\D/ ).map( Number );
  const isRealTime = exifText( new Date( Date.UTC( year, month - 1, day, hour, minute, second ) ), "UTC" ) === text;
  return isRealTime && exifText( new Date( year, month - 1, day, hour, minute, second ), timeZone ) !== text;
};

const paddedNumber = ( max: number, digits: number ) => fc.nat( max ).map( n => String( n ).padStart( digits, "0" ) );

// looks like EXIF, but often names no real time
const exifLike = fc.tuple(
  fc.oneof( fc.constantFrom( "0000", "1970", "1969" ), paddedNumber( 9999, 4 ) ),
  paddedNumber( 14, 2 ),
  paddedNumber( 33, 2 ),
  paddedNumber( 25, 2 ),
  paddedNumber( 61, 2 ),
  paddedNumber( 61, 2 ),
).map( ( [year, month, day, hour, minute, second] ) => `${year}:${month}:${day} ${hour}:${minute}:${second}` );

const anyTag = fc.oneof( exifLike, fc.string(), fc.constantFrom( undefined, "", "    :  :     :  :  ", EPOCH_RESET ) );

const inZone = ( timeZone: string ) => {
  setTimeZone( timeZone );
  jest.mocked( getTimeZone ).mockReturnValue( timeZone );
};

afterEach( () => {
  setTimeZone( "UTC" );
  jest.useRealTimers();
} );

describe( "the date of a photo", () => {
  it( "is the time the camera wrote, in every time zone", async () => {
    await fc.assert( fc.property( anyMoment, anyTimeZone, ( moment, timeZone ) => {
      inZone( timeZone );
      const text = exifText( moment, timeZone );
      // what a camera with a reset clock writes, and the moment stored for one in UTC, are both taken as no date
      fc.pre( text !== EPOCH_RESET && moment.getTime() !== 0 );

      const parsed = parseObservationDate( text, "a test" );

      expect( parsed.status === "loaded" && parsed.data && exifText( parsed.data, timeZone ) ).toBe( text );
    } ) );
  } );

  it( "is never one the photo does not name, such as 1970 for a missing or malformed date", async () => {
    await fc.assert( fc.asyncProperty( anyTag, anyTag, anyTimeZone, async ( DateTimeOriginal, DateTime, timeZone ) => {
      inZone( timeZone );
      // the app moves a skipped time by an hour, and keeps the photo's date
      fc.pre( !isSkipped( DateTimeOriginal, timeZone ) && !isSkipped( DateTime, timeZone ) );
      jest.mocked( Exify.read ).mockResolvedValue( { DateTimeOriginal, DateTime } );

      const exif = await readPhotoExif( "file://photo.jpg" );

      const date = exif.status === "loaded" ? exif.data.date : null;
      if ( date ) {
        expect( [DateTimeOriginal, DateTime] ).toContain( exifText( date, timeZone ) );
        expect( exifText( date, timeZone ) ).not.toBe( EPOCH_RESET );
        expect( date.getTime() ).not.toBe( 0 );
      }
    } ) );
  } );
} );

describe( "the date of a photo taken in the hour that daylight saving skips", () => {
  it( "is an hour later, on the same day", () => {
    inZone( "Europe/Prague" );

    const parsed = parseObservationDate( "2024:03:31 02:30:00", "a test" );

    expect( parsed.status === "loaded" && parsed.data && exifText( parsed.data, "Europe/Prague" ) ).toBe( "2024:03:31 03:30:00" );
  } );
} );

describe( "the date of a stored observation", () => {
  it( "is never the 1970 date of a camera whose clock was reset, in every time zone", async () => {
    await fc.assert( fc.property( anyTimeZone, ( timeZone ) => {
      inZone( timeZone );

      expect( parseObservationDate( new Date( 0 ), "a test" ).status ).toBe( "failed" );
      expect( parseObservationDate( new Date( 1970, 0, 1 ), "a test" ).status ).toBe( "failed" );
    } ) );
  } );
} );

describe( "the date posted to iNaturalist", () => {
  // Hermes keeps the zone the app started in when the device moves to another
  it( "is the same moment, in the local time of the device, whatever zone the app started in", async () => {
    await fc.assert( fc.property( anyMoment, anyTimeZone, anyTimeZone, ( moment, timeZone, startZone ) => {
      setTimeZone( startZone );
      jest.mocked( getTimeZone ).mockReturnValue( timeZone );
      // fails, see the next test
      fc.pre( !isSkipped( exifText( moment, timeZone ), startZone ) );

      const { dateForDisplay, dateForServer } = formatGMTTimeWithTimeZone( moment );

      const [localTime] = String( dateForServer ).split( " GMT" );
      expect( exifText( new Date( `${localTime} UTC` ), "UTC" ) ).toBe( exifText( moment, timeZone ) );
      const shown = ( options: Intl.DateTimeFormatOptions ) => moment.toLocaleString( "en-US", { timeZone, ...options } );
      const [shownTime, half] = shown( { hour: "numeric", minute: "2-digit" } ).split( /\s/ );
      expect( String( dateForDisplay ).replace( /(st|nd|rd|th),/, "," ) ).toBe(
        `${shown( { dateStyle: "full" } )} at ${shownTime} ${half === "AM" ? "a.m." : "p.m."}`
      );
      // the text has no seconds in its offset, which some zones had until 1972
      expect( Math.abs( new Date( String( dateForServer ) ).getTime() - moment.getTime() ) ).toBeLessThan( 60 * 1000 );
    } ) );
  } );

  // https://github.com/jtklein-agents/SeekReactNative/issues/139
  it.failing( "is right for a time that daylight saving skips in the zone the app started in", () => {
    setTimeZone( "America/Los_Angeles" );
    jest.mocked( getTimeZone ).mockReturnValue( "Europe/Berlin" );

    // 02:30 in Berlin, where the clocks change three weeks later than in Los Angeles
    expect( formatGMTTimeWithTimeZone( new Date( "2026-03-08T01:30:00Z" ) ).dateForServer )
      .toBe( "Sun Mar 08 2026 02:30:00 GMT +0100 (GMT+1)" );
  } );
} );

describe( "yearRange", () => {
  it( "puts every moment in its own year only, in every time zone", async () => {
    await fc.assert( fc.property( anyMoment, anyTimeZone, fc.integer( { min: -1, max: 1 } ), ( moment, timeZone, offset ) => {
      inZone( timeZone );
      const localTime = exifText( moment, timeZone );
      // the range leaves out the last second of the year
      fc.pre( !localTime.endsWith( "12:31 23:59:59" ) );

      const year = Number( localTime.slice( 0, 4 ) ) + offset;
      // Kiritimati had no 1994-12-31
      fc.pre( !isSkipped( `${year}:01:01 00:00:00`, timeZone ) && !isSkipped( `${year}:12:31 23:59:59`, timeZone ) );

      const [start, end] = yearRange( year );

      expect( start <= moment && moment < end ).toBe( offset === 0 );
    } ) );
  } );
} );

describe( "requiresParent", () => {
  it( "is true until the thirteenth birthday, in every time zone", async () => {
    const today = wholeSeconds( Date.UTC( 2020, 0, 1 ), Date.UTC( 2060, 0, 1 ) );
    // how many days after today the thirteenth birthday is
    await fc.assert( fc.property( today, fc.integer( { min: -400, max: 400 } ), anyTimeZone, ( now, days, timeZone ) => {
      inZone( timeZone );
      const [year, month, day] = exifText( now, timeZone ).slice( 0, 10 ).split( ":" ).map( Number );
      const birthday = new Date( Date.UTC( year - 13, month - 1, day + days ) );
      const hadBirthday = birthday.getUTCMonth() + 1 < month
        || ( birthday.getUTCMonth() + 1 === month && birthday.getUTCDate() <= day );
      const age = year - birthday.getUTCFullYear() - ( hadBirthday ? 0 : 1 );
      setToday( now.toISOString() );

      expect( requiresParent( birthday.toISOString().slice( 0, 10 ) ) ).toBe( age < 13 );
    } ) );
  } );
} );
