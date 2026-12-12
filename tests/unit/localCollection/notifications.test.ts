import { waitFor } from "@testing-library/react-native";
import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import NotificationRealm from "../../../localCollection/models/NotificationRealm";
import {
  createNotification,
  hasUnviewedNotifications,
  markNotificationAsSeen,
  markNotificationsAsViewed,
  notifications,
} from "../../../localCollection/notifications";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

const addNotification = ( index: number, viewed: boolean ) => realm.write( () => {
  realm.create( NotificationRealm, {
    title: `title-${index}`,
    message: "message",
    nextScreen: "iNatStats",
    index,
    seen: false,
    viewed,
  } );
} );

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "notifications", () => {
  it( "returns plain notifications, newest first", async () => {
    addNotification( 0, true );
    addNotification( 1, true );

    const result = await notifications();

    expect( result.map( ( n ) => n.index ) ).toEqual( [1, 0] );
    expect( result[0] ).not.toBeInstanceOf( Realm.Object );
  } );
} );

describe( "hasUnviewedNotifications", () => {
  it( "is true only while a notification is unviewed", async () => {
    expect( await hasUnviewedNotifications() ).toBe( false );
    addNotification( 0, true );
    expect( await hasUnviewedNotifications() ).toBe( false );
    addNotification( 1, false );
    expect( await hasUnviewedNotifications() ).toBe( true );
  } );
} );

describe( "createNotification", () => {
  it( "adds an unseen, unviewed notification of the type after the others", async () => {
    addNotification( 0, true );

    createNotification( "challengeCompleted", 4 );

    await waitFor( async () => expect( await notifications() ).toHaveLength( 2 ) );
    const [created] = await notifications();
    expect( created ).toMatchObject( { index: 1, challengeIndex: 4, seen: false, viewed: false } );
    expect( await hasUnviewedNotifications() ).toBe( true );
  } );
} );

describe( "markNotificationAsSeen", () => {
  it( "marks only that notification seen", async () => {
    addNotification( 0, false );
    addNotification( 1, false );

    markNotificationAsSeen( 1 );

    await waitFor( async () => expect( ( await notifications() ).map( ( n ) => n.seen ) ).toEqual( [true, false] ) );
  } );
} );

describe( "markNotificationsAsViewed", () => {
  it( "marks every notification viewed", async () => {
    addNotification( 0, false );
    addNotification( 1, false );

    markNotificationsAsViewed();

    await waitFor( async () => expect( await hasUnviewedNotifications() ).toBe( false ) );
  } );
} );
