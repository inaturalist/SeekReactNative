declare module "react-native-check-app-install" {
  export const AppInstalledChecker: {
    isAppInstalledAndroid: ( packageId: string ) => Promise<boolean>;
  };
}
