import { Routes } from '@angular/router';
import { PlaceholderScreen } from './placeholder-screen/placeholder-screen';

/**
 * The app's route table (ticket 02): the placeholder screen at the root is
 * the whole surface for now. RealWorld feature routes (Home, Sign-in, ...)
 * land with the feature tickets and join here, lazy-loaded, to keep this
 * initial chunk small.
 */
export const routes: Routes = [{ path: '', component: PlaceholderScreen }];
