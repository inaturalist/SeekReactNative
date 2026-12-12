// Jest mocks the libraries ship as untyped JavaScript; each stands in for the library's own API.

declare module "@react-native-community/netinfo/jest/netinfo-mock" {
  import type NetInfo from "@react-native-community/netinfo";

  const mock: typeof NetInfo;
  export default mock;
}

declare module "react-native-device-info/jest/react-native-device-info-mock" {
  import type DeviceInfo from "react-native-device-info";

  const mock: typeof DeviceInfo;
  export default mock;
}

declare module "@react-native-clipboard/clipboard/jest/clipboard-mock" {
  import type Clipboard from "@react-native-clipboard/clipboard";

  // the mock spreads the Clipboard API into named exports, so they are listed one by one
  export const getString: typeof Clipboard.getString;
  export const getImagePNG: typeof Clipboard.getImagePNG;
  export const getImageJPG: typeof Clipboard.getImageJPG;
  export const setImage: typeof Clipboard.setImage;
  export const setString: typeof Clipboard.setString;
  export const hasString: typeof Clipboard.hasString;
  export const hasImage: typeof Clipboard.hasImage;
  export const hasURL: typeof Clipboard.hasURL;
  export const addListener: typeof Clipboard.addListener;
  export const removeAllListeners: typeof Clipboard.removeAllListeners;
  export { useClipboard } from "@react-native-clipboard/clipboard";
}
