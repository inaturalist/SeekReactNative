// A switch that misses a case on purpose. tests/unit/utility/exhaustiveSwitch.test.ts
// lints this file without inline disables and expects the exhaustiveness error.
// The eslint-disable below keeps `npm run check` green; that test ignores it.
import assertNever from "../../../../utility/assertNever";

type Shape = "circle" | "square";

const sides = ( shape: Shape ): number => {
  // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check -- fixture
  switch ( shape ) {
    case "circle":
      return 0;
    default:
      // @ts-expect-error "square" is not handled, so the type-check fails without this comment
      return assertNever( shape );
  }
};

export default sides;
