import { writeFileSync } from "fs";
import { join } from "path";
import { runInThisContext } from "vm";

// Jest gives tests React Native's fetch, which cannot reach the network from Node.
const realFetch = runInThisContext( "fetch" ) as typeof global.fetch;

// Seek reads no other fields (api/types.d.ts). Dropping the rest also drops the users.
const FIELDS = [
  "total_results", "page", "per_page", "results", "count", "month_of_year",
  "id", "uuid", "taxon", "name", "preferred_common_name", "rank", "rank_level", "is_active", "observations_count",
  "ancestor_ids", "ancestors", "current_synonymous_taxon_ids", "iconic_taxon_id", "iconic_taxon_name",
  "conservation_status", "status_name", "endemic", "introduced", "native", "threatened",
  "wikipedia_summary", "wikipedia_url",
  "default_photo", "taxon_photos", "photo",
  "attribution", "license_code", "medium_url", "original_dimensions", "height", "width", "url",
];

const isRead = ( field: string ) => FIELDS.includes( field ) || /^\d+$/.test( field );

// For JSON.parse: keeps two of each list, and nothing that leads to the user who made an observation or a photo
const withoutUsers = ( _key: string, value: unknown ): unknown => {
  if ( typeof value === "string" ) { return value.replace( /\/photos\/\d+\//, "/photos/1/" ).replace( /(flickr\.com)\/\S+/, "$1/1.jpg" ); }
  if ( Array.isArray( value ) ) { return typeof value[0] === "object" ? value.slice( 0, 2 ) : value; }
  if ( typeof value !== "object" || value === null ) { return value; }
  return {
    ...Object.fromEntries( Object.entries( value ).filter( ( [field] ) => isRead( field ) ) ),
    ...( "uuid" in value && { id: 1, uuid: "00000000-0000-0000-0000-000000000001" } ),
    ...( "attribution" in value && { id: 1, attribution: "(c) someone, some rights reserved (CC BY-NC)" } ),
  };
};

// Sends the request to the live server, and saves the answer as tests/fixtures/api/<name>.json
const record = async ( name: string, request: string, url: string, init?: RequestInit ): Promise<Response> => {
  const response = await realFetch( url, init );
  if ( response.status !== 200 ) { throw new Error( `${request} answered ${response.status}` ); }
  const body = JSON.parse( await response.text( ), withoutUsers ) as unknown;
  writeFileSync(
    join( __dirname, `../fixtures/api/${name}.json` ),
    `${JSON.stringify( { request, status: response.status, body }, null, 2 )}\n`
  );
  return new Response( JSON.stringify( body ) );
};

export { record };
