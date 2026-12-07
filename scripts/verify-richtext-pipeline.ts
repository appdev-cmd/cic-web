/**
 * Comprehensive Rich-Text Pipeline Verification Suite
 * Exercises production utilities from plain text and basic formatting through complex HTML5 layouts,
 * nested tables, media embeds, CTA/Form shortcodes, TOC extraction, legacy cleaners, and XSS defense.
 */

import fs from 'node:fs';
import path from 'node:path';
import { sanitizeHtmlContent } from '../src/shared/lib/sanitize';
import {
  ALLOWED_IFRAME_HOSTNAMES,
  buildSafeVideoFigureHtml,
  resolveAllowedIframeEmbed,
  resolveAllowedVideoEmbedSrc,
  upgradeBareVideoIframesToMediaFigures,
} from '../src/shared/lib/rich-text-embeds';
import { normalizeHtmlContent, normalizeHtmlMediaSrc } from '../src/shared/lib/content';
import {
  extractRichTextEmbedsForPortal,
  parseRichTextEmbeds,
} from '../src/shared/components/rich-text/parseRichTextEmbeds';
import { cleanServiceHtml } from '../src/web/features/services/cleanServiceHtml';
import { cleanEventHtml } from '../src/web/features/events/components/eventUtils';
import { extractTocItems, injectHeadingIds } from '../src/web/features/news/utils/tocHelper';

let passed = 0;

function assert(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`✅ PASSED: ${message}`);
}

