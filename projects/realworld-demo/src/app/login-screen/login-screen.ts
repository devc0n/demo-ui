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

type LoginUser = components['schemas']['LoginUser'];

/**
 * The sign-in screen (ticket 06): a Signal Form over the sign-in
 * credentials — validation lives with the schema, and every failure the API
 * reports comes back mapped onto the field the visitor can fix.
 *
 * The screen speaks to the API only through the transport (ADR 0002): it
 * hands over the typed credentials, and a rejected sign-in arrives as
 * ApiTransportError — the screen never sees an HTTP shape. A successful
 * sign-in publishes the session (the session service owns it) and lands the
 * visitor on the home route.
 *
 * Errors speak only after a submit attempt: a field the visitor has not
 * acted on is never scolded — the submitted flag is the screen's own gate
 * over the form's error state.
 */
@Component({
  selector: 'rw-login-screen',
  imports: [Input, Button],
  styleUrl: './login-screen.css',
  template: `
    <h1>Sign in</h1>
    <p class="intro">Welcome back — sign in with your email and password.</p>
    @if (formError(); as message) {
      <p class="form-error">{{ message }}</p>
    }
    <form class="auth-form" (submit)="onSubmit($event)">
      <div class="field">
        <lib-input label="Email" [(value)]="loginForm.email().value" />
        @if (emailError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <div class="field">
        <lib-input label="Password" type="password" [(value)]="loginForm.password().value" />
        @if (passwordError(); as message) {
          <p class="field-error">{{ message }}</p>
        }
      </div>
      <lib-button type="submit" [disabled]="isSubmitting()">Sign in</lib-button>
    </form>
  `,
})
export class LoginScreen {
  private readonly transport = inject(ApiTransport);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  /** The form's data model: what the visitor types, and what sign-in sends. */
  private readonly model = signal<LoginUser>({ email: '', password: '' });

  /**
   * The Signal Form over the model: the schema is the validation. The
   * messages are the visitor's own — what is missing, what is malformed —
   * never the validator's vocabulary.
   */
  protected readonly loginForm = form(this.model, (p) => {
    required(p.email, { message: 'An email address is required.' });
    email(p.email, { message: 'That email address is not valid.' });
    required(p.password, { message: 'A password is required.' });
  });

  /** Whether a submit attempt has happened: from here on, errors speak. */
  protected readonly submitted = signal(false);

  /**
   * The form's in-flight state, straight from the field state: the button
   * yields while the request travels, so a second press cannot sign in
   * twice.
   */
  protected readonly isSubmitting = computed(() => this.loginForm().submitting());

  /** What each field owes the visitor, shown once the form has been submitted. */
  protected readonly emailError = computed(() => this.firstError(this.loginForm.email));
  protected readonly passwordError = computed(() => this.firstError(this.loginForm.password));

  /**
   * What the whole form owes when no single field owns it: an API failure
   * that maps to no field, or a request that never reached the API at all.
   */
  protected readonly formError = computed(() =>
    this.submitted() ? (this.loginForm().errors()[0]?.message ?? null) : null,
  );

  /**
   * A submit attempt: mark the attempt (so errors may speak), then submit —
   * Signal Forms runs the action only when the schema is satisfied.
   */
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    await submit(this.loginForm, {
      action: async () => {
        try {
          const user = await this.transport.signIn(this.loginForm().value());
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

  /** The form field an API failure pins to — the root when it pins to none
   * this form has (the sign-in form owns no username field). */
  private fieldTreeFor(field: ApiFailure['field']): FieldTree<LoginUser> | FieldTree<string> {
    switch (field) {
      case 'email':
        return this.loginForm.email;
      case 'password':
        return this.loginForm.password;
      default:
        return this.loginForm;
    }
  }

  /** The first error a field carries, shown only once the form has been submitted. */
  private firstError(field: FieldTree<string>): string | null {
    return this.submitted() ? (field().errors()[0]?.message ?? null) : null;
  }
}
