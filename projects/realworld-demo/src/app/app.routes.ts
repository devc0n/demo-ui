import { Routes } from '@angular/router';
import { PlaceholderScreen } from './placeholder-screen/placeholder-screen';

/**
 * The app's route table. The root placeholder (ticket 02) gives way to the
 * home feed with ticket 07; the sign-in and sign-up routes (ticket 03) are
 * what the shell's header navigation targets. RealWorld's canonical feature
 * routes lazy-load their screens, keeping this initial chunk small.
 */
export const routes: Routes = [
  { path: '', component: PlaceholderScreen },
  {
    path: 'login',
    loadComponent: () => import('./login-screen/login-screen').then((m) => m.LoginScreen),
  },
  {
    path: 'register',
    loadComponent: () => import('./register-screen/register-screen').then((m) => m.RegisterScreen),
  },
];
