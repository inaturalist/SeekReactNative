/**
 * Learn more about using TypeScript with React Navigation:
 * https://reactnavigation.org/docs/typescript/?config=dynamic
 */

import type { DrawerScreenProps } from "@react-navigation/drawer";
import type { CompositeScreenProps, NavigatorScreenParams } from "@react-navigation/native";
import type { StackScreenProps } from "@react-navigation/stack";
import type { Region } from "react-native-maps";

// What LicensePhotos collects and hands to Signup
export interface SignupUser {
  email: string;
  preferred_observation_license: boolean | string | null;
  preferred_photo_license: boolean | string | null;
  pi_consent: boolean;
  data_transfer_consent: boolean;
}

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- React Navigation param lists must be type aliases, not interfaces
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

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- React Navigation param lists must be type aliases, not interfaces
export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Camera: undefined;
  Drawer: NavigatorScreenParams<DrawerParamList> | undefined;
  Post: {
    commonName?: string | null;
    taxaId?: number | null;
    scientificName?: string | null;
  };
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
  // region can be the obs region or the user location, depending on nav
  RangeMap: { region: Region; id: number; seenDate: string | null };
  Wikipedia: { wikiUrl: string | null; scientificName: string };
  CameraHelp: undefined;
  Donation: { utmCampaign?: string } | undefined;
  PostingHelp: undefined;
  FullAnnouncement: { uri: string; loggedIn?: boolean };
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = StackScreenProps<RootStackParamList, T>;

export type DrawerStackScreenProps<T extends keyof DrawerParamList> =
  CompositeScreenProps<
    DrawerScreenProps<DrawerParamList, T>,
    RootStackScreenProps<"Drawer">
  >;

// Root screens a header back arrow can pop to; add a name here when a screen needs one
export type BackRoute = "Camera";

// https://reactnavigation.org/docs/typescript/?config=dynamic#specifying-default-types-for-usenavigation-link-ref-etc
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- React Navigation's documented global type augmentation
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the empty interface merges RootStackParamList into React Navigation's global type
    interface RootParamList extends RootStackParamList {}
  }
}

