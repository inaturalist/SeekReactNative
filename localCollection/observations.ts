import Realm from "realm";
import * as createUUID from "uuid";

import type { ObservationImage } from "../types/domain";
import type { MaybeCoordinates } from "../utility/coordinates";
import { yearRange } from "../utility/dateHelpers";
import { dirPictures } from "../utility/dirStorage";
import { invariant } from "../utility/invariant";
import type { ObservationDate } from "../utility/observationDate";
import { createBackupUri, deleteFile } from "../utility/photoHelpers";
import type { TaxonId } from "../utility/taxonId";
import { checkNumberOfBadgesEarned, deleteBadges } from "./badges";
import { checkNumberOfChallengesCompleted, recalculateChallenges } from "./challenges";
import realmConfig from "./models";
import type { ObservationPOJO } from "./models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "./models/ObservationRealm";
import PhotoRealm from "./models/PhotoRealm";
import TaxonRealm from "./models/TaxonRealm";
import { createNotification } from "./notifications";

// newest first; search matches the scientific or common name, ignoring case
const observations = async ( search: string = "" ): Promise<ObservationPOJO[]> => {
  const realm = await Realm.open( realmConfig );
  let results = realm.objects( ObservationRealm );
  if ( search ) {
    results = results.filtered( "taxon.name CONTAINS[c] $0 OR taxon.preferredCommonName CONTAINS[c] $0", search );
  }
  return results.sorted( "date", true ).map( observationToPOJO );
};

type DatedObservation = ObservationPOJO & { date: ObservationDate };

const isDated = ( observation: ObservationPOJO ): observation is DatedObservation => (
  invariant( observation.date !== null, `observation ${observation.uuidString} found by its date has one` )
);

// in collection order
const observationsInYear = async ( year: number ): Promise<DatedObservation[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( ObservationRealm )
    .filtered( "date >= $0 && date < $1", ...yearRange( year ) )
    .map( observationToPOJO )
    .filter( isDated );
};

const saveCommonNames = async ( names: [taxonId: TaxonId, name: string | null][] ): Promise<void> => {
  const realm = await Realm.open( realmConfig );
  realm.write( ( ) => {
    names.forEach( ( [taxonId, name] ) => {
      const taxon = realm.objectForPrimaryKey( TaxonRealm, taxonId );
      if ( taxon ) {
        taxon.preferredCommonName = name;
      }
    } );
  } );
};

// resolves once the observation, its taxon and photo, and the badges and challenges it counted toward are updated
const deleteObservation = async ( taxonId: TaxonId ): Promise<void> => {
  try {
    const realm = await Realm.open( realmConfig );
    const deleted = realm.write( ( ) => {
      const obsToDelete = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxonId );
      const taxonToDelete = obsToDelete[0]?.taxon;
      const photoObjToDelete = taxonToDelete?.defaultPhoto;
      if ( !taxonToDelete ) {
        return null;
      }

      const backupUri = photoObjToDelete?.backupUri ?? null;
      if ( photoObjToDelete ) { realm.delete( photoObjToDelete ); }
      realm.delete( obsToDelete );
      realm.delete( taxonToDelete );
      return { backupUri };
    } );
    const left = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxonId ).length;
    invariant( left === 0, `taxon ${taxonId} has no observation left` );
    if ( !deleted ) {
      return;
    }
    const { backupUri } = deleted;
    await Promise.all( [
      // null for simulators, pre-backup observations and those without a photo; the split works for both iOS and Android
      backupUri !== null && deleteFile( `${dirPictures}/${backupUri.split( "Pictures/" )[1]}` ),
      deleteBadges( ),
      recalculateChallenges( ),
    ] );
  } catch ( e ) {
    console.log( e, "error removing from collection" );
  }
};

// the observation of a taxon, or null when the taxon is not in the collection
const observationOfTaxon = async ( taxonId: TaxonId ): Promise<ObservationPOJO | null> => {
  const realm = await Realm.open( realmConfig );
  const seen = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxonId )[0];
  return seen ? observationToPOJO( seen ) : null;
};

// the number of species in the collection
const speciesCount = async ( ): Promise<number> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( TaxonRealm ).length;
};

const checkForPowerUsers = ( length: number, newLength: number ) => {
  if ( length < newLength ) {
    if ( newLength === 50 || newLength === 100 || newLength === 150 ) {
      createNotification( "badgeEarned" );
    }
  }
};

// resolves after the write, also when it failed; badges and challenges are updated later
const addToCollection = async ( observation: {
  taxon: {
    id: TaxonId;
    name: string;
    iconic_taxon_id: number;
    ancestor_ids: number[];
  };
}, image: ObservationImage ) => {
  const {
    latitude,
    longitude,
    uri,
    date,
  } = image;
  const { taxon } = observation;
  const backupUri = await createBackupUri( uri ); // needs to happen before calculating badges

  checkNumberOfBadgesEarned();
  checkNumberOfChallengesCompleted();

  await Realm.open( realmConfig ).then( ( realm ) => {
    const { length } = realm.objects( TaxonRealm );
    invariant( !realm.objectForPrimaryKey( TaxonRealm, taxon.id ), `taxon ${taxon.id} is new to the collection` );

    realm.write( ( ) => {
      let defaultPhoto;
      if ( uri ) {
        defaultPhoto = realm.create( PhotoRealm, {
          // mediumUrl should probably be renamed 'originalPhoto'
          // so as not to confuse it with medium_url from the API call
          mediumUrl: uri,
          backupUri,
        } );
      }
      const newTaxon = realm.create( TaxonRealm, {
        id: taxon.id,
        name: taxon.name,
        iconicTaxonId: taxon.iconic_taxon_id,
        ancestorIds: taxon.ancestor_ids,
        defaultPhoto,
      } );
      realm.create( ObservationRealm, {
        uuidString: createUUID.v4(),
        date: date ?? new Date(),
        taxon: newTaxon,
        latitude,
        longitude,
      } );
    } );
    const newLength = realm.objects( TaxonRealm ).length;
    checkForPowerUsers( length, newLength );
  } ).catch( ( e ) => {
    console.log( e, "error adding to collection" );
  } );
};

// sets a new photo and location for the taxon's observation; resolves after the write, also when it failed
const replacePhoto = async ( id: TaxonId, image: MaybeCoordinates & {
  uri: string;
  date: ObservationDate | null;
} ): Promise<void> => {
  const {
    latitude,
    longitude,
    uri,
    date,
  } = image;
  const backupUri = await createBackupUri( uri );
  // edit realm photo object attached to observation
  // using id, create a new backup photo URI and save new cameraroll uri
  await Realm.open( realmConfig ).then( ( realm ) => {
    realm.write( () => {
      const obsToEdit = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", id )[0];
      const taxon = obsToEdit?.taxon;
      if ( !taxon ) {
        invariant( false, `taxon ${id} has an observation to edit` );
        return;
      }
      // an observation can be without a photo
      const photoToEdit = taxon.defaultPhoto ?? realm.create( PhotoRealm, {} );
      taxon.defaultPhoto = photoToEdit;

      obsToEdit.latitude = latitude;
      obsToEdit.longitude = longitude;

      photoToEdit.backupUri = backupUri;
      photoToEdit.mediumUrl = uri;
      photoToEdit.lastUpdated = date ?? new Date();
    } );
  } ).catch( ( e ) => {
    console.log( e, "error editing photo object" );
  } );
};

export type { DatedObservation };
export {
  addToCollection,
  deleteObservation,
  observationOfTaxon,
  observations,
  observationsInYear,
  replacePhoto,
  saveCommonNames,
  speciesCount,
};
