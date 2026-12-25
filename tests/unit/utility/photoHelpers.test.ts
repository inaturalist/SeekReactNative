jest.mock( "@dr.pogodin/react-native-fs", () => ( {
  appendFile: jest.fn(),
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  stat: jest.fn(),
  unlink: jest.fn(),
} ) );

jest.mock( "../../../i18n", () => ( {
  __esModule: true,
  default: { t: jest.fn( ( key: string ) => key ) },
} ) );

jest.mock( "../../../styles/global", () => ( { dimensions: { width: 400 } } ) );
jest.mock( "../../../utility/dateHelpers", () => ( {
  formatHourMonthSecond: jest.fn(),
  formatYearMonthDay: jest.fn(),
  namePhotoByTime: jest.fn(),
} ) );
jest.mock( "../../../utility/dirStorage", () => ( { dirPictures: "/pictures" } ) );
jest.mock( "../../../utility/logManagementHelpers", () => ( {
  ensureLogDirectory: jest.fn(),
  getTodayLogFilePath: jest.fn(),
} ) );

import ImageResizer from "@bam.tech/react-native-image-resizer";
import { mkdir, moveFile } from "@dr.pogodin/react-native-fs";

import { createBackupUri, resizeImage } from "../../../utility/photoHelpers";

describe( "resizeImage", () => {
  beforeEach( () => {
    jest.mocked( ImageResizer.createResizedImage ).mockClear();
  } );

  it( "prefixes bare absolute paths with file:// for the resizer", async () => {
    const barePath = "/data/user/0/org.inaturalist.seek/cache/photo.jpg";
    await resizeImage( barePath, 2048 );

    expect( jest.mocked( ImageResizer.createResizedImage ).mock.calls[0][0] ).toBe(
      `file://${barePath}`,
    );
  } );

  it( "passes file:// URIs through unchanged", async () => {
    const uri = "file:///already/prefixed.jpg";
    await resizeImage( uri, 2048 );

    expect( jest.mocked( ImageResizer.createResizedImage ).mock.calls[0][0] ).toBe( uri );
  } );

  it( "passes content:// URIs through unchanged", async () => {
    const uri = "content://media/123";
    await resizeImage( uri, 2048 );

    expect( jest.mocked( ImageResizer.createResizedImage ).mock.calls[0][0] ).toBe( uri );
  } );

  it( "passes ph:// URIs through unchanged", async () => {
    const uri = "ph://asset";
    await resizeImage( uri, 2048 );

    expect( jest.mocked( ImageResizer.createResizedImage ).mock.calls[0][0] ).toBe( uri );
  } );
} );

describe( "createBackupUri", () => {
  it( "returns no path when the photo could not be moved there", async () => {
    jest.mocked( ImageResizer.createResizedImage )
      .mockResolvedValue( { path: "/small.jpg", uri: "file:///small.jpg", size: 1, name: "small.jpg", width: 1, height: 1 } );
    jest.mocked( mkdir ).mockResolvedValue( undefined );
    jest.mocked( moveFile ).mockRejectedValueOnce( new Error( "No space left on device" ) );

    expect( await createBackupUri( "file:///photo.jpg" ) ).toBeNull();
  } );
} );
