import type { UploadObservationPOJO, UploadPhotoPOJO } from "../../../localCollection/types";
import type { UploadState } from "../../../utility/uploadState";
import { queued, transition } from "../../../utility/uploadState";
import { makeCoordinates, makeTaxonId } from "../../factories";

const photo: UploadPhotoPOJO = {
  id: null,
  uri: "file:///photo.jpg",
  uploadSucceeded: false,
  uuid: "photo-uuid",
  notificationShown: false,
  uploadFailed: false,
};
const observation: UploadObservationPOJO = {
  uuid: "observation-uuid",
  observed_on_string: "2024-05-01",
  taxon_id: makeTaxonId( 47126 ),
  geoprivacy: "open",
  captive_flag: false,
  place_guess: null,
  ...makeCoordinates( 1, 2 ),
  positional_accuracy: null,
  description: null,
  photo,
  vision: true,
};
// iNaturalist knows this one already; only its photo is missing
const createdPhoto = { ...photo, id: 7 };
const createdObservation = { ...observation, photo: createdPhoto };

const authorizing = transition( queued, { type: "start", observation } );
const creating = { status: "creating", observation, token: "jwt" } as const;
const sendingPhoto = { status: "sendingPhoto", photo: createdPhoto, token: "jwt" } as const;
const offline = { type: "unknown", errorText: "Network request failed" } as const;

describe( "an upload", () => {
  it( "gets a token, creates the observation, sends its photo and is uploaded", () => {
    expect( authorizing ).toEqual( { status: "authorizing", observation } );
    expect( transition( authorizing, { type: "authorized", token: "jwt" } ) ).toEqual( creating );
    expect( transition( creating, { type: "created", photo: createdPhoto } ) ).toEqual( sendingPhoto );
    expect( transition( sendingPhoto, { type: "photoSent" } ) ).toEqual( { status: "uploaded" } );
  } );

  it.each( [authorizing, creating, sendingPhoto] )( "keeps the reason when it fails while $status", ( state ) => {
    expect( transition( state, { type: "fail", error: offline } ) ).toEqual( { status: "failed", error: offline } );
  } );

  it( "starts again after it failed", () => {
    const failed = transition( creating, { type: "fail", error: offline } );

    expect( transition( failed, { type: "start", observation } ) ).toEqual( { status: "authorizing", observation } );
  } );

  it( "does not create the observation twice: a retry after a failed photo sends only the photo", () => {
    const failed = transition( sendingPhoto, { type: "fail", error: offline } );
    const retried = transition( failed, { type: "start", observation: createdObservation } );

    expect( transition( retried, { type: "authorized", token: "jwt" } ) ).toEqual( sendingPhoto );
  } );
} );

describe( "an impossible move", () => {
  // each fails the type-check, so these only have to compile
  const uploaded: Extract<UploadState, { status: "uploaded" }> = { status: "uploaded" };
  const moves = [
    // @ts-expect-error -- the photo needs a created observation
    () => transition( authorizing, { type: "photoSent" } ),
    // @ts-expect-error -- the observation exists already
    () => transition( sendingPhoto, { type: "created", photo } ),
    // @ts-expect-error -- it is uploading already
    () => transition( creating, { type: "start", observation } ),
    // @ts-expect-error -- it is done
    () => transition( uploaded, { type: "start", observation } ),
    // @ts-expect-error -- it is done
    () => transition( uploaded, { type: "fail", error: offline } ),
  ];

  it( "does not compile", () => { expect( moves ).toHaveLength( 5 ); } );
} );
