import React from "react";
import { Image, View } from "react-native";

import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import type { ChallengePOJO } from "../../../localCollection/types";
import { imageStyles, textStyles, viewStyles } from "../../../styles/challenges/challengeMission";
import { baseTextStyles } from "../../../styles/textStyles";
import missionsDict from "../../../utility/dictionaries/missionsDict";
import GreenText from "../../UIComponents/GreenText";
import PercentCircle from "../../UIComponents/PercentCircle";
import StyledText from "../../UIComponents/StyledText";
import type { Mission } from "../hooks/challengeHooks";
import { useFetchMissions } from "../hooks/challengeHooks";

interface Props {
  challenge: ChallengePOJO;
}

const ChallengeMissionCard = ( { challenge }: Props ) => {
  const missions = useFetchMissions( challenge );

  const { index, percentComplete } = challenge;
  const missionDetails = Object.keys( missionsDict[index] ).map( mission => missionsDict[index][mission] );

  const formatLongMissionText = ( item: Mission, missionIndex: number ) => {
    const text = i18n.t( item.mission );
    let missionNoSubBullets = null;
    let header = "";
    let subBullets: string[] = [];

    if ( text.includes( ";\n" ) ) {
      const sections = text.split( ":\n\n" );
      header = `${sections[0]}:`;
      subBullets = sections[1] ? sections[1].split( ";\n" ) : []; // account for case where this doesn't exist
    } else {
      missionNoSubBullets = text;
    }

    const list = subBullets.map( ( bullet, i ) => (
      <View key={i.toString()} style={viewStyles.missionRow}>
        <Image source={icons.grayBullet} style={viewStyles.subBullets} />
        <StyledText style={[baseTextStyles.bodySmall, textStyles.secondLevelBulletText]}>{bullet.split( "-" )}</StyledText>
      </View>
    ) );

    const observedCount = (
      <StyledText style={[baseTextStyles.bodyMediumGreen, textStyles.greenText]}>
        {i18n.t( "challenges.number_observed_plural", { count: item.observations || 0 } )}
      </StyledText>
    );

    return (
      <>
        {missionDetails[missionIndex] && missionDetails[missionIndex].number === item.observations
          ? <Image testID={`completed-${item.mission}`} source={icons.checklist} style={imageStyles.checklist} />
          : <StyledText allowFontScaling={false} style={textStyles.bullets}>&#8226;</StyledText>}
        <View style={viewStyles.textContainer}>
          <StyledText style={[baseTextStyles.body, textStyles.text]}>{missionNoSubBullets || header}</StyledText>
          {header.length > 0 && <View style={viewStyles.marginTop} />}
          {subBullets.length > 0 && list}
          {observedCount}
        </View>
      </>
    );
  };

  const renderMissionText = () => missions.map( ( item, i ) => (
    <View key={`${item.toString()}${i.toString()}`} style={viewStyles.missionRow}>
      {formatLongMissionText( item, i )}
      {i === 0 && (
        <View style={viewStyles.circleStyle}>
          {percentComplete === 100 ? <Image source={icons.completed} /> : <PercentCircle challenge={challenge} />}
        </View>
      )}
    </View>
  ) );

  return (
    <View style={viewStyles.container}>
      <GreenText text="challenges.your_mission" />
      {missions.length > 0 && renderMissionText( )}
    </View>
  );
};

export default ChallengeMissionCard;
