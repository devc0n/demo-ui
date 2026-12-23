import { renderArticleBody } from './article-body';

/**
 * The Article body pipeline's proof (ticket 08): markdown in, safe HTML out.
 * marked parses; DOMPurify is the authoritative sanitizer between parsing and
 * insertion — and these fixtures are adversarial on purpose. Each attack is
 * the shape a malicious Article body carries, and the assertion is the shape
 * that survives: the dangerous construct gone, the harmless residue kept.
 */

/** A body an author actually writes: every construct the screen must render. */
const WELL_FORMED_BODY = [
  '# How to publish',
  '',
  'Publish with **npm** and *care*.',
  '',
  '- Read the [docs](https://example.com/docs)',
  '- Run `npm publish`',
  '',
  '> Do it right.',
].join('\n');

/**
 * The vectors an attacker's Article body carries, by name. Raw HTML blocks
 * travel through marked untouched (that is marked's contract) — which is
 * exactly why the pipeline sanitizes before anything is inserted.
 */
const ATTACKS: Record<string, string> = {
  'a script element': `<script>alert('xss')</script>`,
  'an image with an executable handler': `<img src="https://example.com/x.png" onerror="alert('xss')">`,
  'a javascript: link href': `[click](javascript:alert('xss'))`,
  'an iframe': `<iframe src="https://evil.example/embed"></iframe>`,
  'an embed': `<embed src="https://evil.example/payload">`,
};

/** The inertness contract: nothing executable may survive the pipeline. */
function expectInert(html: string): void {
  const lower = html.toLowerCase();
  // No script machinery of any kind: no script element, no executable
  // handler attribute, no javascript: URL, no embedded-object element.
  expect(lower).not.toContain('<script');
  expect(lower).not.toMatch(/\son[a-z]+\s*=/);
  expect(lower).not.toMatch(/javascript\s*:/);
  expect(lower).not.toContain('<iframe');
  expect(lower).not.toContain('<embed');
}

describe('renderArticleBody', () => {
  it('renders the markdown an author writes, construct by construct', () => {
    const html = renderArticleBody(WELL_FORMED_BODY);
    expect(html).toContain('<h1>How to publish</h1>');
    expect(html).toContain('<strong>npm</strong>');
    expect(html).toContain('<em>care</em>');
    expect(html).toContain('<a href="https://example.com/docs">docs</a>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>Read the <a');
    expect(html).toContain('<code>npm publish</code>');
    expect(html).toContain('<blockquote>');
  });

  it('lets common inline HTML through — sanitizing is not sterilizing', () => {
    // The allowlist keeps what authors legitimately write; a sanitizer that
    // strips everything would "pass" the attacks below while rendering
    // nothing at all.
    expect(renderArticleBody('A <b>bold</b> claim.')).toContain('<b>bold</b>');
  });

  for (const [name, markdown] of Object.entries(ATTACKS)) {
    it(`drops ${name} from the rendered output`, () => {
      expectInert(renderArticleBody(markdown));
    });
  }

  it('keeps the harmless residue of an attack: the link text still reads', () => {
    // The anchor itself survives as inert text — the href is what was
    // dangerous, and that is what the sanitizer removed.
    const html = renderArticleBody(ATTACKS['a javascript: link href'] ?? '');
    expect(html).toContain('click');
    expect(html).not.toContain('href');
  });

  it('drops a leading style block: the parser files it in the head, which the pipeline never returns', () => {
    // DOMPurify's allowlist does permit <style>, but the HTML parser files a
    // style block that comes first into <head> — and DOMPurify sanitizes and
    // returns the <body> only, so nothing leaks out. A style block that
    // follows prose does survive this string; the screen's guarantee against
    // it is Angular's built-in [innerHTML] sanitizer, which strips style at
    // insertion — asserted at DOM level in the screen spec.
    expect(renderArticleBody(`<style>@import 'javascript:alert(1)';</style>`)).not.toContain(
      '<style',
    );
  });

  it('sanitizes a body that mixes prose and every attack at once', () => {
    // One body, all vectors: the real attack is never a single construct.
    // Blank lines separate the blocks, the way an author's document does.
    const html = renderArticleBody(`${WELL_FORMED_BODY}\n\n${Object.values(ATTACKS).join('\n\n')}`);
    expect(html).toContain('<h1>How to publish</h1>');
    expect(html).toContain('<code>npm publish</code>');
    expectInert(html);
  });
});
