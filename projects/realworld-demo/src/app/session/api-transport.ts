import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { components, operations } from '../../../../../contracts/api';

import { SessionService } from './session';

type User = components['schemas']['User'];
type NewUser = components['schemas']['NewUser'];
type LoginUser = components['schemas']['LoginUser'];
type UpdateUser = components['schemas']['UpdateUser'];
type Profile = components['schemas']['Profile'];
type GenericErrorModel = components['schemas']['GenericErrorModel'];
type Article = components['schemas']['Article'];
type NewArticle = components['schemas']['NewArticle'];
type UpdateArticle = components['schemas']['UpdateArticle'];
type Comment = components['schemas']['Comment'];
type NewComment = components['schemas']['NewComment'];

/** The one base URL every request travels to: the RealWorld hosted API. */
const API_BASE_URL = 'https://api.realworld.show/api';

/** The form fields an API failure can be pinned to. */
type ApiFailureField = 'username' | 'email' | 'password';

/**
 * One failure the API reported, already mapped onto the field the visitor
 * can fix: the form field it belongs to, or null when the failure belongs
 * to the whole form. The message is the human sentence to show.
 */
export interface ApiFailure {
  readonly field: ApiFailureField | null;
  readonly message: string;
}

/** Maps an API error-envelope key onto the form field it names. */
const FIELD_BY_ERROR_KEY: Record<string, ApiFailureField> = {
  username: 'username',
  email: 'email',
  password: 'password',
  // The login 401 blames the credential pair, not one field; the password
  // is the half the visitor can correct.
  credentials: 'password',
};

/**
 * The failure the transport raises when the API rejects a request. The
 * mapped failures ARE the payload — screens render them onto their fields,
 * never this label — so the Error message stays a fixed, honest description.
 */
export class ApiTransportError extends Error {
  constructor(readonly failures: readonly ApiFailure[]) {
    super('The API rejected the request.');
  }
}

/**
 * The one typed HTTP boundary (ADR 0002): every call site — today the
 * register and sign-in screens — speaks to the API through this transport
 * and nowhere else. Nothing below it is hand-rolled: HttpClient carries the
 * wire, and the generated contract types every body and response.
 *
 * Its three jobs, and the only places that do them: inject the session's
 * token (opaque, sent as `Token <token>` — never `Bearer`, glossary: User),
 * compose the envelope bodies the contract wraps payloads in (the generated
 * types do not carry the wrappers), and map the API's error envelope onto
 * field-bound failures, so no caller ever sees an HttpErrorResponse.
 */
