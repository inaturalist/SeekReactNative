import { log } from "../react-native-logs.config";
import type { SettledResult, TaxonIdError } from "../types/asyncResult";
import { loadedOr } from "./asyncResult";

const logger = log.extend( "taxonId" );

declare const brand: unique symbol;
// An iNaturalist taxon id. Only parseTaxonId makes them, so never cast to this type.
export type TaxonId = number & { readonly [brand]: "taxonId" };

const isTaxonId = ( value: unknown ): value is TaxonId => Number.isSafeInteger( value ) && ( value as number ) > 0;

// source says in the app log where an invalid id came from
const parseTaxonId = ( value: unknown, source: string ): SettledResult<TaxonId | null, TaxonIdError> => {
  if ( value === null || value === undefined ) { return { status: "loaded", data: null }; }
  if ( isTaxonId( value ) ) { return { status: "loaded", data: value }; }

  logger.error( `invalid taxon id from ${source}: ${String( value )}` );
  return { status: "failed", error: { type: "taxonId" } };
};

// leaves out those with an invalid id
const parseTaxonIds = <Taxon extends { id: unknown }>( taxa: Taxon[], source: string ) => taxa.flatMap( ( taxon ) => {
  const id = loadedOr( parseTaxonId( taxon.id, source ), null );
  return id === null ? [] : [{ ...taxon, id }];
} );

export { parseTaxonId, parseTaxonIds };
