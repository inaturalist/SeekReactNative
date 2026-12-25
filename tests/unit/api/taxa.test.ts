import { fetchSpeciesNearby } from "../../../api/taxa";

const params = { lat: 42.42, lng: -71.1, taxon_id: 3 };

const serverAnswers = ( body: string ) => jest.spyOn( global, "fetch" ).mockResolvedValue( {
  json: () => Promise.resolve().then( () => JSON.parse( body ) as unknown ),
} as Response );

describe( "fetchSpeciesNearby", () => {
  it( "resolves with the species near a place", async () => {
    const fetch = serverAnswers( "{\"results\":[{\"count\":12,\"taxon\":{\"id\":5305,\"name\":\"Cathartes aura\"}}]}" );

    expect( await fetchSpeciesNearby( params ) )
      .toEqual( { status: "loaded", data: [{ id: 5305, name: "Cathartes aura" }] } );

    const url = String( fetch.mock.calls[0][0] );
    expect( url ).toContain( "/taxa/nearby?" );
    expect( url ).toContain( "lat=42.42&lng=-71.1&taxon_id=3" );
  } );

  it( "leaves out a species with an invalid id", async () => {
    serverAnswers( "{\"results\":[{\"taxon\":{\"id\":0,\"name\":\"Nothing\"}},{\"taxon\":{\"id\":5305,\"name\":\"Cathartes aura\"}}]}" );

    expect( await fetchSpeciesNearby( params ) )
      .toEqual( { status: "loaded", data: [{ id: 5305, name: "Cathartes aura" }] } );
  } );

  it( "says the server is down when it answers with a web page", async () => {
    serverAnswers( "<html><body>Down for maintenance</body></html>" );

    expect( await fetchSpeciesNearby( params ) ).toEqual( { status: "failed", error: { type: "downtime" } } );
  } );

  it( "says the device is offline when the request cannot be sent", async () => {
    // what React Native's fetch rejects with
    jest.spyOn( global, "fetch" ).mockRejectedValue( new TypeError( "Network request failed" ) );

    expect( await fetchSpeciesNearby( params ) ).toEqual( { status: "failed", error: { type: "offline" } } );
  } );

  it( "fails when the answer has no species list", async () => {
    serverAnswers( "{\"error\":\"Error\",\"status\":500}" );

    expect( await fetchSpeciesNearby( params ) ).toEqual( { status: "failed", error: { type: "unknown" } } );
  } );
} );