@Service()
export class ApiTransport {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);

  /**
   * Register a new account. The returned User carries the fresh session
   * token; a taken username or email rejects with an ApiTransportError
   * pinned to the field that was taken.
   */
  async register(credentials: NewUser): Promise<User> {
    const envelope: operations['CreateUser']['responses']['201']['content']['application/json'] =
      await this.post(`${API_BASE_URL}/users`, { user: credentials });
    return envelope.user;
  }

  /**
   * Sign in with credentials. The returned User carries the session token;
   * wrong credentials reject with an ApiTransportError pinned to the
   * password field.
   */
  async signIn(credentials: LoginUser): Promise<User> {
    const envelope: operations['Login']['responses']['200']['content']['application/json'] =
      await this.post(`${API_BASE_URL}/users/login`, { user: credentials });
    return envelope.user;
  }

  /**
   * POST and unwrap: the only place HttpClient is called. A failed request
   * leaves this method as an ApiTransportError (or, for failures that are
   * not HTTP responses, the original error) — callers never see the HTTP
   * shape themselves.
   */
  private async post<TEnvelope>(url: string, body: unknown): Promise<TEnvelope> {
    try {
      return await firstValueFrom(this.http.post<TEnvelope>(url, body, this.authOptions()));
    } catch (error) {
      throw this.mappedFailure(error);
    }
  }

  /**
   * The Authorization options: the session's token when there is one, and
   * no header at all when signed out — a token is never invented.
   */
  private authOptions(): { headers?: { Authorization: string } } {
    const token = this.session.user()?.token;
    return token === undefined ? {} : { headers: { Authorization: `Token ${token}` } };
  }

  /**
   * Map one failed request onto the failure the screens can render. The
   * error envelope's keys become fields (FIELD_BY_ERROR_KEY), the API's
   * own message becomes the sentence — except the login's credentials
   * failure ("invalid"), which the visitor cannot act on and so is replaced
   * with what they can: fix the password. An envelope without messages, or
   * no envelope at all, still gets a voice: the status speaks.
   */
  private mappedFailure(error: unknown): Error {
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error ? error : new Error(String(error));
    }
    const body = error.error as GenericErrorModel | undefined;
    const failures: ApiFailure[] = Object.entries(body?.errors ?? {}).map(([key, messages]) => ({
      field: FIELD_BY_ERROR_KEY[key] ?? null,
      message:
        key === 'credentials'
          ? 'Email or password is wrong.'
          : (messages[0] ?? 'The service rejected the request.'),
    }));
    if (failures.length === 0) {
      failures.push({
        field: null,
        message: `The service returned an error (status ${String(error.status)}).`,
      });
    }
    return new ApiTransportError(failures);
  }

  // --- feed domain (ticket 07): Article lists, the personal Feed and Tags ---

  /**
   * One page of the global Article list. The Tag filter rides the query when
   * there is one; the pagination pair always travels, so the page size is
   * explicit on the wire rather than the API's default.
   */
  async listArticles(query: ArticleListQuery): Promise<ArticleListResponse> {
    return this.get(`${API_BASE_URL}/articles${this.listQuery(query)}`);
  }

  /**
   * One page of the personal Feed (glossary: Feed) — the Articles of the
   * Profiles the signed-in User follows. The endpoint takes the pagination
   * pair and no filters.
   */
  async listFeed(query: FeedQuery): Promise<ArticleListResponse> {
    return this.get(`${API_BASE_URL}/articles/feed${this.listQuery(query)}`);
  }

  /** The available Tags, as the tags endpoint reports them. */
  async listTags(): Promise<string[]> {
    const envelope: TagsResponse = await this.get(`${API_BASE_URL}/tags`);
    return envelope.tags;
  }

  /**
   * GET and unwrap: the read companion to post(). Same auth injection, same
   * error mapping — a failed read leaves this method as an ApiTransportError
   * exactly like a failed write.
   */
  private async get<TEnvelope>(url: string): Promise<TEnvelope> {
    try {
      return await firstValueFrom(this.http.get<TEnvelope>(url, this.authOptions()));
    } catch (error) {
      throw this.mappedFailure(error);
    }
  }

  /**
   * Serialize a list query onto the wire. Offset and limit always travel —
   * the page size stays explicit — and each filter travels only when the
   * screen set one: the Tag filter for the home feed, and the author or
   * favorited filters for a Profile's lists (ticket 13).
   */
  private listQuery(query: ArticleListQuery): string {
    const params = new URLSearchParams();
    params.set('offset', String(query.offset));
    params.set('limit', String(query.limit));
    if (query.tag !== undefined) {
      params.set('tag', query.tag);
    }
    if (query.author !== undefined) {
      params.set('author', query.author);
    }
    if (query.favorited !== undefined) {
      params.set('favorited', query.favorited);
    }
    return `?${params.toString()}`;
  }

  // --- editor domain (ticket 10) ---
  // Appended at the end of the class: the auth and feed domains above stay
  // exactly as their tickets left them, and the editor's calls join below.

  /**
   * Bring one Article to the editor: the full Article — title, description,
   * body and tags included — so the editor opens pre-filled and the author
   * revises without retyping.
   */
  async getArticle(slug: string): Promise<Article> {
    const envelope: operations['GetArticle']['responses']['200']['content']['application/json'] =
      await this.get(`${API_BASE_URL}/articles/${slug}`);
    return envelope.article;
  }

  /**
   * Publish a new Article. The contract's envelope wraps the draft
   * (`{ article: ... }` — the generated types do not carry the wrappers);
   * the returned Article carries the API's own slug and stamps.
   */
  async createArticle(article: NewArticle): Promise<Article> {
    const envelope: operations['CreateArticle']['responses']['201']['content']['application/json'] =
      await this.post(`${API_BASE_URL}/articles`, { article });
    return envelope.article;
  }

  /**
   * Revise an existing Article: the slug names it on the wire, and the
   * changes travel in the contract's envelope.
   */
  async updateArticle(slug: string, changes: UpdateArticle): Promise<Article> {
    const envelope: operations['UpdateArticle']['responses']['200']['content']['application/json'] =
      await this.put(`${API_BASE_URL}/articles/${slug}`, { article: changes });
    return envelope.article;
  }

  // --- account domain (ticket 12: the settings screen) ---

  /**
   * Read the canonical account: GET /user, the envelope unwrapped to the
   * User. The settings screen starts from this — the stored session may
   * predate what the API holds (glossary: User).
   */
  async getCurrentUser(): Promise<User> {
    const envelope: operations['GetCurrentUser']['responses']['200']['content']['application/json'] =
      await this.get(`${API_BASE_URL}/user`);
    return envelope.user;
  }

  /**
   * Update the account: PUT /user with the UpdateUser changes (the contract
   * types every field optional — at least one is required). The response's
   * canonical User is what the session stores, so the change is reflected
   * everywhere the session is read.
   */
  async updateUser(changes: UpdateUser): Promise<User> {
    const envelope: operations['UpdateCurrentUser']['responses']['200']['content']['application/json'] =
      await this.put(`${API_BASE_URL}/user`, { user: changes });
    return envelope.user;
  }

  /**
   * PUT and unwrap: the update half of the boundary, mirroring `post` —
   * envelope body, token injection, error mapping. A rejected revision
   * arrives as an ApiTransportError like every other failure.
   */
  private async put<TEnvelope>(url: string, body: unknown): Promise<TEnvelope> {
    try {
      return await firstValueFrom(this.http.put<TEnvelope>(url, body, this.authOptions()));
    } catch (error) {
      throw this.mappedFailure(error);
    }
  }

  // --- profile domain (ticket 13): the Profile's public face ---

  /**
   * A Profile's public face (glossary: Profile): its bio, image and the
   * following the signed-in User holds. The endpoint's auth is optional —
   * the session's token rides along when there is one, and none is invented.
   * A Profile that does not exist rejects with an ApiTransportError.
   */
  async getProfile(username: string): Promise<Profile> {
    const envelope: ProfileResponse = await this.get(`${API_BASE_URL}/profiles/${username}`);
    return envelope.profile;
  }

  // --- engagement domain (ticket 09) ---
  // Appended at the end of the class: the auth, feed, editor, account and
  // profile domains above stay exactly as their tickets left them, and the
  // Favorite/Comment calls join below.

  /**
   * The Comments an Article carries (glossary: Comment). Reading the
   * conversation asks for no session — the contract marks this GET
   * auth-optional — but the token still rides whenever a session exists.
   */
  async listComments(slug: string): Promise<Comment[]> {
    const envelope: CommentsResponse = await this.get(`${API_BASE_URL}/articles/${slug}/comments`);
    return envelope.comments;
  }

  /**
   * Write one Comment on an Article. The contract's envelope wraps the
   * comment (`{ comment: ... }` — the generated types do not carry the
   * wrappers); the returned Comment carries the API's own id and stamps.
   */
  async createComment(slug: string, comment: NewComment): Promise<Comment> {
    const envelope: SingleCommentResponse = await this.post(
      `${API_BASE_URL}/articles/${slug}/comments`,
      { comment },
    );
    return envelope.comment;
  }

  /**
   * Retract one Comment (glossary: Comment): the DELETE on the Comment's
   * own endpoint, with the id naming it on the wire. The 204 carries no
   * body — the retraction is the whole response.
   */
  async deleteComment(slug: string, id: number): Promise<void> {
    await this.delete<unknown>(`${API_BASE_URL}/articles/${slug}/comments/${String(id)}`);
  }

  /**
   * Mark an Article as Favorite (glossary: Favorite). The POST carries no
   * body; the response's Article carries the updated favorited state and
   * count, so the screen reflects the change immediately.
   */
  async favoriteArticle(slug: string): Promise<Article> {
    const envelope: FavoriteResponse = await this.post(
      `${API_BASE_URL}/articles/${slug}/favorite`,
      undefined,
    );
    return envelope.article;
  }

  /**
   * Undo a Favorite: the DELETE half of the favorite endpoint. The
   * response's Article carries the undone state and count.
   */
  async unfavoriteArticle(slug: string): Promise<Article> {
    const envelope: FavoriteResponse = await this.delete(
      `${API_BASE_URL}/articles/${slug}/favorite`,
    );
    return envelope.article;
  }

  // --- Following a Profile (ticket 14): the relationship and its flip ---
  // Appended after the domains above, each of which stays exactly as its
  // ticket left it: the Following calls join the profile family.

  /**
   * Follow another Profile (glossary: Following): the POST carries no
   * body — the username names the Profile on the wire — and the API answers
   * with the updated Profile, its following flag flipped. The endpoint
   * requires the session, so the token rides it like every authenticated
   * call; a rejected follow arrives as ApiTransportError.
   */
  async followProfile(username: string): Promise<Profile> {
    const envelope: ProfileResponse = await this.post(
      `${API_BASE_URL}/profiles/${username}/follow`,
      undefined,
    );
    return envelope.profile;
  }

  /**
   * Unfollow that Profile: the same endpoint under DELETE, envelope-free —
   * the removal travels body-less — and the answer carries the Profile with
   * the Following lifted.
   */
  async unfollowProfile(username: string): Promise<Profile> {
    const envelope: ProfileResponse = await this.delete(
      `${API_BASE_URL}/profiles/${username}/follow`,
    );
    return envelope.profile;
  }

  /**
   * Delete the author's own Article (ticket 11): the DELETE on the
   * Article's endpoint, the slug naming it on the wire. The 204 carries
   * no body — the deletion is the whole response, same as a comment
   * retraction above.
   */
  async deleteArticle(slug: string): Promise<void> {
    await this.delete<unknown>(`${API_BASE_URL}/articles/${slug}`);
  }

  /**
   * DELETE and unwrap: the retraction verb the get/post/put trio above
   * cannot carry — the contract's unfavorite, comment-delete and profile-
   * unfollow endpoints are DELETEs, and the one helper carries them all.
   * Same auth injection, same error mapping: a rejected retraction arrives
   * as an ApiTransportError like every other failure.
   */
  private async delete<TEnvelope>(url: string): Promise<TEnvelope> {
    try {
      return await firstValueFrom(this.http.delete<TEnvelope>(url, this.authOptions()));
    } catch (error) {
      throw this.mappedFailure(error);
    }
  }
}

