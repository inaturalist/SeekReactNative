import { getMonth, getYear } from "date-fns";
import { Alert } from "react-native";

import i18n from "../i18n";
import missionsDict from "./dictionaries/missionsDict";
import { taxonDictForMissions } from "./dictionaries/taxonomyDicts";

// the fields mission counting reads; a stored observation fits it
interface SeenTaxon {
  taxon: { iconicTaxonId: number; ancestorIds: ArrayLike<number> } | null;
}

const calculatePercent = ( seen: number, total: number ): number => Math.round( ( seen / total ) * 100 );

const checkForAncestors = ( seenTaxa: SeenTaxon[], taxaId: number ): number[] => {
  const taxaWithAncestors = seenTaxa.filter( ( t ) => (
    t.taxon && t.taxon.ancestorIds.length > 0
  ) );
  const matchingAncestors: number[] = [];

  taxaWithAncestors.forEach( ( observation ) => {
    if ( !observation.taxon ) { return; }
    const ancestors = Array.from( observation.taxon.ancestorIds );
    if ( ancestors.includes( taxaId ) ) {
      matchingAncestors.push( taxaId );
    }
  } );
  return matchingAncestors;
};

const calculateTaxaSeenPerMission = ( types: string[], seenTaxa: SeenTaxon[] ): number => {
  let count = 0;

  types.forEach( ( taxa ) => {
    let taxaPerMission: number;

    if ( taxa === "all" ) {
      taxaPerMission = seenTaxa.length;
    } else {
      const taxaId = taxonDictForMissions[taxa];
      const taxaTypeSeen = seenTaxa.filter( ( t ) => (
        t.taxon && t.taxon.iconicTaxonId === taxaId
      ) );
      const matchingAncestors = checkForAncestors( seenTaxa, taxaId );
      if ( taxaTypeSeen.length > 0 ) {
        taxaPerMission = taxaTypeSeen.length;
      } else if ( matchingAncestors.length > 0 ) {
        taxaPerMission = matchingAncestors.length;
      } else {
        taxaPerMission = 0;
      }
    }
    count += taxaPerMission;
  } );

  return count;
};

const setChallengeDetails = ( date: Date ): {
  logo: string;
  secondLogo: string;
  sponsorName: string;
} => {
  const year = getYear( date );
  const month = getMonth( date );

  if ( year === 2019 ) {
    return {
      logo: "op",
      secondLogo: "wwfop",
      sponsorName: "Our Planet",
    };
  } else if ( year === 2021 && month < 6 ) {
    return {
      logo: "natGeo",
      secondLogo: "natGeoBlack",
      sponsorName: "NatGeo",
    };
  } else if ( year === 2022 && ( month === 4 || month === 5 ) ) {
    return {
      logo: "BeesChallengeTopLogo",
      secondLogo: "BeesChallengeChallengeDetail",
      sponsorName: "My Garden",
    };
  } else {
    return {
      logo: "iNatWhite",
      secondLogo: "iNat",
      sponsorName: "Seek",
    };
  }
};

const showAdminAlert = ( ): void => {
  // this lets admins know that they should expect to see the
  // newest challenge before the start of the month
  Alert.alert(
    "",
    i18n.t( "challenges_card.inat_admin" )
  );
};

interface Mission {
  observations: number;
}

const fetchUnobservedChallengeTaxaIds = ( missions: Mission[], index: number ): number[] => {
  const unobservedTaxaIds: number[] = [];
  const missionDetails = Object.keys( missionsDict[index] ).map( ( mission ) => missionsDict[index][mission] );

  const fetchUnobservedMissionTaxaIds = ( taxaTypes: string[] ) => {
    taxaTypes.forEach( ( type ) => {
      const taxaId = taxonDictForMissions[type];
      unobservedTaxaIds.push( taxaId );
    } );
  };

  missions.map( ( mission, i ) => {
    const missionCompleted: boolean = missionDetails[i] && missionDetails[i].number === mission.observations;

    if ( missionCompleted ) { return; }
    fetchUnobservedMissionTaxaIds( missionDetails[i].types );
  } );

  return unobservedTaxaIds;
};

export {
  calculatePercent,
  calculateTaxaSeenPerMission,
  checkForAncestors,
  fetchUnobservedChallengeTaxaIds,
  setChallengeDetails,
  showAdminAlert,
};
