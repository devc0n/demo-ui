import {
  auditTokenSystem,
  composite,
  contrastRatio,
  customProperties,
  parseColor,
  referencedTokens,
  resolveToken,
} from './token-audit';
import reference from './tokens/reference.css?raw';
import semantic from './tokens/semantic.css?raw';
import component from './tokens/component.css?raw';

const stylesheets = Object.values(
  import.meta.glob<string>(
    ['/projects/demo-ui/src/lib/**/*.css', '/projects/realworld-demo/src/**/*.css'],
    { query: '?raw', import: 'default', eager: true },
  ),
);

const sources = { tokens: [reference, semantic, component], semantic, stylesheets };

describe('Design token system (current Brand)', () => {
  it('reads every library and app stylesheet', () => {
    expect(stylesheets.length).toBeGreaterThan(10);
  });

  it('has no undefined references or literal typography, a complete dark Theme and AA contrast', () => {
    expect(auditTokenSystem(sources)).toEqual([]);
  });

  describe('purpose-named radius roles', () => {
    const tokens = () =>
      new Map(
        [reference, semantic, component].flatMap((css) => [...customProperties(css, ':root')]),
      );
    const radii = (theme: Map<string, string>) =>
      Object.fromEntries(
        ['button', 'link', 'input', 'textarea', 'confirm-dialog'].map((c) => [
          c,
          resolveToken(theme, `--lib-${c}-radius`),
        ]),
      );

    it('keep the shapes the components had before the split', () => {
      expect(radii(tokens())).toEqual({
        button: '0.5rem',
        link: '0.5rem',
        input: '0.5rem',
        textarea: '0.5rem',
        'confirm-dialog': '0.875rem',
      });
    });

    it('reshape only actions when --radius-action changes', () => {
      const theme = tokens().set('--radius-action', '9999px');
      expect(radii(theme)).toMatchObject({
        button: '9999px',
        link: '9999px',
        input: '0.5rem',
        textarea: '0.5rem',
      });
    });

    it('reshape only fields when --radius-field changes', () => {
      const theme = tokens().set('--radius-field', '0');
      expect(radii(theme)).toMatchObject({
        button: '0.5rem',
        link: '0.5rem',
        input: '0',
        textarea: '0',
      });
    });

    it('reshape only surfaces when --radius-surface changes', () => {
      const theme = tokens().set('--radius-surface', '0');
      expect(radii(theme)).toEqual({
        button: '0.5rem',
        link: '0.5rem',
        input: '0.5rem',
        textarea: '0.5rem',
        'confirm-dialog': '0',
      });
    });
  });
});

/** A minimal, passing Brand that each test breaks in exactly one way. */
const SEMANTIC = `
  :root {
    --space-1: 1rem;
    --font-family-sans: var(--sans);
    --font-weight-bold: var(--weight-700);
    --background: var(--white);
    --foreground: var(--black);
    --card: var(--white);
    --card-foreground: var(--black);
    --popover: var(--white);
    --popover-foreground: var(--black);
    --secondary: var(--white);
    --muted: var(--white);
    --accent: var(--white);
    --ring: var(--black);
  }
  [data-theme='dark'] {
    --background: var(--black);
    --foreground: var(--white);
    --card: var(--black);
    --card-foreground: var(--white);
    --popover: var(--black);
    --popover-foreground: var(--white);
    --secondary: var(--black);
    --muted: var(--black);
    --accent: var(--black);
    --ring: var(--white);
  }
`;
const REFERENCE = ':root { --white: #fff; --black: #000; --sans: Arial; --weight-700: 700; }';

function audit(edit: { semantic?: string; stylesheet?: string; component?: string } = {}) {
  const sem = edit.semantic ?? SEMANTIC;
  return auditTokenSystem({
    tokens: [REFERENCE, sem, edit.component ?? ''],
    semantic: sem,
    stylesheets: [edit.stylesheet ?? '.x { padding: var(--space-1); }'],
  });
}

