import { PermissionsAndroid, Platform } from "react-native";

const { ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION } = PermissionsAndroid.PERMISSIONS;

const onlyCheckLocationPermissions = async ( ): Promise<boolean> => {
  try {
    // On Android 12+ the user may grant only approximate (coarse) location,
    // leaving fine location denied. Either is sufficient for our use cases.
    const fine = await PermissionsAndroid.check( ACCESS_FINE_LOCATION );
    if ( fine ) return true;
    return await PermissionsAndroid.check( ACCESS_COARSE_LOCATION );
  } catch ( _err ) {
    return false;
  }
};

const checkLocationPermissions = async ( ): Promise<boolean> => {
  try {
    const results = await PermissionsAndroid.requestMultiple( [
      ACCESS_FINE_LOCATION,
      ACCESS_COARSE_LOCATION,
    ] );
    const { GRANTED } = PermissionsAndroid.RESULTS;
    return (
      results[ACCESS_FINE_LOCATION] === GRANTED
      || results[ACCESS_COARSE_LOCATION] === GRANTED
    );
  } catch ( _err ) {
    return false;
  }
};

const checkSavePermissions = async ( ): Promise<boolean | string> => {
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;

  const usesAndroid10Permissions = Platform.OS === "android" && Platform.Version <= 29;

  try {
    let granted;
    // Check for Android SDK version, if higher than 29, request READ_MEDIA_IMAGES instead
    if ( usesAndroid10Permissions ) {
      granted = await PermissionsAndroid.request( PERMISSIONS.WRITE_EXTERNAL_STORAGE );
    } else {
      granted = await PermissionsAndroid.request( PERMISSIONS.READ_MEDIA_IMAGES );
    }
    if ( granted === RESULTS.GRANTED ) {
      return true;
    }
    return "gallery";
  } catch ( _e ) {
    return false;
  }
};

const requestGalleryMediaPermissions = async ( ): Promise<void> => {
  if ( Platform.OS !== "android" ) {
    return;
  }

  const { PERMISSIONS } = PermissionsAndroid;
  const permissions = [PERMISSIONS.ACCESS_MEDIA_LOCATION];

  if ( Platform.Version <= 29 ) {
    permissions.push( PERMISSIONS.WRITE_EXTERNAL_STORAGE );
  } else if ( Platform.Version >= 33 ) {
    permissions.push( PERMISSIONS.READ_MEDIA_IMAGES );
  } else {
    permissions.push( PERMISSIONS.READ_EXTERNAL_STORAGE );
  }

  try {
    await PermissionsAndroid.requestMultiple( permissions );
  } catch ( e ) {
    // Do not block gallery import if permission request fails; GPS may be missing.
    console.error( "Failed to request gallery media permissions:", e );
  }
};

export {
  checkLocationPermissions,
  checkSavePermissions,
  onlyCheckLocationPermissions,
  requestGalleryMediaPermissions,
};
