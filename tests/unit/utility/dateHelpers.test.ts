jest.mock( "react-native-localize", () => jest.requireActual<object>( "react-native-localize/mock/jest" ) );

import * as TimeZone from "date-fns-tz";
import { Platform } from "react-native";
import { getTimeZone } from "react-native-localize";

import i18n from "../../../i18n";
import {
  checkIfChallengeAvailable,
  createShortMonthsList,
  formatDateToDisplayShort,
  formatGMTTimeWithTimeZone,
  formatHourMonthSecond,
  formatMonth,
  formatMonthYear,
  formatShortMonthDayYear,
  formatYearMonthDay,
  isAndroidDateInFuture,
  isDateInFuture,
  isWithinCurrentMonth,
  isWithinPastYear,
  namePhotoByTime,
  serverBackOnlineTime,
} from "../../../utility/dateHelpers";
import { setToday } from "../../helpers/setToday";

const JAN_10 = new Date( 2024, 0, 10, 14, 5 );

// what Intl uses when the code names no language
const setPhoneLanguage = ( language: string ) => {
  const { DateTimeFormat } = Intl;
  jest.spyOn( Intl, "DateTimeFormat" ).mockImplementation(
    ( locales, options ) => new DateTimeFormat( locales ?? language, options )
  );
};

afterEach( () => {
  i18n.locale = "en";
} );

