// The iNaturalist API answers with HTTP 429 when a client sends too many
// requests in a short time, e.g. when quickly tapping through several species
// detail screens, which each fire several API requests.
const RATE_LIMITED_STATUS = 429;
const MAX_RETRIES = 4;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 10000;

interface ErrorWithResponse {
  response?: {
    status?: number;
    headers?: { get?: ( name: string ) => string | null };
  };
}

const isRateLimited = ( error: unknown ): boolean => (
  ( error as ErrorWithResponse )?.response?.status === RATE_LIMITED_STATUS
);

const retryDelay = ( error: unknown, attempt: number ): number => {
  const retryAfter = Number( ( error as ErrorWithResponse )?.response?.headers?.get?.( "Retry-After" ) );
  const delay = retryAfter > 0
    ? retryAfter * 1000
    : BASE_DELAY_MS * 2 ** attempt;
  return Math.min( delay, MAX_DELAY_MS );
};

const wait = ( ms: number ): Promise<void> => new Promise( ( resolve ) => {
  setTimeout( resolve, ms );
} );

// Runs an API request and retries it with exponential backoff (or the
// server's Retry-After) when the API responds with 429 Too Many Requests.
// Any other error is rethrown right away.
// T defaults to any because inaturalistjs is untyped; without the default
// TypeScript would infer unknown for its responses.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const withRateLimitRetry = async <T = any>(
  request: () => Promise<T>,
  maxRetries: number = MAX_RETRIES,
): Promise<T> => {
  for ( let attempt = 0; ; attempt += 1 ) {
    try {
      return await request( );
    } catch ( error ) {
      if ( !isRateLimited( error ) || attempt >= maxRetries ) {
        throw error;
      }
      await wait( retryDelay( error, attempt ) );
    }
  }
};

export {
  isRateLimited,
  withRateLimitRetry,
};
