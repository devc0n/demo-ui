import { Component, computed, inject, signal } from '@angular/core';
import {
  email,
  form,
  required,
  submit,
  type FieldTree,
  type TreeValidationResult,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Button, Input, Textarea } from 'demo-ui';
import type { components } from '../../../../../contracts/api';

import { SERVICE_UNREACHABLE_MESSAGE } from '../failure-copy';
import { ApiTransport, ApiTransportError, type ApiFailure } from '../session/api-transport';
import { SessionService } from '../session/session';

type UpdateUser = components['schemas']['UpdateUser'];

/**
 * The form's data model: what the visitor types. The contract's UpdateUser
 * is all-optional with nullable identity fields; the form owns plain text —
 * a null identity field prefills as empty, and the wire mapping below turns
 * blank back into null.
 */
type SettingsModel = {
  username: string;
  email: string;
  password: string;
  bio: string;
  image: string;
};

/**
 * The settings screen (ticket 12): a Signal Form over the account details a
 * User maintains — credentials and public identity — so what others see on
 * their Profile matches what they maintain. Validation lives with the
 * schema; every failure the API reports comes back mapped onto the field the
 * visitor can fix.
 *
 * The screen speaks to the API only through the transport (ADR 0002): it
 * starts from the canonical account (GET /user — the stored session may
 * predate it) and hands over the typed UpdateUser; the API's canonical User
 * replaces the stored session User, so every reader of the session — the
 * account line, the header navigation, the transport's token — reflects the
 * update. The same page ends the session: logout is client-side (the API
 * has no revoke endpoint) and lands the visitor on home, where the shell
 * re-offers its signed-out navigation.
 *
 * Errors speak only after a submit attempt: a field the visitor has not
 * acted on is never scolded — the submitted flag is the screen's own gate
 * over the form's error state.
 */
@Component({
  selector: 'rw-settings-screen',
  imports: [Input, Button, Textarea],
  styleUrl: './settings-screen.css',
  template: `
    <h1>Settings</h1>
    @if (account(); as user) {
      <p class="intro">
        Signed in as <strong>{{ user.username }}</strong> — the details others see on your profile.
      </p>
    }
    @if (formError(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    @if (loadMessage(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    @if (notice(); as message) {
      <p class="notice">{{ message }}</p>
    }
    <form class="settings-form" (submit)="onSubmit($event)">
      <div class="field">
        <lib-input label="Username" [(value)]="settingsForm.username().value" />
        @if (usernameError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input label="Email" [(value)]="settingsForm.email().value" />
        @if (emailError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input label="Password" type="password" [(value)]="settingsForm.password().value" />
        @if (passwordError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-textarea label="Bio" [(value)]="settingsForm.bio().value" />
      </div>
      <div class="field">
        <lib-input label="Image URL" [(value)]="settingsForm.image().value" />
      </div>
      <lib-button type="submit" [disabled]="isSubmitting()">Update account</lib-button>
    </form>
    <div class="logout">
      <lib-button variant="secondary" (click)="onSignOut()">Log out</lib-button>
    </div>
  `,
})
export class SettingsScreen {
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  /**
   * The form starts from what the API holds (glossary: User): the canonical
   * account read kicks off at construction — before the first render — so
   * the visitor edits their real account. A read that never lands leaves
   * the fields empty and says so: the update still travels, because the
   * read's failure tells us nothing about the write.
   */
  constructor() {
    void this.loadAccount();
  }

  /** The form's data model: what the visitor types, and what the update sends. */
  private readonly model = signal<SettingsModel>({
    username: '',
    email: '',
    password: '',
    bio: '',
    image: '',
  });

  /**
   * The Signal Form over the model: the schema is the validation. The
   * password carries no required rule — blank means "keep the current
   * password", and the API rejects blank passwords — so the wire mapping
   * below leaves it out entirely.
   */
  protected readonly settingsForm = form(this.model, (p) => {
    required(p.username, { message: 'A username is required.' });
    required(p.email, { message: 'An email address is required.' });
    email(p.email, { message: 'That email address is not valid.' });
  });

  /** Whether a submit attempt has happened: from here on, errors speak. */
  protected readonly submitted = signal(false);

  /**
   * The form's in-flight state, straight from the field state: the button
   * yields while the request travels, so a second press cannot update twice.
   */
  protected readonly isSubmitting = computed(() => this.settingsForm().submitting());

