import Realm from "realm";

import realmConfig from "../../localCollection/models";
import BadgeRealm from "../../localCollection/models/BadgeRealm";
import ChallengeRealm from "../../localCollection/models/ChallengeRealm";
import CommonNamesRealm from "../../localCollection/models/CommonNamesRealm";
import NotificationRealm from "../../localCollection/models/NotificationRealm";
import ObservationRealm from "../../localCollection/models/ObservationRealm";
import PhotoRealm from "../../localCollection/models/PhotoRealm";
import TaxonRealm from "../../localCollection/models/TaxonRealm";
import type { BadgePOJO, ChallengePOJO, NotificationPOJO, ObservationPOJO, TaxonPOJO } from "../../localCollection/types";

interface Contents {
  observations?: ObservationPOJO[];
  challenges?: ChallengePOJO[];
  badges?: BadgePOJO[];
  notifications?: NotificationPOJO[];
}

const createTaxon = ( realm: Realm, { defaultPhoto, ...taxon }: TaxonPOJO ) => {
  if ( taxon.preferredCommonName ) {
    // screens look a taxon's common name up here and overwrite the one on the taxon
    realm.create( CommonNamesRealm, { taxon_id: taxon.id, locale: "en", name: taxon.preferredCommonName } );
  }
  return realm.create( TaxonRealm, { ...taxon, defaultPhoto: defaultPhoto && realm.create( PhotoRealm, defaultPhoto ) } );
};

// Puts what the factories build into the in-memory local collection
const seedLocalCollection = async (
  { observations = [], challenges = [], badges = [], notifications = [] }: Contents
) => {
  const realm = await Realm.open( realmConfig );
  realm.write( () => {
    observations.forEach( ( { taxon, ...observation } ) => {
      realm.create( ObservationRealm, { ...observation, taxon: taxon && createTaxon( realm, taxon ) } );
    } );
    challenges.forEach( ( challenge ) => realm.create( ChallengeRealm, challenge ) );
    badges.forEach( ( badge ) => realm.create( BadgeRealm, badge ) );
    notifications.forEach( ( notification ) => realm.create( NotificationRealm, notification ) );
  } );
};

// The caller holds the realm open for as long as the data has to last
const openEmptyLocalCollection = async () => {
  const realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
  return realm;
};

// The next write fails, as it does when the phone's storage is full
const failNextWrite = ( ) => {
  jest.spyOn( Realm.prototype, "write" ).mockImplementationOnce( ( ) => { throw new Error( "No space left on device" ); } );
};

export { failNextWrite, openEmptyLocalCollection, seedLocalCollection };
