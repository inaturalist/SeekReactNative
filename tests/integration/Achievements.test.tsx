import badges from "../../assets/badges";
import { makeBadge, makeChallenge, makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, imageSources, renderApp, screen, waitFor } from "../helpers/renderApp";
import { setToday } from "../helpers/setToday";

const earnedDate = new Date( "2024-06-01T12:00:00Z" );

describe( "Achievements", () => {
  beforeEach( async () => {
    setToday( "2019-05-15" );
    await seedLocalCollection( {
      badges: [
        makeBadge( { key: "tadpole" } ),
        makeBadge( { key: "cub" } ),
        makeBadge( { key: "bird1", earnedDate } ),
        ...["bird5", "bird15", "plant1", "plant5", "plant20"].map( ( key ) => makeBadge( { key } ) ),
      ],
      challenges: [makeChallenge( { index: 0, numbersObserved: [10] } )],
      observations: [makeObservation( { taxon: makeTaxon( { iconicTaxonId: 3 } ) } )],
    } );
  } );

  it( "shows the user's level, the best badge per kind of species and the totals", async () => {
    renderApp( "Drawer", { screen: "Achievements" } );

    expect( await screen.findByText( "TADPOLE" ) ).toBeVisible();
    expect( screen.getByText( "Observe 3 species to get to the next level!" ) ).toBeVisible();

    const bird = screen.getByTestId( "species-badge-earned" );
    expect( bird ).toHaveProp( "source", badges.badge_bird_1 );
    expect( bird ).toHaveAccessibleName( "1 bird!" );
    const plant = screen.getByTestId( "species-badge-empty" );
    expect( plant ).toHaveProp( "source", badges.badge_empty );
    expect( plant ).toHaveAccessibleName( "20 plants!" );

    await waitFor( () => expect( screen.getByRole( "button", { name: /SPECIES\s+OBSERVED/ } ) ).toHaveTextContent( /1$/ ) );
    expect( screen.getByRole( "button", { name: /BADGES\s+EARNED/ } ) ).toHaveTextContent( /1$/ );
  } );

  it( "shows a badge for each challenge, filled in once it is completed", async () => {
    renderApp( "Drawer", { screen: "Achievements" } );

    const connectivity = await screen.findByRole( "button", { name: "Connectivity Challenge" } );
    expect( imageSources( connectivity ) ).toEqual( [badges.badge_ourplanet_april] );
    expect( imageSources( screen.getByRole( "button", { name: "Biodiversity Challenge" } ) ) ).toEqual( [badges.badge_empty] );
    // the third is next month's challenge, which has no name yet
    const [, challengeBadges] = screen.getAllByTestId( "badge-container" );
    expect( imageSources( challengeBadges ) ).toEqual( [badges.badge_ourplanet_april, badges.badge_empty, badges.badge_empty] );
  } );

  it( "opens the badges of one kind of species", async () => {
    renderApp( "Drawer", { screen: "Achievements" } );

    fireEvent.press( await screen.findByTestId( "species-badge-earned" ) );

    expect( await screen.findByText( /bronze bird badge/i ) ).toBeOnTheScreen();
  } );
} );
