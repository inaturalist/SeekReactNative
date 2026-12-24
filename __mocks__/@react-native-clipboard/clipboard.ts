import ClipboardMock from "@react-native-clipboard/clipboard/jest/clipboard-mock";

// The library mock is a CommonJS object; `export *` would drop the default export the app imports
export const { useClipboard } = ClipboardMock;
export default ClipboardMock;
