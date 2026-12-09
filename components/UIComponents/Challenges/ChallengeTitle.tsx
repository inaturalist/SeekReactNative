import React from "react";

import i18n from "../../../i18n";
import type { ChallengePOJO } from "../../../models/ChallengeRealm";
import { baseTextStyles } from "../../../styles/textStyles";
import { textStyles } from "../../../styles/uiComponents/challenges";
import { formatMonthYear } from "../../../utility/dateHelpers";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  challenge: Pick<ChallengePOJO, "availableDate" | "name">;
}

const ChallengeTitle = ( { challenge }: Props ) => (
  <>
    <StyledText style={[baseTextStyles.challengeMonth, textStyles.challengeHeader]}>
      {challenge.availableDate && formatMonthYear( challenge.availableDate ).toLocaleUpperCase()}
    </StyledText>
    <StyledText style={[baseTextStyles.challengeTitle, textStyles.challengeName]}>
      {i18n.t( challenge.name ).toLocaleUpperCase()}
    </StyledText>
  </>
);

export default ChallengeTitle;
