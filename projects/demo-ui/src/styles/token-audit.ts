/*
 * Token-system audit: reads the Design token tiers and every stylesheet as
 * plain text and reports what breaks the system — undefined token references,
 * literal typography, Semantic roles missing from a Theme, and WCAG AA
 * contrast failures. Pure functions only, so the same audit runs unchanged on
 * every Brand branch.
 */

export interface TokenSources {
  /** Reference, Semantic and Component tier files, in Styles entry order. */
  readonly tokens: readonly string[];
  /** The Semantic tier file on its own: its `:root` names are the roles. */
  readonly semantic: string;
  /** Every library and app stylesheet that consumes tokens. */
  readonly stylesheets: readonly string[];
}

export type Rgba = readonly [r: number, g: number, b: number, a: number];
type Theme = ReadonlyMap<string, string>;
type ContrastPair = readonly [fg: string, bg: string, min: number];

const LIGHT = ':root';
const DARK = "[data-theme='dark']";
/** Surfaces the focus ring can sit on (WCAG 1.4.11 needs 3:1 on each). */
const RING_SURFACES = ['background', 'card', 'popover', 'secondary', 'muted', 'accent'];
const TEXT_MIN = 4.5;
const RING_MIN = 3;

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** Custom properties declared in rule blocks whose selector is exactly `selector` (or any selector when omitted). */
/**
 * A font-family/font-weight/font declaration, or a token carrying one
 * (`--lib-*-font-weight`). Reference and Semantic roles (`--ref-font-weight-700`,
 * `--font-weight-bold`) don't end in the property name, so they may hold literals.
 */
const FONT_DECLARATION =
  /(?<=[{;\s])(--[\w-]*-font-(?:family|weight)|font(?:-family|-weight)?)\s*:\s*([^;}]+)/gi;
/** The only values a font declaration may take besides `inherit`: one role or font token, no fallback. */
const FONT_TOKEN: Partial<Record<string, RegExp>> = {
  family: /^var\(\s*--(font-family-sans|[\w-]+-font-family)\s*\)$/,
  weight: /^var\(\s*--(font-weight-[\w-]+|[\w-]+-font-weight)\s*\)$/,
};
const FONT_ROLE_HINT = {
  family: '--font-family-sans',
  weight: 'a --font-weight-* role',
  font: '--font-family-sans and a --font-weight-* role',
};

export function customProperties(css: string, selector?: string): Map<string, string> {
  const props = new Map<string, string>();
  for (const [, sel = '', body = ''] of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (selector !== undefined && !sel.split(',').some((part) => part.trim() === selector)) {
      continue;
    }
    for (const [, name = '', value = ''] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
      props.set(name, value.trim());
    }
  }
  return props;
}

/** Every custom property name referenced through `var()`. */
export const referencedTokens = (css: string) =>
  [...stripComments(css).matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name = '']) => name);

/** Follows `var()` chains to a final value; throws on an undefined or cyclic token. */
export function resolveToken(theme: Theme, name: string, seen: readonly string[] = []): string {
  const value = theme.get(name);
  if (value === undefined) throw new Error(`${name} is not defined`);
  if (seen.includes(name)) throw new Error(`${name} is cyclic`);
  return value.replace(/var\(\s*(--[\w-]+)\s*\)/g, (_, ref: string) =>
    resolveToken(theme, ref, [...seen, name]),
  );
}

const unit = (raw: string) => (raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw));

/** Gamma-encoded sRGB channel from linear light, clamped to the sRGB gamut. */
function encode(linear: number) {
  const c = Math.min(1, Math.max(0, linear));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** Parses `oklch(L C H [/ A])` or `#rgb`/`#rrggbb` to gamma-encoded sRGB + alpha; undefined for anything else. */
export function parseColor(value: string): Rgba | undefined {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value)?.[1];
  if (hex !== undefined) {
    const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
    const channel = (i: number) => parseInt(full.slice(i * 2, i * 2 + 2), 16) / 255;
    return [channel(0), channel(1), channel(2), 1];
  }
  const match = /^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+%?)\s*)?\)$/i.exec(
    value,
  );
  if (!match) return undefined;
  const [, l = '', c = '', h = '', alpha = '1'] = match;
  const lightness = unit(l);
  const hue = (parseFloat(h) * Math.PI) / 180;
  const a = parseFloat(c) * Math.cos(hue);
  const b = parseFloat(c) * Math.sin(hue);
  // OKLab → LMS (cubed) → linear sRGB, Björn Ottosson's reference matrices.
  const lms1 = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const lms2 = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const lms3 = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    encode(4.0767416621 * lms1 - 3.3077115913 * lms2 + 0.2309699292 * lms3),
    encode(-1.2684380046 * lms1 + 2.6097574011 * lms2 - 0.3413193965 * lms3),
    encode(-0.0041960863 * lms1 - 0.7034186147 * lms2 + 1.707614701 * lms3),
    unit(alpha),
  ];
}

