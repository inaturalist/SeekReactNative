import { observations } from "../../localCollection/observations";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, renderApp, screen, waitFor, within } from "../helpers/renderApp";

const oak = makeObservation( { taxon: makeTaxon( { name: "Quercus alba", preferredCommonName: "White Oak" } ) } );
const maple = makeObservation( { taxon: makeTaxon( { name: "Acer rubrum", preferredCommonName: "Red Maple" } ) } );

const cardWith = ( name: string ) => {
  const card = screen.getAllByTestId( "observation-card" ).find( ( c ) => within( c ).queryByText( name ) );
  if ( !card ) { throw new Error( `No observation card shows ${name}` ); }
  return within( card );
};

describe( "Observations", () => {
  it( "lists the observations in the local collection and deletes the one the user confirms", async () => {
    await seedLocalCollection( { observations: [oak, maple] } );
    renderApp( "Drawer", { screen: "Observations" } );
    expect( await screen.findByText( "White Oak" ) ).toBeVisible();
    expect( screen.getByText( "Red Maple" ) ).toBeVisible();

    fireEvent.press( cardWith( "White Oak" ).getByLabelText( "Delete species" ) );
    fireEvent.press( await screen.findByText( "YES, DELETE IT FROM MY OBSERVATIONS" ) );

    await waitFor( () => expect( screen.queryByText( "White Oak" ) ).not.toBeOnTheScreen() );
    expect( await screen.findByText( "Red Maple" ) ).toBeVisible();
    // gone from the local collection too, so it stays gone after a restart
    expect( ( await observations() ).map( ( o ) => o.taxon?.name ) ).toEqual( ["Acer rubrum"] );
  } );
} );
