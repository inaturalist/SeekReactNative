import { addMonths, isEqual } from "date-fns";

const createBadgeSetList = ( badges: readonly unknown[] ): number[] => {
  const numOfSets = Math.ceil( badges.length / 5 );

  const sets: number[] = [];

  for ( let i = 0; i < numOfSets; i += 1 ) {
    sets.push( i * 5 );
  }

  return sets;
};

// a month whose challenge is not released yet, shown as an empty badge
interface PlaceholderBadge {
  name: string;
  availableDate: Date;
  index: number;
}

interface DatedBadge {
  availableDate: Date | null;
  index: number;
}

const createPlaceholder = ( latest: DatedBadge, numOfMonths: number ): PlaceholderBadge => ( {
  name: "",
  // every stored challenge has an availableDate; the schema just allows null
  availableDate: addMonths( latest.availableDate ?? new Date( ), numOfMonths ),
  index: latest.index + numOfMonths,
} );

// Fills the last row of badges, which are in rows of three and two, with the months to come
const addPlaceholderBadges = <Badge extends DatedBadge>( badges: Badge[] ): ( Badge | PlaceholderBadge )[] => {
  const remainderOfBadges = badges.length % 5;
  if ( remainderOfBadges === 0 || remainderOfBadges === 3 ) { return badges; }

  const latest = badges[badges.length - 1];
  // next challenge after June 2021 will be released Aug 2021
  const isJune2021 = latest.availableDate && isEqual( new Date( 2021, 5, 1 ), latest.availableDate );
  const next = createPlaceholder( latest, isJune2021 ? 2 : 1 );

  return remainderOfBadges === 1
    ? [...badges, next, createPlaceholder( next, 1 )]
    : [...badges, next];
};

export type { PlaceholderBadge };
export {
  addPlaceholderBadges,
  createBadgeSetList,
};
