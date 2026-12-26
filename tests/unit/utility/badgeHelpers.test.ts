import { addPlaceholderBadges, createBadgeSetList } from "../../../utility/badgeHelpers";

describe( "createBadgeSetList", () => {
  it.each( [
    [0, []],
    [5, [0]],
    [6, [0, 5]],
    [12, [0, 5, 10]],
  ] )( "starts a set at every fifth of %s badges", ( count, starts ) => {
    expect( createBadgeSetList( Array.from( { length: count } ) ) ).toEqual( starts );
  } );
} );

describe( "addPlaceholderBadges", () => {
  // one challenge a month; the last one is in the given month
  const badgesUntil = ( year: number, month: number, count: number ) => Array.from( { length: count }, ( _, i ) => ( {
    name: `challenge ${i}`,
    index: i,
    availableDate: new Date( year, month - count + i, 1 ),
  } ) );
  const added = ( badges: ReturnType<typeof badgesUntil> ) => {
    const all = addPlaceholderBadges( badges );
    expect( all.slice( 0, badges.length ) ).toEqual( badges );
    return all.slice( badges.length );
  };

  it.each( [0, 3, 5, 8, 10] )( "adds none to %s badges, whose last row is full", ( count ) => {
    expect( added( badgesUntil( 2023, 11, count ) ) ).toEqual( [] );
  } );

  it.each( [2, 4, 7] )( "adds the next month to %s badges, whose last row lacks one", ( count ) => {
    expect( added( badgesUntil( 2023, 11, count ) ) )
      .toEqual( [{ name: "", index: count, availableDate: new Date( 2023, 11, 1 ) }] );
  } );

  it( "adds the next two months to a badge alone in a row of three", () => {
    expect( added( badgesUntil( 2023, 11, 6 ) ) ).toEqual( [
      { name: "", index: 6, availableDate: new Date( 2023, 11, 1 ) },
      { name: "", index: 7, availableDate: new Date( 2024, 0, 1 ) },
    ] );
  } );

  it( "skips July 2021, which had no challenge", () => {
    expect( added( badgesUntil( 2021, 6, 2 ) ) )
      .toEqual( [{ name: "", index: 3, availableDate: new Date( 2021, 7, 1 ) }] );
  } );
} );
