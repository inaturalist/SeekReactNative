// Seeds storage with the raw values earlier app versions wrote, so a changed key or format fails here
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  checkIfCameraLaunched,
  checkIfCardShown,
  checkIfFirstLaunch,
  clearSpeciesNearbyLocation,
  fetchAccessToken,
  fetchPostingSuccess,
  getAutoCapture,
  getBadgesEarned,
  getChallengeProgress,
  getChallengesCompleted,
  getLanguage,
  getLastRunMonth,
  getRoute,
  getScientificNames,
  getSeasonality,
  removeAccessToken,
  saveAccessToken,
  saveLastRunMonth,
  savePostingSuccess,
  setBadgesEarned,
  setCameraLaunched,
  setChallengeProgress,
  setChallengesCompleted,
  setRoute,
  StoredRoutes,
  toggleLanguage,
} from "../../../utility/deviceSettings";

beforeEach( async ( ) => {
  await AsyncStorage.clear( );
} );

describe.each( [
  ["scientific_names", getScientificNames],
  ["camera", getAutoCapture],
  ["seasonality", getSeasonality],
] )( "legacy boolean %s", ( key, read ) => {
  it( "reads false when never stored", async ( ) => {
    expect( await read( ) ).toBe( false );
  } );

  it( "reads a stored \"false\" as false", async ( ) => {
    await AsyncStorage.setItem( key, "false" );
    expect( await read( ) ).toBe( false );
  } );

  it( "reads a stored \"true\" as true", async ( ) => {
    await AsyncStorage.setItem( key, "true" );
    expect( await read( ) ).toBe( true );
  } );
} );

describe( "language", ( ) => {
  it( "loads a language stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "language", "fr" );
    expect( await getLanguage( ) ).toBe( "fr" );
  } );

  it( "loads the language it saved", async ( ) => {
    await toggleLanguage( "de" );
    expect( await getLanguage( ) ).toBe( "de" );
  } );

  it( "returns null when storage fails", async ( ) => {
    jest.spyOn( AsyncStorage, "getItem" ).mockRejectedValueOnce( new Error( "storage unavailable" ) );
    expect( await getLanguage( ) ).toBeNull( );
  } );
} );

describe( "launch flags", ( ) => {
  it( "reports the first launch once", async ( ) => {
    expect( await checkIfFirstLaunch( ) ).toBe( true );
    expect( await checkIfFirstLaunch( ) ).toBe( false );
  } );

  it( "treats an app launched by an earlier version as not first", async ( ) => {
    await AsyncStorage.setItem( "has_launched", "true" );
    expect( await checkIfFirstLaunch( ) ).toBe( false );
  } );

  it( "reports the first camera launch after it is reset", async ( ) => {
    await AsyncStorage.setItem( "camera_launched", "true" );
    expect( await checkIfCameraLaunched( ) ).toBe( false );
    setCameraLaunched( false );
    expect( await checkIfCameraLaunched( ) ).toBe( true );
    expect( await checkIfCameraLaunched( ) ).toBe( false );
  } );

  it( "shows the card once", async ( ) => {
    expect( await checkIfCardShown( ) ).toBe( true );
    expect( await checkIfCardShown( ) ).toBe( false );
  } );
} );

describe( "route", ( ) => {
  it( "loads the route it saved", async ( ) => {
    setRoute( StoredRoutes.Match );
    expect( await getRoute( ) ).toBe( StoredRoutes.Match );
  } );

  it( "loads a route stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "route", "Observations" );
    expect( await getRoute( ) ).toBe( StoredRoutes.Observations );
  } );

  it( "ignores an unknown stored route", async ( ) => {
    await AsyncStorage.setItem( "route", "Settings" );
    expect( await getRoute( ) ).toBeNull( );
  } );
} );

