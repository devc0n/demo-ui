import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Textarea } from './textarea';
import { darkPanelStyle, headingStyle } from '../../story-shared';

const meta: Meta<Textarea> = {
  title: 'Atoms/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'The Textarea Atom — the multi-line text primitive the article-writing screens ' +
          "demand (RealWorld: the editor's markdown body). Styled exclusively through " +
          'Design tokens (ADR 0001): geometry and the surface pair resolve through the ' +
          'Component and Semantic tiers, so retuning touches tokens alone and both Themes ' +
          'work with no component-specific rules. The label is required and explicitly ' +
          'associated (label for/id), so the field always has an accessible name; the ' +
          'value is a two-way model the consumer binds with [(value)]. The showcase ' +
          'renders the field states in both Themes: the dark panel is pinned with ' +
          '`data-theme="dark"` on its wrapper; the light panel follows the themes ' +
          'switcher (light is the default).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Textarea>;

/**
 * The field states, side by side. The disabled case needs an explicit
 * `[disabled]="true"` binding: a bare `disabled` attribute on a component
 * element reaches the signal input as the empty string, which is falsy —
 * HTML's boolean-attribute semantics ("presence means true") only apply to
 * native elements, not components (button.stories.ts gotcha).
 */
const statesMarkup = `
      <div style="display: flex; flex-direction: column; gap: var(--space-3)">
        <lib-textarea label="Empty field" />
        <lib-textarea label="With placeholder" placeholder="Write the article body…" />
        <lib-textarea label="Prefilled editor" value="# RealWorld, a Medium clone" />
        <lib-textarea label="Disabled" [disabled]="true" />
      </div>
    `;

/** The four field states — empty, placeholder, prefilled, disabled — in both Themes. */
export const States: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-5); color: var(--foreground)">
        <section>
          <h3 style="${headingStyle}">Light theme (default)</h3>
          ${statesMarkup}
        </section>
        <section data-theme="dark" style="${darkPanelStyle}">
          <h3 style="${headingStyle}">Dark theme</h3>
          ${statesMarkup}
        </section>
      </div>
    `,
  }),
};

/**
 * The RealWorld use case: the editor's markdown body, two-way bound —
 * typed text mirrors back into the consumer's signal on every keystroke.
 */
export const EditorBody: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-4); color: var(--foreground)">
        <lib-textarea
          label="Article body"
          placeholder="Write the article in markdown…"
          value="## Getting started\n\nRealWorld is a Medium clone built with the demo-ui library."
        />
      </div>
    `,
  }),
};
