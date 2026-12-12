import type * as ReactNative from "react-native";

const MockWebView = jest.requireActual<typeof ReactNative>( "react-native" ).View;

export const WebView = MockWebView;
export default MockWebView;
