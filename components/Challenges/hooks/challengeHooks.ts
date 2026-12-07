import { useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../../models";
import type { ChallengePOJO } from "../../../models/ChallengeRealm";
import ChallengeRealm, { challengeToPOJO } from "../../../models/ChallengeRealm";
import type ObservationRealm from "../../../models/ObservationRealm";
import type { TaxonPOJO } from "../../../models/TaxonRealm";
import { taxonToPOJO } from "../../../models/TaxonRealm";
import { fetchObservationsAfterChallengeStarted, recalculateChallenges } from "../../../utility/challengeHelpers";
import missionsDict from "../../../utility/dictionaries/missionsDict";
import { taxonDictForMissions } from "../../../utility/dictionaries/taxonomyDicts";
import type { TruncatedCoords } from "../../../utility/locationHelpers";
import { fetchTruncatedUserLocation } from "../../../utility/locationHelpers";

interface Section {
  id: number;
  data: Realm.Results<ChallengeRealm> | never[];
  header: string;
  empty: string;
}

type ChallengeListItem =
  | ChallengePOJO
  | { type: "header"; header: string; id: number }
  | { type: "noChallenges" }
  | { type: "empty"; empty: string };

interface ObservedSpecies {
  taxon: TaxonPOJO;
}

interface Mission {
  mission: string;
  observations: number;
}

const createChallengeSections = ( challenges: Realm.OrderedCollection<ChallengeRealm, [number, ChallengeRealm]> ): Section[] => {
  const started = challenges.filtered( "startedDate != null AND percentComplete != 100" );
    const notStarted = challenges.filtered( "startedDate == null" );
    const completed = challenges.filtered( "startedDate != null AND percentComplete == 100" );

    const noChallenges = notStarted.length === 0 && started.length === 0;

    const twoSections: Section[] = [{
      id: 0,
      data: [],
      header: "",
      empty: "",
    }, {
      id: 1,
      data: completed,
      header: "challenges.completed",
      empty: "no_completed_challenges",
    }];

    const threeSections: Section[] = [{
      id: 0,
      data: started,
      header: "challenges.in_progress",
      empty: "no_challenges_in_progress",
    }, {
      id: 1,
      data: notStarted,
      header: "challenges.not_started",
      empty: "no_new_challenges_header",
    }, {
      id: 2,
      data: completed,
      header: "challenges.completed",
      empty: "no_completed_challenges",
    }];

    if ( noChallenges ) {
      return twoSections;
    } else {
      return threeSections;
    }
};

const convertDataToFlashListFormat = ( sections: Section[] ): ChallengeListItem[] => {
  let convertedList: ChallengeListItem[] = [];
  sections.map( ( section ) => {
    const { data, id, header, empty } = section;

    if ( !( sections.length === 2 && id === 0 ) ) {
      convertedList.push( { type: "header", header, id } );
    }

    if ( data.length !== 0 ) {
      convertedList = convertedList.concat( data.map( challengeToPOJO ) );
    } else if ( sections.length === 2 && id === 0 ) {
      convertedList.push( { type: "noChallenges" } );
    } else {
      convertedList.push( { type: "empty", empty } );
    }
  } );
  return convertedList;
};

const useFetchChallenges = ( ): ChallengeListItem[] => {
  const [list, setList] = useState<{
    data: ChallengeListItem[];
    changes: Realm.CollectionChangeSet | null;
  }>( {
    data: [],
    changes: null,
  } );

  useEffect( ( ) => {
    recalculateChallenges( );
    Realm.open( realmConfig ).then( ( realm ) => {
      // add a realm listener to fetch challenge hook, to make sure data gets updated in flatlist
      // https://github.com/realm/realm-js/issues/2345#issuecomment-619565280
      const query = ( ) => realm.objects( ChallengeRealm ).sorted( "availableDate", true );

      const handleChange: Realm.CollectionChangeCallback<ChallengeRealm, [number, ChallengeRealm]> = ( newData, newChanges ) => {
        setList( { data: convertDataToFlashListFormat( createChallengeSections( newData ) ), changes: newChanges } );
      };

      const dataQuery = query( );
      dataQuery.addListener( handleChange );

      return ( ) => {
        dataQuery.removeAllListeners( );
      };
    } );
   }, [] );

  return list.data;
};

const useFetchMissions = ( challenge: ChallengePOJO ): Mission[] => {
  const [missions, setMissions] = useState<Mission[]>( [] );

  useEffect( ( ) => {
    const newMissions = challenge.missions.map( ( mission, i ) => ( {
      mission,
      observations: challenge.numbersObserved[i],
    } ) );

    setMissions( newMissions );
  }, [challenge] );

  return missions;
};

const fetchMatchingAncestors = ( seenTaxa: ObservationRealm[], taxaForMission: number[] ): ObservationRealm[] => {
  const matchingAncestors: ObservationRealm[] = [];

  const taxaWithAncestors = seenTaxa.filter( ( t ) => (
    t.taxon && t.taxon.ancestorIds.length > 0
  ) );

  taxaForMission.forEach( ( taxon ) => {
    taxaWithAncestors.forEach( ( t ) => {
      if ( t.taxon?.ancestorIds.includes( taxon ) ) {
        matchingAncestors.push( t );
      }
    } );
  } );

  return matchingAncestors;
};

const findSpeciesObserved = ( seenTaxa: ObservationRealm[], challenge: ChallengePOJO ): ObservationRealm[] => {
  const challengeMonth = missionsDict[challenge.index];
  const challengeMissions = Object.keys( challengeMonth );

  let species: ObservationRealm[] = [];
  let ancestors: ObservationRealm[] = [];
  let taxaForMission: number[] = [];

  challengeMissions.forEach( ( mission ) => {
    const { types, number } = challengeMonth[mission];

    // show seenTaxa up to the total required to complete the challenge
    // this applies to the April challenges for 2019 and 2020
    if ( types[0] === "all" ) {
      species = seenTaxa.splice( 0, number );
    } else {
      // show species or iconic taxa
      types.forEach( ( taxa ) => {
        const taxaId = taxonDictForMissions[taxa];
        const moreThanOneTaxa = Object.keys( types ).length > 1;
        const taxaTypeSeen = seenTaxa.filter( ( t ) => (
          t.taxon && t.taxon.iconicTaxonId === taxaId
        ) );

        if ( taxaTypeSeen.length > 0 ) {
          if ( !moreThanOneTaxa ) {
            species = species.concat( taxaTypeSeen.splice( 0, number ) );
          } else {
            taxaForMission.push( taxaId );

            if ( taxaForMission.length === Object.keys( types ).length ) {
              // make sure to show the appropriate number of taxa for missions with more than one taxa
              const taxaSeen = seenTaxa.filter( ( t ) => t.taxon && taxaForMission.includes( t.taxon.iconicTaxonId ) );
              species = species.concat( taxaSeen.splice( 0, number ) );

              // reset taxaForMission
              taxaForMission = [];
            }
          }
        } else {
          // look for species within order, family, etc.
          taxaForMission.push( taxaId );

          if ( taxaForMission.length === Object.keys( types ).length ) {
            const matchingAncestors = fetchMatchingAncestors( seenTaxa, taxaForMission );
            ancestors = ancestors.concat( matchingAncestors.splice( 0, number ) );
            species = species.concat( ancestors.splice( 0, number ) );

            // reset taxaForMission
            taxaForMission = [];
          }
        }
      } );
    }
  } );
  return species;
};

const useFetchSpeciesObserved = ( challenge: ChallengePOJO ): ObservedSpecies[] => {
  const [speciesObserved, setSpeciesObserved] = useState<ObservedSpecies[]>( [] );

  useEffect( ( ) => {
    const fetchSpeciesObservedForChallenge = ( ) => {
      Realm.open( realmConfig ).then( ( realm ) => {
        const seenTaxa = fetchObservationsAfterChallengeStarted( realm, challenge );
        const species = findSpeciesObserved( seenTaxa, challenge );

        // only observations with a taxon can be shown as a species
        setSpeciesObserved( species.flatMap( ( { taxon } ) => ( taxon ? [{ taxon: taxonToPOJO( taxon ) }] : [] ) ) );
      } );
    };

    fetchSpeciesObservedForChallenge( );
  }, [challenge] );

  return speciesObserved;
};

const useFetchTruncatedUserCoords = ( ): TruncatedCoords | {
  latitude: null;
  longitude: null;
} => {
  const [coords, setCoords] = useState<TruncatedCoords | {
    latitude: null;
    longitude: null;
  }>( {
    latitude: null,
    longitude: null,
  } );

  useEffect( ( ) => {
    const fetchTruncatedUserCoords = async ( ) => {
      try {
        const userCoords = await fetchTruncatedUserLocation( );
        setCoords( userCoords );
      } catch ( e ) {
        console.log( e, "error fetching truncated user coords" );
        // do nothing
      }
    };
    fetchTruncatedUserCoords( );
  }, [] );

  return coords;
};

export type { ChallengeListItem, Mission };
export {
  useFetchChallenges,
  useFetchMissions,
  useFetchSpeciesObserved,
  useFetchTruncatedUserCoords,
};
