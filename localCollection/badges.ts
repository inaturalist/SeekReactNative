import Realm from "realm";

import realmConfig from "../models";
import type { BadgePOJO } from "../models/BadgeRealm";
import BadgeRealm, { badgeToPOJO } from "../models/BadgeRealm";
import TaxonRealm from "../models/TaxonRealm";
import { taxonIds } from "../utility/dictionaries/taxonomyDicts";

interface EarnedBadges {
  // per iconic taxon with badges, the highest earned badge, else its highest unearned one
  speciesBadges: BadgePOJO[];
  // the highest level earned
  level: BadgePOJO | null;
  // species needed for the next level, 0 at the top level
  nextLevelCount: number;
  // species badges earned
  badgesEarned: number;
}

const earnedBadges = async ( ): Promise<EarnedBadges> => {
  const realm = await Realm.open( realmConfig );
  const badges = realm.objects( BadgeRealm );

  const speciesBadges = Object.values( taxonIds ).flatMap( ( id ) => {
    if ( id === null ) { return []; }
    const highestEarned = badges
      .filtered( "iconicTaxonName != null AND iconicTaxonId == $0", id )
      .sorted( [["earned", true], ["index", true]] )[0];
    return highestEarned ? [badgeToPOJO( highestEarned )] : [];
  } );
  const level = badges.filtered( "iconicTaxonName == null AND earned == true" ).sorted( "count", true )[0];
  const nextLevel = badges.filtered( "iconicTaxonName == null AND earned == false" ).sorted( "index" )[0];

  return {
    speciesBadges,
    level: level ? badgeToPOJO( level ) : null,
    nextLevelCount: nextLevel ? nextLevel.count : 0,
    badgesEarned: badges.filtered( "iconicTaxonName != null AND earned == true" ).length,
  };
};

// the badges for one iconic taxon, in order, and how many of its species are in the collection
const iconicTaxonBadges = async ( iconicTaxonId: number ): Promise<{ badges: BadgePOJO[]; speciesCount: number }> => {
  const realm = await Realm.open( realmConfig );
  return {
    badges: realm.objects( BadgeRealm ).filtered( "iconicTaxonId == $0", iconicTaxonId ).sorted( "index" ).map( badgeToPOJO ),
    speciesCount: realm.objects( TaxonRealm ).filtered( "iconicTaxonId == $0", iconicTaxonId ).length,
  };
};

export type { EarnedBadges };
export {
  earnedBadges,
  iconicTaxonBadges,
};