describe('auditTokenSystem', () => {
  it('passes a sound Brand', () => {
    expect(audit()).toEqual([]);
  });

  it('fails on a reference to an undefined token', () => {
    expect(audit({ stylesheet: '.x { color: var(--nope); }' })).toEqual([
      'var(--nope) is referenced but never defined',
    ]);
  });

  it('accepts a token declared locally in a stylesheet', () => {
    expect(audit({ stylesheet: '.x { --local: 1px; margin: var(--local); }' })).toEqual([]);
  });

  it('ignores references inside comments', () => {
    expect(audit({ stylesheet: '/* var(--nope) */ .x { margin: 0; }' })).toEqual([]);
  });

  it('fails on a literal font weight in a stylesheet', () => {
    expect(audit({ stylesheet: '.x { font-weight: bold; }' })).toEqual([
      'literal font-weight: bold (use a --font-weight-* role)',
    ]);
  });

  it('fails on a literal font family in a stylesheet', () => {
    expect(audit({ stylesheet: '.x { font-family: Arial, sans-serif; }' })).toEqual([
      'literal font-family: Arial, sans-serif (use --font-family-sans)',
    ]);
  });

  it('accepts inherited and font-token declarations', () => {
    const stylesheet = `.x { --lib-x-font-weight: var(--font-weight-bold); }
      .y { font-family: inherit !important; font-weight: var(--font-weight-bold); }
      .z { font-family: var(--font-family-sans); font-weight: var( --lib-x-font-weight ); }`;
    expect(audit({ stylesheet })).toEqual([]);
  });

  it('fails on font tokens that smuggle in a literal or the wrong role', () => {
    const stylesheet = `.x { font-weight: var(--font-weight-bold, 700); font-family: var(--space-1); }`;
    expect(audit({ stylesheet })).toEqual([
      'literal font-weight: var(--font-weight-bold, 700) (use a --font-weight-* role)',
      'literal font-family: var(--space-1) (use --font-family-sans)',
    ]);
  });

  it('fails on the font shorthand and on any letter case', () => {
    const stylesheet = '.x { font: bold 1rem Arial; } .y { FONT-WEIGHT: 600; }';
    expect(audit({ stylesheet })).toEqual([
      'literal font: bold 1rem Arial (use --font-family-sans and a --font-weight-* role)',
      'literal FONT-WEIGHT: 600 (use a --font-weight-* role)',
    ]);
  });

  it('fails on a raw font weight in a Component tier or local token', () => {
    expect(audit({ component: ':root { --lib-label-font-weight: 500; }' })).toEqual([
      'literal --lib-label-font-weight: 500 (use a --font-weight-* role)',
    ]);
    expect(audit({ stylesheet: '.x { --lib-link-font-family: serif; }' })).toEqual([
      'literal --lib-link-font-family: serif (use --font-family-sans)',
    ]);
  });

  it('ignores font declarations inside comments', () => {
    expect(audit({ stylesheet: '/* font-weight: bold; */ .x { margin: 0; }' })).toEqual([]);
  });

  it('fails when a colour role is removed from the dark Theme', () => {
    const problems = audit({ semantic: SEMANTIC.replace('--card: var(--black);', '') });
    expect(problems).toContain('colour role --card is missing from the dark Theme');
  });

  it('does not require theme-independent roles in the dark Theme', () => {
    expect(audit().some((p) => p.includes('--space-1'))).toBe(false);
  });

  it('fails on a role that only the dark Theme defines', () => {
    const problems = audit({
      semantic: SEMANTIC.replace("[data-theme='dark'] {", "[data-theme='dark'] { --extra: #000;"),
    });
    expect(problems).toEqual(['--extra is in the dark Theme only']);
  });

  it('fails a foreground/background pair below 4.5:1', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--card-foreground: var(--black);', '--card-foreground: #777;'),
    });
    expect(problems).toEqual(['light: --card-foreground on --card is 4.48:1, below 4.5:1']);
  });

  it('fails --foreground on --background below 4.5:1 in the dark Theme', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--foreground: var(--white);', '--foreground: #444;'),
    });
    expect(problems).toEqual(['dark: --foreground on --background is 2.16:1, below 4.5:1']);
  });

  it('fails the ring below 3:1 on any surface it can sit on', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--accent: var(--white);', '--accent: #444;'),
    });
    expect(problems).toEqual(['light: --ring on --accent is 2.16:1, below 3:1']);
  });

  it('passes the ring at exactly 3:1 and above', () => {
    // #949494 on white is 3.03:1 — a ring the text minimum would reject.
    const problems = audit({
      semantic: SEMANTIC.replace('--ring: var(--black);', '--ring: #949494;'),
    });
    expect(problems).toEqual([]);
  });

  it('composites a translucent surface over the page before measuring', () => {
    // 10% black over white is near-white, so black text still clears 4.5:1.
    const problems = audit({
      semantic: SEMANTIC.replace('--card: var(--white);', '--card: oklch(0 0 0 / 10%);'),
    });
    expect(problems).toEqual([]);
  });

  it('reports a pair whose colour cannot be parsed', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--card: var(--white);', '--card: red;'),
    });
    expect(problems).toContain('light: --card-foreground on --card is not a colour pair');
  });

  it('fails a colour role written in a syntax it cannot read', () => {
    const problems = audit({
      semantic: SEMANTIC.replace(
        "[data-theme='dark'] {",
        ":root { --border: rgb(0 0 0); }\n[data-theme='dark'] {",
      ),
    });
    expect(problems).toContain('--border: rgb(0 0 0) is not a supported colour (use hex or oklch)');
  });

  it('reads a Theme block whose selector list includes the Theme selector', () => {
    const problems = audit({
      semantic: SEMANTIC.replace(':root {', ":root, [data-theme='light'] {"),
    });
    expect(problems).toEqual([]);
  });

  it('reports each broken role once', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--muted: var(--white);', '--muted: var(--gone);'),
    });
    expect(problems.filter((p) => p === '--muted: --gone is not defined')).toHaveLength(1);
  });

  it('reports an unresolvable role', () => {
    const problems = audit({
      semantic: SEMANTIC.replace('--muted: var(--white);', '--muted: var(--gone);'),
    });
    expect(problems).toContain('--muted: --gone is not defined');
    expect(problems).toContain('light: --ring on --muted is not a colour pair');
  });
});

