import React from "react";
import { View } from "react-native";

import { viewStyles } from "../../styles/settings";
import { useAppOrientation } from "../Providers/AppOrientationProvider";
import { useUser } from "../Providers/UserLoginProvider";
import AccountDeletion from "../UIComponents/AccountDeletion";
import DonateCard from "../UIComponents/Cards/DonateCard";
import ScrollWithHeader from "../UIComponents/Screens/ScrollWithHeader";
import CameraSettings from "./CameraSettings";
import LanguagePicker from "./LanguagePicker";
import SpeciesDetail from "./SpeciesDetail";

const SettingsScreen = ( ) => {
  const { isTablet } = useAppOrientation( );
  const { login } = useUser( );

  return (
    <ScrollWithHeader header="menu.settings" footer>
      <View
        style={[
          viewStyles.marginHorizontal,
          viewStyles.marginTop,
          isTablet && viewStyles.tabletContainer,
        ]}
      >
        <CameraSettings />
        <SpeciesDetail />
        <LanguagePicker />
        <DonateCard />
        {login ? <AccountDeletion /> : null}
      </View>
    </ScrollWithHeader>
  );
};

export default SettingsScreen;
