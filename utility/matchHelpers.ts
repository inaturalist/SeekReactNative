import i18n from "../i18n";
import { colors } from "../styles/global";
import type { MaybeCoordinates } from "./coordinates";
import { hasLocation } from "./coordinates";

const renderHeaderText = ( screenType: string, rank: number | undefined ): string => {
  let headerText : string;

  if ( screenType === "resighted" ) {
    headerText = "results.resighted";
  } else if ( screenType === "newSpecies" ) {
    headerText = "results.observed_species";
  } else if ( screenType === "commonAncestor" ) {
    // unreachable: setScreenType only returns commonAncestor when rank is set
    if ( rank === undefined ) {
      headerText = "results.believe";
    } else if ( rank === 20 ) {
      headerText = "results.genus";
    } else if ( rank <= 30 ) {
      headerText = "results.family";
    } else if ( rank <= 40 ) {
      headerText = "results.order";
    } else if ( rank <= 50 ) {
      headerText = "results.class";
    } else {
      headerText = "results.believe";
    }
  } else {
    headerText = "results.no_identification";
  }
  return i18n.t( headerText ).toLocaleUpperCase();
};

const renderText = ( screenType: string, seenDate: string | null | undefined, image: MaybeCoordinates ): string => {
  let text: string;

  if ( screenType === "resighted" ) {
    text = seenDate ? i18n.t( "results.date_observed", { seenDate } ) : "";
  } else if ( screenType === "newSpecies" ) {
    text = hasLocation( image ) ? i18n.t( "results.learn_more" ) : i18n.t( "results.learn_more_no_location" );
  } else if ( screenType === "commonAncestor" ) {
    text = i18n.t( "results.common_ancestor" );
  } else {
    text = i18n.t( "results.sorry" );
  }

  return text;
};

const setGradients = ( screenType: string ): { gradientDark: string; gradientLight: string } => {
  let gradientDark;
  let gradientLight;

  if ( screenType === "resighted" || screenType === "newSpecies" ) {
    gradientDark = colors.greenGradientDark;
    gradientLight = colors.seekForestGreen;
  } else if ( screenType === "commonAncestor" ) {
    gradientDark = colors.tealGradientDark;
    gradientLight = colors.seekTeal;
  } else {
    gradientDark = colors.grayGradientDark;
    gradientLight = colors.grayGradientLight;
  }

  return { gradientDark, gradientLight };
};

const setScreenType = ( taxon: { taxaId: number; rank?: number; isSeen?: boolean } | undefined ): string => {
  if ( !taxon ) { return "unidentified"; }

  const { taxaId, rank, isSeen } = taxon;

  if ( isSeen ) {
    return "resighted";
  } else if ( taxaId && !rank ) {
    return "newSpecies";
  } else if ( rank ) {
    return "commonAncestor";
  } else {
    return "unidentified";
  }
};

export {
  renderHeaderText,
  renderText,
  setGradients,
  setScreenType,
};
