import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { axe } from 'vitest-axe';
import type { components } from '../../../../../contracts/api';
import { EditorScreen } from './editor-screen';
import { ApiTransport, ApiTransportError } from '../session/api-transport';

// Contract-typed fixtures (ADR 0002): the article the editor brings in and
// the article a save hands back are the contract's exact shapes — no
// invented fields.
const articleFixture: components['schemas']['Article'] = {
  slug: 'how-to-build-an-editor',
  title: 'How to build an editor',
  description: 'A field-by-field guide to the article editor.',
  body: 'Every form starts with a model.',
  tagList: ['editor', 'angular'],
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: { username: 'jake', bio: null, image: null, following: false },
};

/** The screen lands on the home route after a successful save. */
@Component({ selector: 'rw-home-stub', template: '<h1>RealWorld demo</h1>' })
class HomeStub {}

/**
 * The screen's one fake — the transport boundary. It records what the
 * screen sent (the slug fetched, the draft published, the revision sent)
 * and replays the outcome the test arms. The `satisfies` at the injection
 * site keeps the fake in lockstep with the transport's public surface, so
 * a drifted contract fails here, not in the browser.
 */
class FakeTransport {
  /** The slugs the screen brought to the editor, in order. */
  readonly fetched: string[] = [];
  /** The drafts the screen published, in order. */
  readonly created: components['schemas']['NewArticle'][] = [];
  /** The revisions the screen sent, each with the slug it named. */
  readonly revised: { slug: string; changes: components['schemas']['UpdateArticle'] }[] = [];

  /** The outcome the test arms for getArticle; defaults to the fixture. */
  articleOutcome: Promise<components['schemas']['Article']> = Promise.resolve(articleFixture);
  /** The outcome the test arms for createArticle/updateArticle. */
  saveOutcome: Promise<components['schemas']['Article']> = Promise.resolve(articleFixture);

  getArticle(slug: string): Promise<components['schemas']['Article']> {
    this.fetched.push(slug);
    return this.articleOutcome;
  }

  createArticle(
    article: components['schemas']['NewArticle'],
  ): Promise<components['schemas']['Article']> {
    this.created.push(article);
    return this.saveOutcome;
  }

  updateArticle(
    slug: string,
    changes: components['schemas']['UpdateArticle'],
  ): Promise<components['schemas']['Article']> {
    this.revised.push({ slug, changes });
    return this.saveOutcome;
  }
}