describe( "challenges and badges", ( ) => {
  it( "loads the challenge in progress it saved", async ( ) => {
    await setChallengeProgress( 3 );
    expect( await getChallengeProgress( ) ).toBe( 3 );
  } );

  it( "clears the challenge in progress with \"none\"", async ( ) => {
    await setChallengeProgress( 3 );
    await setChallengeProgress( "none" );
    expect( await getChallengeProgress( ) ).toBeNull( );
  } );

  it( "loads a challenge in progress stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "challengeProgress", "5" );
    expect( await getChallengeProgress( ) ).toBe( 5 );
  } );

  it( "has no challenge in progress when it can't be read", async ( ) => {
    jest.spyOn( AsyncStorage, "getItem" ).mockImplementationOnce( ( ) => Promise.reject( new Error( "Storage is full" ) ) );
    expect( await getChallengeProgress( ) ).toBeNull( );
  } );

  it( "loads the completed challenge and earned badge counts", async ( ) => {
    expect( await getChallengesCompleted( ) ).toBeNull( );
    expect( await getBadgesEarned( ) ).toBeNull( );
    setChallengesCompleted( "2" );
    setBadgesEarned( "7" );
    expect( await getChallengesCompleted( ) ).toBe( "2" );
    expect( await getBadgesEarned( ) ).toBe( "7" );
  } );

  it( "loads counts stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "challengesCompleted", "4" );
    await AsyncStorage.setItem( "badgesEarned", "9" );
    expect( await getChallengesCompleted( ) ).toBe( "4" );
    expect( await getBadgesEarned( ) ).toBe( "9" );
  } );
} );

describe( "login", ( ) => {
  it( "saves, loads and removes the access token", async ( ) => {
    await saveAccessToken( "token" );
    expect( await fetchAccessToken( ) ).toBe( "token" );
    await removeAccessToken( );
    expect( await fetchAccessToken( ) ).toBeNull( );
  } );

  it( "loads an access token stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "access_token", "old-token" );
    expect( await fetchAccessToken( ) ).toBe( "old-token" );
  } );

  it( "loads the posting result as the stored string", async ( ) => {
    savePostingSuccess( true );
    expect( await fetchPostingSuccess( ) ).toBe( "true" );
    savePostingSuccess( false );
    expect( await fetchPostingSuccess( ) ).toBe( "false" );
  } );
} );

describe( "last run month", ( ) => {
  it( "is null before a log first runs", async ( ) => {
    expect( await getLastRunMonth( "achievements" ) ).toBeNull( );
  } );

  it( "loads the month it saved, per log", async ( ) => {
    await saveLastRunMonth( "challenges", 4 );
    expect( await getLastRunMonth( "challenges" ) ).toBe( 4 );
    expect( await getLastRunMonth( "observations" ) ).toBeNull( );
  } );

  it( "loads months stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "lastRunMonth1", "0" );
    await AsyncStorage.setItem( "lastRunMonth2", "6" );
    await AsyncStorage.setItem( "lastRunMonth3", "11" );
    expect( await getLastRunMonth( "achievements" ) ).toBe( 0 );
    expect( await getLastRunMonth( "challenges" ) ).toBe( 6 );
    expect( await getLastRunMonth( "observations" ) ).toBe( 11 );
  } );
} );

describe( "species nearby location", ( ) => {
  it( "clears the location stored by an earlier version", async ( ) => {
    await AsyncStorage.setItem( "speciesNearbyLocation", "{}" );
    expect( await clearSpeciesNearbyLocation( ) ).toBe( true );
    expect( await AsyncStorage.getItem( "speciesNearbyLocation" ) ).toBeNull( );
  } );
} );

describe( "stored formats", ( ) => {
  it( "writes the same keys and strings earlier versions read", async ( ) => {
    await toggleLanguage( "de" );
    setRoute( StoredRoutes.Home );
    setCameraLaunched( false );
    await checkIfFirstLaunch( );
    await checkIfCardShown( );
    await setChallengeProgress( "none" );
    setChallengesCompleted( "2" );
    setBadgesEarned( "7" );
    await saveAccessToken( "token" );
    savePostingSuccess( true );
    await saveLastRunMonth( "observations", 11 );

    const keys = await AsyncStorage.getAllKeys( );
    const stored = Object.fromEntries( await AsyncStorage.multiGet( keys ) );
    expect( stored ).toEqual( {
      access_token: "token",
      badgesEarned: "7",
      camera_launched: "false",
      card_shown: "true",
      challengeProgress: "none",
      challengesCompleted: "2",
      has_launched: "true",
      language: "de",
      lastRunMonth3: "11",
      posting_success: "true",
      route: "Home",
    } );
  } );
} );
