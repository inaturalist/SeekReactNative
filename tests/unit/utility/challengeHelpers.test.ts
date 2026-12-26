import { Alert } from "react-native";

import {
  calculateTaxaSeenPerMission,
  fetchUnobservedChallengeTaxaIds,
  setChallengeDetails,
  showAdminAlert,
} from "../../../utility/challengeHelpers";

const ANIMALS = 1;
const BIRDS = 3;
const INSECTS = 47158;
const PLANTS = 47126;
const ACANTHUS_FAMILY = 50151;

describe( "calculateTaxaSeenPerMission", () => {
  const seen = ( iconicTaxonId: number, ...ancestorIds: number[] ) => ( { taxon: { iconicTaxonId, ancestorIds } } );

  it( "counts a species by its ancestors", () => {
    const species = [seen( PLANTS, 48460, PLANTS, ACANTHUS_FAMILY ), seen( PLANTS, 48460, PLANTS ), seen( BIRDS, 48460, ANIMALS, BIRDS )];

    expect( calculateTaxaSeenPerMission( ["Acanthaceae"], species ) ).toBe( 1 );
    expect( calculateTaxaSeenPerMission( ["plants"], species ) ).toBe( 2 );
    expect( calculateTaxaSeenPerMission( ["fungi"], species ) ).toBe( 0 );
  } );

  it( "counts a species stored without ancestors by its group", () => {
    expect( calculateTaxaSeenPerMission( ["birds"], [seen( BIRDS ), seen( BIRDS ), seen( PLANTS )] ) ).toBe( 2 );
  } );

  it( "adds up the groups of a mission", () => {
    expect( calculateTaxaSeenPerMission( ["birds", "insects"], [seen( BIRDS ), seen( INSECTS ), seen( PLANTS )] ) ).toBe( 2 );
  } );

  it( "leaves out an observation without a species, except where every observation counts", () => {
    const observations = [{ taxon: null }, seen( BIRDS )];

    expect( calculateTaxaSeenPerMission( ["birds"], observations ) ).toBe( 1 );
    expect( calculateTaxaSeenPerMission( ["all"], observations ) ).toBe( 2 );
  } );
} );

describe( "setChallengeDetails", () => {
  const ourPlanet = { logo: "op", secondLogo: "wwfop", sponsorName: "Our Planet" };
  const natGeo = { logo: "natGeo", secondLogo: "natGeoBlack", sponsorName: "NatGeo" };
  const myGarden = { logo: "BeesChallengeTopLogo", secondLogo: "BeesChallengeChallengeDetail", sponsorName: "My Garden" };
  const seek = { logo: "iNatWhite", secondLogo: "iNat", sponsorName: "Seek" };

  it.each( [
    [2019, 4, ourPlanet],
    [2019, 12, ourPlanet],
    [2020, 1, seek],
    [2020, 5, seek],
    [2021, 1, natGeo],
    [2021, 6, natGeo],
    [2021, 7, seek],
    [2022, 1, seek],
    [2022, 4, seek],
    [2022, 5, myGarden],
    [2022, 6, myGarden],
    [2022, 7, seek],
    [2023, 5, seek],
    [2023, 6, seek],
  ] )( "names the sponsor of %s-%s", ( year, month, sponsor ) => {
    expect( setChallengeDetails( new Date( year, month - 1, 1 ) ) ).toEqual( sponsor );
  } );
} );

describe( "fetchUnobservedChallengeTaxaIds", () => {
  // May 2019: 4 vertebrates, 4 insects, 3 arachnids, 6 plants, 3 fungi
  const MAY_2019 = 1;
  const missions = ( ...observed: number[] ) => observed.map( observations => ( { observations } ) );

  it( "names the groups of the missions still to complete", () => {
    expect( fetchUnobservedChallengeTaxaIds( missions( 4, 3, 3, 0, 3 ), MAY_2019 ) ).toEqual( [INSECTS, PLANTS] );
  } );

  it( "names none once every mission is complete", () => {
    expect( fetchUnobservedChallengeTaxaIds( missions( 4, 4, 3, 6, 3 ), MAY_2019 ) ).toEqual( [] );
  } );
} );

describe( "showAdminAlert", () => {
  it( "tells admins about the early challenge, without a title", () => {
    const alert = jest.spyOn( Alert, "alert" ).mockImplementation();

    showAdminAlert();

    expect( alert ).toHaveBeenCalledWith( "", expect.stringMatching( /iNat admin/i ) );
  } );
} );