describe('EditorScreen', () => {
  let fake: FakeTransport;
  let fixture: ComponentFixture<EditorScreen>;

  beforeEach(() => {
    localStorage.clear();
    fake = new FakeTransport();
  });

  /**
   * Builds the editor the way a visitor lands on it: a null slug opens the
   * create editor, a slug opens the revise editor — with the route's slug
   * stubbed the way the router would deliver it.
   */
  async function createEditor(slug: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [EditorScreen],
      providers: [
        provideRouter([{ path: '', component: HomeStub }]),
        {
          provide: ApiTransport,
          useValue: fake satisfies Pick<
            ApiTransport,
            'getArticle' | 'createArticle' | 'updateArticle'
          >,
        },
        ...(slug === null
          ? []
          : [
              {
                provide: ActivatedRoute,
                useValue: { snapshot: { paramMap: convertToParamMap({ slug }) } },
              },
            ]),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EditorScreen);
    // The pre-fill (when there is one) travels on its own promise: let it
    // settle, then render, so the tests read the settled screen.
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** The screen's rendered root, as the assertions read it. */
  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  /** Type into a field the way an author does: value, then the input event. */
  async function typeInto(label: string, value: string): Promise<void> {
    const input = host().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    if (input === null) {
      throw new Error(`The editor renders no ${label} field`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Type into the body the way an author does: the one textarea on screen. */
  async function typeIntoBody(value: string): Promise<void> {
    const textarea = host().querySelector<HTMLTextAreaElement>('textarea');
    if (textarea === null) {
      throw new Error('The editor renders no body textarea');
    }
    textarea.value = value;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** A field's current text, read the way the DOM holds it. */
  function fieldValue(label: string): string {
    const input = host().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
    if (input === null) {
      throw new Error(`The editor renders no ${label} field`);
    }
    return input.value;
  }

  /** The submit button, or a loud failure — a missing button is a broken screen. */
  function submitButton(): HTMLButtonElement {
    const button = host().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (button === null) {
      throw new Error('The editor renders no submit button');
    }
    return button;
  }

  /** Save the form the way an author does: press the button, let it settle. */
  async function save(): Promise<void> {
    submitButton().click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  describe('the create editor', () => {
    beforeEach(async () => {
      await createEditor(null);
    });

    it('opens blank and speaks per field as the author fills them', async () => {
      // A new article opens blank, and nothing is scolded before the author
      // has engaged a field — errors are feedback on action, never on render.
      expect(host().querySelector('h1')?.textContent).toBe('New article');
      expect(host().textContent).not.toContain('required');

      // Engage the title: type, then clear — the required error speaks live.
      await typeInto('Title', 'Half a thought');
      await typeInto('Title', '');
      expect(host().textContent).toContain('A title is required.');

      // The untouched description owes nothing: one field's error stays that
      // field's — the per-field feedback does not bleed across fields.
      expect(host().textContent).not.toContain('A description is required.');

      // The create route brings no article to the API: nothing is fetched.
      expect(fake.fetched).toEqual([]);
    });

    it('publishes the typed article with its parsed tags, and lands home', async () => {
      await typeInto('Title', 'How to build a form');
      await typeInto('Description', 'The story of a Signal Form.');
      await typeIntoBody('Every form starts with a model.');
      await typeInto('Tags', 'signal forms, testing,');

      await save();

      // The screen sends exactly the contract's NewArticle: the typed text,
      // and the tags parsed out of the comma-separated text — trimmed, and
      // the empty piece of a trailing comma dropped.
      expect(fake.created).toEqual([
        {
          title: 'How to build a form',
          description: 'The story of a Signal Form.',
          body: 'Every form starts with a model.',
          tagList: ['signal forms', 'testing'],
        },
      ]);
      // The saved article lands the author home.
      expect(TestBed.inject(Router).url).toBe('/');
    });

    it('an invalid draft never travels', async () => {
      // A blank save attempt: every required field speaks — the attempt is
      // the author's ask for the full picture — and nothing reaches the API.
      await save();

      expect(host().textContent).toContain('A title is required.');
      expect(host().textContent).toContain('A description is required.');
      expect(host().textContent).toContain('The article body is required.');
      expect(fake.created).toHaveLength(0);
    });

    it("the API's rejection speaks at the form", async () => {
      await typeInto('Title', 'How to build a form');
      await typeInto('Description', 'The story of a Signal Form.');
      await typeIntoBody('Every form starts with a model.');
      // The failure maps to no field (the article's keys are not sign-in
      // fields): it gets one honest voice at the form's root.
      fake.saveOutcome = Promise.reject(
        new ApiTransportError([{ field: null, message: 'The title is already taken.' }]),
      );

      await save();

      expect(host().textContent).toContain('The title is already taken.');
      // The rejected save leaves the author where they were, and the button
      // yields back: a retry is one press away.
      expect(submitButton().disabled).toBe(false);
    });

    it('a service that could not be reached gets one honest voice', async () => {
      await typeInto('Title', 'How to build a form');
      await typeInto('Description', 'The story of a Signal Form.');
      await typeIntoBody('Every form starts with a model.');
      // A failure that never reached the API has no field to land on: one
      // voice at the form's root.
      fake.saveOutcome = Promise.reject(new Error('socket hang up'));

      await save();

      expect(host().textContent).toContain('The service could not be reached. Try again.');
    });

    it('yields the submit button while the request is in flight', async () => {
      let resolveSave: (article: components['schemas']['Article']) => void = () => {};
      fake.saveOutcome = new Promise<components['schemas']['Article']>((resolve) => {
        resolveSave = resolve;
      });
      await typeInto('Title', 'How to build a form');
      await typeInto('Description', 'The story of a Signal Form.');
      await typeIntoBody('Every form starts with a model.');

      submitButton().click();
      await fixture.whenStable();
      fixture.detectChanges();
      // The request travels: a second press would publish twice.
      expect(submitButton().disabled).toBe(true);

      resolveSave(articleFixture);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(TestBed.inject(Router).url).toBe('/');
    });

    it('has no axe violations', async () => {
      expect(await axe(host())).toHaveNoViolations();
    });
  });

  describe('the revise editor', () => {
    beforeEach(async () => {
      await createEditor('how-to-build-an-editor');
    });

    it("opens pre-filled with the article's own fields", () => {
      // The slug was brought to the API: the editor fetched exactly it.
      expect(fake.fetched).toEqual(['how-to-build-an-editor']);
      expect(host().querySelector('h1')?.textContent).toBe('Edit article');
      // The author revises without retyping: every field holds the article's
      // own text, and the tags arrive as the comma-separated text.
      expect(fieldValue('Title')).toBe('How to build an editor');
      expect(fieldValue('Description')).toBe('A field-by-field guide to the article editor.');
      expect(host().querySelector('textarea')?.value).toBe('Every form starts with a model.');
      expect(fieldValue('Tags')).toBe('editor, angular');
    });

    it("revises the article under the route's slug", async () => {
      // One edit on top of the pre-filled fields; the rest travels as-is.
      await typeInto('Title', 'A revised title');

      await save();

      // The revision names the route's slug on the wire, and the create
      // endpoint is never touched by the revise editor.
      expect(fake.revised).toEqual([
        {
          slug: 'how-to-build-an-editor',
          changes: {
            title: 'A revised title',
            description: 'A field-by-field guide to the article editor.',
            body: 'Every form starts with a model.',
            tagList: ['editor', 'angular'],
          },
        },
      ]);
      expect(fake.created).toHaveLength(0);
      expect(TestBed.inject(Router).url).toBe('/');
    });
  });

  describe('the revise editor when the API does not know the slug', () => {
    beforeEach(async () => {
      // Arm the failure before the editor is built: the pre-fill travels
      // through this rejected outcome.
      fake.articleOutcome = Promise.reject(
        new ApiTransportError([{ field: null, message: 'The article is not here.' }]),
      );
      await createEditor('how-to-build-an-editor');
    });

    it('still opens an honest editor, and says the article could not be brought in', () => {
      // The pre-fill failed: the editor says so, stays open, and holds no
      // article's fields — an empty form an author can still work in.
      expect(host().textContent).toContain('The article could not be brought into the editor.');
      expect(host().querySelector('h1')?.textContent).toBe('Edit article');
      expect(fieldValue('Title')).toBe('');
      expect(fake.created).toHaveLength(0);
    });
  });
});
