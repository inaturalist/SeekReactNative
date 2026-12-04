import type { ItemValue } from "@react-native-picker/picker/typings/Picker";

// themeVariant is a real iOS picker prop (see PickerIOS.d.ts) missing from the shared props type
declare module "@react-native-picker/picker/typings/Picker" {
  // the type parameter has to match the library's declaration for the two to merge
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface PickerProps<T = ItemValue> {
    themeVariant?: string;
  }
}
