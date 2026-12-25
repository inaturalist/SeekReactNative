import Realm from "realm";

import { getBadgesEarned, setBadgesEarned } from "../utility/deviceSettings";
import badgesDict from "../utility/dictionaries/badgesDict";
import { taxonIds } from "../utility/dictionaries/taxonomyDicts";
import { invariant } from "../utility/invariant";
import realmConfig from "./models";
import type { BadgePOJO } from "./models/BadgeRealm";
import BadgeRealm, { badgeToPOJO } from "./models/BadgeRealm";
import TaxonRealm from "./models/TaxonRealm";

interface Badge {
  count: number;
  earned: boolean;
  earnedDate: Date | null;
  iconicTaxonId: number;
}

interface NewBadgeResult {
  latestBadge: BadgePOJO | null;
  latestLevel: BadgePOJO | null;
}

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

const createNewBadge = ( realm: Realm, badge: Badge ): void => {
  realm.write( () => {
    badge.earned = true;
    badge.earnedDate = new Date();
  } );
};

const deleteBadge = ( realm: Realm, badge: Badge ): void => {
  realm.write( () => {
    badge.earned = false;
    badge.earnedDate = null;
  } );
};

const checkBadgeEarned = ( realm: Realm, badge: Badge, observationsSeen: number ): void => {
  if ( observationsSeen >= badge.count ) {
    createNewBadge( realm, badge );
  }
};

const recalculateBadges = async ( ): Promise<void> => {
  const realm = await Realm.open( realmConfig );

  try {
    const collectedTaxa = realm.objects( TaxonRealm );
    // it's better to loop through entire badge realm here;
    // looping through unearned badges only causes the loop not to complete when some badges are set to earned
    const badges = realm.objects( BadgeRealm );

    badges.forEach( ( badge: Badge ) => {
      // this fixes a bug where earned was being set to false for all badges in setupBadges code
      if ( badge.earnedDate !== null ) {
        realm.write( ( ) => {
          badge.earned = true;
        } );
      }
      if ( badge.earned === true ) { return; }

      if ( badge.iconicTaxonId !== 0 ) {
        // species badges
        const collectionLength = collectedTaxa.filtered( "iconicTaxonId == $0", badge.iconicTaxonId ).length;
        checkBadgeEarned( realm, badge, collectionLength );
      } else {
        // level badges
        checkBadgeEarned( realm, badge, collectedTaxa.length );
      }
    } );
    const wrong = badges.filtered( "earned == false AND earnedDate != null" ).length;
    invariant( wrong === 0, `${wrong} badges are not earned but have an earned date` );
  } catch ( e ) {
    console.log( "[DEBUG] Failed to open realm in recalculate badges, error: ", e );
  }
};

// unearns the badges the collection no longer reaches
const deleteBadges = (): Promise<void> => {
  return Realm.open( realmConfig )
    .then( ( realm: Realm ) => {
      const collectedTaxa = realm.objects( TaxonRealm );
      const earned = realm.objects( BadgeRealm ).filtered( "earned == true" );

      earned.forEach( ( badge: Badge ) => {
        if ( !badge || badge.count === 0 ) { // check for !badge so realm doesn't catch error
          return;
        }

        if ( badge.iconicTaxonId !== 0 ) {
          const collectionLength = collectedTaxa.filtered( "iconicTaxonId == $0", badge.iconicTaxonId ).length;

          if ( collectionLength < badge.count ) {
            deleteBadge( realm, badge );
          }
        } else if ( collectedTaxa.length < badge.count ) {
          deleteBadge( realm, badge );
        }
      } );
    } ).catch( ( err ) => {
      console.log( "[DEBUG] Failed to delete badges, error: ", err );
    } );
};

const setupBadges = ( ): void => {
  Realm.open( realmConfig ).then( ( realm: Realm ) => {
    realm.write( () => {
      const dict = Object.keys( badgesDict );
      dict.forEach( ( badgeType: string ) => {
        const badges = badgesDict[badgeType];

        try {
          realm.create( BadgeRealm, {
            name: badges.name,
            intlName: badges.intlName,
            iconicTaxonName: badges.iconicTaxonName || null,
            iconicTaxonId: badges.iconicTaxonId || 0,
            count: badges.count,
            earnedIconName: badges.earnedIconName,
            infoText: badges.infoText,
            index: badges.index,
            earned: badges.earned,
          }, true );
        } catch ( e ) {
          console.log( "error creating data", e );
        }
      } );
    } );
    void recalculateBadges( );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to setup badges, error: ", JSON.stringify( err ) );
  } );
};

// stores the species badges earned before an observation is added, so checkForNewBadges can tell what is new
const checkNumberOfBadgesEarned = (): void => {
  Realm.open( realmConfig )
    .then( ( realm: Realm ) => {
      const earned = realm.objects( BadgeRealm ).filtered( "earned == true AND iconicTaxonName != null" ).length;
      setBadgesEarned( earned.toString() );
      void recalculateBadges();
    } ).catch( ( e ) => {
      console.log( e, "error checking number of badges earned" );
    } );
};

const checkForNewBadges = async (): Promise<NewBadgeResult> => {
  const badgesEarnedBefore = await getBadgesEarned();

  try {
    const realm = await Realm.open( realmConfig );
    const earned = realm.objects( BadgeRealm ).filtered( "earned == true AND iconicTaxonName != null" );
    const speciesCount = realm.objects( TaxonRealm ).length;
    const newestLevels = realm.objects( BadgeRealm )
      .filtered( "earned == true AND iconicTaxonName == null" )
      .sorted( "count", true );

    const latestBadge = Number( badgesEarnedBefore ) < earned.length ? earned.sorted( "earnedDate", true )[0] : undefined;
    // throws with no level earned, which resolves to no new badges below as it always has
    const latestLevel = speciesCount === newestLevels[0].count && speciesCount !== 0 ? newestLevels[0] : undefined;

    return {
      latestBadge: latestBadge ? badgeToPOJO( latestBadge ) : null,
      latestLevel: latestLevel ? badgeToPOJO( latestLevel ) : null,
    };
  } catch {
    return { latestBadge: null, latestLevel: null };
  }
};

export type { EarnedBadges };
export {
  checkForNewBadges,
  checkNumberOfBadgesEarned,
  deleteBadges,
  earnedBadges,
  iconicTaxonBadges,
  recalculateBadges,
  setupBadges,
};