describe('token parsing', () => {
  it('collects custom properties for one selector across blocks', () => {
    const css = ':root { --a: 1; } .x { --b: 2; } :root { --c: 3 ; }';
    expect([...customProperties(css, ':root')]).toEqual([
      ['--a', '1'],
      ['--c', '3'],
    ]);
    expect([...customProperties(css).keys()]).toEqual(['--a', '--b', '--c']);
  });

  it('finds every var() reference', () => {
    expect(referencedTokens('a { b: calc(var( --x) + var(--y-2)); }')).toEqual(['--x', '--y-2']);
  });

  it('follows var() chains and rejects undefined and cyclic tokens', () => {
    const theme = new Map([
      ['--a', 'var(--b)'],
      ['--b', '0 0 var(--c)'],
      ['--c', '#fff'],
      ['--loop', 'var(--loop)'],
    ]);
    expect(resolveToken(theme, '--a')).toBe('0 0 #fff');
    expect(() => resolveToken(theme, '--missing')).toThrow('--missing is not defined');
    expect(() => resolveToken(theme, '--loop')).toThrow('--loop is cyclic');
  });
});

describe('colour maths', () => {
  const close = (actual: readonly number[] | undefined, expected: number[]) => {
    expect(actual).toHaveLength(expected.length);
    expected.forEach((value, i) => {
      expect(actual?.[i]).toBeCloseTo(value, 3);
    });
  };

  it('parses hex colours', () => {
    close(parseColor('#0058A3'), [0, 88 / 255, 163 / 255, 1]);
    close(parseColor('#fff'), [1, 1, 1, 1]);
    expect(parseColor('#12345')).toBeUndefined();
  });

  it('converts oklch to sRGB, including percentages and alpha', () => {
    close(parseColor('oklch(1 0 0)'), [1, 1, 1, 1]);
    close(parseColor('oklch(0 0 0 / 10%)'), [0, 0, 0, 0.1]);
    close(parseColor('oklch(50% 0 0 / 0.5)'), [0.389, 0.389, 0.389, 0.5]);
    // shadcn's destructive red (#e7000b in sRGB, gamut-clamped).
    close(parseColor('oklch(0.577 0.245 27.325)'), [0.906, 0, 0.042, 1]);
    // A hue whose blue channel dominates exercises the third matrix row.
    close(parseColor('oklch(0.452 0.313 264.052)'), [0, 0.0019, 0.9995, 1]);
    expect(parseColor('red')).toBeUndefined();
    expect(parseColor('0 1px 2px oklch(0 0 0 / 5%)')).toBeUndefined();
  });

  it('composites source-over onto an opaque colour', () => {
    expect(composite([1, 1, 1, 0.25], [0, 0, 0, 1])).toEqual([0.25, 0.25, 0.25, 1]);
  });

  it('computes the WCAG ratio in either order', () => {
    expect(contrastRatio([0, 0, 0, 1], [1, 1, 1, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([1, 1, 1, 1], [0, 0, 0, 1])).toBeCloseTo(21, 5);
    // #767676 on white: the classic AA boundary, 4.54:1.
    const grey = 0x76 / 255;
    expect(contrastRatio([grey, grey, grey, 1], [1, 1, 1, 1])).toBeCloseTo(4.54, 2);
    // Low-channel linear segment: #050505 on black.
    const dark = 5 / 255;
    expect(contrastRatio([dark, dark, dark, 1], [0, 0, 0, 1])).toBeCloseTo(1.0304, 3);
  });
});