describe( "formatGMTTimeWithTimeZone", () => {
  afterEach( () => {
    jest.mocked( getTimeZone ).mockReset();
    jest.restoreAllMocks( );
  } );

  it( "returns null without a date", () => {
    expect( formatGMTTimeWithTimeZone( null ) ).toEqual( {
      dateForServer: null,
      dateForDisplay: null,
    } );
  } );

  describe( "in Asia/Kolkata", () => {
    beforeEach( () => {
      jest.mocked( getTimeZone ).mockReturnValue( "Asia/Kolkata" );
    } );

    it( "posts wall-clock time with offset, not double-shifted", () => {
      const instant = new Date( "2024-01-10T08:30:25.000Z" );
      const { dateForServer } = formatGMTTimeWithTimeZone( instant );

      expect( dateForServer ).toMatch( /Jan 10 2024 14:00:25 GMT \+0530/ );
    } );
  } );

  describe( "in America/Los_Angeles", () => {
    beforeEach( () => {
      jest.mocked( getTimeZone ).mockReturnValue( "America/Los_Angeles" );
    } );

    it( "posts a real timezone abbreviation when Intl resolves one", () => {
      const instant = new Date( "2024-01-10T20:00:00.000Z" );
      const { dateForServer } = formatGMTTimeWithTimeZone( instant );

      expect( dateForServer ).toMatch( /\((PST|PDT)\)$/ );
    } );
  } );

  describe( "in UTC", () => {
    beforeEach( () => {
      jest.mocked( getTimeZone ).mockReturnValue( "UTC" );
    } );

    it( "allows a zero-offset timezone abbreviation", () => {
      const instant = new Date( "2024-01-10T14:00:25.000Z" );
      const { dateForServer } = formatGMTTimeWithTimeZone( instant );

      expect( dateForServer ).toMatch( /Jan 10 2024 14:00:25 GMT \+0000 \((GMT|UTC)\)/ );
    } );
  } );

  it( "names the zone of a place at UTC by its own name", () => {
    jest.mocked( getTimeZone ).mockReturnValue( "Europe/London" );

    expect( formatGMTTimeWithTimeZone( new Date( "2024-01-10T14:00:25Z" ) ).dateForServer )
      .toBe( "Wed Jan 10 2024 14:00:25 GMT +0000 (GMT)" );
  } );

  it( "is in English for the server and in the language of the app for the user", () => {
    jest.mocked( getTimeZone ).mockReturnValue( "America/Los_Angeles" );
    setPhoneLanguage( "de-DE" );
    i18n.locale = "de";

    expect( formatGMTTimeWithTimeZone( new Date( "2024-03-12T21:05:00Z" ) ) ).toEqual( {
      dateForServer: "Tue Mar 12 2024 14:05:00 GMT -0700 (PDT)",
      dateForDisplay: "Dienstag, 12. März 2024 um 14:05",
    } );
  } );

  it( "passes on an error that is not about the time zone", () => {
    jest.mocked( getTimeZone ).mockReturnValue( "America/Los_Angeles" );
    jest.spyOn( TimeZone, "formatInTimeZone" ).mockImplementation( () => { throw new TypeError( "a test" ); } );

    expect( () => formatGMTTimeWithTimeZone( new Date( "2024-01-10T14:00:25Z" ) ) ).toThrow( "a test" );
  } );

  describe( "when Intl mis-resolves the zone abbreviation (Hermes bug)", () => {
    let formatToPartsSpy: jest.SpyInstance<Intl.DateTimeFormatPart[], [date?: Date | number]>;

    beforeEach( () => {
      jest.mocked( getTimeZone ).mockReturnValue( "Australia/Sydney" );
      const original = Intl.DateTimeFormat.prototype.formatToParts;
      formatToPartsSpy = jest.spyOn(
        Intl.DateTimeFormat.prototype,
        "formatToParts",
      ).mockImplementation( function mockFormatToParts( this: Intl.DateTimeFormat, date?: Date | number ) {
        const parts = original.call( this, date );
        const resolvedOptions = this.resolvedOptions( );
        if (
          !resolvedOptions.timeZoneName
          || resolvedOptions.timeZone !== "Australia/Sydney"
          || !resolvedOptions.locale.startsWith( "en" )
        ) {
          return parts;
        }
        return parts.map( part => (
          part.type === "timeZoneName"
            ? { ...part, value: "GMT" }
            : part
        ) );
      } );
    } );

    afterEach( () => {
      formatToPartsSpy.mockRestore( );
    } );

    it( "falls back to a numeric offset instead of the unreliable abbreviation", () => {
      const instant = new Date( "2024-01-10T08:00:00.000Z" );
      const { dateForServer } = formatGMTTimeWithTimeZone( instant );

      expect( dateForServer ).toMatch( /GMT \+1100 \(GMT\+11\)/ );
      expect( dateForServer ).not.toMatch( /\(GMT\)$/ );
    } );

    it( "does the same on a phone in another language", () => {
      setPhoneLanguage( "de-DE" );

      expect( formatGMTTimeWithTimeZone( new Date( "2024-01-10T08:00:00Z" ) ).dateForServer )
        .toBe( "Wed Jan 10 2024 19:00:00 GMT +1100 (GMT+11)" );
    } );
  } );

  describe( "when Intl rejects the device timezone (RangeError)", () => {
    let formatInTimeZoneSpy: jest.SpyInstance<string, Parameters<typeof TimeZone.formatInTimeZone>>;

    beforeEach( () => {
      jest.mocked( getTimeZone ).mockReturnValue( "US/Eastern" );
      const actual = jest.requireActual<typeof TimeZone>( "date-fns-tz" );
      formatInTimeZoneSpy = jest.spyOn( TimeZone, "formatInTimeZone" ).mockImplementation(
        ( date, timeZone, pattern, options ) => {
          if ( timeZone === "US/Eastern" ) {
            throw new RangeError( "Invalid time zone specified: US/Eastern" );
          }
          return actual.formatInTimeZone( date, timeZone, pattern, options );
        },
      );
    } );

    it( "formats without throwing and omits the parenthetical zone", () => {
      const instant = new Date( "2024-01-10T20:00:00.000Z" );
      const { dateForServer, dateForDisplay } = formatGMTTimeWithTimeZone( instant );

      expect( dateForServer ).toMatch( /Jan 10 2024 \d{2}:\d{2}:\d{2}/ );
      expect( dateForServer ).not.toMatch( /\([A-Z]+\)$/ );
      expect( dateForServer ).not.toMatch( /GMT[+-]/ );
      expect( dateForDisplay ).toBeTruthy( );
      expect( formatInTimeZoneSpy ).toHaveBeenCalled( );
    } );
  } );
} );

