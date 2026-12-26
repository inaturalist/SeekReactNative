import { waitFor } from "@testing-library/react-native";
import Realm from "realm";

import {
  checkForNewBadges,
  checkNumberOfBadgesEarned,
  deleteBadges,
  earnedBadges,
  iconicTaxonBadges,
  recalculateBadges,
  setupBadges,
} from "../../../localCollection/badges";
import realmConfig from "../../../localCollection/models";
import BadgeRealm from "../../../localCollection/models/BadgeRealm";
import TaxonRealm from "../../../localCollection/models/TaxonRealm";
import { getBadgesEarned, setBadgesEarned } from "../../../utility/deviceSettings";
import badgesDict from "../../../utility/dictionaries/badgesDict";

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

const BIRDS = 3;
const AMPHIBIANS = 20978;

let realm: Realm;

const addBadge = ( name: string, index: number, earned: boolean, iconicTaxonId: number | null, count = 1 ) => realm.write( () => {
  realm.create( BadgeRealm, {
    name,
    intlName: name,
    index,
    // levels have no iconic taxon
    iconicTaxonId: iconicTaxonId ?? 0,
    iconicTaxonName: iconicTaxonId === null ? null : `taxon-${iconicTaxonId}`,
    count,
    earned,
    earnedDate: earned ? new Date() : null,
  } );
} );

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "earnedBadges", () => {
  it( "shows each iconic taxon's highest earned badge, else its highest unearned one", async () => {
    addBadge( "birds-1", 0, true, BIRDS );
    addBadge( "birds-2", 1, true, BIRDS );
    addBadge( "birds-3", 2, false, BIRDS );
    addBadge( "amphibians-1", 3, false, AMPHIBIANS );
    addBadge( "amphibians-2", 4, false, AMPHIBIANS );

    const { speciesBadges, badgesEarned } = await earnedBadges();

    expect( speciesBadges.map( ( b ) => b.name ) ).toEqual( ["birds-2", "amphibians-2"] );
    expect( speciesBadges[0] ).not.toBeInstanceOf( Realm.Object );
    expect( badgesEarned ).toBe( 2 );
  } );

  it( "gives the highest level earned and the species count for the next", async () => {
    addBadge( "level-1", 0, true, null, 1 );
    addBadge( "level-2", 1, true, null, 15 );
    addBadge( "level-3", 2, false, null, 35 );
    addBadge( "level-4", 3, false, null, 65 );

    const { level, nextLevelCount, badgesEarned } = await earnedBadges();

    expect( level?.name ).toBe( "level-2" );
    expect( nextLevelCount ).toBe( 35 );
    // levels are not species badges
    expect( badgesEarned ).toBe( 0 );
  } );

  it( "has no level and no next level in an empty collection", async () => {
    expect( await earnedBadges() ).toEqual( { speciesBadges: [], level: null, nextLevelCount: 0, badgesEarned: 0 } );
  } );
} );

describe( "iconicTaxonBadges", () => {
  it( "returns the taxon's badges in order and how many of its species were seen", async () => {
    addBadge( "birds-2", 1, false, BIRDS );
    addBadge( "birds-1", 0, true, BIRDS );
    addBadge( "amphibians-1", 2, true, AMPHIBIANS );
    realm.write( () => {
      realm.create( TaxonRealm, { id: 1, name: "Turdus migratorius", iconicTaxonId: BIRDS, ancestorIds: [] } );
      realm.create( TaxonRealm, { id: 2, name: "Cyanocitta cristata", iconicTaxonId: BIRDS, ancestorIds: [] } );
      realm.create( TaxonRealm, { id: 3, name: "Lithobates catesbeianus", iconicTaxonId: AMPHIBIANS, ancestorIds: [] } );
    } );

    const { badges, speciesCount } = await iconicTaxonBadges( BIRDS );

    expect( badges.map( ( b ) => b.name ) ).toEqual( ["birds-1", "birds-2"] );
    expect( speciesCount ).toBe( 2 );
  } );
} );

const addTaxa = ( iconicTaxonId: number, count: number ) => realm.write( () => {
  for ( let i = 0; i < count; i += 1 ) {
    const id = realm.objects( TaxonRealm ).length + 1;
    realm.create( TaxonRealm, { id, name: `taxon-${id}`, iconicTaxonId, ancestorIds: [] } );
  }
} );

const earned = ( name: string ) => realm.objects( BadgeRealm ).filtered( "name == $0", name )[0].earned;

