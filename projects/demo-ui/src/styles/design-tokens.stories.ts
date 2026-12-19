import type { Meta, StoryObj } from '@storybook/angular-vite';

const meta: Meta = {
  title: 'Foundations/Design Tokens',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        story:
          'Sample markup styled only by Semantic tier Design tokens — no component, no Reference or ' +
          'Component tier values. Use the themes switcher to verify both Themes: light is the default ' +
          '(no attribute needed); dark activates via `data-theme="dark"` on an ancestor element.',
      },
    },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Hairline geometry (1px borders, 2px ring outline) is structural, not a
 * Design token; every color, size and radius value comes from the Semantic
 * tier, so the whole sample re-themes with the Theme switcher alone.
 */
export const SemanticTokens: Story = {
  render: () => ({
    template: `
      <div
        style="background: var(--background); color: var(--foreground); padding: var(--space-6); border-radius: var(--radius-lg); font-family: system-ui, sans-serif"
      >
        <h1 style="font-size: var(--font-size-lg); margin: 0 0 var(--space-2)">
          Semantic Design tokens
        </h1>
        <p style="margin: 0 0 var(--space-2)">
          Body text: --foreground on --background, the highest-contrast pairing in both Themes.
        </p>
        <p style="margin: 0 0 var(--space-4); color: var(--muted-foreground)">
          Muted text: --muted-foreground on the page background.
        </p>

        <div style="display: flex; flex-wrap: wrap; gap: var(--space-3); margin: 0 0 var(--space-4)">
          <button
            type="button"
            style="background: var(--primary); color: var(--primary-foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm)"
          >
            Primary
          </button>
          <button
            type="button"
            style="background: var(--secondary); color: var(--secondary-foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm)"
          >
            Secondary
          </button>
          <button
            type="button"
            style="background: var(--accent); color: var(--accent-foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm)"
          >
            Accent
          </button>
          <button
            type="button"
            style="background: var(--destructive); color: var(--destructive-foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm)"
          >
            Destructive
          </button>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: var(--space-3)">
          <div
            style="background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: var(--radius-lg); box-shadow: var(--shadow-md); padding: var(--space-4); font-size: var(--font-size-sm)"
          >
            Card surface: --card / --card-foreground with a --border hairline and --shadow-md
          </div>
          <div
            style="background: var(--muted); color: var(--foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm)"
          >
            Muted chip: --muted surface with --foreground text
          </div>
          <button
            type="button"
            style="background: var(--secondary); color: var(--secondary-foreground); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm); outline: 2px solid var(--ring); outline-offset: 2px"
          >
            Focus ring: --ring
          </button>
        </div>
      </div>
    `,
  }),
};
