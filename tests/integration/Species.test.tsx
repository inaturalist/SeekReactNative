import { exists } from "@dr.pogodin/react-native-fs";
import { Dimensions } from "react-native";

import * as taxaApi from "../../api/taxa";
import type { ApiPhoto, ApiResponse, ApiTaxon, ApiTaxonDetails } from "../../api/types";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { act, fireEvent, imageSources, renderApp, screen, waitFor } from "../helpers/renderApp";

const oak = makeTaxon( {
  name: "Quercus alba",
  preferredCommonName: "White Oak",
  defaultPhoto: { mediumUrl: "file:///my-oak.jpg", backupUri: null, lastUpdated: null },
} );

const makePhoto = ( overrides: Partial<ApiPhoto> ): ApiPhoto => ( {
  attribution: "",
  id: 1,
  license_code: null,
  medium_url: "",
  original_dimensions: null,
  url: "",
  ...overrides,
} );

const apiOak: ApiTaxon = {
  ancestor_ids: [],
  default_photo: null,
  iconic_taxon_id: oak.iconicTaxonId,
  iconic_taxon_name: "Plantae",
  id: oak.id,
  is_active: true,
  name: oak.name,
  observations_count: 42,
  rank: "species",
  rank_level: 10,
};

const oakDetails: ApiTaxonDetails = {
  ...apiOak,
  ancestors: [],
  current_synonymous_taxon_ids: null,
  taxon_photos: [
    makePhoto( {
      attribution: "(c) Craig K. Hunt, some rights reserved (CC BY-NC-ND), uploaded by Craig K. Hunt",
      license_code: "cc-by-nc-nd",
      medium_url: "https://example.org/hunt.jpg",
    } ),
    makePhoto( {
      attribution: "(c) Gary McDonald, all rights reserved, uploaded by Gary McDonald",
      medium_url: "https://example.org/mcdonald.jpg",
    } ),
  ].map( ( photo ) => ( { photo, taxon: apiOak } ) ),
  wikipedia_summary: null,
  wikipedia_url: null,
};

describe( "Species in landscape", () => {
  beforeEach( () => {
    jest.spyOn( Dimensions, "get" ).mockReturnValue( { width: 1334, height: 750, scale: 2, fontScale: 2 } );
  } );

  it( "shows the user's photo first, then iNaturalist's photos with their credits", async () => {
    let answer: ( response: ApiResponse<ApiTaxonDetails> ) => void = () => {};
    jest.spyOn( taxaApi, "fetchTaxon" ).mockReturnValue( new Promise( ( resolve ) => { answer = resolve; } ) );
    await seedLocalCollection( { observations: [makeObservation( { uuidString: "my-oak", taxon: oak } )] } );
    renderApp( "Drawer", { screen: "Observations" } );

    const card = await screen.findByText( "White Oak" );
    jest.mocked( exists ).mockClear();
    fireEvent.press( card );
    // the screen misses a user's photo that loads after the server's answer (#124), so let it load first
    await waitFor( () => expect( exists ).toHaveBeenCalledWith( expect.stringContaining( "my-oak" ) ) );
    const lookups = jest.mocked( exists ).mock.results.map( ( { value } ) => value as Promise<boolean> );
    await act( async () => { await Promise.all( lookups ); } );
    await act( async () => answer( { page: 1, per_page: 1, results: [oakDetails], total_results: 1 } ) );

    await waitFor( () => expect( imageSources( screen.getByTestId( "species-photos-landscape" ) ) ).toEqual( [
      { uri: "file:///my-oak.jpg" },
      { uri: "https://example.org/hunt.jpg" },
      { uri: "https://example.org/mcdonald.jpg" },
    ] ) );
    expect( screen.getByText( "© Craig K. Hunt (CC-BY-NC-ND)" ) ).toBeVisible();
    expect( screen.getByText( "© Gary McDonald" ) ).toBeVisible();
  } );
} );
