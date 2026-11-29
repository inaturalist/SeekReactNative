/**
 * Learn more about using TypeScript with React Navigation:
 * https://reactnavigation.org/docs/typescript/?config=dynamic
 */

import type { DrawerNavigationProp, DrawerScreenProps } from "@react-navigation/drawer";
import type {
  CompositeNavigationProp,
  CompositeScreenProps,
  NavigatorScreenParams,
} from "@react-navigation/native";
import type { StackNavigationProp, StackScreenProps } from "@react-navigation/stack";
import type { Region } from "react-native-maps";

// What LicensePhotos collects and hands to Signup
export interface SignupUser {
  email: string;
  preferred_observation_license: boolean | string | null;
  preferred_photo_license: boolean | string | null;
  pi_consent: boolean;
  data_transfer_consent: boolean;
}

// Note from the documentation:
// The type containing the mapping must be a type alias. It cannot be an interface.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type DrawerParamList = {
  Home: undefined;
  Achievements: undefined;
  Challenges: undefined;
  ChallengeDetails: undefined;
  Observations: undefined;
  iNatStats: undefined;
  About: undefined;
  Settings: undefined;
  Match: undefined;
  DebugEmailScreen: undefined;
  Species: undefined;
  SeekYearInReview: undefined;
  SeekYearInReviewMapScreen: { year: number; region: Region };
  Notifications: undefined;
};

// Note from the documentation:
// The type containing the mapping must be a type alias. It cannot be an interface.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Camera: undefined;
  Drawer: NavigatorScreenParams<DrawerParamList> | undefined;
  Post: undefined;
  PostStatus: undefined;
  LoginOrSignup: undefined;
  Login: undefined;
  Forgot: undefined;
  PasswordEmail: undefined;
  Age: undefined;
  Parent: undefined;
  ParentCheck: undefined;
  LicensePhotos: undefined;
  Signup: { user: SignupUser };
  LoginSuccess: undefined;
  TermsOfService: undefined;
  Privacy: undefined;
  CommunityGuidelines: undefined;
  RangeMap: undefined;
  Wikipedia: undefined;
  CameraHelp: undefined;
  Donation: undefined;
  PostingHelp: undefined;
  FullAnnouncement: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = StackScreenProps<RootStackParamList, T>;

export type DrawerStackScreenProps<T extends keyof DrawerParamList> =
  CompositeScreenProps<
    DrawerScreenProps<DrawerParamList, T>,
    RootStackScreenProps<"Drawer">
  >;

// Root screens a header back arrow can pop to; add a name here when a screen needs one
export type BackRoute = "Camera";

// Navigation for anything rendered inside the drawer: drawer screens plus the root stack above it
export type DrawerNavigation = CompositeNavigationProp<
  DrawerNavigationProp<DrawerParamList>,
  StackNavigationProp<RootStackParamList>
>;

// https://reactnavigation.org/docs/typescript/?config=dynamic#specifying-default-types-for-usenavigation-link-ref-etc
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}

