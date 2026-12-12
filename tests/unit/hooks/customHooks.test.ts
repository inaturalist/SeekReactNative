import { act, renderHook } from "@testing-library/react-native";

import type inatjsMock from "../../../__mocks__/inaturalistjs";
import {
  useSpeciesCount,
  useUploadedObservationCount,
} from "../../../utility/customHooks";

const inatjs = jest.requireMock<{ default: typeof inatjsMock }>( "inaturalistjs" ).default;

const login = "some-token";
const username = "some-username";
const year = 2021;

describe( "useUploadedObservationCount", () => {
  beforeEach( () => {
    inatjs.observations.search.mockImplementation( ( params ) => Promise.resolve( {
      total_results: params?.year === 2021 ? 12 : 42,
      results: [],
    } ) );
  } );

  test( "should return number of uploaded observations correctly", async () => {
    const { result } = renderHook( () =>
      useUploadedObservationCount( { login, username } )
    );
    await act( () => result.current );

    expect( result.current ).toBe( 42 );
  } );

  test( "should return number of uploaded observations for one year correctly", async () => {
    const { result } = renderHook( () =>
      useUploadedObservationCount( { login, username, year } )
    );
    await act( () => result.current );

    expect( result.current ).toBe( 12 );
  } );
} );

describe( "useSpeciesCount", () => {
  test( "should return number of recorded species correctly", async () => {
    const { result } = renderHook( () => useSpeciesCount( ) );
    await act( () => result.current );

    expect( result.current ).toBe( 42 );
  } );
} );
