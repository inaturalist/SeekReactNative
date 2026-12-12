const createBadgeSetList = ( badges: readonly unknown[] ): number[] => {
  const numOfSets = Math.ceil( badges.length / 5 );

  const sets: number[] = [];

  for ( let i = 0; i < numOfSets; i += 1 ) {
    sets.push( i * 5 );
  }

  return sets;
};

export {
  createBadgeSetList,
};
