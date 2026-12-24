import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ConfirmDialog } from './confirm-dialog';
import { darkPanelStyle, headingStyle } from '../../story-shared';

const meta: Meta<ConfirmDialog> = {
  title: 'Molecules/Confirm Dialog',
  component: ConfirmDialog,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'The Confirm dialog Molecule interrupts the page to ask whether an action should go ' +
          'ahead, and resolves as either a confirmation or a cancellation. Consumers bind ' +
          '`[(open)]`, set `heading`, project the message and listen to `(confirmed)` and ' +
          '`(cancelled)`: every dismissal without confirming (Cancel, Escape, or a backdrop ' +
          'click while `closeOnBackdrop` holds) writes `open` to false and emits `cancelled`; ' +
          'Confirm only emits — the consumer closes the dialog once the confirmed action has ' +
          'actually succeeded. The dialog is a native `<dialog>` opened modally, so page ' +
          'inertness, focus containment and focus return come from the platform, and initial ' +
          'focus always lands on Cancel. Styling resolves through tokens alone (ADR 0001): ' +
          'use the themes switcher or the Themes story to see both Themes (light is the ' +
          'default; dark activates via `data-theme="dark"` on an ancestor).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<ConfirmDialog>;

/**
 * The default surface. The dialog opens modally over a dimmed backdrop;
 * Cancel, Escape and a backdrop click all cancel. Confirming only emits —
 * the stories here are static, so re-render the story to try a path again.
 */
export const ConfirmAndCancel: Story = {
  render: () => ({
    template: `
      <lib-confirm-dialog heading="Delete comment?" [open]="true">
        <p>This can't be undone. The comment, its replies and its votes go with it.</p>
      </lib-confirm-dialog>
    `,
  }),
};

/**
 * The configurable surface: custom labels, a destructive Confirm and a
 * locked backdrop. With `closeOnBackdrop` false, a backdrop click does
 * nothing — Cancel and Escape still cancel. (A bare boolean attribute
 * would reach the signal input as the empty string, so the flag gets an
 * explicit binding.)
 */
export const Configured: Story = {
  render: () => ({
    template: `
      <lib-confirm-dialog
        heading="Delete workspace?"
        [open]="true"
        confirmLabel="Yes, delete it"
        cancelLabel="Keep it"
        confirmVariant="destructive"
        [closeOnBackdrop]="false"
      >
        <p>Every project, deployment and credential in this workspace goes with it.</p>
      </lib-confirm-dialog>
    `,
  }),
};

/**
 * The molecule in both Themes at once. Both dialogs open modally and the
 * dark-theme dialog stacks above the light one; dismissing the top one
 * (Cancel or Escape) reveals the light-theme dialog underneath, so a single
 * visit verifies both surfaces — and their contrast — by hand.
 */
export const Themes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-5); color: var(--foreground)">
        <section>
          <h3 style="${headingStyle}">Light theme (default)</h3>
          <lib-confirm-dialog heading="Delete comment?" [open]="true">
            <p>This can't be undone.</p>
          </lib-confirm-dialog>
        </section>
        <section data-theme="dark" style="${darkPanelStyle}">
          <h3 style="${headingStyle}">Dark theme</h3>
          <lib-confirm-dialog heading="Delete comment?" [open]="true">
            <p>This can't be undone.</p>
          </lib-confirm-dialog>
        </section>
      </div>
    `,
  }),
};