  /**
   * The account the screen speaks for: the session's User, live — the
   * account line names it, and it goes with the session when it ends.
   */
  protected readonly account = computed(() => this.session.user());

  /** What each field owes the visitor, shown once the form has been submitted. */
  protected readonly usernameError = computed(() => this.firstError(this.settingsForm.username));
  protected readonly emailError = computed(() => this.firstError(this.settingsForm.email));
  protected readonly passwordError = computed(() => this.firstError(this.settingsForm.password));

  /**
   * What the whole form owes when no single field owns it: an API failure
   * that maps to no field, or a request that never reached the API at all.
   */
  protected readonly formError = computed(() =>
    this.submitted() ? (this.settingsForm().errors()[0]?.message ?? null) : null,
  );

  /** The read's complaint, while it stands: the form could not be prefilled. */
  protected readonly loadMessage = signal<string | null>(null);

  /** The update's proof, while it stands: the account now holds the details. */
  protected readonly notice = signal<string | null>(null);

  private async loadAccount(): Promise<void> {
    try {
      const user = await this.transport.getCurrentUser();
      this.model.set({
        username: user.username,
        email: user.email,
        password: '',
        bio: user.bio ?? '',
        image: user.image ?? '',
      });
    } catch {
      this.loadMessage.set(
        'We could not load your account. Check your connection, then try again.',
      );
    }
  }

  /**
   * A submit attempt: mark the attempt (so errors may speak), then submit —
   * Signal Forms runs the action only when the schema is satisfied.
   */
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    await submit(this.settingsForm, {
      action: async () => {
        try {
          const user = await this.transport.updateUser(
            this.changesFrom(this.settingsForm().value()),
          );
          // The session service owns the session: the API's canonical User
          // replaces the stored one, so the account line, the header
          // navigation and the transport's token all reflect the update.
          this.session.updateUser(user);
          this.notice.set('Your account details are updated.');
          // The read's complaint is stale the moment the update lands.
          this.loadMessage.set(null);
          return undefined;
        } catch (error) {
          this.notice.set(null);
          return this.failuresFrom(error);
        }
      },
    });
  }

  /**
   * End the session and leave the guarded area (ticket 12): logout is
   * client-side — the API has no revoke endpoint — and home is where a
   * signed-out visitor belongs; the shell's navigation re-offers Sign in
   * and Sign up the moment the session goes null.
   */
  protected async onSignOut(): Promise<void> {
    this.session.signOut();
    await this.router.navigate(['/']);
  }

  /**
   * The UpdateUser the model maps to — the contract types every field
   * optional, and the schema guarantees the two the API demands. Blank
   * public identity fields travel as null (the contract's "clear", which
   * the API also normalizes blank to); a blank password does not travel at
   * all — the API rejects blank passwords, and blank here means "keep the
   * current one".
   */
  private changesFrom(model: SettingsModel): UpdateUser {
    return {
      username: model.username,
      email: model.email,
      bio: model.bio === '' ? null : model.bio,
      image: model.image === '' ? null : model.image,
      ...(model.password === '' ? {} : { password: model.password }),
    };
  }

  /**
   * The failures to attach to the form: the transport's mapped failures,
   * each pinned to the field it belongs to — or, when the failure never
   * reached the API (the network itself), one voice at the form's root.
   */
  private failuresFrom(error: unknown): TreeValidationResult {
    if (error instanceof ApiTransportError) {
      return error.failures.map((failure) => ({
        kind: 'server',
        message: failure.message,
        fieldTree: this.fieldTreeFor(failure.field),
      }));
    }
    return [{ kind: 'server', message: SERVICE_UNREACHABLE_MESSAGE }];
  }

  /** The form field an API failure pins to — the root when it pins to none
   * this form has (the update form owns no bio or image error keys). */
  private fieldTreeFor(field: ApiFailure['field']): FieldTree<SettingsModel> | FieldTree<string> {
    switch (field) {
      case 'username':
        return this.settingsForm.username;
      case 'email':
        return this.settingsForm.email;
      case 'password':
        return this.settingsForm.password;
      default:
        return this.settingsForm;
    }
  }

  /** The first error a field carries, shown only once the form has been submitted. */
  private firstError(field: FieldTree<string>): string | null {
    return this.submitted() ? (field().errors()[0]?.message ?? null) : null;
  }
}
