import {
  mockCamera,
  mockSortDevices,
  mockUseAsyncRunner,
  mockUseCameraDevice,
  mockUseCameraPermission,
  mockUseFrameOutput,
  mockUsePhotoOutput,
} from "tests/vision-camera/vision-camera";

export const Camera = mockCamera;
export const CommonResolutions = { HIGHEST_16_9: { width: 9000, height: 16000 } };
export const sortDevices = mockSortDevices;
export const useAsyncRunner = mockUseAsyncRunner;
export const useCameraDevice = mockUseCameraDevice;
export const useCameraPermission = mockUseCameraPermission;
export const useFrameOutput = mockUseFrameOutput;
export const usePhotoOutput = mockUsePhotoOutput;
