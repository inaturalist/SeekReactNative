import { renderHook } from "@testing-library/react-native";

import { useRegion } from "../../../utility/customHooks/useRegion";

// stable references, as the hook's effects re-run when its inputs change identity
const userCoords = { latitude: 1, longitude: 2 };
const seenTaxa = { latitude: 3, longitude: 0 };
const coordsOnEquator = { latitude: 0, longitude: 2 };
const coordsWithoutLongitude = { latitude: 1 };
const seenTaxaWithoutLocation = { latitude: null, longitude: null };

describe( "useRegion", ( ) => {
  it( "should be empty without coordinates", ( ) => {
    const { result } = renderHook( ( ) => useRegion( null, null ) );
    expect( result.current ).toEqual( {} );
  } );

  it( "should use the seen observation over the user location", ( ) => {
    const { result } = renderHook( ( ) => useRegion( userCoords, seenTaxa ) );
    expect( result.current ).toMatchObject( { latitude: 3, longitude: 0 } );
  } );

  it( "should stay empty when longitude is missing", ( ) => {
    const { result } = renderHook( ( ) => useRegion( coordsWithoutLongitude, null ) );
    expect( result.current ).toEqual( {} );
  } );

  it( "should stay empty when the seen observation has no location", ( ) => {
    const { result } = renderHook( ( ) => useRegion( null, seenTaxaWithoutLocation ) );
    expect( result.current ).toEqual( {} );
  } );

  it( "should accept a latitude of 0", ( ) => {
    const { result } = renderHook( ( ) => useRegion( coordsOnEquator, null ) );
    expect( result.current ).toMatchObject( { latitude: 0, longitude: 2 } );
  } );
} );
