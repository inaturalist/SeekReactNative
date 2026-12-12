import Realm from "realm";

import realmConfig from "../models";
import type { ObservationPOJO } from "../models/ObservationRealm";
import ObservationRealm, { observationToPOJO } from "../models/ObservationRealm";
import TaxonRealm from "../models/TaxonRealm";
import { deleteBadges } from "../utility/badgeHelpers";
import { recalculateChallenges } from "../utility/challengeHelpers";
import { dirPictures } from "../utility/dirStorage";
import { deleteFile } from "../utility/photoHelpers";

// newest first; search matches the scientific or common name, ignoring case
const observations = async ( search: string = "" ): Promise<ObservationPOJO[]> => {
  const realm = await Realm.open( realmConfig );
  let results = realm.objects( ObservationRealm );
  if ( search ) {
    results = results.filtered( "taxon.name CONTAINS[c] $0 OR taxon.preferredCommonName CONTAINS[c] $0", search );
  }
  return results.sorted( "date", true ).map( observationToPOJO );
};

// local time; the range stops at Dec 31 23:59:59, as the Year in Review always counted
const yearRange = ( year: number ): [Date, Date] => [new Date( year, 0, 1 ), new Date( year, 11, 31, 23, 59, 59 )];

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

export {
  deleteObservation,
  observations,
  observationsInYear,
  saveCommonNames,
  yearRange,
};
