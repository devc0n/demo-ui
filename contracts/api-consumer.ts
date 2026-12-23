// Compile-time proof that the generated contract (contracts/api.d.ts) is
// consumable under the workspace's strict settings, and the pattern later app
// tickets follow for fixtures typed by the contract (ADR 0002).
//
// openapi-typescript emits `components` (schemas) and `operations` only.
// The spec envelopes every payload ({ "user": … }, { "article": … }), but the
// envelope wrappers are NOT generated schemas — compose them by hand, as here.

import type { components, operations } from './api';

type User = components['schemas']['User'];
type Article = components['schemas']['Article'];
type GenericErrorModel = components['schemas']['GenericErrorModel'];

// Register/login/current-user responses arrive enveloped; compose the wrapper.
export const userFixture: { user: User } = {
  user: {
    email: 'jake@jake.jake',
    token: 'token_0162c29ee88663f7d35d8cfa43bd8258',
    username: 'jake',
    bio: null,
    image: null,
  },
};

// Operation-level types give precise, envelope-carrying request bodies.
export const loginRequestFixture: operations['Login']['requestBody']['content']['application/json'] =
  { user: { email: 'jake@jake.jake', password: 'jakejake' } };

// Every error response is the same loose model; keys identify the field/resource.
export const takenUsernameFixture: GenericErrorModel = {
  errors: { username: ['has already been taken'] },
};

// The list shape is narrower than the single-article shape: list items carry no
// `body`. Deriving from the operation keeps fixtures honest about that delta.
type ArticleListResponse =
  operations['GetArticles']['responses']['200']['content']['application/json'];

export const articleFixture: Article = {
  slug: 'how-to-opinate-a-polar-bear',
  title: 'How to opinate a polar bear',
  description: 'A fun quest for the whole family.',
  body: 'It was a dark and stormy night.',
  tagList: ['opinating', 'polarbears'],
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: { username: 'jake', bio: null, image: null, following: false },
};

export const articleListFixture: ArticleListResponse = {
  articles: [articleFixture],
  articlesCount: 1,
};
