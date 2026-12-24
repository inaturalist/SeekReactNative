import * as taxaApi from "../../api/taxa";
import icons from "../../assets/icons";
import type { NearbyTaxon } from "../../types/domain";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { imageSources, renderApp, screen, waitFor } from "../helpers/renderApp";

const makeNearbyTaxon = ( id: number, name: string ): NearbyTaxon => ( {
  id,
  name,
  iconic_taxon_id: 3,
  default_photo: { medium_url: `https://example.org/${id}.jpg`, license_code: "cc-by" },
  taxonPhotos: [],
  taxon_photos: [],
} );

describe( "Species nearby", () => {
  it( "shows each species near the user with its photo, by common name when it has one", async () => {
    const hawk = makeTaxon( { id: 5212, name: "Buteo jamaicensis", preferredCommonName: "Red-tailed Hawk" } );
    // also brings the hawk's common name into the local collection
    await seedLocalCollection( { observations: [makeObservation( { taxon: hawk } )] } );
    const fetchNearbyTaxa = jest.spyOn( taxaApi, "fetchNearbyTaxa" )
      .mockResolvedValue( [makeNearbyTaxon( 5212, "Buteo jamaicensis" ), makeNearbyTaxon( 5305, "Cathartes aura" )] );
    renderApp( "Drawer", { screen: "Home" } );

    // the hawk is in the user's observations, so it is checked off
    await waitFor( () => expect( imageSources( screen.getByRole( "button", { name: "Red-tailed Hawk" } ) ) )
      .toEqual( [{ uri: "https://example.org/5212.jpg" }, icons.speciesObserved] ) );
    expect( screen.queryByText( "Buteo jamaicensis" ) ).not.toBeOnTheScreen();
    expect( imageSources( screen.getByRole( "button", { name: "Cathartes aura" } ) ) )
      .toEqual( [{ uri: "https://example.org/5305.jpg" }] );
    // the device is at 42.42, 42.42
    expect( fetchNearbyTaxa ).toHaveBeenCalledWith( expect.objectContaining( { lat: 42.42, lng: 42.42 } ) );
  } );
} );
