// Answers the e2e build in place of iNaturalist, with the answers in tests/fixtures/api
import type { Server } from "http";
import { createServer } from "http";
import * as byHand from "tests/fixtures/api/byHand";
import histogram from "tests/fixtures/api/histogram.json";
import observations from "tests/fixtures/api/observations.json";
import similarSpecies from "tests/fixtures/api/similarSpecies.json";
import speciesCounts from "tests/fixtures/api/speciesCounts.json";
import speciesNearby from "tests/fixtures/api/speciesNearby.json";
import taxaAutocomplete from "tests/fixtures/api/taxaAutocomplete.json";
import taxon from "tests/fixtures/api/taxon.json";

import EnvConfig from "../utility/envConfig.e2e-mock";

interface Answer { request: string; status: number; body?: unknown }
interface Received { route: string; authorization?: string; body: string }

const ID = /\/(\d+)$/;

// "GET https://api.inaturalist.org/v1/taxa/48484?locale=en" → "GET /v1/taxa/:id"
const route = ( request: string ) => {
  const [method, url] = request.split( " " );
  return `${method} ${new URL( url, EnvConfig.apiHost ).pathname.replace( ID, "/:id" )}`;
};

const answers = new Map<string, Answer>( [
  histogram, observations, similarSpecies, speciesCounts, speciesNearby, taxaAutocomplete, taxon,
  byHand.apiToken, byHand.createdObservation, byHand.createdObservationPhoto, byHand.log, byHand.oauthToken, byHand.userMe,
].map( answer => [route( answer.request ), answer] ) );

const answerTo = ( request: string ) => {
  const { status, body } = answers.get( route( request ) ) ?? { status: 404 };
  // the app waits for the species it asked for
  const [, id] = ID.exec( request.split( "?" )[0] ) ?? [];
  const recorded = JSON.stringify( body ?? "" );
  const json = id ? recorded.replaceAll( `"id":${taxon.body.results[0].id},`, `"id":${id},` ) : recorded;
  // photos would come from the internet; without one the app shows its placeholder
  return { status, json: json.replace( /https:[^"]*\.(jpe?g|png)/g, `${EnvConfig.apiHost}/no-photo` ) };
};

let server: Server | undefined;
let received: Received[] = [];

const startServer = ( ) => new Promise<void>( ( resolve, reject ) => {
  received = [];
  server = createServer( ( request, response ) => {
    const asked = `${request.method} ${request.url}`;
    let body = "";
    // keeps the bytes of a photo
    request.setEncoding( "latin1" );
    request.on( "data", ( chunk: string ) => { body += chunk; } );
    request.on( "end", ( ) => {
      received.push( { route: route( asked ), authorization: request.headers.authorization, body } );
      const { status, json } = answerTo( asked );
      response.writeHead( status, { "Content-Type": "application/json" } );
      response.end( json );
    } );
  } );
  server.once( "error", reject );
  server.listen( Number( new URL( EnvConfig.apiHost ).port ), resolve );
} );

const stopServer = ( ) => new Promise<void>( ( resolve ) => {
  server?.close( ( ) => resolve( ) );
  // the app keeps its connections open
  server?.closeAllConnections( );
} );

// what the app sent, by route: sentTo( "POST /observations" )
const sentTo = ( to: string ) => received.filter( request => request.route === to );

export { sentTo, startServer, stopServer };
