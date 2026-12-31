# Seek App Version 2.x

[Seek](https://www.inaturalist.org/pages/seek_app) is an app for identifying plants and animals. It is available on iOS and Android., if you'd like to help out, please see [CONTRIBUTING](https://github.com/inaturalist/SeekReactNative/blob/main/CONTRIBUTING.md).

## Requirements
* [Android and iOS environment setup](https://reactnative.dev/docs/environment-setup) described in the RN docs
* [Android NDK and cmake setup](https://developer.android.com/studio/projects/install-ndk) described in the Android developer docs
## Installation
1. Make sure you're running the Node version specified in `.nvmrc`. Realm only works with certain versions of Node, so you will need this for local data storage.
2. Install dependencies with `npm install`
3. If building for iOS, run `npx pod-install` from within the `ios` directory.

## Setup files
1. Go to `android/app/src/main/res/values` and rename `config.example.xml` to `config.xml` (and change its values to match your API keys)
2. Rename `config.example.ts` to `config.ts` and change the JWT secret and OAuth credentials.
   - If you have a `config.js` from before the TypeScript switch, move its values into `config.ts` and delete `config.js`. Metro resolves `config.js` before `config.ts`, so the app keeps loading the old file while the type-check reads the new one.
   - **Debug builds** (`npm run ios` / `npm run android`) connect to **iNaturalist staging** automatically.
   - Add optional `stagingJwtSecret`, `stagingAppId`, and `stagingAppSecret` in `config.ts` for staging login and anonymous API access. If omitted, the production values are used as a fallback.
   - **Release builds** always use production (`jwtSecret`, `appId`, `appSecret`).
3. Add AR Camera model and taxonomy files.
    1. Add the example model files by executing `npm run add-example-model`. If that does not work continue with the next steps.
    1. If the download script fails: The sample model files are available in the latest release in this [`repository`](https://github.com/inaturalist/model-files).
    1. On Android, these files are named `INatVision_Small_2_fact256_8bit.tflite`, `INatGeomodel_Small_2_8bit.tflite` and `taxonomy.csv`. Create a camera folder within Android assets (i.e. `android/app/src/debug/assets/camera`) and place the files there.
    1. On iOS, these files are named `smallINatVision_Small_2_fact256_8bit.mlmodel`, `INatGeomodel_Small_2_8bit.mlmodel` and `taxonomy.csv`, but need to be renamed to `optimized_model_v2_30.mlmodel`, `geomodel_v2_30.mlmodel` and `taxonomy_v2_30.csv`, respectively, and placed in the `ios` folder. The Xcode project already references them as resources.
    1. Unzip the common names file `commonNames.tar.gz` into `utility/commonNames` to allow the AR camera to load common names in localized languages.
    1. Copy `commonNamesIndex.example` from the utility directory to a new index.ts file into the new directory `utility/commonNames`.
5. For Fastlane, add `.env` file and corresponding JSON_KEY_ANDROID file, following example in `.env.example`.
6. Add `local.properties` file to `android` folder with correct sdk path to build on an Android device.

## Run build
1. Run `npm start`
2. Build locally to a device or simulator by running `npm run ios` or `npm run android`

## Manual Linking
Most third-party libraries use autolinking as of [React Native 0.60.0](https://facebook.github.io/react-native/blog/2019/07/03/version-60#native-modules-are-now-autolinked). Any exceptions are listed in the `react-native.config.js` file.

### Rozenite (React Native DevTools plugins)
You may optionally, as an environment variable, set the Rozenite env var to enable the Rozenite React Native DevTools plugins: `WITH_ROZENITE=true npm start`. This makes the installed Rozenite plugins available in React Native DevTools in their respective tabs.

## Tests
We currently have three kinds of tests:

1. `tests/integration`: Tests the rendered app as a user sees it, and the factories for its data. `renderApp` from `tests/helpers/renderApp.tsx` opens a screen inside the real providers and navigator, over an in-memory local collection. Only the network (`tests/helpers/fakeApi.ts`) and native modules are faked. Fill the local collection with `seedLocalCollection` and the factories in `tests/factories.ts`.
2. `tests/unit`: Tests only specific modules, like a single component, or a hook.
3. `e2e`: Tests user interactions on the finished app build running on the iOS simulator (see below).

### Unit tests & integration tests
We're using [Jest](https://jestjs.io/) and [React Native Testing Library](https://callstack.github.io/react-native-testing-library/) for most of our tests.

```bash
# Run all tests
npm test

# Run only the tests related to files changed since origin/main (including uncommitted changes); `git fetch` first
npm run test:changed
```

### Recorded server answers
`tests/unit/api/contract.test.ts` runs the `api` modules against answers of the real iNaturalist server, saved in `tests/fixtures/api`. Refresh them by hand, never in CI:

```bash
npm run api:record
```

Then run `npm run check`: the type-check fails when a type no longer matches an answer, the tests when the code can't handle one. Answers that need a login or change something on the server are written by hand in `byHand.ts`, so update those from the server's source.

### Before pushing
`npm run check` looks for unused files, exports and packages, then runs lint, the type-check, and the unit and integration tests, and fails if any of them fails. Delete what `npm run unused` reports. Only a file or package that a tool, native code or a person needs goes in `knip.jsonc`, with the reason. CI runs the same command, with `config.example.ts` copied to `config.ts` and the common-names dictionaries mocked.

### Mutation testing
`npm run test:mutation` checks the tests: it breaks the domain logic (dates, photo data, challenges, badges and parsers) in one place at a time and lists the breaks that no test notices, as a score and in `reports/mutation/mutation.html`. All files take hours, so give it one: `npm run test:mutation -- --mutate utility/taxonId.ts`. A listed break needs a test, or its code can go. CI runs all of it once a week and shows the result in the run's summary. It never blocks a pull request.

### E2E tests
We're using [Detox](https://wix.github.io/Detox/docs/19.x/) for E2E tests. If you want to run the e2e tests on your local machine (MacOS only), make sure you fulfill the RN development requirements, see above, and also follow the test-specific [environment setup](https://wix.github.io/Detox/docs/19.x/introduction/ios-dev-env/).

```bash
# Build the app and run the tests
npm run e2e:ios
```

If you have built the app already for a previous test, and just want to run an updated test without changing the app code, you can run `npm run e2e:test:ios`, with the path of a test file to run only that one.

Each `e2e/*.test.ts` file is one journey of a new user. The tests delete the app from the simulator first. They never reach iNaturalist: the app talks to `e2e/fakeServer.ts`, which gives the saved answers in `tests/fixtures/api`.

If you are running into some issues after the tests have been working for some time, try updating `applesimutils` with `brew update && brew upgrade applesimutils`.

## Troubleshooting
1. One common issue in React Native involves libraries not being found by the bundler. If this happens, try `npx react-native clean-project` to clear caches and reinstall node_modules and pods.

## Translations
We do our translations on Crowdin. Head over to https://crowdin.com/project/seek and create an account, and you can start suggesting translations there. We regularly export translations from Crowdin and import them to this project.

## Adding New Locales

When a language is at least 20% translated on Crowdin, follow these steps to enable it in the app.

1. Import translation files into `i18n.ts`.
2. Add localized names to `utility/dictionaries/languageDict.js` for users to be able to choose a locale in settings.
3. Import languages in `utility/dateHelpers.js` so date strings can be correctly translated.
4. Use staging to add new locales to `seek_common_names.rb`.
5. Generate a compressed `commonNames.tar.gz` directory via staging and copy it to your local machine
6. Spot check that common name translations look correct, then overwrite existing files in `utility/commonNames`.
7. If needed, load additional files via `addCommonNamesFromFile` function in `utility/commonNamesHelpers.js`.

## Releasing a new version
1. Write release notes based on commits since the last release. Try to keep them brief but emphasize what's new and what's fixed. Just keep them in a text editor; you'll save them at a later step.
1. Edit `package.json`, `ios/Seek/Info.plist`, `android/app/build.gradle` to update the version per semantic versioning rules: bump the patch version if the only changes were bug fixes, bump minor version if there were new features, and bump the major version if the app was completely re-written or can't import data from previous versions.
1. `npm install` to set the version in `package-lock.json`
1. Commit changes
1. Bump the build numbers manually
1. Commit changes
1. `bundle exec fastlane android internal`
1. `bundle exec fastlane ios beta`
1. `bundle exec fastlane android build_apk`
1. You need to make a tag before next step following the previous pattern
1. `bundle exec fastlane github_release`