/** Source-over compositing of `top` onto an opaque `bottom`, in gamma-encoded sRGB as browsers do. */
export const composite = (top: Rgba, bottom: Rgba): Rgba => [
  top[0] * top[3] + bottom[0] * (1 - top[3]),
  top[1] * top[3] + bottom[1] * (1 - top[3]),
  top[2] * top[3] + bottom[2] * (1 - top[3]),
  1,
];

/** WCAG 2.x relative luminance of an opaque gamma-encoded sRGB colour. */
function luminance([r, g, b]: Rgba) {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast ratio of `fg` composited over the opaque `bg`. */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const front = luminance(composite(fg, bg));
  const back = luminance(bg);
  return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
}

/** Every problem in the token system; an empty list means it is sound. */
export function auditTokenSystem({ tokens, semantic, stylesheets }: TokenSources): string[] {
  const all = [...tokens, ...stylesheets];
  const light = new Map(tokens.flatMap((css) => [...customProperties(css, LIGHT)]));
  const dark = new Map([...light, ...tokens.flatMap((css) => [...customProperties(css, DARK)])]);
  const themes = { light, dark };
  const problems: string[] = [];

  // 1. References: a token may be declared on any selector (components re-point Component tier tokens locally).
  const defined = new Set(all.flatMap((css) => [...customProperties(css).keys()]));
  for (const name of new Set(all.flatMap(referencedTokens))) {
    if (!defined.has(name)) problems.push(`var(${name}) is referenced but never defined`);
  }

  // 2. Typography stays token-driven: font family and weight come from Semantic roles (or are inherited).
  // @font-face descriptors can't take var(), so the token tiers may declare the Brand's font with literals.
  for (const css of [...tokens, ...stylesheets]) {
    const uncommented = stripComments(css);
    const rules = tokens.includes(css)
      ? uncommented.replace(/@font-face\s*\{[^}]*\}/gi, '')
      : uncommented;
    for (const [, prop = '', value = ''] of rules.matchAll(FONT_DECLARATION)) {
      const literal = value.trim();
      const kind = /family$/i.test(prop) ? 'family' : /weight$/i.test(prop) ? 'weight' : 'font';
      if (/^inherit(\s*!important)?$/i.test(literal) || FONT_TOKEN[kind]?.test(literal)) continue;
      problems.push(`literal ${prop}: ${literal} (use ${FONT_ROLE_HINT[kind]})`);
    }
  }

  // 3. Brand completeness: every colour role is set per Theme, and no Theme invents a role.
  const roles = [...customProperties(semantic, LIGHT).keys()];
  const darkRoles = customProperties(semantic, DARK);
  const colorOf = (theme: Theme, role: string) => {
    try {
      const value = resolveToken(theme, role);
      const color = parseColor(value);
      // A colour the parser cannot read must fail loudly, not pass as a theme-independent role.
      if (
        !color &&
        /^(?:#|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|transparent$)/i.test(value)
      ) {
        problems.push(`${role}: ${value} is not a supported colour (use hex or oklch)`);
      }
      return color;
    } catch (error) {
      problems.push(`${role}: ${(error as Error).message}`);
      return undefined;
    }
  };
  for (const role of roles) {
    if (colorOf(light, role) && !darkRoles.has(role)) {
      problems.push(`colour role ${role} is missing from the dark Theme`);
    }
  }
  for (const role of darkRoles.keys()) {
    if (!roles.includes(role)) problems.push(`${role} is in the dark Theme only`);
  }

  // 4. Contrast per Theme: `--x-foreground` on `--x` (and `--foreground` on `--background`) at 4.5:1, the ring at 3:1.
  const pairs: ContrastPair[] = [
    ...roles
      .filter((role) => role.endsWith('foreground'))
      .map((fg): ContrastPair => [
        fg,
        fg === '--foreground' ? '--background' : fg.replace(/-foreground$/, ''),
        TEXT_MIN,
      ]),
    ...RING_SURFACES.map((s): ContrastPair => ['--ring', `--${s}`, RING_MIN]),
  ];
  for (const [themeName, theme] of Object.entries(themes)) {
    const page = colorOf(theme, '--background');
    for (const [fg, bg, min] of pairs) {
      const fgColor = colorOf(theme, fg);
      const bgColor = colorOf(theme, bg);
      if (!page || !fgColor || !bgColor) {
        problems.push(`${themeName}: ${fg} on ${bg} is not a colour pair`);
        continue;
      }
      // A translucent surface shows the page beneath it.
      const ratio = contrastRatio(fgColor, composite(bgColor, page));
      if (ratio < min) {
        problems.push(
          `${themeName}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, below ${String(min)}:1`,
        );
      }
    }
  }
  // A broken role is met once per pair it is in; report it once.
  return [...new Set(problems)];
}
