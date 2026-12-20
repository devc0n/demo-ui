# 04 — Link atom

**What to build:** A Link Atom that renders Button-style variants on an anchor element, so navigational text matches the library's button aesthetics. `href` is a required input; the same variant set as Button but no sizes. Externalness is derived from the href rather than a separate flag: absolute or protocol-relative URLs are External links, everything else is internal. External links render the external-link icon (from 02) in front of the label, so users can tell at a glance they are leaving the application. Opening in a new tab remains the caller's choice — no automatic target — but whenever `target="_blank"` is set, `rel="noopener noreferrer"` is applied automatically, making consumers safe by default.

**Blocked by:** 02 — Icon atom (the external-link icon), 03 — Button atom (the variant styling pattern)

**Status:** done

- [x] `href` is required at the type level (canary: missing href fails the compile)
- [x] Absolute and protocol-relative hrefs are detected as External; relative hrefs as internal (both sides asserted)
- [x] External links render the external-link icon in front of the label
- [x] `target` stays caller-controlled; nothing is set automatically
- [x] `target="_blank"` automatically gains `rel="noopener noreferrer"`
- [x] Variants are styled like Button, from tokens
- [x] Spec asserts zero axe violations; external-detection mutants are killed on both sides
- [x] Story covers internal, external, external+new-tab and each variant
- [x] `npm run check` passes green

## Notes

- **href canary, both sides verified.** A throwaway consumer template without `href` failed
  ngc with `NG8008: Required input 'href' from component Link must be specified` (probe
  removed afterwards — `@ts-expect-error` cannot suppress template diagnostics; it reports
  TS2578 "unused directive"). The permanent canary lives in the spec: the `href` signal is
  annotated `InputSignal<string>`, which fails typecheck (`TS2322`) the moment href is
  loosened to optional — verified by temporarily making it `input<string>()`, then reverting.
- **Externalness boundary.** `isExternalHref` = protocol-relative (`//`) or a URI scheme
  (RFC 3986, any scheme — `mailto:` counts). The spec records the boundary cases
  independently (`HREF_CASES`), including a colon that is _not_ a scheme separator
  (`docs/page?q=x:y`) — that case kills both Stryker regex mutants (dropped `^` anchor,
  `\d`→`\D`); full mutation run: 100.00, zero survivors.
- **No new contrast pairings.** Link reuses Button's audited semantic surface pairs; the
  contrast audit passes all pairings in both Themes. Link geometry is four new Component-tier
  tokens (`--lib-link-radius/-height/-padding-inline/-font-size`), defaulting to Button-md's
  Semantic values; the external-link icon rides at text size via the `--lib-icon-size`
  ancestor-override pattern from ticket 02.
- **Shared variant union.** `src/lib/variants.ts` now exports `Variant`; Button re-aliases
  `ButtonVariant = Variant` (public API unchanged), Link exports `LinkVariant = Variant`.