function runSuite(): void {
  console.log('=== Running Rich-Text Pipeline Verification ===\n');

  // 1. Plain text & basic formatting + sub/sup/kbd/mark/code
  const basicHtml =
    '<p>Chào mừng <strong>CIC</strong> <em>BIM</em> <u>2026</u> m<sup>2</sup> CO<sub>2</sub> <mark>nổi bật</mark> <kbd>Ctrl+K</kbd> <code>npm run dev</code></p>';
  const cleanBasic = sanitizeHtmlContent(basicHtml);
  assert(cleanBasic.includes('<sup>2</sup>') && cleanBasic.includes('<sub>2</sub>'), 'Preserves superscript and subscript');
  assert(cleanBasic.includes('<mark>nổi bật</mark>') && cleanBasic.includes('<kbd>Ctrl+K</kbd>'), 'Preserves mark and kbd');
  assert(cleanBasic.includes('<code>npm run dev</code>'), 'Preserves inline code');

  // 2. Nested lists & ListProperties (start / list-style-type / reversed)
  const listHtml =
    '<ul><li>Cấp 1<ul><li>Cấp 2<ul><li>Cấp 3</li></ul></li></ul></li></ul><ol start="5" reversed style="list-style-type: upper-roman;"><li>Bước V</li><li>Bước VI</li></ol>';
  const cleanList = sanitizeHtmlContent(listHtml);
  assert(cleanList.includes('<ol start="5" reversed') && cleanList.includes('upper-roman'), 'Preserves ordered list start, reversed, and list-style-type');
  assert(cleanList.includes('<ul><li>Cấp 1<ul><li>Cấp 2<ul><li>Cấp 3</li></ul></li></ul></li></ul>'), 'Preserves 3-level nested unordered list');

  // 3. Complex table with colspan, rowspan, caption & inline cell highlight
  const complexTableHtml =
    '<table><caption>Bảng 1: So sánh</caption><thead><tr><th rowspan="2">Hạng mục</th><th colspan="2" style="text-align: center;">Gói</th></tr><tr><th>Chuẩn</th><th>Pro</th></tr></thead><tbody><tr><td>BIM</td><td>16h</td><td style="background-color: #ecfdf5; color: #047857; font-weight: 700;">40h</td></tr></tbody></table>';
  const cleanComplexTable = sanitizeHtmlContent(complexTableHtml);
  assert(cleanComplexTable.includes('<caption>Bảng 1: So sánh</caption>'), 'Preserves table <caption>');
  assert(cleanComplexTable.includes('rowspan="2"') && cleanComplexTable.includes('colspan="2"'), 'Preserves rowspan and colspan');
  assert(cleanComplexTable.includes('<div class="overflow-x-auto my-4 w-full"><table>'), 'Wraps top-level table cleanly in overflow-x-auto');

  // 4. Nested tables (must NEVER truncate inner table closing tag!)
  const nestedTableHtml =
    '<table><tr><td>Ngoài <table><tr><td>Trong</td></tr></table> Sau</td></tr></table>';
  const cleanNestedTable = sanitizeHtmlContent(nestedTableHtml);
  const expectedNested =
    '<div class="overflow-x-auto my-4 w-full"><table><tr><td>Ngoài <table><tr><td>Trong</td></tr></table> Sau</td></tr></table></div>';
  assert(cleanNestedTable === expectedNested, 'Wraps outer table only without breaking nested table closing tag');

  // 5. Existing CKEditor <figure class="table"> is NOT double-wrapped
  const ckFigureTable = '<figure class="table"><table><tr><td>Data</td></tr></table></figure>';
  const cleanCkTable = sanitizeHtmlContent(ckFigureTable);
  assert(!cleanCkTable.includes('overflow-x-auto'), 'Does not double-wrap CKEditor <figure class="table">');

  // 6. CKEditor MediaEmbed (`previewsInData: true`) spacer div unwrapped + clean 16:9 class
  const ckMediaEmbed =
    '<figure class="media"><div data-oembed-url="https://www.youtube.com/watch?v=dQw4w9WgXcQ"><div style="position: relative; padding-bottom: 100%; height: 0; padding-bottom: 56.2493%;"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" style="position: absolute; width: 100%; height: 100%; top: 0; left: 0;" frameborder="0" allowfullscreen></iframe></div></div></figure>';
  const cleanCkMedia = sanitizeHtmlContent(ckMediaEmbed);
  assert(!cleanCkMedia.includes('padding-bottom'), 'Unwraps CKEditor MediaEmbed padding-bottom spacer div');
  assert(
    cleanCkMedia.includes('<div data-oembed-url="https://www.youtube.com/watch?v=dQw4w9WgXcQ"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"'),
    'Places clean YouTube iframe directly inside data-oembed-url container',
  );
  assert(cleanCkMedia.includes('aspect-video') && !cleanCkMedia.includes('width:100%;height:100%'), 'Applies responsive 16:9 aspect-video class without conflicting inline iframe style');

  // 7. Bare video URLs, Shorts, Vimeo, and untrusted iframe blocking
  assert(
    resolveAllowedVideoEmbedSrc('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s') ===
      'https://www.youtube.com/embed/dQw4w9WgXcQ?start=42',
    'Resolves YouTube watch URL with start timestamp',
  );
  assert(
    resolveAllowedVideoEmbedSrc('https://vimeo.com/123456789') === 'https://player.vimeo.com/video/123456789',
    'Resolves Vimeo URL',
  );
  const upgradedBareIframe = upgradeBareVideoIframesToMediaFigures(
    '<p><iframe src="https://youtube.com/shorts/abc123XYZ"></iframe></p><iframe src="https://evil.example/phish"></iframe>',
  );
  assert(upgradedBareIframe.includes('https://www.youtube.com/embed/abc123XYZ'), 'Upgrades bare YouTube Shorts iframe to media figure');
  assert(upgradedBareIframe.includes('https://evil.example/phish'), 'Leaves untrusted iframe untouched for authoritative sanitize removal');
  const finalVideoSanitized = sanitizeHtmlContent(upgradedBareIframe);
  assert(!finalVideoSanitized.includes('evil.example'), 'Sanitizer drops untrusted iframe');
  assert(
    Boolean(buildSafeVideoFigureHtml('https://www.youtube.com/watch?v=dQw4w9WgXcQ')),
    'Builds safe video figure HTML',
  );

  // 8. "HTML Khó": gradient callout + border-left + rgba box-shadow + dark card + CSS grid + details/dl
  const hardHtml = `
    <div style="background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%); border-left: 4px solid #ea580c; border-radius: 12px; padding: 16px 20px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);">
      <p>Callout gradient</p>
    </div>
    <div style="background-color: #0f172a; color: #ffffff; padding: 20px; border-radius: 12px;">
      <h3 style="color: #ffffff;">Tiêu đề trắng trên nền tối</h3>
      <p style="color: #cbd5e1;">Đoạn văn sáng màu</p>
    </div>
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
      <div style="border: 1px solid rgba(15, 23, 42, 0.12); padding: 16px; border-radius: 10px; grid-column: span 1;">Card A</div>
    </div>
    <details open><summary>FAQ</summary><p>Đáp án <time datetime="2026-12-07">07/12/2026</time></p></details>
    <dl><dt>CDE</dt><dd><cite>ISO 19650</cite></dd></dl>
    <pre><code class="language-json">{"ok":true}</code></pre>
  `;
  const cleanHard = sanitizeHtmlContent(hardHtml);
  assert(cleanHard.includes('linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)'), 'Preserves safe linear-gradient background');
  assert(cleanHard.includes('border-left:4px solid #ea580c'), 'Preserves border-left highlight');
  assert(cleanHard.includes('box-shadow:0 4px 12px rgba(15, 23, 42, 0.08)'), 'Preserves subtle rgba box-shadow');
  assert(cleanHard.includes('<h3 style="color:#ffffff">'), 'Preserves inline white heading color for dark cards');
  assert(cleanHard.includes('grid-template-columns:repeat(auto-fit, minmax(220px, 1fr))'), 'Preserves responsive CSS grid');
  assert(cleanHard.includes('rgba(15, 23, 42, 0.12)'), 'Preserves rgba border color on grid cards');
  assert(cleanHard.includes('<details open>') && cleanHard.includes('<time datetime="2026-12-07">'), 'Preserves open details/summary and time datetime');
  assert(cleanHard.includes('<dl><dt>CDE</dt><dd><cite>ISO 19650</cite></dd></dl>'), 'Preserves definition list and cite');
  assert(cleanHard.includes('<pre><code class="language-json">'), 'Preserves pre/code block with language class');

  // 9. Image resize + alignment + legacy relative path normalization
  const mediaHtml =
    '<figure class="image image_resized image-style-align-left" style="width: 50%;"><img src="upload_images/news/sample.jpg" alt="BIM"><figcaption>Chú thích ảnh</figcaption></figure>';
  const normalizedMedia = sanitizeHtmlContent(normalizeHtmlMediaSrc(mediaHtml));
  assert(normalizedMedia.includes('https://www.cic.com.vn/upload_images/news/sample.jpg'), 'Normalizes legacy relative upload_images URLs');
  assert(normalizedMedia.includes('width:50%') && normalizedMedia.includes('image-style-align-left'), 'Preserves CKEditor image resize width & alignment classes');

  // 10. CTA & Form widget embeds and shortcodes survive sanitizeHtmlContent & split cleanly
  const embedHtml =
    '<p>Đầu bài</p><div class="cms-rich-reference cms-rich-cta cms-rich-align-center" data-cms-reference="cta" data-cta-id="cta-demo" data-reference-label="Đăng ký" data-reference-alignment="center">Đăng ký</div><p>{{form:tu-van-bim}}</p>';
  const cleanEmbed = sanitizeHtmlContent(embedHtml);
  const segments = parseRichTextEmbeds(cleanEmbed);
  assert(segments.length === 3, 'Splits HTML around CTA div widget and Form shortcode into 3 segments');
  assert(segments[1]?.kind === 'cta' && segments[1].referenceId === 'cta-demo', 'Extracts CTA reference ID and alignment');
  assert(segments[2]?.kind === 'form' && segments[2].referenceId === 'tu-van-bim', 'Extracts Form shortcode reference ID');

  // 11. Legacy cleaners preserve literal prose & valid styles while upgrading images
  const serviceInput =
    '<div class="title_head"><h2>Tiêu đề dịch vụ</h2></div><div style="background-color: #fff7ed; color: #9a3412; padding: 16px;"><p>Tài liệu cấu hình background: #fff và color: red không bị mất chữ.</p><img src="/images/demo.png"></div>';
  const cleanedService = cleanServiceHtml(serviceInput);
  assert(cleanedService.includes('background: #fff và color: red'), 'cleanServiceHtml never mutates prose containing CSS keywords');
  assert(cleanedService.includes('background-color:#fff7ed') && cleanedService.includes('color:#9a3412'), 'cleanServiceHtml preserves editorial callout colors');
  assert(cleanedService.includes('https://www.cic.com.vn/images/demo.png'), 'cleanServiceHtml normalizes legacy /images/ URLs');
  assert(!cleanedService.includes('title_head'), 'cleanServiceHtml strips standalone legacy .title_head wrapper');

  const cleanedEvent = cleanEventHtml('<p><img src="/upload_images/event.jpg"></p>');
  assert(cleanedEvent.includes('https://www.cic.com.vn/upload_images/event.jpg'), 'cleanEventHtml normalizes legacy upload_images path');

  // 12. TOC extraction + ID injection supports H1 (converted to H2 by sanitizer) & H2 articles with HTML entities
  const h1Article = '<h1>Mục một &amp; Tổng quan</h1><p>Text</p><h1>Mục hai</h1>';
  const tocFromH1 = extractTocItems(h1Article);
  assert(
    tocFromH1.length === 2 &&
      tocFromH1[0]?.id === 'sec-heading-0' &&
      tocFromH1[0]?.title === 'Mục một & Tổng quan',
    'extractTocItems extracts H1 sections and decodes HTML entities cleanly',
  );
  const injectedAndSanitizedH1 = sanitizeHtmlContent(injectHeadingIds(h1Article));
  assert(
    /<h2\b[^>]*\bclass="scroll-mt-28"[^>]*\bid="sec-heading-0"/.test(injectedAndSanitizedH1) &&
      /<h2\b[^>]*\bid="sec-heading-1"/.test(injectedAndSanitizedH1),
    'injectHeadingIds + sanitizeHtmlContent yields H2 with synchronized TOC id and scroll-mt-28',
  );

  // 13. Adversarial XSS & CSS injection matrix (MUST ALL BE STRIPPED)
  const xssMatrix = `
    <p onclick="alert(1)">Text<script>alert(1)</script></p>
    <img src="x" onerror="alert(1)">
    <a href="javascript:alert(1)">Bad Link</a>
    <div style="background: url(https://evil.com/leak.png); background: linear-gradient(90deg, url(evil.png), #fff); box-shadow: 0 0 10px expression(alert(1)); position: fixed; z-index: 999999;">Trap</div>
    <div style="background: linear-gradient(90deg, var(--secret), #fff); border: 1px solid url(x);">Var Trap</div>
    <iframe src="https://evil.com/embed"></iframe>
    <iframe src="javascript:alert(1)"></iframe>
  `;
  const cleanXss = sanitizeHtmlContent(xssMatrix);
  assert(!/<script/i.test(cleanXss), 'XSS: blocks <script>');
  assert(!/onerror|onclick/i.test(cleanXss), 'XSS: strips inline event handlers');
  assert(!/javascript:/i.test(cleanXss), 'XSS: blocks javascript: URIs');
  assert(!/url\(/i.test(cleanXss), 'XSS: blocks url(...) inside background/border styles');
  assert(!/expression\(/i.test(cleanXss), 'XSS: blocks CSS expression(...)');
  assert(!/var\(/i.test(cleanXss), 'XSS: blocks CSS var(...) inside gradients');
  assert(!/position\s*:|z-index\s*:/i.test(cleanXss), 'XSS: strips UI-hijacking position:fixed and z-index');
  assert(!/evil\.com/i.test(cleanXss), 'XSS: blocks untrusted iframe hosts');
  assert(Boolean(normalizeHtmlContent('<h2>Safe</h2>')), 'normalizeHtmlContent runs end-to-end');

  // 14. Trusted B2B iframes (Maps, Drive PDF, Docs/Slides/Forms, FB, Canva, Figma, Sketchfab, Loom, PowerBI) + untrusted rejection
  const b2bIframes = [
    { name: 'Google Maps', html: '<iframe src="https://www.google.com/maps/embed?pb=!1m18" height="400"></iframe>', kind: 'document', expectedHeight: 'height="400"' },
    { name: 'Google Drive PDF', html: '<iframe src="https://drive.google.com/file/d/1AbCdEfGh/view" height="640"></iframe>', kind: 'document', expectedSubstr: '/preview' },
    { name: 'Google Slides', html: '<iframe src="https://docs.google.com/presentation/d/e/2PACX-test/embed" height="520"></iframe>', kind: 'document', expectedHeight: 'height="520"' },
    { name: 'Google Forms', html: '<iframe src="https://docs.google.com/forms/d/e/1FAIpQLTest/viewform?embedded=true" height="820"></iframe>', kind: 'document', expectedHeight: 'height="820"' },
    { name: 'Facebook Video', html: '<iframe src="https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fcic"></iframe>', kind: 'video', expectedClass: 'aspect-video' },
    { name: 'Facebook Post', html: '<iframe src="https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fcic" height="500"></iframe>', kind: 'document', expectedHeight: 'height="500"' },
    { name: 'Canva', html: '<iframe src="https://www.canva.com/design/DAG123/view?embed" height="450"></iframe>', kind: 'document', expectedHeight: 'height="450"' },
    { name: 'Figma', html: '<iframe src="https://www.figma.com/embed?embed_host=share&url=https://www.figma.com/file/abc" height="450"></iframe>', kind: 'document', expectedHeight: 'height="450"' },
    { name: 'Sketchfab 3D', html: '<iframe src="https://sketchfab.com/models/abc123/embed" height="480"></iframe>', kind: 'document', expectedHeight: 'height="480"' },
    { name: 'Loom', html: '<iframe src="https://www.loom.com/share/1234567890abcdef"></iframe>', kind: 'video', expectedSubstr: 'loom.com/embed/1234567890abcdef' },
    { name: 'PowerBI', html: '<iframe src="https://app.powerbi.com/view?r=abc" height="600"></iframe>', kind: 'document', expectedHeight: 'height="600"' },
  ];
  for (const item of b2bIframes) {
    const out = sanitizeHtmlContent(item.html);
    assert(out.includes('<iframe '), `B2B Iframe (${item.name}): preserved cleanly`);
    if (item.kind === 'document') {
      assert(out.includes('cic-embed-frame'), `B2B Iframe (${item.name}): marked cic-embed-frame`);
    } else {
      assert(out.includes('aspect-video'), `B2B Iframe (${item.name}): uses 16:9 aspect-video`);
    }
    if (item.expectedHeight) {
      assert(out.includes(item.expectedHeight), `B2B Iframe (${item.name}): preserves clamped height`);
    }
    if (item.expectedSubstr) {
      assert(out.includes(item.expectedSubstr), `B2B Iframe (${item.name}): normalized src (${item.expectedSubstr})`);
    }
  }
  assert(
    resolveAllowedIframeEmbed('http://www.google.com/maps/embed?pb=1') === null &&
      resolveAllowedIframeEmbed('https://www.google.com/search?q=test') === null &&
      resolveAllowedIframeEmbed('https://untrusted.evil/embed') === null,
    'Rejects HTTP or non-embed paths on trusted domains and untrusted hosts',
  );

  // 15. Advanced safe CSS longhands & nested CTA portal preservation
  const advancedCssHtml =
    '<div style="background-image: linear-gradient(135deg, #0f172a, #1e293b); gap: 16px 24px; opacity: 0.95; border-bottom-color: #ea580c; border-bottom-width: 2px; border-bottom-style: solid; border-top-left-radius: 16px; box-sizing: border-box; padding-inline: 20px; overflow-y: auto; max-height: 360px; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2); table-layout: fixed; aspect-ratio: 1;">Box</div>';
  const cleanAdvancedCss = sanitizeHtmlContent(advancedCssHtml);
  assert(
    cleanAdvancedCss.includes('background-image:linear-gradient') &&
      cleanAdvancedCss.includes('gap:16px 24px') &&
      cleanAdvancedCss.includes('opacity:0.95') &&
      cleanAdvancedCss.includes('border-bottom-color:#ea580c') &&
      cleanAdvancedCss.includes('border-top-left-radius:16px') &&
      cleanAdvancedCss.includes('padding-inline:20px') &&
      cleanAdvancedCss.includes('text-shadow:0 1px 2px rgba(0, 0, 0, 0.2)') &&
      cleanAdvancedCss.includes('table-layout:fixed') &&
      cleanAdvancedCss.includes('aspect-ratio:1'),
    'Preserves extended safe CSS longhands and layout properties',
  );
  const blockedAdvancedCss = sanitizeHtmlContent(
    '<div style="background-image: url(https://evil.com/x.png); text-shadow: 0 0 5px expression(alert(1));">X</div>',
  );
  assert(!/url\(|expression\(/i.test(blockedAdvancedCss), 'Blocks url() in background-image and expression() in text-shadow');

  const nestedCtaHtml =
    '<div class="cta-host-card"><h3>Đăng ký</h3><div class="cms-rich-reference cms-rich-cta" data-cms-reference="cta" data-cta-id="cta-demo" data-reference-label="Nhận tư vấn"><div>Nhận tư vấn</div></div><p>Hỗ trợ 24/7</p></div>';
  const portalResult = extractRichTextEmbedsForPortal(sanitizeHtmlContent(nestedCtaHtml));
  assert(
    portalResult.hasNestedEmbed === true &&
      portalResult.embeds.length === 1 &&
      portalResult.htmlWithSlots.includes('<div class="cta-host-card"><h3>Đăng ký</h3><div data-cic-embed-slot="cic-embed-slot-0" class="cic-embed-slot"></div><p>Hỗ trợ 24/7</p></div>'),
    'extractRichTextEmbedsForPortal keeps enclosing .cta-host-card DOM balanced with slot inside card',
  );

  // 16. CSP parity check: every ALLOWED_IFRAME_HOSTNAMES host exists as https:// in next.config.ts frame-src
  const nextConfigSource = fs.readFileSync(path.resolve('next.config.ts'), 'utf8');
  const missingCspHosts = ALLOWED_IFRAME_HOSTNAMES.filter(
    (host) => !nextConfigSource.includes(`https://${host}`),
  );
  assert(
    missingCspHosts.length === 0,
    `next.config.ts CSP frame-src covers all ALLOWED_IFRAME_HOSTNAMES (missing: ${missingCspHosts.join(', ') || 'none'})`,
  );

  console.log(`\n🎉 ALL ${passed} RICH-TEXT PIPELINE ASSERTIONS PASSED!`);
}

runSuite();
