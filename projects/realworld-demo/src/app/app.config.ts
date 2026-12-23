import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    // Component input binding (ticket 13): a route's params and data bind
    // to the screen's inputs — the Profile screen reads its route's username
    // and view through inputs, never by reaching into the router.
    provideRouter(routes, withComponentInputBinding()),
  ],
};
