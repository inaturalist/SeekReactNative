import Realm from "realm";
import * as createUUID from "uuid";

import realmConfig from "../models";
import type { ObservationPOJO } from "../models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "../models/ObservationRealm";
import PhotoRealm from "../models/PhotoRealm";
import TaxonRealm from "../models/TaxonRealm";
import type { ObservationImage } from "../types/domain";
import { formatShortMonthDayYear, setISOTime, yearRange } from "../utility/dateHelpers";
import { dirPictures } from "../utility/dirStorage";
import { createBackupUri, deleteFile } from "../utility/photoHelpers";
import { checkNumberOfBadgesEarned, deleteBadges } from "./badges";
import { checkNumberOfChallengesCompleted, recalculateChallenges } from "./challenges";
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

// in collection order
const observationsInYear = async ( year: number ): Promise<ObservationPOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( ObservationRealm ).filtered( "date >= $0 && date < $1", ...yearRange( year ) ).map( observationToPOJO );
};

const saveCommonNames = async ( names: [taxonId: number, name: string | null][] ): Promise<void> => {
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
const deleteObservation = async ( taxonId: number ): Promise<void> => {
  try {
    const realm = await Realm.open( realmConfig );
    const deleted = realm.write( ( ) => {
      const obsToDelete = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxonId );
      const taxonToDelete = obsToDelete[0]?.taxon;
      const photoObjToDelete = taxonToDelete?.defaultPhoto;
      if ( !taxonToDelete || !photoObjToDelete ) {
        return null;
      }

      const { backupUri } = photoObjToDelete;
      realm.delete( photoObjToDelete );
      realm.delete( obsToDelete );
      realm.delete( taxonToDelete );
      return { backupUri };
    } );
    if ( !deleted ) {
      return;
    }
    const { backupUri } = deleted;
    await Promise.all( [
      // null for simulators and pre-backup observations; the split works for both iOS and Android
      backupUri !== null && deleteFile( `${dirPictures}/${backupUri.split( "Pictures/" )[1]}` ),
      deleteBadges( ),
      recalculateChallenges( ),
    ] );
  } catch ( e ) {
    console.log( e, "error removing from collection" );
  }
};

// the observation of a taxon, or null when the taxon is not in the collection
const observationOfTaxon = async ( taxonId: number ): Promise<ObservationPOJO | null> => {
  const realm = await Realm.open( realmConfig );
  const seen = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxonId )[0];
  return seen ? observationToPOJO( seen ) : null;
};

// the number of species in the collection
const speciesCount = async ( ): Promise<number> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( TaxonRealm ).length;
};

// the date the taxon was seen, for display; null when not seen or on any failure
const fetchSpeciesSeenDate = ( taxaId: number ): Promise<string | null> => (
  new Promise( ( resolve ) => {
    Realm.open( realmConfig )
      .then( ( realm: Realm ) => {
        const seenTaxaIds = realm.objects( TaxonRealm ).map( ( t ) => t.id );
        if ( seenTaxaIds.includes( taxaId ) ) {
          const seenTaxa = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", taxaId );
          const { date } = seenTaxa[0];
          // a missing date used to throw inside format() and resolve null via the catch below
          resolve( date instanceof Date ? formatShortMonthDayYear( date ) : null );
        } else {
          resolve( null );
        }
      } ).catch( () => {
        resolve( null );
      } );
  } )
);

const checkForPowerUsers = ( length: number, newLength: number ) => {
  if ( length < newLength ) {
    if ( newLength === 50 || newLength === 100 || newLength === 150 ) {
      createNotification( "badgeEarned" );
    }
  }
};

// returns before the observation is written
const addToCollection = async ( observation: {
  taxon: {
    id: number;
    name: string;
    iconic_taxon_id: number;
    ancestor_ids: number[];
  };
}, image: ObservationImage ) => {
  const {
    latitude,
    longitude,
    uri,
    time,
  } = image;
  const { taxon } = observation;
  const backupUri = await createBackupUri( uri ); // needs to happen before calculating badges

  checkNumberOfBadgesEarned();
  checkNumberOfChallengesCompleted();

  Realm.open( realmConfig ).then( ( realm ) => {
    const { length } = realm.objects( TaxonRealm );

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
        date: time ? new Date( setISOTime( time ) ) : new Date(),
        taxon: newTaxon,
        latitude: latitude || null,
        longitude: longitude || null,
      } );
    } );
    const newLength = realm.objects( TaxonRealm ).length;
    checkForPowerUsers( length, newLength );
  } ).catch( ( e ) => {
    console.log( e, "error adding to collection" );
  } );
};

// swaps in a new photo and location for the taxon's observation; returns before the write
const replacePhoto = async ( id: number, image: {
  latitude?: number | null;
  longitude?: number | null;
  uri: string;
  time?: number;
} ): Promise<void> => {
  const {
    latitude,
    longitude,
    uri,
    time,
  } = image;
  const backupUri = await createBackupUri( uri );
  // edit realm photo object attached to observation
  // using id, create a new backup photo URI and save new cameraroll uri
  Realm.open( realmConfig ).then( ( realm ) => {
    realm.write( () => {
      const obsToEdit = realm.objects( ObservationRealm ).filtered( "taxon.id == $0", id )[0];
      const photoToEdit = obsToEdit?.taxon?.defaultPhoto;
      // previously threw here and aborted the write; returning also leaves realm untouched
      if ( !photoToEdit ) {
        return;
      }

      obsToEdit.latitude = latitude || null;
      obsToEdit.longitude = longitude || null;

      photoToEdit.backupUri = backupUri;
      photoToEdit.mediumUrl = uri;
      photoToEdit.lastUpdated = time ? new Date( setISOTime( time ) ) : new Date();
    } );
  } ).catch( ( e ) => {
    console.log( e, "error editing photo object" );
  } );
};

export {
  addToCollection,
  deleteObservation,
  fetchSpeciesSeenDate,
  observationOfTaxon,
  observations,
  observationsInYear,
  replacePhoto,
  saveCommonNames,
  speciesCount,
};
