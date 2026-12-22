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
 * asks for no session. RealWorld's canonical feature routes lazy-load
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
];
