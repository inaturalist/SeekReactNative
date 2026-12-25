import { useNavigation } from "@react-navigation/native";
import React from "react";
import HTML from "react-native-render-html";

import i18n from "../../../i18n";
import { htmlFonts } from "../../../styles/global";
import { textStyles } from "../../../styles/species/species";
import { baseTextStyles } from "../../../styles/textStyles";
import { loadedOr } from "../../../utility/asyncResult";
import { useCommonName } from "../../../utility/customHooks/useCommonName";
import type { TaxonId } from "../../../utility/taxonId";
import type { DrawerStackScreenProps } from "../../Navigation/types";
import { useUser } from "../../Providers/UserLoginProvider";
import SpeciesDetailCard from "../../UIComponents/SpeciesDetailCard";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  readonly loading: boolean;
  readonly about: string | null;
  readonly wikiUrl: string | null;
  readonly id: TaxonId;
  readonly scientificName: string;
}

const About = ( {
  loading,
  about,
  wikiUrl,
  id,
  scientificName,
}: Props ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Species">["navigation"]>( );
  const { login } = useUser( );
  const commonName = loadedOr( useCommonName( id ), undefined );

  const html = about ? `${about}`.replace( /<b>/g, "" ) : null;

  const navToWikipediaView = () => navigation.navigate( "Wikipedia", { wikiUrl, scientificName } );

  // hide empty About section
  if ( !about && !login ) {
    return null;
  }

  return (
    <SpeciesDetailCard text="species_detail.about">
      {!loading ? <>
        {about && html && (
          <>
            <HTML
              baseStyle={baseTextStyles.body}
              source={{ html }}
              systemFonts={htmlFonts}
              defaultTextProps={{ allowFontScaling: true, maxFontSizeMultiplier: 2 }}
              tagsStyles={{
                strong: baseTextStyles.bodySpacedBold,
                i: baseTextStyles.bodySpacedItalic,
              }}
            />
            <StyledText testID="aboutWikipediaSource" style={baseTextStyles.body}>
              {/* TODO: the parentheses should probably be part of the string? Because in some cultures maybe they would different character for tis. */}
              {"\n("}
              {i18n.t( "species_detail.wikipedia" )}
              {")"}
            </StyledText>
          </>
        )}
        {login && id !== 43584 && (
          <StyledText onPress={navToWikipediaView} style={[baseTextStyles.bodyGreen, textStyles.linkText]}>
            {commonName || scientificName}
          </StyledText>
        )}
      </> : null}
    </SpeciesDetailCard>
  );
};

export default About;
