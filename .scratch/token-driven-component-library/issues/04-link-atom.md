# 04 — Link atom

**What to build:** A Link Atom that renders Button-style variants on an anchor element, so navigational text matches the library's button aesthetics. `href` is a required input; the same variant set as Button but no sizes. Externalness is derived from the href rather than a separate flag: absolute or protocol-relative URLs are External links, everything else is internal. External links render the external-link icon (from 02) in front of the label, so users can tell at a glance they are leaving the application. Opening in a new tab remains the caller's choice — no automatic target — but whenever `target="_blank"` is set, `rel="noopener noreferrer"` is applied automatically, making consumers safe by default.

**Blocked by:** 02 — Icon atom (the external-link icon), 03 — Button atom (the variant styling pattern)

**Status:** open

- [ ] `href` is required at the type level (canary: missing href fails the compile)
- [ ] Absolute and protocol-relative hrefs are detected as External; relative hrefs as internal (both sides asserted)
- [ ] External links render the external-link icon in front of the label
- [ ] `target` stays caller-controlled; nothing is set automatically
- [ ] `target="_blank"` automatically gains `rel="noopener noreferrer"`
- [ ] Variants are styled like Button, from tokens
- [ ] Spec asserts zero axe violations; external-detection mutants are killed on both sides
- [ ] Story covers internal, external, external+new-tab and each variant
- [ ] `npm run check` passes green
