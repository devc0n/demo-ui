import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Input } from './input';
import { darkPanelStyle, headingStyle } from '../../story-shared';

const meta: Meta<Input> = {
  title: 'Atoms/Input',
  component: Input,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          "The Input Atom: the library's text field, styled from Design tokens alone " +
          '(ADR 0001) — geometry from the Component tier, colors from the Semantic tier ' +
          '— so both Themes work with zero component-specific rules. label is required: ' +
          'the field can never render without an accessible name. value is a model(), so ' +
          'consumers bind it with [(value)]="email" and own the state — typing pushes ' +
          'through the binding. type defaults to "text" and the caller opts into ' +
          '"password" for the sign-in/sign-up screens. Use the themes switcher for the ' +
          'light/dark comparison, or the Themes story, which pins both Themes side by side.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Input>;

const panelStyle = 'display: flex; flex-direction: column; gap: var(--space-4)';
const noteStyle = 'margin: 0; font-size: var(--font-size-sm); color: var(--muted-foreground)';

/** The hint is caller-controlled: null (the default) renders no placeholder. */
export const Placeholder: Story = {
  render: () => ({
    template: `
      <div style="${panelStyle}">
        <lib-input label="Email" placeholder="you@example.com" />
        <lib-input label="Search" />
        <p style="${noteStyle}">
          A placeholder is a hint shown while the field is empty, not a value: the
          field starts empty, and its accessible name comes from the required label.
        </p>
      </div>
    `,
  }),
};

/** The sign-in/sign-up screens' password fields: type="password" masks input. */
export const Password: Story = {
  render: () => ({
    template: `
      <div style="${panelStyle}">
        <lib-input label="Current password" type="password" placeholder="••••••••" />
        <lib-input label="Display name" placeholder="Ada Lovelace" />
        <p style="${noteStyle}">
          type defaults to "text" so the field is a plain text control; the caller
          opts into "password" — the same defaulted-type mechanism Button uses for
          its button/submit/reset types.
        </p>
      </div>
    `,
  }),
};

/** Both Themes from tokens alone; the dark panel is pinned with data-theme="dark". */
export const Themes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-5); color: var(--foreground)">
        <section>
          <h3 style="${headingStyle}">Light theme (default)</h3>
          <div style="${panelStyle}">
            <lib-input label="Email" placeholder="you@example.com" />
            <lib-input label="Password" type="password" placeholder="••••••••" />
          </div>
        </section>
        <section data-theme="dark" style="${darkPanelStyle}">
          <h3 style="${headingStyle}">Dark theme</h3>
          <div style="${panelStyle}">
            <lib-input label="Email" placeholder="you@example.com" />
            <lib-input label="Password" type="password" placeholder="••••••••" />
          </div>
        </section>
      </div>
    `,
  }),
};
