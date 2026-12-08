import React from "react";
import { render, screen } from "tests/jest-utils";

import ErrorScreen from "../../../../components/FullWebView/ErrorScreen";

describe( "ErrorScreen downtime message", ( ) => {
  it( "shows the number of hours when it is known", ( ) => {
    render( <ErrorScreen error="downtime" number={3} /> );
    expect( screen.getByText( "Service temporarily unavailable. Please try again in 3 hours." ) ).toBeVisible( );
  } );

  it( "says a few hours when the number is unknown", ( ) => {
    render( <ErrorScreen error="downtime" /> );
    expect( screen.getByText( "iNaturalist’s server is undergoing maintenance. Please try again in a few hours." ) ).toBeVisible( );
  } );
} );