/**
 * One page of the Article list. The list-item shape is NARROWER than the
 * schema's Article — the contract's MultipleArticlesResponse carries no
 * `body` per item — so it is derived from the operation, not the schema
 * (the delta contracts/api-consumer.ts records).
 */
export type ArticleListResponse =
  operations['GetArticles']['responses']['200']['content']['application/json'];

/**
 * The list query: the pagination pair, plus the filters a list can carry —
 * the Tag filter for the home feed, and the author or favorited filters
 * that a Profile's written and favorites lists ride (ticket 13: the
 * contract has no dedicated Profile-list endpoints; the Articles travel
 * the list endpoint's own filters).
 */
export type ArticleListQuery = Pick<
  NonNullable<operations['GetArticles']['parameters']['query']>,
  'tag' | 'author' | 'favorited' | 'offset' | 'limit'
>;

/** The Feed query: the pagination pair — the Feed endpoint takes no filters. */
export type FeedQuery = Pick<
  NonNullable<operations['GetArticlesFeed']['parameters']['query']>,
  'offset' | 'limit'
>;

/** The tags response, derived from the operation like every other payload. */
type TagsResponse = operations['GetTags']['responses']['200']['content']['application/json'];

/**
 * The profile response — the envelope carrying the Profile — likewise
 * derived. The Profile read and the follow/unfollow calls (ticket 14) all
 * report this same shape, so the one alias serves the family.
 */
type ProfileResponse =
  operations['GetProfileByUsername']['responses']['200']['content']['application/json'];

/** The Comments envelope, derived from the comments-list operation. */
type CommentsResponse =
  operations['GetArticleComments']['responses']['200']['content']['application/json'];

/** The single-Comment envelope a created comment arrives in. */
type SingleCommentResponse =
  operations['CreateArticleComment']['responses']['201']['content']['application/json'];

/**
 * The Article envelope a Favorite toggle arrives in — the POST and the
 * DELETE halves of the favorite endpoint share it.
 */
type FavoriteResponse =
  operations['CreateArticleFavorite']['responses']['200']['content']['application/json'];
