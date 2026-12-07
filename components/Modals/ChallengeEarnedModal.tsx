import { isAfter } from "date-fns";
import * as React from "react";
import {
  Image,
  ImageBackground,
  View,
} from "react-native";

import backgrounds from "../../assets/backgrounds";
import badges from "../../assets/badges";
import icons from "../../assets/icons";
import logos from "../../assets/logos";
import i18n from "../../i18n";
import type { ChallengePOJO } from "../../models/ChallengeRealm";
import { imageStyles, textStyles, viewStyles } from "../../styles/modals/challengeEarnedModal";
import { baseTextStyles } from "../../styles/textStyles";
import { formatMonth, formatMonthYear } from "../../utility/dateHelpers";
import WhiteModal from "../UIComponents/Modals/WhiteModal";
import StyledText from "../UIComponents/StyledText";

interface Props {
  closeModal: ( ) => void;
  challenge: Pick<ChallengePOJO,
    "availableDate" | "backgroundName" | "sponsorName" | "secondLogo" | "earnedIconName" | "badgeName">;
};

const ChallengeEarnedModal = ( { closeModal, challenge }: Props ) => {
  const is2020OrAfterChallenge = !!challenge.availableDate && isAfter( challenge.availableDate, new Date( 2020, 2, 1 ) );

  return (
    <WhiteModal closeModal={closeModal}>
      <ImageBackground
        source={backgrounds[challenge.backgroundName ?? ""]}
        imageStyle={viewStyles.header}
        style={imageStyles.headerImage}
      >
        <Image
          source={badges[challenge.earnedIconName ?? ""]}
          style={imageStyles.badge}
        />
        <ImageBackground
          source={icons.badgeBanner}
          style={imageStyles.seekBanner}
        >
          <StyledText style={[is2020OrAfterChallenge ? baseTextStyles.banner : baseTextStyles.bannerSmall, textStyles.bannerText]}>
            {i18n.t( challenge.badgeName ).toLocaleUpperCase( )}
          </StyledText>
        </ImageBackground>
      </ImageBackground>
      <View style={viewStyles.marginTop} />
      <StyledText style={[baseTextStyles.highlight, textStyles.headerText]}>
        {i18n.t( "challenges_all.you_completed_sponsor_challenge", {
          sponsorName: challenge.sponsorName.toLocaleUpperCase( ),
          date: challenge.availableDate && ( challenge.sponsorName === "Our Planet"
            ? formatMonth( challenge.availableDate ).toLocaleUpperCase( )
            : formatMonthYear( challenge.availableDate ).toLocaleUpperCase( ) ),
        } )}
      </StyledText>
      <StyledText style={[baseTextStyles.body, textStyles.text]}>
        {is2020OrAfterChallenge
          ? i18n.t( "seek_challenges.text" )
          : i18n.t( "challenges.thanks" )}
      </StyledText>
      <View style={viewStyles.marginTop} />
      <Image
        source={logos[challenge.secondLogo]}
        style={[
          imageStyles.logo,
          challenge.secondLogo === "iNat" && imageStyles.iNatLogo,
          challenge.secondLogo === "natGeoBlack" && imageStyles.natGeoLogo,
        ]}
      />
      <View style={viewStyles.marginBottom} />
    </WhiteModal>
  );
};

export default ChallengeEarnedModal;
