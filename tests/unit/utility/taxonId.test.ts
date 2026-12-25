import { log } from "../../../react-native-logs.config";
import { parseTaxonId } from "../../../utility/taxonId";

describe( "parseTaxonId", () => {
  it.each( [[1], [47126], [1_700_000]] )( "accepts %p", ( id ) => {
    expect( parseTaxonId( id, "a test" ) ).toEqual( { status: "loaded", data: id } );
  } );

  it.each( [[null], [undefined]] )( "takes %p for no taxon", ( value ) => {
    expect( parseTaxonId( value, "a test" ) ).toEqual( { status: "loaded", data: null } );
  } );

  it.each( [[0], [-1], [1.5], [NaN], [Infinity], ["47126"], [""], [{}], [true]] )(
    "rejects %p, and writes it to the app log", ( value ) => {
      const error = jest.spyOn( log.extend( "taxonId" ), "error" );

      expect( parseTaxonId( value, "a test" ) ).toEqual( { status: "failed", error: { type: "taxonId" } } );

      expect( error ).toHaveBeenCalledWith( expect.stringContaining( "invalid taxon id from a test" ) );
    }
  );
} );
