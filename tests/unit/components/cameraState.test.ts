import type { Prediction } from "vision-camera-plugin-inatvision";

import type { CameraState } from "../../../components/Camera/ARCamera/cameraState";
import { loading, transition } from "../../../components/Camera/ARCamera/cameraState";

const predictions: Prediction[] = [{
  name: "Sempervivum tectorum",
  rank_level: 10,
  score: 0.9,
  vision_score: 0.9,
  geo_score: 0.9,
  combined_score: 96.8,
  taxon_id: 51779,
  ancestor_ids: [47126, 51779],
}];
const scanning = { status: "scanning", predictions } as const;
const capturing = { status: "capturing", predictions } as const;
const captured = { status: "captured", predictions } as const;
const inGallery = { status: "inGallery", resume: scanning } as const;
const failed = { status: "failed", error: { type: "permissions" } } as const;
const everyState: CameraState[] = [loading, scanning, capturing, captured, inGallery, failed];

describe( "the AR camera", () => {
  it( "scans, takes a photo and keeps what it saw for the match", () => {
    expect( transition( loading, { type: "detect", predictions } ) ).toEqual( scanning );
    expect( transition( scanning, { type: "pressShutter" } ) ).toEqual( capturing );
    expect( transition( capturing, { type: "capture" } ) ).toEqual( captured );
  } );

  it.each( [loading, scanning] )( "goes on as it was after the gallery, from $status", ( state ) => {
    expect( transition( transition( state, { type: "openGallery" } ), { type: "closeGallery" } ) ).toEqual( state );
  } );

  it.each( everyState )( "stops with the reason when the user denies permission, from $status", ( state ) => {
    expect( transition( state, { type: "fail", error: { type: "permissions" } } ) )
      .toEqual( { status: "failed", error: { type: "permissions" } } );
  } );

  it.each( everyState )( "stops with the reason when the camera fails, from $status", ( state ) => {
    expect( transition( state, { type: "fail", error: { type: "camera", reason: "Session died" } } ) )
      .toEqual( { status: "failed", error: { type: "camera", reason: "Session died" } } );
  } );

  it( "forgets what it saw when the filter changes", () => {
    expect( transition( loading, { type: "changeFilter" } ) ).toEqual( loading );
    expect( transition( scanning, { type: "changeFilter" } ) ).toEqual( { status: "scanning", predictions: [] } );
  } );

  it.each( everyState )( "waits for the camera again after a restart, from $status", ( state ) => {
    expect( transition( state, { type: "restart" } ) ).toEqual( loading );
  } );
} );

describe( "an impossible move", () => {
  // each fails the type-check, so these only have to compile
  const moves = [
    // @ts-expect-error -- nobody pressed the shutter
    () => transition( scanning, { type: "capture" } ),
    // @ts-expect-error -- the camera has not started yet
    () => transition( loading, { type: "pressShutter" } ),
    // @ts-expect-error -- a photo is being taken already
    () => transition( capturing, { type: "pressShutter" } ),
    // @ts-expect-error -- the photo is matched to what the camera saw before it
    () => transition( captured, { type: "detect", predictions } ),
    // @ts-expect-error -- the camera stays paused while the photo is matched
    () => transition( captured, { type: "changeFilter" } ),
    // @ts-expect-error -- the camera is paused
    () => transition( inGallery, { type: "pressShutter" } ),
    // @ts-expect-error -- the error stays until a restart
    () => transition( failed, { type: "detect", predictions } ),
  ];

  it( "does not compile", () => {
    expect( moves ).toHaveLength( 7 );
  } );
} );
