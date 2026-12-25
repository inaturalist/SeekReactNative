// The app adds every challenge released by today when it starts, and shows some cards in some months only.
// Only the date is fake, so timers run as usual; the setup goes back to the real date after each test.
const setToday = ( isoDate: string ) => jest.useFakeTimers( {
  now: new Date( isoDate ),
  doNotFake: [
    "hrtime",
    "nextTick",
    "performance",
    "queueMicrotask",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "requestIdleCallback",
    "cancelIdleCallback",
    "setImmediate",
    "clearImmediate",
    "setInterval",
    "clearInterval",
    "setTimeout",
    "clearTimeout",
  ],
} );

export { setToday };
