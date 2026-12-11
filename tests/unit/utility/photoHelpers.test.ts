jest.mock( "@dr.pogodin/react-native-fs", () => ( {
  appendFile: jest.fn(),
  ExternalStorageDirectoryPath: "/external",
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  stat: jest.fn(),
  unlink: jest.fn(),
} ) );

// the fake database is not a Realm instance, so open() is typed here, not as Realm.open
const mockOpen = jest.fn<Promise<object>, [unknown]>();
jest.mock( "realm", () => ( {
  __esModule: true,
  default: {
    open: ( config: unknown ) => mockOpen( config ),
    Object: class {},
  },
} ) );

jest.mock( "../../../i18n", () => ( {
  __esModule: true,
  default: { t: jest.fn( ( key: string ) => key ) },
} ) );

jest.mock( "../../../models/index", () => ( {} ) );
jest.mock( "../../../styles/global", () => ( { dimensions: { width: 400 } } ) );
jest.mock( "../../../utility/androidHelpers.android", () => ( {
  checkSavePermissions: jest.fn(),
} ) );
jest.mock( "../../../utility/dateHelpers", () => ( {
  formatHourMonthSecond: jest.fn(),
  formatYearMonthDay: jest.fn(),
  namePhotoByTime: jest.fn(),
  setISOTime: jest.fn(),
} ) );
jest.mock( "../../../utility/dirStorage", () => ( { dirPictures: "/pictures" } ) );
jest.mock( "../../../utility/logManagementHelpers", () => ( {
  ensureLogDirectory: jest.fn(),
  getTodayLogFilePath: jest.fn(),
} ) );

import ImageResizer from "@bam.tech/react-native-image-resizer";

import { replacePhoto, resizeImage } from "../../../utility/photoHelpers";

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

describe( "replacePhoto", () => {
  it( "updates the location of the edited observation", async () => {
    const observation = {
      latitude: 1,
      longitude: 2,
      taxon: { defaultPhoto: { backupUri: null, mediumUrl: null, lastUpdated: null } },
    };
    const realm = {
      write: ( callback: () => void ) => callback(),
      objects: () => ( { filtered: () => [observation] } ),
    };
    mockOpen.mockResolvedValue( realm );

    await replacePhoto( 1, { uri: "file:///new.jpg", latitude: 10, longitude: 20 } );
    await new Promise( setImmediate );

    expect( observation.latitude ).toBe( 10 );
    expect( observation.longitude ).toBe( 20 );
    expect( observation.taxon.defaultPhoto.mediumUrl ).toBe( "file:///new.jpg" );
  } );
} );
