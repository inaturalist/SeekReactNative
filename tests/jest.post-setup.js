// Prevent fake timers from leaking between test files sharing a worker.
afterAll( () => {
  jest.useRealTimers();
  // the real Realm native binding keeps the event loop alive, so jest never exits
  jest.requireActual( "realm" ).shutdown( );
} );