describe( "dates in the language of the app", () => {
  it.each( [
    ["en", "Jan 10, 2024", "Jan 10, 2024, 2:05 PM", "January 2024", "January"],
    ["de", "10. Jan. 2024", "10. Jan. 2024 14:05", "Januar 2024", "Januar"],
    // a device can add its region
    ["de-AT", "10. Jan. 2024", "10. Jan. 2024 14:05", "Januar 2024", "Januar"],
    ["zh-TW", "2024-01-10", "2024-01-10 下午 2:05", "一月 2024", "一月"],
    // Sinhala: Seek has texts for it, and date-fns has none
    ["si", "Jan 10, 2024", "Jan 10, 2024, 2:05 PM", "January 2024", "January"],
  ] )( "in %s", ( language, date, dateWithTime, monthWithYear, month ) => {
    i18n.locale = language;

    expect( formatShortMonthDayYear( JAN_10 ) ).toBe( date );
    expect( formatDateToDisplayShort( JAN_10 ) ).toBe( dateWithTime );
    expect( formatMonthYear( JAN_10 ) ).toBe( monthWithYear );
    expect( formatMonth( JAN_10 ) ).toBe( month );
  } );

  it( "shortens the twelve months to a letter", () => {
    expect( createShortMonthsList().join( "" ) ).toBe( "JFMAMJJASOND" );

    i18n.locale = "es";
    expect( createShortMonthsList().join( "" ).toUpperCase() ).toBe( "EFMAMJJASOND" );
  } );
} );

describe( "dates compared with now", () => {
  const NOW = "2024-03-31T12:00:00.000Z";
  const beforeNow = new Date( "2024-03-31T11:59:59.999Z" );
  const now = new Date( NOW );
  const afterNow = new Date( "2024-03-31T12:00:00.001Z" );

  beforeEach( () => { setToday( NOW ); } );

  it( "makes a challenge available from its very moment on", () => {
    expect( [beforeNow, now, afterNow].map( checkIfChallengeAvailable ) ).toEqual( [true, true, false] );
  } );

  it( "is in the future only after now", () => {
    expect( [beforeNow, now, afterNow].map( isDateInFuture ) ).toEqual( [false, false, true] );
  } );

  it( "minds a picked date in the future on Android only, where the date picker allows it", () => {
    jest.replaceProperty( Platform, "OS", "android" );
    expect( [now, afterNow].map( isAndroidDateInFuture ) ).toEqual( [false, true] );

    jest.replaceProperty( Platform, "OS", "ios" );
    expect( [now, afterNow].map( isAndroidDateInFuture ) ).toEqual( [false, false] );
  } );

  it( "is within the past year until exactly a year ago", () => {
    expect( isWithinPastYear( new Date( "2023-03-31T12:00:00.001Z" ) ) ).toBe( true );
    expect( isWithinPastYear( new Date( "2023-03-31T12:00:00.000Z" ) ) ).toBe( false );
  } );

  it( "is within the current month from its first to its last day, in this year", () => {
    expect( isWithinCurrentMonth( new Date( 2024, 2, 1 ) ) ).toBe( true );
    expect( isWithinCurrentMonth( new Date( 2024, 1, 29 ) ) ).toBe( false );
    expect( isWithinCurrentMonth( new Date( 2024, 3, 1 ) ) ).toBe( false );
    expect( isWithinCurrentMonth( new Date( 2023, 2, 31 ) ) ).toBe( false );
  } );

  it( "counts the whole hours until the server is back", () => {
    expect( serverBackOnlineTime( "Sun, 31 Mar 2024 15:59:00 GMT" ) ).toBe( 3 );
  } );
} );

describe( "dates as text for files and forms", () => {
  beforeEach( () => { setToday( "2024-03-05T07:08:09.123Z" ); } );

  it( "names a photo by the time", () => {
    expect( namePhotoByTime() ).toBe( "050324_07081230" );
  } );

  it( "writes the day of a date, or else today", () => {
    expect( formatYearMonthDay( JAN_10 ) ).toBe( "2024-01-10" );
    expect( formatYearMonthDay() ).toBe( "2024-03-05" );
  } );

  it( "writes the time", () => {
    expect( formatHourMonthSecond() ).toBe( "7:08:09" );
  } );
} );
