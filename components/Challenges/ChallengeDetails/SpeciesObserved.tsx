import React from "react";
import { View } from "react-native";

import type { ChallengePOJO } from "../../../localCollection/types";
import { viewStyles } from "../../../styles/challenges/challengeDetails";
import { loadedOr } from "../../../utility/asyncResult";
import GreenText from "../../UIComponents/GreenText";
import SpeciesNearbyList from "../../UIComponents/SpeciesNearby/SpeciesNearbyList";
import { useFetchSpeciesObserved } from "../hooks/challengeHooks";

interface Props {
  challenge: ChallengePOJO;
}

const SpeciesObserved = ( { challenge }: Props ) => {
  const speciesObserved = loadedOr( useFetchSpeciesObserved( challenge ), [] );

  return (
    <>
      <View style={viewStyles.textContainer}>
        <GreenText text="challenges.species_observed" />
      </View>
      <SpeciesNearbyList taxa={speciesObserved} observed />
      <View style={viewStyles.marginSmall} />
    </>
  );
};

export default SpeciesObserved;
