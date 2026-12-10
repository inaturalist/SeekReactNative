import type { ItemValue } from "@react-native-picker/picker/typings/Picker";

// themeVariant is a real iOS picker prop (see PickerIOS.d.ts) missing from the shared props type
declare module "@react-native-picker/picker/typings/Picker" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the type parameter has to match the library's declaration for the two to merge
  interface PickerProps<T = ItemValue> {
    themeVariant?: string;
  }
}
