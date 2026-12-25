import { by, device, element } from "detox";

import { openMenuItem, seen, skipIntroduction, startAsNewUser, tap } from "./journey";

describe( "the in-app language", ( ) => {
  startAsNewUser( );

  it( "changes in the settings and stays after a relaunch", async ( ) => {
    await skipIntroduction( );
    await openMenuItem( "settings" );
    await tap( by.id( "picker" ) );
    await element( by.type( "UIPickerView" ) ).setColumnToValue( 0, "ESPAÑOL" );
    await tap( by.id( "done_button" ) );
    await tap( by.text( "Confirm" ) );

    // the menu button is on screen already, so it keeps its English label
    await openMenuItem( "observations" );
    await seen( by.text( "MIS OBSERVACIONES" ) );

    await device.launchApp( { newInstance: true } );
    await seen( by.text( "ESPECIES PRÓXIMAS" ) );
  } );
} );
