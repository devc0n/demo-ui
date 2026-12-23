import { Component, computed, inject, signal } from '@angular/core';
import {
  form,
  required,
  submit,
  type FieldTree,
  type TreeValidationResult,
} from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { Button, Input, Textarea } from 'demo-ui';
import type { components } from '../../../../../contracts/api';

import { SERVICE_UNREACHABLE_MESSAGE } from '../failure-copy';
import { ApiTransport, ApiTransportError } from '../session/api-transport';

type NewArticle = components['schemas']['NewArticle'];

/**
 * The editor's draft: what the author types. The tags travel as the
 * comma-separated text the author typed, and are parsed into the
 * contract's tagList only when the article is saved.
 */
interface EditorDraft {
  title: string;
  description: string;
  body: string;
  tags: string;
}

/** The tags the author typed, the way the API wants them: split on commas,
 * trimmed, and the empty pieces dropped. */
function parseTags(tags: string): string[] {
  return tags
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag !== '');
}

/**
 * The article editor (ticket 10): one Signal Form that writes a new Article
 * or revises an existing one — the route's slug decides which, and the
 * revise form opens pre-filled with the article's own fields, so the author
 * revises without retyping.
 *
 * The screen speaks to the API only through the transport (ADR 0002): the
 * typed draft is handed over as the contract's exact shape, and a rejected
 * save arrives as an ApiTransportError — the screen never sees an HTTP
 * shape. A saved article lands the author on the home route; where the
 * article then appears is the feed's concern, and it re-fetches.
 *
 * Validation speaks live: a field says what it owes from the moment the
 * author engages it (the field is marked dirty as it is edited), and a save
 * attempt lets every field speak — errors are feedback on action, never
 * scolding on render.
 */
@Component({
  selector: 'rw-editor-screen',
  imports: [Input, Textarea, Button],
  styleUrl: './editor-screen.css',
  template: `
    <h1>{{ heading() }}</h1>
    <p class="intro">Tags help readers find the article by topic.</p>
    @if (loadError(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    @if (formError(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    <form class="editor-form" (submit)="onSubmit($event)">
      <div class="field">
        <lib-input
          label="Title"
          [(value)]="editorForm.title().value"
          (valueChange)="editorForm.title().markAsDirty()"
        />
        @if (titleError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input
          label="Description"
          [(value)]="editorForm.description().value"
          (valueChange)="editorForm.description().markAsDirty()"
        />
        @if (descriptionError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-textarea
          label="Body"
          placeholder="Write the article in markdown"
          [(value)]="editorForm.body().value"
          (valueChange)="editorForm.body().markAsDirty()"
        />
        @if (bodyError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input
          label="Tags"
          placeholder="Comma-separated, e.g. css, design"
          [(value)]="editorForm.tags().value"
        />
      </div>
      <lib-button type="submit" [disabled]="isSubmitting()">Publish</lib-button>
    </form>
  `,
})
export class EditorScreen {
  private readonly transport = inject(ApiTransport);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  /** The slug of the article this editor revises, or null when it creates a
   * new one: the route carries the slug, and the editor reads it. */
  private readonly slug = computed(() => this.route.snapshot.paramMap.get('slug'));

  /** The form's data model: what the author types, and what the article
   * sends. */
  private readonly model = signal<EditorDraft>({ title: '', description: '', body: '', tags: '' });

  /**
   * The Signal Form over the model: the schema is the validation. The
   * messages are the author's own — what is missing — never the validator's
   * vocabulary. The tags carry no schema: an article may have none.
   */
  protected readonly editorForm = form(this.model, (p) => {
    required(p.title, { message: 'A title is required.' });
    required(p.description, { message: 'A description is required.' });
    required(p.body, { message: 'The article body is required.' });
  });

  /** Whether a save attempt has happened: from then on, every field speaks
   * — the attempt is the author's ask for the full picture. */
  private readonly submitted = signal(false);

  /** The article the editor could not bring in: a slug the API does not
   * know still opens an honest editor — empty, with this said. */
  private readonly loadError = signal<string | null>(null);

  /** The editor's headline: a new article is written, an existing one is
   * revised. */
  protected readonly heading = computed(() =>
    this.slug() === null ? 'New article' : 'Edit article',
  );

  /**
   * The form's in-flight state, straight from the field state: the button
   * yields while the request travels, so a second press cannot save twice.
   */
  protected readonly isSubmitting = computed(() => this.editorForm().submitting());

  /** What each field owes the author, shown once the author has engaged the
   * field or a save has been attempted. */
  protected readonly titleError = computed(() => this.firstError(this.editorForm.title));
  protected readonly descriptionError = computed(() =>
    this.firstError(this.editorForm.description),
  );
  protected readonly bodyError = computed(() => this.firstError(this.editorForm.body));

  /**
   * What the whole form owes when no single field owns it: an API failure
   * that maps to no field, or a request that never reached the API at all.
   * The root carries no validation errors of its own — those live on the
   * fields — so this needs no gate.
   */
  protected readonly formError = computed(() => this.editorForm().errors()[0]?.message ?? null);

  constructor() {
    // The pre-fill travels on its own: a revise opens with the article's own
    // fields, a create opens blank.
    void this.prefillIfRevising();
  }

  /**
   * A revise opens pre-filled: the article's own fields seed the form — the
   * tags as the comma-separated text the author will edit. A failure to
   * bring the article in leaves the form empty but honest: the visitor
   * sees that the article could not be loaded, and can still work in the
   * editor.
   */
  private async prefillIfRevising(): Promise<void> {
    const slug = this.slug();
    if (slug === null) {
      return;
    }
    try {
      const article = await this.transport.getArticle(slug);
      this.model.set({
        title: article.title,
        description: article.description,
        body: article.body,
        tags: article.tagList.join(', '),
      });
    } catch {
      this.loadError.set('The article could not be brought into the editor.');
    }
  }

  /**
   * A save attempt: mark the attempt (so every field may speak), then
   * submit — Signal Forms runs the action only when the schema is satisfied.
   * The draft travels as the contract's exact shape, parsed and enveloped
   * by the transport.
   */
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    await submit(this.editorForm, {
      action: async () => {
        const draft = this.editorForm().value();
        const article: NewArticle = {
          title: draft.title,
          description: draft.description,
          body: draft.body,
          tagList: parseTags(draft.tags),
        };
        try {
          const slug = this.slug();
          if (slug === null) {
            await this.transport.createArticle(article);
          } else {
            await this.transport.updateArticle(slug, article);
          }
          // The saved article lands the author home: no stale editor
          // outlives the save.
          await this.router.navigate(['/']);
          return undefined;
        } catch (error) {
          return this.failuresFrom(error);
        }
      },
    });
  }

  /**
   * The failures to attach to the form: the transport's mapped failures —
   * an article's error keys are not sign-in form fields, so each failure
   * lands at the form's root, the one place an author can act on it — or,
   * when the failure never reached the API (the network itself), one voice
   * at the form's root.
   */
  private failuresFrom(error: unknown): TreeValidationResult {
    if (error instanceof ApiTransportError) {
      return error.failures.map((failure) => ({
        kind: 'server',
        message: failure.message,
        fieldTree: this.editorForm,
      }));
    }
    return [{ kind: 'server', message: SERVICE_UNREACHABLE_MESSAGE }];
  }

  /** The first error a field carries, shown once the author has engaged the
   * field (it is dirty) or a save has been attempted. */
  private firstError(field: FieldTree<string>): string | null {
    return this.submitted() || field().dirty() ? (field().errors()[0]?.message ?? null) : null;
  }
}
