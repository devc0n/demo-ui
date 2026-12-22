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
import { Button, Input } from 'demo-ui';
import type { components } from '../../../../../contracts/api';

import { SERVICE_UNREACHABLE_MESSAGE } from '../failure-copy';
import { ApiTransport, ApiTransportError, type ApiFailure } from '../session/api-transport';
import { SessionService } from '../session/session';

type NewUser = components['schemas']['NewUser'];

/**
 * The sign-up screen (ticket 06): a Signal Form over the registration
 * credentials — validation lives with the schema, and every failure the API
 * reports comes back mapped onto the field the visitor can fix.
 *
 * The screen speaks to the API only through the transport (ADR 0002): it
 * hands over the typed credentials, and a rejected registration arrives as
 * ApiTransportError — the screen never sees an HTTP shape. A successful
 * registration signs the visitor in (the session service owns the session)
 * and lands them on the home route.
 *
 * Errors speak only after a submit attempt: a field the visitor has not
 * acted on is never scolded — the submitted flag is the screen's own gate
 * over the form's error state.
 */
@Component({
  selector: 'rw-register-screen',
  imports: [Input, Button],
  styleUrl: './register-screen.css',
  template: `
    <h1>Sign up</h1>
    <p class="intro">Create your account — Users register here to join the Feed.</p>
    @if (formError(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    <form class="auth-form" (submit)="onSubmit($event)">
      <div class="field">
        <lib-input label="Username" [(value)]="registrationForm.username().value" />
        @if (usernameError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input label="Email" [(value)]="registrationForm.email().value" />
        @if (emailError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input label="Password" type="password" [(value)]="registrationForm.password().value" />
        @if (passwordError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <lib-button type="submit" [disabled]="isSubmitting()">Create your account</lib-button>
    </form>
  `,
})
export class RegisterScreen {
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  /** The form's data model: what the visitor types, and what registration sends. */
  private readonly model = signal<NewUser>({ username: '', email: '', password: '' });

  /**
   * The Signal Form over the model: the schema is the validation. The
   * messages are the visitor's own — what is missing, what is malformed —
   * never the validator's vocabulary.
   */
  protected readonly registrationForm = form(this.model, (p) => {
    required(p.username, { message: 'A username is required.' });
    required(p.email, { message: 'An email address is required.' });
    email(p.email, { message: 'That email address is not valid.' });
    required(p.password, { message: 'A password is required.' });
  });

  /** Whether a submit attempt has happened: from here on, errors speak. */
  protected readonly submitted = signal(false);

  /**
   * The form's in-flight state, straight from the field state: the button
   * yields while the request travels, so a second press cannot register
   * twice.
   */
  protected readonly isSubmitting = computed(() => this.registrationForm().submitting());

  /** What each field owes the visitor, shown once the form has been submitted. */
  protected readonly usernameError = computed(() =>
    this.firstError(this.registrationForm.username),
  );
  protected readonly emailError = computed(() => this.firstError(this.registrationForm.email));
  protected readonly passwordError = computed(() =>
    this.firstError(this.registrationForm.password),
  );

  /**
   * What the whole form owes when no single field owns it: an API failure
   * that maps to no field, or a request that never reached the API at all.
   */
  protected readonly formError = computed(() =>
    this.submitted() ? (this.registrationForm().errors()[0]?.message ?? null) : null,
  );

  /**
   * A submit attempt: mark the attempt (so errors may speak), then submit —
   * Signal Forms runs the action only when the schema is satisfied.
   */
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    await submit(this.registrationForm, {
      action: async () => {
        try {
          const user = await this.transport.register(this.registrationForm().value());
          // The session service owns the session: publishing it here is the
          // whole of "landing signed in".
          this.session.signIn(user);
          await this.router.navigate(['/']);
          return undefined;
        } catch (error) {
          return this.failuresFrom(error);
        }
      },
    });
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

  /** The form field an API failure pins to — the root when it pins to none. */
  private fieldTreeFor(field: ApiFailure['field']): FieldTree<NewUser> | FieldTree<string> {
    switch (field) {
      case 'username':
        return this.registrationForm.username;
      case 'email':
        return this.registrationForm.email;
      case 'password':
        return this.registrationForm.password;
      case null:
        return this.registrationForm;
    }
  }

  /** The first error a field carries, shown only once the form has been submitted. */
  private firstError(field: FieldTree<string>): string | null {
    return this.submitted() ? (field().errors()[0]?.message ?? null) : null;
  }
}
