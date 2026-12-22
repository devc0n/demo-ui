import { Routes } from '@angular/router';
import { authGuard } from './session/auth-guard';

/**
 * The app's route table. The root route (ticket 07) lazy-loads the home
 * feed — the Article list every visitor lands on; the sign-in and sign-up
 * routes (ticket 03) are what the shell's header navigation targets.
 * Settings is guarded by the session: only a signed-in visitor reaches it
 * (ticket 06), and the real settings screen lands with ticket 12. The
 * editor (ticket 10) is guarded the same way: only a signed-in visitor
 * writes or revises articles — at /editor a new article is written, at
 * /editor/:slug an existing one is revised. The article detail (ticket 08)
 * reads one Article at /articles/:slug, open to every visitor: reading
 * asks for no session. The Profile (ticket 13) shows one user's public
 * face at /profile/:username — the Articles they wrote by default, the
 * Articles they favorited at the favorites sub-route — and likewise asks
 * for no session. RealWorld's canonical feature routes lazy-load
 * their screens, keeping this initial chunk small.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home-screen/home-screen').then((m) => m.HomeScreen),
  },
  {
    path: 'login',
    loadComponent: () => import('./login-screen/login-screen').then((m) => m.LoginScreen),
  },
  {
    path: 'register',
    loadComponent: () => import('./register-screen/register-screen').then((m) => m.RegisterScreen),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () => import('./settings-screen/settings-screen').then((m) => m.SettingsScreen),
  },
  {
    path: 'editor',
    canActivate: [authGuard],
    loadComponent: () => import('./editor-screen/editor-screen').then((m) => m.EditorScreen),
  },
  {
    path: 'editor/:slug',
    canActivate: [authGuard],
    loadComponent: () => import('./editor-screen/editor-screen').then((m) => m.EditorScreen),
  },
  {
    path: 'articles/:slug',
    loadComponent: () => import('./article-detail/article-detail').then((m) => m.ArticleDetail),
  },
  // The Profile's public face (ticket 13): the canonical profile route, its
  // default view the Articles the Profile has written; the canonical
  // favorites sub-route lists the Articles it has favorited. One screen
  // design serves both — the route's data names the view, and the router
  // binds it (with component input binding) to the screen's input.
  {
    path: 'profile/:username',
    data: { view: 'written' },
    loadComponent: () => import('./profile-screen/profile-screen').then((m) => m.ProfileScreen),
  },
  {
    path: 'profile/:username/favorites',
    data: { view: 'favorites' },
    loadComponent: () => import('./profile-screen/profile-screen').then((m) => m.ProfileScreen),
  },
];
