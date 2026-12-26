import AsyncStorage from "@react-native-async-storage/async-storage";

// the next write to device storage fails
const failNextStorageWrite = ( ) => jest.spyOn( AsyncStorage, "setItem" ).mockRejectedValueOnce( new Error( "Storage is full" ) );

export { failNextStorageWrite };
