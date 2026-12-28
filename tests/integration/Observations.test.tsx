import badges from "../../assets/badges";
import { observations } from "../../localCollection/observations";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, imageSources, renderApp, screen, waitFor, within } from "../helpers/renderApp";

const oak = makeObservation( { taxon: makeTaxon( { name: "Quercus alba", preferredCommonName: "White Oak" } ) } );
const maple = makeObservation( { taxon: makeTaxon( { name: "Acer rubrum", preferredCommonName: "Red Maple" } ) } );

const cardWith = ( name: string ) => {
  const card = screen.getAllByTestId( "observation-card" ).find( ( c ) => within( c ).queryByText( name ) );
  if ( !card ) { throw new Error( `No observation card shows ${name}` ); }
  return card;
};

const sectionHeader = ( name: string ) => screen.getByRole( "button", { name } );

describe( "Observations", () => {
  it( "groups the observations by kind, each with its names and the user's photo", async () => {
    const robin = makeObservation( {
      taxon: makeTaxon( {
        name: "Turdus migratorius",
        preferredCommonName: "American Robin",
        iconicTaxonId: 3,
        defaultPhoto: { mediumUrl: "file:///robin.jpg", backupUri: null, lastUpdated: null },
      } ),
    } );
    await seedLocalCollection( { observations: [oak, maple, robin] } );
    renderApp( "Drawer", { screen: "Observations" } );

    expect( await screen.findByText( "American Robin" ) ).toBeVisible();
    expect( screen.getByText( "Turdus migratorius" ) ).toBeVisible();
    await waitFor( () => expect( imageSources( cardWith( "American Robin" ) ) ).toContainEqual( { uri: "file:///robin.jpg" } ) );
    expect( within( sectionHeader( "PLANTS" ) ).getByText( "2" ) ).toBeVisible();
    expect( within( sectionHeader( "BIRDS" ) ).getByText( "1" ) ).toBeVisible();
    expect( within( sectionHeader( "FUNGI" ) ).getByText( "0" ) ).toBeVisible();
    expect( imageSources( sectionHeader( "PLANTS" ) ) ).toContain( badges.badge_empty_small );
    expect( screen.getByText( "You haven’t observed any fungi yet!" ) ).toBeVisible();
    expect( screen.getByPlaceholderText( "Search observations" ) ).toBeVisible();
  } );

  it( "hides a section's observations when its header is pressed, and shows them again on the next press", async () => {
    await seedLocalCollection( { observations: [oak] } );
    renderApp( "Drawer", { screen: "Observations" } );
    expect( await screen.findByText( "White Oak" ) ).toBeVisible();

    fireEvent.press( sectionHeader( "PLANTS" ) );
    await waitFor( () => expect( screen.queryByText( "White Oak" ) ).not.toBeOnTheScreen() );

    fireEvent.press( sectionHeader( "PLANTS" ) );
    expect( await screen.findByText( "White Oak" ) ).toBeVisible();
  } );

  it( "lists the observations in the local collection and deletes the one the user confirms", async () => {
    await seedLocalCollection( { observations: [oak, maple] } );
    renderApp( "Drawer", { screen: "Observations" } );
    expect( await screen.findByText( "White Oak" ) ).toBeVisible();
    expect( screen.getByText( "Red Maple" ) ).toBeVisible();

    fireEvent.press( within( cardWith( "White Oak" ) ).getByLabelText( "Delete species" ) );
    fireEvent.press( await screen.findByText( "YES, DELETE IT FROM MY OBSERVATIONS" ) );

    await waitFor( () => expect( screen.queryByText( "White Oak" ) ).not.toBeOnTheScreen() );
    expect( await screen.findByText( "Red Maple" ) ).toBeVisible();
    // gone from the local collection too, so it stays gone after a restart
    expect( ( await observations() ).map( ( o ) => o.taxon?.name ) ).toEqual( ["Acer rubrum"] );
  } );
} );
