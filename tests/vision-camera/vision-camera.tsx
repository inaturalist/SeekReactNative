import {
  copyAssetsFileIOS,
  TemporaryDirectoryPath,
} from "@dr.pogodin/react-native-fs";
import { CameraRoll } from "@react-native-camera-roll/camera-roll";
import React from "react";
import { View } from "react-native";

const mockFrame = {
  isValid: true,
  width: 1920,
  height: 1080,
  bytesPerRow: 1920,
  planesCount: 1,
  isMirrored: false,
  timestamp: 0,
  orientation: "portrait",
  pixelFormat: "yuv",
  // Returns a fake ArrayBuffer
  toArrayBuffer: () => new ArrayBuffer( 1920 * 1080 ),
  toString: () => "Frame",
  getNativeBuffer: () => ( {
    // Returns a fake pointer
    pointer: 0,
    delete: () => null,
  } ),
  incrementRefCount: () => null,
  decrementRefCount: () => null,
  dispose: () => null,
};

const style = { flex: 1, backgroundColor: "red" };

interface MockCameraProps {
  outputs?: ( { onFrame?: ( frame: typeof mockFrame ) => void } | undefined )[];
}

export class mockCamera extends React.PureComponent<MockCameraProps> {
  static async getAvailableCameraDevices() {
    return [
      {
        position: "back",
      },
    ];
  }

  static getCameraPermissionStatus() {
    return "granted";
  }

  /*
    Every time the component updates we invoke the frame output's onFrame callback
    with a mocked frame that does not include any kind of image data at all.
    Running it only on component update means it only is called a few times and not
    every second (or so - depending on fps). This is enough to satisfy the e2e test
    though because the mocked prediction needs to appear only once to be found by the
    test matcher. I tried running it with a timer every second but since it never idles
    the test never finishes.
  */
  componentDidUpdate() {
    const { outputs } = this.props;
    outputs?.forEach( ( output ) => {
      output?.onFrame?.( mockFrame );
    } );
  }

  render() {
    return <View testID="mock-camera" style={style} />;
  }
}

export const mockSortDevices = ( _left: unknown, _right: unknown ) => 1;

const mockDevice = {
  devices: ["wide-angle-camera"],
  hasFlash: true,
  hasTorch: true,
  id: "1",
  isMultiCam: true,
  maxZoom: 12.931958198547363,
  minZoom: 1,
  name: "front (1)",
  neutralZoom: 1,
  position: "front",
  supportsDepthCapture: false,
  supportsFocus: true,
  supportsFocusMetering: true,
  supportsLowLightBoost: false,
  supportsParallelVideoProcessing: true,
  supportsRawCapture: true,
};

// Stable identities. A fresh object or function on each call changes hook
// dependencies (camera focus reset, location permission) and re-renders forever,
// so Detox never sees the app go idle.
export const mockUseCameraDevice = ( _deviceType: unknown ) => mockDevice;

const mockCameraPermission = {
  hasPermission: true,
  requestPermission: async () => true,
  status: "granted",
};

export const mockUseCameraPermission = () => mockCameraPermission;

const mockLocation = {
  hasPermission: true,
  requestPermission: async () => true,
  currentLocation: undefined,
};

export const mockUseLocation = () => mockLocation;

const mockAsyncRunner = {
  runAsync: ( cb: () => void ) => {
    cb();
    return true;
  },
};

export const mockUseAsyncRunner = () => mockAsyncRunner;

export const mockUseFrameOutput = <T, >( options: T ) => options;

const mockCapturePhotoToFile = async (
  _settings: unknown,
  callbacks: { onDidCapturePhoto?: () => void } = {},
) => {
  // TODO: this only works on iOS
  return CameraRoll.getPhotos( {
    first: 20,
    assetType: "Photos",
  } )
    .then( async ( r ) => {
      /*
        Basically, here, we are reading the newest twenty photos from the simulators gallery
        and return the oldest one of those. Copy it to a new path and treat it as a new photo.
      */
      const testPhoto = r.edges[r.edges.length - 1].node.image;
      let oldUri = testPhoto.uri;
      if ( testPhoto.uri.includes( "ph://" ) ) {
        let id = testPhoto.uri.replace( "ph://", "" );
        id = id.substring( 0, id.indexOf( "/" ) );
        oldUri = `assets-library://asset/asset.jpg?id=${id}&ext=jpg`;
        console.log( `Converted file uri to ${oldUri}` );
      }
      const encodedUri = encodeURI( oldUri );
      const destPath = `${TemporaryDirectoryPath}temp.jpg`;
      const newPath = await copyAssetsFileIOS(
        encodedUri,
        destPath,
        0,
        0
      );
      const photo = { uri: newPath, predictions: [] };
      if ( typeof photo !== "object" ) {
        console.log( "photo is not an object", typeof photo );
        return null;
      }
      // Not sure if this is required
      callbacks.onDidCapturePhoto?.();
      return {
        ...testPhoto,
        filePath: newPath,
        path: newPath,
        metadata: {
          Orientation: testPhoto.orientation,
        },
      };
    } )
    .catch( ( err ) => {
      console.log( "Error getting photos", err );
      return null;
    } );
};

const mockPhotoOutput = {
  capturePhotoToFile: mockCapturePhotoToFile,
};

export const mockUsePhotoOutput = () => mockPhotoOutput;
