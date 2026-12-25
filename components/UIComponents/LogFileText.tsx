import type { PropsWithChildren } from "react";
import React from "react";
import { ScrollView } from "react-native";

import { loadedOr } from "../../utility/asyncResult";
import { useLogPreview } from "../../utility/logManagementHelpers";
import StyledText from "./StyledText";

const LogFileText = ( {}: PropsWithChildren ) => {
  const logPreview = loadedOr( useLogPreview( ), null );

  if ( !logPreview ) {
    return null;
  }

  return (
    <ScrollView>
      <StyledText>{logPreview.text}</StyledText>
    </ScrollView>
  );
};

export default LogFileText;
