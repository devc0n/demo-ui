import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Link, type LinkVariant } from './link';

const meta: Meta<Link> = {
  title: 'Atoms/Link',
  component: Link,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'The Link Atom: Button-style variants on an anchor, styled from Design tokens alone ' +
          '(ADR 0001). href is required, so an anchor can never go nowhere. Externalness is ' +
          'derived from the href itself (glossary: Internal link / External link) — absolute ' +
          'and protocol-relative URLs render the external-link icon in front of the label; ' +
          'relative, root-relative, fragment and query hrefs stay internal. target is the ' +
          'caller\'s choice — Link never sets it — but target="_blank" automatically gains ' +
          'rel="noopener noreferrer". Link has no sizes: its geometry lives in Component-tier ' +
          'tokens. Use the themes switcher for the light/dark comparison, or the Themes ' +
          'story, which pins both Themes side by side.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Link>;

const variants: readonly LinkVariant[] = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'destructive',
];

const panelStyle = 'display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4)';
const headingStyle =
  'margin: 0 0 var(--space-3); font-size: var(--font-size-sm); color: var(--muted-foreground)';
const noteStyle = 'margin: 0; font-size: var(--font-size-sm); color: var(--muted-foreground)';

/** All five variants — the same surface pairs as Button, on anchors. */
export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-6)">
        ${variants
          .map(
            (variant) => `
        <section>
          <h3 style="${headingStyle}">${variant}</h3>
          <div style="${panelStyle}">
            <lib-link href="/docs/${variant}" variant="${variant}">${variant.charAt(0).toUpperCase()}${variant.slice(1)}</lib-link>
          </div>
        </section>`,
          )
          .join('')}
      </div>
    `,
  }),
};

/** Internal links: nothing here leaves the application, so no icon renders. */
export const Internal: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-4)">
        <div style="${panelStyle}">
          <lib-link href="docs/intro">Relative</lib-link>
          <lib-link href="/docs/getting-started">Root-relative</lib-link>
          <lib-link href="./intro">Current-directory</lib-link>
          <lib-link href="../changelog">Up a directory</lib-link>
          <lib-link href="#section-heading">Fragment</lib-link>
          <lib-link href="docs/page?tab=2#results">Query and fragment</lib-link>
        </div>
        <p style="${noteStyle}">
          Relative, root-relative, fragment and query hrefs stay inside the application —
          none of them renders the external-link icon.
        </p>
      </div>
    `,
  }),
};

/** External links: the icon rides in front of the label, at text size. */
export const External: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-4)">
        <div style="${panelStyle}">
          <lib-link href="https://example.com/docs">Absolute URL</lib-link>
          <lib-link href="mailto:hello@example.com">mailto</lib-link>
          <lib-link href="//cdn.example.com/app.js">Protocol-relative</lib-link>
        </div>
        <p style="${noteStyle}">
          Absolute and protocol-relative hrefs leave the application, so each renders the
          external-link icon — in front of the label, sized by the --lib-icon-size override
          the anchor carries.
        </p>
      </div>
    `,
  }),
};

/** New tab is the caller's choice — and _blank hardens itself automatically. */
export const NewTab: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-direction: column; gap: var(--space-4)">
        <div style="${panelStyle}">
          <lib-link href="https://example.com/docs" target="_blank">External, new tab</lib-link>
          <lib-link href="/docs/getting-started" target="_self">Internal, same tab</lib-link>
        </div>
        <p style="${noteStyle}">
          Link never sets target by itself. When the caller does choose target="_blank",
          rel="noopener noreferrer" is applied automatically — and only then.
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
            <lib-link href="/docs/getting-started">Internal</lib-link>
            <lib-link href="https://example.com/docs">External</lib-link>
            <lib-link href="https://example.com/docs" target="_blank">External, new tab</lib-link>
          </div>
        </section>
        <section
          data-theme="dark"
          style="background: var(--background); color: var(--foreground); padding: var(--space-5); border-radius: var(--radius-lg)"
        >
          <h3 style="${headingStyle}">Dark theme</h3>
          <div style="${panelStyle}">
            <lib-link href="/docs/getting-started">Internal</lib-link>
            <lib-link href="https://example.com/docs">External</lib-link>
            <lib-link href="https://example.com/docs" target="_blank">External, new tab</lib-link>
          </div>
        </section>
      </div>
    `,
  }),
};
