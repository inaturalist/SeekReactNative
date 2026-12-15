import Decompress from "decompress";
import { promises as fs } from "fs";
import { DownloaderHelper } from "node-downloader-helper";
import path from "path";
import { fileURLToPath } from "url";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

// Node runs this file as an ES module, which has no __dirname
const __dirname = path.dirname( fileURLToPath( import.meta.url ) );

const binariesBaseDir =
  "https://github.com/inaturalist/model-files/releases/download/v25.01.15";

const androidExt = "tflite";
const iosExt = "mlmodel";
const cvModelFilename = "INatVision_Small_2_fact256_8bit";
const geomodelFilename = "INatGeomodel_Small_2_8bit";

const androidCV = `${binariesBaseDir}/${cvModelFilename}.${androidExt}`;
const iosCV = `${binariesBaseDir}/${cvModelFilename}.${iosExt}`;
const androidGeo = `${binariesBaseDir}/${geomodelFilename}.${androidExt}`;
const iosGeo = `${binariesBaseDir}/${geomodelFilename}.${iosExt}`;
const taxonomyCSV = `${binariesBaseDir}/taxonomy.csv`;

const downloadAndroid = async ( argv: { androidFlavor?: string } ) => {
  const androidFlavor = argv.androidFlavor || "debug";
  const androidDestination = path.join(
    __dirname,
    "..",
    "android",
    "app",
    "src",
    androidFlavor,
    "assets",
    "camera"
  );

  const androidModel = path.join(
    androidDestination,
    `${cvModelFilename}.${androidExt}`
  );

  console.log( "Checking android model files..." );
  let exist = true;
  try {
    await fs.access( androidModel );
  } catch ( _ ) {
    exist = false;
  }

  if ( exist ) {
    console.log( "Android model exist!" );
    return;
  }

  console.log(
    `Android model files missing, downloading from '${binariesBaseDir}'...`
  );

  await fs.mkdir( androidDestination, { recursive: true } );

  const dl = new DownloaderHelper( androidCV, androidDestination );
  dl.on( "end", () => console.log( "Download Completed" ) );
  dl.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );
  const dl2 = new DownloaderHelper( androidGeo, androidDestination );
  dl2.on( "end", () => console.log( "Download Completed" ) );
  dl2.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl2.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );
  const dl3 = new DownloaderHelper( taxonomyCSV, androidDestination );
  dl3.on( "end", () => console.log( "Download Completed" ) );
  dl3.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl3.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );

  console.log( "Android done!" );
};

const downloadIOS = async () => {
  const iosDestination = path.join( __dirname, "..", "ios" );
  const iosModelFilename = "optimized_model_v2_30.mlmodel";
  const iosTaxonomyFilename = "taxonomy_v2_30.csv";
  const iosModel = path.join( iosDestination, iosModelFilename );

  console.log( "Checking ios model files..." );
  let exist = true;
  try {
    await fs.access( iosModel );
  } catch ( _ ) {
    exist = false;
  }

  if ( exist ) {
    console.log( "ios model exist!" );
    // iOS used to read taxonomy_v2_30.json; it now reads the same .csv as Android
    try {
      await fs.access( path.join( iosDestination, iosTaxonomyFilename ) );
    } catch ( _ ) {
      console.warn(
        `ios/${iosTaxonomyFilename} is missing. Add the taxonomy.csv that belongs to your model `
        + `(the same file Android uses), or delete ios/${iosModelFilename} and run this script again.`
      );
    }
    return;
  }

  console.log(
    `iOS Model files missing, downloading from '${binariesBaseDir}'...`
  );

  await fs.mkdir( iosDestination, { recursive: true } );

  const dl = new DownloaderHelper( iosCV, iosDestination, {
    fileName: iosModelFilename,
  } );
  dl.on( "end", () => console.log( "Download Completed" ) );
  dl.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );
  const dl2 = new DownloaderHelper( iosGeo, iosDestination, {
    fileName: "geomodel_v2_30.mlmodel",
  } );
  dl2.on( "end", () => console.log( "Download Completed" ) );
  dl2.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl2.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );
  const dl3 = new DownloaderHelper( taxonomyCSV, iosDestination, {
    fileName: iosTaxonomyFilename,
  } );
  dl3.on( "end", () => console.log( "Download Completed" ) );
  dl3.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl3.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded!" );

  console.log( "iOS done!" );
};

const downloadCommonNames = async () => {
  const zipName = "commonNames.tar.gz";
  const destination = path.join( __dirname, "..", "utility", "commonNames" );
  const zipPath = path.join( destination, zipName );

  const commonNamesDict0 = path.join( destination, "commonNamesDict-0.js" );

  console.log( "Checking if common names file 0 exists ..." );
  let exist = true;
  try {
    await fs.access( commonNamesDict0 );
  } catch ( _ ) {
    exist = false;
  }

  if ( exist ) {
    console.log( "Common names file 0 exists!" );
    return;
  }

  console.log( `Common names file missing, downloading from '${binariesBaseDir}'...` );

  await fs.mkdir( destination, { recursive: true } );

  const dl = new DownloaderHelper(
    `${binariesBaseDir}/${zipName}`,
    destination
  );
  dl.on( "end", () => console.log( "Download Completed" ) );
  dl.on( "error", ( err ) => console.log( "Download Failed", err ) );
  await dl.start().catch( ( err ) => console.error( err ) );
  console.log( "Downloaded! Start unzipping." );

  await Decompress( zipPath, destination )
    .then( () => {
      console.log( "Done Unzipping!" );
    } )
    .catch( ( error ) => console.log( error ) );

  console.log( "Common names extracted!" );

  // Copy example index file to the new common names folder
  const utility = path.join( __dirname, "..", "utility" );
  const exampleIndex = path.join( utility, "commonNamesIndex.example" );
  const index = path.join( destination, "index.ts" );
  await fs.copyFile( exampleIndex, index );

};

// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- reading .argv at the end of the chain runs the CLI
yargs( hideBin( process.argv ) )
  .usage( "Usage: $0 [args]" )
  .option( "androidFlavor", {
    alias: "f",
    type: "string",
    description: "Android flavor to download model files into",
  } )
  .command(
    "$0",
    "Download example model files if not present",

    () => {},
    async ( argv ) => {
      await downloadAndroid( argv );
      await downloadIOS();
      await downloadCommonNames();
    }
  )
  .help().argv;