describe( "recalculateBadges", () => {
  it( "earns the species and level badges the collection reaches", async () => {
    addBadge( "birds-1", 0, false, BIRDS, 1 );
    addBadge( "birds-2", 1, false, BIRDS, 3 );
    addBadge( "level-1", 2, false, null, 2 );
    addTaxa( BIRDS, 1 );
    addTaxa( AMPHIBIANS, 1 );

    await recalculateBadges();

    expect( earned( "birds-1" ) ).toBe( true );
    expect( earned( "birds-2" ) ).toBe( false );
    expect( earned( "level-1" ) ).toBe( true );
  } );

  it( "gives back a badge that lost its mark but not its date, as an older version left it", async () => {
    const earnedDate = new Date( "2020-05-01" );
    addBadge( "birds-1", 0, false, BIRDS, 5 );
    realm.write( () => { realm.objects( BadgeRealm )[0].earnedDate = earnedDate; } );

    await recalculateBadges();

    expect( realm.objects( BadgeRealm )[0] ).toMatchObject( { earned: true, earnedDate } );
  } );
} );

describe( "deleteBadges", () => {
  it( "takes back the badges the collection no longer reaches", async () => {
    addBadge( "birds-1", 0, true, BIRDS, 1 );
    addBadge( "birds-2", 1, true, BIRDS, 3 );
    addTaxa( BIRDS, 1 );

    await deleteBadges();

    expect( earned( "birds-1" ) ).toBe( true );
    expect( earned( "birds-2" ) ).toBe( false );
  } );

  it( "counts all species for a level, and the species of its own taxon for a badge", async () => {
    addBadge( "level-0", 0, true, null, 0 );
    addBadge( "level-1", 1, true, null, 3 );
    addBadge( "level-2", 2, true, null, 4 );
    addBadge( "birds-1", 3, true, BIRDS, 1 );
    addBadge( "birds-2", 4, true, BIRDS, 2 );
    addTaxa( BIRDS, 1 );
    addTaxa( AMPHIBIANS, 2 );

    await deleteBadges();

    expect( ["level-0", "level-1", "level-2", "birds-1", "birds-2"].map( earned ) ).toEqual( [true, true, false, true, false] );
  } );

  it( "takes back many badges at once", async () => {
    const names = Array.from( { length: 10 }, ( _, i ) => `birds-${i}` );
    names.forEach( ( name, i ) => addBadge( name, i, true, BIRDS, i + 1 ) );

    await deleteBadges();

    expect( names.filter( earned ) ).toEqual( [] );
  } );
} );

describe( "setupBadges", () => {
  it( "creates every badge in the dictionary", async () => {
    setupBadges();

    await waitFor( () => expect( realm.objects( BadgeRealm ) ).toHaveLength( Object.keys( badgesDict ).length ) );
  } );

  it( "stores a level without a taxon and a species badge with its taxon, also over those already stored", async () => {
    const byName = ( name: string ) => realm.objects( BadgeRealm ).filtered( "name == $0", name )[0];
    addBadge( "Tadpole", 5, false, BIRDS, 7 );
    addBadge( "1st Bird", 5, false, null, 7 );

    setupBadges();

    await waitFor( () => expect( realm.objects( BadgeRealm ) ).toHaveLength( Object.keys( badgesDict ).length ) );
    expect( byName( "Tadpole" ) ).toMatchObject( { iconicTaxonName: null, iconicTaxonId: 0, count: 0, index: 0, earned: true } );
    expect( byName( "1st Bird" ) )
      .toMatchObject( { iconicTaxonName: "taxon_picker.birds", iconicTaxonId: 3, count: 1, index: 100, earned: false } );
  } );
} );

describe( "checkNumberOfBadgesEarned", () => {
  it( "stores the number of species badges earned", async () => {
    addBadge( "birds-1", 0, true, BIRDS );
    addBadge( "level-1", 1, true, null );
    setBadgesEarned( "0" );

    checkNumberOfBadgesEarned();

    await waitFor( async () => expect( await getBadgesEarned() ).toBe( "1" ) );
  } );
} );

describe( "checkForNewBadges", () => {
  it( "returns the plain badge and level earned since the count was stored", async () => {
    setBadgesEarned( "0" );
    addBadge( "birds-1", 0, true, BIRDS );
    addBadge( "level-1", 1, true, null, 1 );
    addTaxa( BIRDS, 1 );

    const { latestBadge, latestLevel } = await checkForNewBadges();

    expect( latestBadge?.name ).toBe( "birds-1" );
    expect( latestBadge ).not.toBeInstanceOf( Realm.Object );
    expect( latestLevel?.name ).toBe( "level-1" );
  } );

  it( "announces no level before the first species", async () => {
    setBadgesEarned( "0" );
    addBadge( "level-0", 0, true, null, 0 );

    expect( await checkForNewBadges() ).toEqual( { latestBadge: null, latestLevel: null } );
  } );

  it( "returns nothing new when no level is earned", async () => {
    setBadgesEarned( "0" );
    addBadge( "birds-1", 0, true, BIRDS );

    expect( await checkForNewBadges() ).toEqual( { latestBadge: null, latestLevel: null } );
  } );
} );
