import * as observationsApi from "../../api/observations";
import { renderApp, screen } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

describe( "iNaturalist stats", () => {
  it( "counts everything the signed-in user posted with Seek", async () => {
    await signIn();
    const searchObservations = jest.spyOn( observationsApi, "searchObservations" )
      .mockResolvedValue( { page: 1, per_page: 0, results: [], total_results: 42 } );
    renderApp( "Drawer", { screen: "iNatStats" } );

    expect( await screen.findByText( "42 observations posted to iNaturalist with Seek" ) ).toBeVisible();
    expect( screen.getByText( "@seeker" ) ).toBeVisible();
    // no year, so of all time
    expect( searchObservations ).toHaveBeenCalledWith( { oauth_application_id: 333, user_id: "seeker" } );
  } );
} );
