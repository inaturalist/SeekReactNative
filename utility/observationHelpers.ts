import Realm from "realm";
import * as createUUID from "uuid";

import realmConfig from "../models/index";
import type { ObservationPOJO } from "../models/ObservationRealm";
import ObservationRealm from "../models/ObservationRealm";
import PhotoRealm from "../models/PhotoRealm";
import TaxonRealm from "../models/TaxonRealm";
import type { ObservationImage } from "../types/domain";
import { checkNumberOfBadgesEarned } from "./badgeHelpers";
import { checkNumberOfChallengesCompleted } from "./challengeHelpers";
import { setISOTime } from "./dateHelpers";
import { createNotification } from "./notificationHelpers";
import { createBackupUri } from "./photoHelpers";

const checkForPowerUsers = ( length: number, newLength: number ) => {
  if ( length < newLength ) {
    if ( newLength === 50 || newLength === 100 || newLength === 150 ) {
      createNotification( "badgeEarned" );
    }
  }
};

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

const sortNewestToOldest = ( observations: { data: unknown[] }[] ) => {
  observations.sort( ( a, b ) => {
    if ( a.data.length > b.data.length ) {
      return -1;
    }
    return 1;
  } );
};

// species arrive newest first, as the local collection returns them
const createSectionList = (
  species: ObservationPOJO[],
  hideSections: boolean
): { id: number; data: ObservationPOJO[] }[] => {
  const obs: { id: number; data: ObservationPOJO[] }[] = [];

  const taxaList = [47126, 20978, 47170, 47178, 26036, 47119, 3, 47158, 47115, 40151];

  taxaList.forEach( ( id ) => {
    const data = species.filter( ( { taxon } ) => taxon?.iconicTaxonId === id );

    if ( hideSections ) {
      if ( data.length > 0 ) {
        obs.push( { id, data } );
      }
    } else {
      obs.push( { id, data } );
    }
  } );

  sortNewestToOldest( obs );

  const otherData = species.filter( ( { taxon } ) => [1, 47686, 48222].includes( taxon?.iconicTaxonId ?? 0 ) );
  // added protozoans here because they weren't saving with iconicTaxonId == 1 on iOS

  if ( hideSections ) {
    if ( otherData.length > 0 ) {
      obs.push( { id: 1, data: otherData } );
    }
  } else {
    obs.push( { id: 1, data: otherData } );
  }

  return obs;
};

type LocatedObservation = ObservationPOJO & { latitude: number; longitude: number };

const hasLocation = ( observation: ObservationPOJO ): observation is LocatedObservation =>
  !!observation.latitude && !!observation.longitude;

export {
  addToCollection,
  createSectionList,
  hasLocation,
};
