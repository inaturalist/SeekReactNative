import { isRateLimited, withRateLimitRetry } from "../../../utility/apiRetry";

const apiError = ( status: number, headers: Record<string, string> = {} ) => Object.assign(
  new Error( "API error" ),
  { response: { status, headers: { get: ( name: string ) => headers[name] ?? null } } },
);

describe( "isRateLimited", () => {
  it( "is true for a 429 response", () => {
    expect( isRateLimited( apiError( 429 ) ) ).toBe( true );
  } );

  it( "is false for other errors", () => {
    expect( isRateLimited( apiError( 500 ) ) ).toBe( false );
    expect( isRateLimited( new Error( "Network request failed" ) ) ).toBe( false );
    expect( isRateLimited( undefined ) ).toBe( false );
  } );
} );

describe( "withRateLimitRetry", () => {
  beforeEach( () => {
    jest.useFakeTimers();
  } );

  afterEach( () => {
    jest.useRealTimers();
  } );

  it( "returns the result without retrying when the request succeeds", async () => {
    const request = jest.fn<Promise<string>, []>().mockResolvedValue( "ok" );

    await expect( withRateLimitRetry( request ) ).resolves.toBe( "ok" );
    expect( request ).toHaveBeenCalledTimes( 1 );
  } );

  it( "retries with backoff after a 429 and resolves once the request succeeds", async () => {
    const request = jest.fn<Promise<string>, []>()
      .mockRejectedValueOnce( apiError( 429 ) )
      .mockRejectedValueOnce( apiError( 429 ) )
      .mockResolvedValue( "ok" );

    const result = withRateLimitRetry( request );

    await jest.advanceTimersByTimeAsync( 999 );
    expect( request ).toHaveBeenCalledTimes( 1 );
    await jest.advanceTimersByTimeAsync( 1 );
    expect( request ).toHaveBeenCalledTimes( 2 );
    await jest.advanceTimersByTimeAsync( 2000 );
    expect( request ).toHaveBeenCalledTimes( 3 );
    await expect( result ).resolves.toBe( "ok" );
  } );

  it( "waits for the Retry-After header when the API sends one", async () => {
    const request = jest.fn<Promise<string>, []>()
      .mockRejectedValueOnce( apiError( 429, { "Retry-After": "3" } ) )
      .mockResolvedValue( "ok" );

    const result = withRateLimitRetry( request );

    await jest.advanceTimersByTimeAsync( 2999 );
    expect( request ).toHaveBeenCalledTimes( 1 );
    await jest.advanceTimersByTimeAsync( 1 );
    await expect( result ).resolves.toBe( "ok" );
    expect( request ).toHaveBeenCalledTimes( 2 );
  } );

  it( "gives up and rethrows after the maximum number of retries", async () => {
    const error = apiError( 429 );
    const request = jest.fn<Promise<string>, []>().mockRejectedValue( error );

    // catch right away so the rejection is handled while timers advance
    const result = withRateLimitRetry( request, 2 ).catch( ( e: unknown ) => e );
    await jest.advanceTimersByTimeAsync( 1000 + 2000 );
    expect( await result ).toBe( error );
    expect( request ).toHaveBeenCalledTimes( 3 );
  } );

  it( "rethrows other errors right away", async () => {
    const error = apiError( 500 );
    const request = jest.fn<Promise<string>, []>().mockRejectedValue( error );

    await expect( withRateLimitRetry( request ) ).rejects.toBe( error );
    expect( request ).toHaveBeenCalledTimes( 1 );
  } );
} );
