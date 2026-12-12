import Realm from "realm";

import { earnedBadges, iconicTaxonBadges } from "../../../localCollection/badges";
import realmConfig from "../../../models";
import BadgeRealm from "../../../models/BadgeRealm";
import TaxonRealm from "../../../models/TaxonRealm";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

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
