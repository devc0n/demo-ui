import DOMPurify from 'dompurify';
import { marked } from 'marked';

/**
 * The Article body pipeline (ticket 08): markdown in, insertable HTML out —
 * parse, then sanitize, and only then is the result allowed anywhere near
 * `[innerHTML]`.
 *
 * marked compiles the Article's markdown body to HTML and lets raw HTML
 * blocks travel through untouched — that pass-through is marked's contract,
 * and precisely why this pipeline has a second stage. DOMPurify is the
 * authoritative sanitizer: its default allowlist drops script elements and
 * style/iframe/embed, executable event-handler attributes (onerror …) and
 * non-HTTP(s) hrefs such as `javascript:` — so the string returned here is
 * what an Article body is allowed to contain, decided by DOMPurify and
 * nothing else.
 *
 * How Angular 22's built-in sanitization interacts: a `[innerHTML]` binding
 * does not trust its value — Angular runs its own DomSanitizer (an
 * allow-list serializer) over the string before insertion, no matter how it
 * was produced. That built-in pass is a second layer of defence, not the
 * authority: it can only strip further, never restore what DOMPurify
 * removed. For the standard markup this pipeline emits (headings,
 * paragraphs, lists, links, images, emphasis) the two allowlists agree, so
 * Angular's pass leaves DOMPurify's output intact — and it is the backstop
 * that must never be bypassed (no `bypassSanitizationTrustHtml` anywhere in
 * this app). DOMPurify decides what a body may render; Angular double-checks.
 */
export function renderArticleBody(markdown: string): string {
  return DOMPurify.sanitize(marked.parse(markdown, { async: false }));
}
