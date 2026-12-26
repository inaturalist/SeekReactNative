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

// an observation can be stored without ancestors, then only its iconic taxon tells
const isInTaxon = ( { taxon }: SeenTaxon, taxonId: number ): boolean => (
  taxon !== null && ( taxon.iconicTaxonId === taxonId || Array.from( taxon.ancestorIds ).includes( taxonId ) )
);

const calculateTaxaSeenPerMission = ( types: string[], seenTaxa: SeenTaxon[] ): number => {
  let count = 0;

  types.forEach( ( type ) => {
    count += type === "all"
      ? seenTaxa.length
      : seenTaxa.filter( seen => isInTaxon( seen, taxonDictForMissions[type] ) ).length;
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
  fetchUnobservedChallengeTaxaIds,
  setChallengeDetails,
  showAdminAlert,
};
