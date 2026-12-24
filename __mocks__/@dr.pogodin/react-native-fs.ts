import mockFs from "fs";

export const appendFile = jest.fn( );
export const CachesDirectoryPath = "caches/directory/path";
export const DocumentDirectoryPath = "document/directory/path";
export const TemporaryDirectoryPath = "temporary/directory/path";
// "large" is where Seek version 1 kept its photos; a new install has none
export const exists = jest.fn( async ( name: string ) => !name.includes( "sentinelFiles" ) && !name.includes( "/large/" ) );
export const moveFile = async ( ) => "testdata";
export const copyFile = async ( ) => "testdata";
export const copyAssetsFileIOS = async ( ) => "testdata";
export const stat = jest.fn( ( ) => ( {
  mtime: new Date(),
} ) );
export const readFile = jest.fn( ( ) => "testdata" );
export const readDir = jest.fn( async ( ) => ( [
  {
    ctime: new Date(),
    mtime: new Date(),
    name: "testdata",
  },
] ) );
export const writeFile = jest.fn( async ( filePath: string, contents: string, _encoding?: string ) => {
  mockFs.writeFile( filePath, contents, jest.fn( ) );
} );
export const mkdir = jest.fn( async ( filepath: string, _options?: unknown ) => {
  mockFs.mkdir( filepath, jest.fn( ) );
} );
export const unlink = jest.fn( async ( path: unknown = "" ) => {
  if ( !path ) return;
  if ( typeof ( path ) !== "string" ) return;
  mockFs.unlink( path, jest.fn( ) );
} );
