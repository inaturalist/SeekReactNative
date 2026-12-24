import type { InitialState } from "@react-navigation/native";
import { NavigationContainer } from "@react-navigation/native";
import type { StackCardInterpolationProps } from "@react-navigation/stack";
import { CardStyleInterpolators, createStackNavigator } from "@react-navigation/stack";
import { useReactNavigationDevTools } from "@rozenite/react-navigation-plugin";
import React, { useRef } from "react";

import CommunityGuidelines from "../Auth/CommunityGuidelines";
import ForgotPasswordScreen from "../Auth/Login/ForgotPasswordScreen";
import LoginScreen from "../Auth/Login/LoginScreen";
import LoginSuccessScreen from "../Auth/Login/LoginSuccessScreen";
import PasswordEmailScreen from "../Auth/Login/PasswordEmailScreen";
import LoginOrSignupScreen from "../Auth/LoginOrSignupScreen";
import PrivacyPolicyScreen from "../Auth/PrivacyPolicyScreen";
import AgeVerifyScreen from "../Auth/Signup/AgeVerifyScreen";
import LicensePhotosScreen from "../Auth/Signup/LicensePhotosScreen";
import ParentalConsentScreen from "../Auth/Signup/ParentalConsentScreen";
import ParentCheckEmailScreen from "../Auth/Signup/ParentCheckEmailScreen";
import SignUpScreen from "../Auth/Signup/SignUpScreen";
import TermsOfServiceScreen from "../Auth/TermsOfServiceScreen";
import ARCamera from "../Camera/ARCamera/ARCamera";
import CameraHelp from "../Camera/CameraHelpScreen";
import Donation from "../Donation";
import FullAnnouncement from "../FullWebView/FullAnnouncement";
import Onboarding from "../Onboarding/OnboardingScreen";
import PostingHelp from "../PostToiNat/PostingHelpScreen";
import Post from "../PostToiNat/PostScreen";
import PostStatus from "../PostToiNat/PostStatus";
import RangeMap from "../Species/OnlineOnlyCards/RangeMap";
import Wikipedia from "../Species/WikipediaView";
import Splash from "../Splash";
import useAppLog from "./hooks/useAppLog";
import Drawer from "./SideDrawer";
import type { RootStackParamList } from "./types";

const forFade = ( { current }: StackCardInterpolationProps ) => ( { cardStyle: { opacity: current.progress } } );

const config = { headerShown: false } as const;

const defaultConfig = { ...config, cardStyleInterpolator: forFade } as const;
const verticalConfig = { ...config, cardStyleInterpolator: CardStyleInterpolators.forVerticalIOS } as const;
// animation is off for resetting screen from AR Camera
const drawerConfig = { ...config,  animation: "none" } as const;

const screenOptions = { gestureEnabled: false } as const;
const modal = { presentation: "modal" } as const;

const Stack = createStackNavigator<RootStackParamList>( );

interface Props {
  // where to start instead of the splash screen, for integration tests
  initialState?: InitialState;
}

const App = ( { initialState }: Props ) => {
  useAppLog( );

  const navigationRef = useRef( null );
  // Enable React Navigation DevTools in development
  useReactNavigationDevTools( { ref: navigationRef } );
  
  return (
    <NavigationContainer ref={navigationRef} initialState={initialState}>
      <Stack.Navigator >
        <Stack.Group screenOptions={screenOptions}>
          <Stack.Screen name="Splash" component={Splash} options={defaultConfig} />
          <Stack.Screen name="Onboarding" component={Onboarding} options={defaultConfig} />
          <Stack.Screen name="Camera" component={ARCamera} options={verticalConfig} />
          <Stack.Screen name="Drawer" component={Drawer} options={drawerConfig} />
          <Stack.Screen name="Post" component={Post} options={defaultConfig} />
          <Stack.Screen name="PostStatus" component={PostStatus} options={defaultConfig} />
          <Stack.Screen name="LoginOrSignup" component={LoginOrSignupScreen} options={defaultConfig} />
          <Stack.Screen name="Login" component={LoginScreen} options={defaultConfig} />
          <Stack.Screen name="Forgot" component={ForgotPasswordScreen} options={defaultConfig} />
          <Stack.Screen name="PasswordEmail" component={PasswordEmailScreen} options={defaultConfig} />
          <Stack.Screen name="Age" component={AgeVerifyScreen} options={defaultConfig} />
          <Stack.Screen name="Parent" component={ParentalConsentScreen} options={defaultConfig} />
          <Stack.Screen name="ParentCheck" component={ParentCheckEmailScreen} options={defaultConfig} />
          <Stack.Screen name="LicensePhotos" component={LicensePhotosScreen} options={defaultConfig} />
          <Stack.Screen name="Signup" component={SignUpScreen} options={defaultConfig} />
          <Stack.Screen name="LoginSuccess" component={LoginSuccessScreen} options={defaultConfig} />
      </Stack.Group>
        <Stack.Group screenOptions={modal}>
          <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} options={defaultConfig} />
          <Stack.Screen name="Privacy" component={PrivacyPolicyScreen} options={defaultConfig} />
          <Stack.Screen
            name="CommunityGuidelines"
            component={CommunityGuidelines}
            options={defaultConfig}
          />
          <Stack.Screen name="RangeMap" component={RangeMap} options={defaultConfig} />
          <Stack.Screen name="Wikipedia" component={Wikipedia} options={verticalConfig} />
          <Stack.Screen name="CameraHelp" component={CameraHelp} options={defaultConfig} />
          <Stack.Screen name="Donation" component={Donation} options={verticalConfig} />
          <Stack.Screen name="PostingHelp" component={PostingHelp} options={defaultConfig} />
          <Stack.Screen
            name="FullAnnouncement"
            component={FullAnnouncement}
            options={verticalConfig}
          />
        </Stack.Group>
      </Stack.Navigator>
    </NavigationContainer>
);};

export default App;
