import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

import i18n from "../../i18n";
import styles from "../../styles/match/match";
import { baseTextStyles } from "../../styles/textStyles";
import { fetchPostingSuccess } from "../../utility/deviceSettings";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useUser } from "../Providers/UserLoginProvider";
import GreenButton from "../UIComponents/Buttons/GreenButton";
import StyledText from "../UIComponents/StyledText";

interface Props {
  readonly color: string;
  readonly taxaInfo: {
    commonName?: string | null;
    taxaId?: number | null;
    scientificName?: string | null;
  };
}

const PostToiNat = ( { color, taxaInfo }: Props ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Match">["navigation"]>( );
  const { login } = useUser( );
  const [postingSuccess, setPostingSuccess] = useState( false );

  const fetchPostingStatus = async ( ) => {
    const success = await fetchPostingSuccess( );
    if ( success && success === "true" ) {
      setPostingSuccess( true );
    } else {
      setPostingSuccess( false );
    }
  };

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      void fetchPostingStatus( );
    } );

    return unsubscribe;
  }, [navigation] );

  const navToPostingScreen = ( ) => navigation.navigate( "Post", taxaInfo );

  if ( login && !postingSuccess ) {
    return (
      <>
        <StyledText style={[baseTextStyles.body, styles.text]}>
          {i18n.t( "results.post_inat" )}
        </StyledText>
        <View style={styles.marginMedium} />
        <GreenButton
          color={color}
          handlePress={navToPostingScreen}
          text="results.post"
          testID="post-to-inat"
        />
      </>
    );
  }
  return null;
};

export default PostToiNat;
