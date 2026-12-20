import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { Accordion } from './accordion';
import { AccordionItem } from './accordion-item';

const meta: Meta<Accordion> = {
  title: 'Molecules/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  // The render templates compose container and items directly, so both must
  // be in scope of the story host component.
  decorators: [moduleMetadata({ imports: [AccordionItem] })],
  parameters: {
    docs: {
      description: {
        story:
          "The Accordion Molecule sits on the Angular CDK's state engine: one panel open at a " +
          'time by default, `multi` to keep several open, and `disabled` items that refuse to ' +
          'toggle. Headers are buttons wired with aria-expanded and aria-controls, panels are ' +
          'labelled regions, and the open/close animation yields to prefers-reduced-motion. ' +
          'Styling resolves through tokens alone (ADR 0001): use the themes switcher or the ' +
          'Themes story to see both Themes (light is the default; dark activates via ' +
          '`data-theme="dark"` on an ancestor).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Accordion>;

const wrapperStyle =
  'display: flex; flex-direction: column; gap: var(--space-4); font-family: system-ui, sans-serif';
const labelStyle =
  'margin: 0 0 var(--space-3); font-size: var(--font-size-sm); color: var(--muted-foreground)';

/** One item: the header button plus the content projected into the panel. */
const item = (title: string, body: string, disabled = false): string =>
  `<lib-accordion-item title="${title}"${disabled ? ' disabled' : ''}>
        <p>${body}</p>
      </lib-accordion-item>`;

/** The FAQ items the showcase stories share. */
const faqItems = (): string =>
  [
    item(
      'What is demo-ui?',
      'A token-driven component library: every visual decision resolves through design tokens, so components and Themes stay in sync.',
    ),
    item(
      'How do I install it?',
      'Add the package to your application and import the styles entry — the components arrive as standalone Angular components.',
    ),
    item(
      'Does it work in dark mode?',
      'Yes. The Semantic tier carries light and dark value sets, switched by the theme attribute on an ancestor.',
    ),
  ].join('\n');

/** Default behaviour: opening a panel closes the one before it. */
export const SingleOpen: Story = {
  render: () => ({
    template: `
      <div style="${wrapperStyle}">
        <lib-accordion>
          ${faqItems()}
        </lib-accordion>
      </div>
    `,
  }),
};

/** With `multi`, panels open and close independently. */
export const MultiOpen: Story = {
  render: () => ({
    template: `
      <div style="${wrapperStyle}">
        <lib-accordion multi>
          ${faqItems()}
        </lib-accordion>
      </div>
    `,
  }),
};

/** Disabled items refuse to toggle and render muted; the rest still work. */
export const Disabled: Story = {
  render: () => ({
    template: `
      <div style="${wrapperStyle}">
        <lib-accordion>
          ${item('Release date', 'Not announced yet.', true)}
          ${item(
            'How do panels behave?',
            'Click a header to open its panel; while the accordion is in single-open mode that closes the previously opened panel.',
          )}
          ${item('Pricing', 'Still being written.', true)}
        </lib-accordion>
      </div>
    `,
  }),
};

/** The molecule in both Themes at once. */
export const Themes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-5); color: var(--foreground)">
        <section>
          <h3 style="${labelStyle}">Light theme (default)</h3>
          <lib-accordion>
            ${item('What is demo-ui?', 'A token-driven component library: every visual decision resolves through design tokens.')}
            ${item('How do I install it?', 'Add the package and import the styles entry; components arrive standalone.')}
          </lib-accordion>
        </section>
        <section
          data-theme="dark"
          style="background: var(--background); color: var(--foreground); padding: var(--space-5); border-radius: var(--radius-lg)"
        >
          <h3 style="${labelStyle}">Dark theme</h3>
          <lib-accordion>
            ${item('What is demo-ui?', 'A token-driven component library: every visual decision resolves through design tokens.')}
            ${item('How do I install it?', 'Add the package and import the styles entry; components arrive standalone.')}
          </lib-accordion>
        </section>
      </div>
    `,
  }),
};
