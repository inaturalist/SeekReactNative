// Ends a switch over a union: a missing case fails the type-check, and a bad value at runtime throws.
const assertNever = ( value: never ): never => {
  throw new Error( `Unhandled case: ${JSON.stringify( value )}` );
};

export default assertNever;
