import { apiRequest, parseJsonResponse, showToast } from '../api.js';
import { mountRichEditor, getRichEditorHtml } from '../components/richEditor.js';
import { mountMediaPicker } from '../components/mediaPicker.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function previewUrl(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
}

function formatDisplayDate(rawDate) {
  const dt = rawDate ? new Date(rawDate) : new Date();
  if (Number.isNaN(dt.getTime())) return 'Today';
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export async function renderBlogsModule(container, { hasPerm }) {
  const state = { status: '', q: '', page: 1, options: { categories: [], authors: [] } };
  const canWrite = hasPerm('blogs:write');
  const canPublish = hasPerm('blogs:publish');
  const canDelete = hasPerm('blogs:delete');

  try {
    state.options = await apiRequest('/admin/blogs/options');
  } catch (_err) {
    // ignore
  }

  async function loadBlogs() {
    const params = new URLSearchParams({ page: String(state.page), limit: '25' });
    if (state.status) params.set('status', state.status);
    if (state.q) params.set('q', state.q);
    const res = await fetch(`/api/v1/admin/blogs?${params.toString()}`, { credentials: 'same-origin' });
    const json = await parseJsonResponse(res, 'Failed to load blogs.');
    if (!res.ok || !json.success) throw new Error((json.error && json.error.message) || 'Failed to load blogs.');
    return json;
  }

  function slugifyAnchor(text, usedIds) {
    const base = String(text || 'section')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'section';
    let candidate = base;
    let n = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${n++}`;
    }
    usedIds.add(candidate);
    return candidate;
  }

  function sectionsToUnifiedHtml(sectionsList = []) {
    if (!Array.isArray(sectionsList) || sectionsList.length === 0) return '';
    return sectionsList
      .filter((s) => s && (s.h2 || s.content))
      .map((s) => {
        const heading = s.h2
          ? `<h2${s.id ? ` id="${escapeHtml(s.id)}"` : ''}>${escapeHtml(s.h2)}</h2>`
          : '';
        return `${heading}\n${s.content || ''}`.trim();
      })
      .join('\n\n');
  }

  function collectFlattenedNodes(parent) {
    const out = [];
    Array.from(parent.childNodes).forEach((node) => {
      if (node.nodeType === 1) {
        const tag = node.tagName.toUpperCase();
        const isGoogleDocsWrapper = tag === 'B' && /^docs-internal-guid/i.test(node.id || '');
        const isContainerWithHeadings = ['DIV', 'SECTION', 'ARTICLE', 'MAIN'].includes(tag) && Boolean(node.querySelector('h1, h2'));
        if (isGoogleDocsWrapper || isContainerWithHeadings) {
          out.push(...collectFlattenedNodes(node));
          return;
        }
      }
      out.push(node);
    });
    return out;
  }

  function parseUnifiedHtmlToSections(rawHtml) {
    const trimmed = String(rawHtml || '').trim();
    if (!trimmed) return [];
    const host = document.createElement('div');
    host.innerHTML = trimmed;
    const nodes = collectFlattenedNodes(host);
    const usedIds = new Set();
    const sections = [];
    let current = null;
    const introNodes = [];

    const serializeNode = (n) => {
      if (n.nodeType === 3) {
        const txt = n.textContent;
        return txt && txt.trim() ? `<p>${escapeHtml(txt.trim())}</p>` : '';
      }
      if (n.nodeType === 1) return n.outerHTML;
      return '';
    };

    nodes.forEach((node) => {
      if (node.nodeType === 1 && ['H1', 'H2'].includes(node.tagName.toUpperCase())) {
        const h2Text = (node.textContent || '').replace(/\s+/g, ' ').trim();
        if (!h2Text) return;
        const explicitId = node.getAttribute('id');
        const id = explicitId && !usedIds.has(explicitId)
          ? (usedIds.add(explicitId), explicitId)
          : slugifyAnchor(h2Text, usedIds);
        if (current) sections.push(current);
        current = { id, h2: h2Text, contentParts: [] };
        return;
      }
      const htmlChunk = serializeNode(node);
      if (!htmlChunk) return;
      if (current) {
        current.contentParts.push(htmlChunk);
      } else {
        introNodes.push(htmlChunk);
      }
    });

    if (current) sections.push(current);

    if (introNodes.length > 0) {
      const introHtml = introNodes.join('\n').trim();
      if (sections.length > 0) {
        sections.unshift({
          id: slugifyAnchor('overview', usedIds),
          h2: 'Overview',
          contentParts: [introHtml]
        });
      } else {
        sections.push({
          id: 'article-content',
          h2: '',
          contentParts: [introHtml]
        });
      }
    }

    return sections
      .map((s) => ({
        id: s.id,
        h2: s.h2,
        content: s.contentParts.join('\n').trim()
      }))
      .filter((s) => s.h2 || s.content);
  }

  function attachBlogMediaPicker() {
    const pickerHost = document.getElementById('blog-media-picker-box');
    if (!pickerHost) return;
    mountMediaPicker(pickerHost, {
      title: 'Choose Hero Image from Media Library',
      onSelect: ({ id, url, alt }) => {
        const idEl = document.getElementById('blog-hero-media-id');
        const urlEl = document.getElementById('blog-hero-url');
        const altEl = document.getElementById('blog-hero-alt');
        if (idEl) idEl.value = id ? String(id) : '';
        if (urlEl) urlEl.value = url || '';
        if (altEl && !altEl.value.trim() && alt) altEl.value = alt;
        document.getElementById('blog-form')?.dispatchEvent(new CustomEvent('blog:header-refresh'));
      }
    });
  }

  async function openBlogModal(postId = null) {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    let post = null;
    if (postId) {
      const res = await apiRequest(`/admin/blogs/${postId}`);
      post = res.post;
    }

    if (modalPanel) modalPanel.classList.add('modal-panel-xl');
    const sectionsList = Array.isArray(post && post.sectionsJson) && post.sectionsJson.length > 0
      ? post.sectionsJson
      : [{ id: 'intro', h2: 'Introduction', content: '' }];
    const faqsList = Array.isArray(post && post.faqJson)
      ? post.faqJson.map((f) => ({
          category: f && f.category ? String(f.category).toLowerCase() : '',
          q: String((f && (f.q || f.question)) || '').trim(),
          a: String((f && (f.a || f.answer || f.answerHtml)) || '').trim()
        })).filter((f) => f.q || f.a)
      : [];

    const BLOG_FAQ_CATS = [
      { id: '', label: 'Auto-Categorize (by keywords)' },
      { id: 'general', label: 'General & Planning' },
      { id: 'difficulty', label: 'Difficulty & Fitness' },
      { id: 'safety', label: 'Altitude & Safety' },
      { id: 'logistics', label: 'Permits, Cost & Logistics' },
      { id: 'teahouse', label: 'Teahouse, Food & Gear' }
    ];

    const renderBlogFaqRowHtml = (f = {}, idx = 0) => `
      <div class="pkg-repeater-card" data-blog-faq-row>
        <div class="pkg-repeater-head">
          <span class="pkg-repeater-title" data-blog-faq-num>FAQ #${idx + 1}</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="admin-itin-mini-btn blog-faq-up" title="Move Up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn blog-faq-down" title="Move Down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn danger blog-faq-remove" title="Remove FAQ">Remove</button>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label>Category</label>
            <select data-k="category">
              ${BLOG_FAQ_CATS.map((c) => `<option value="${escapeHtml(c.id)}" ${f.category === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Question *</label>
            <input type="text" data-k="q" value="${escapeHtml(f.q || '')}" placeholder="e.g. What permits are required for Manaslu Valley?">
          </div>
        </div>
        <div class="form-field" style="margin-top:8px;">
          <label>Answer *</label>
          <textarea data-k="a" rows="3" placeholder="Write a clear, helpful answer...">${escapeHtml(f.a || '')}</textarea>
        </div>
      </div>`;

    const heroMediaUrl = post && post.heroMedia ? (post.heroMedia.legacyLocalPath || post.heroMedia.secureUrl || '') : '';
    const heroMediaAlt = (post && post.heroMedia && post.heroMedia.altText) || '';
    const liveRoute = post && post.status === 'PUBLISHED' ? `/blog/${post.slug}/` : '';
    const pubDateLabel = formatDisplayDate(post && post.publishedAt);
    const updDateLabel = formatDisplayDate(post && post.updatedAt);

    document.getElementById('phase2-modal-title').textContent = post ? `Edit Article — ${post.h1}` : 'Create Blog Article';
    document.getElementById('phase2-modal-body').innerHTML = `
      <form id="blog-form" class="stack-form">
        <!-- Live Article Header Mirror Preview (Mirrors /blog/everest-base-camp-vs-annapurna-circuit/ Sections B-D) -->
        <div class="admin-blog-preview-shell">
          <div class="admin-blog-preview-topbar">
            <span class="admin-blog-preview-label">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              Live Article Header Preview
            </span>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="admin-itin-count-pill" id="blog-prev-wordpill">${post ? post.wordCount || 0 : 0} words</span>
              ${liveRoute ? `<a href="${escapeHtml(liveRoute)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live Article &#8599;</a>` : ''}
            </div>
          </div>

          <!-- B. Breadcrumb Strip -->
          <nav class="admin-blog-breadcrumb" aria-label="Article Breadcrumb Preview">
            <span>Home</span>
            <span class="sep">/</span>
            <span>Blog</span>
            <span class="sep">/</span>
            <span class="cur" id="blog-prev-crumb">${escapeHtml((post && (post.breadcrumbTitle || post.h1)) || 'Article Title')}</span>
          </nav>

          <!-- C. Article Header -->
          <span class="admin-blog-cat-badge" id="blog-prev-catbadge">Trekking Guides</span>
          <h2 class="admin-blog-preview-h1" id="blog-prev-h1">${escapeHtml((post && post.h1) || 'Untitled Blog Article')}</h2>
          <p class="admin-blog-preview-lead" id="blog-prev-lead">${escapeHtml((post && (post.lead || post.excerpt)) || 'Write a compelling editorial lead paragraph explaining what travellers will learn...')}</p>

          <!-- Metadata Bar -->
          <div class="admin-blog-meta-bar">
            <div class="admin-blog-author-chip">
              <img id="blog-prev-author-img" src="/images/surya-lama.webp" alt="Author" class="admin-blog-author-avatar">
              <div class="admin-blog-author-info">
                <span class="admin-blog-author-name" id="blog-prev-author-name">Surya Lama</span>
                <span class="admin-blog-author-title" id="blog-prev-author-title">Founder &amp; Managing Director · 20+ Years Guiding</span>
              </div>
            </div>
            <div class="admin-blog-meta-dot" aria-hidden="true"></div>
            <div class="admin-blog-meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span>Published ${escapeHtml(pubDateLabel)}</span>
            </div>
            <div class="admin-blog-meta-dot" aria-hidden="true"></div>
            <div class="admin-blog-meta-item">
              <span>Updated ${escapeHtml(updDateLabel)}</span>
            </div>
            <div class="admin-blog-meta-dot" aria-hidden="true"></div>
            <div class="admin-blog-meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span id="blog-prev-readtime">${post ? `${post.readingMinutes} min read` : '1 min read'}</span>
            </div>
          </div>

          <!-- D. Hero Image & Caption -->
          <figure class="admin-blog-hero-figure">
            <img id="blog-prev-hero-img" src="${escapeHtml(previewUrl(heroMediaUrl || 'images/hero-himalayas.webp'))}" alt="" class="admin-blog-hero-img">
            <figcaption class="admin-blog-hero-caption">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span id="blog-prev-hero-caption">${escapeHtml((post && post.heroCaption) || 'Editorial photo caption shown below the hero image...')}</span>
            </figcaption>
          </figure>
        </div>

        <!-- Card 1: Article Header, Breadcrumb & Metadata -->
        <div class="admin-section-card">
          <div class="pkg-section-head" style="margin-bottom:12px;">
            <div class="admin-itin-title-wrap">
              <h4>Article Header, Breadcrumb &amp; Metadata</h4>
            </div>
            <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.84rem; font-weight:600; color:#0E3458; cursor:pointer;">
              <input id="blog-featured" type="checkbox" ${post && post.isFeatured ? 'checked' : ''} style="width:auto;"> Featured Article
            </label>
          </div>
          <div class="form-row-2">
            <div class="form-field"><label>Article H1 Heading *</label><input id="blog-h1" type="text" value="${escapeHtml(post ? post.h1 : '')}" placeholder="e.g. Everest Base Camp vs. Annapurna Circuit: Which Trek Should You Choose?" required></div>
            <div class="form-field"><label>Breadcrumb Short Title</label><input id="blog-breadcrumb" type="text" value="${escapeHtml(post ? (post.breadcrumbTitle || '') : '')}" placeholder="e.g. Everest Base Camp vs. Annapurna Circuit"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>URL Slug *</label><input id="blog-slug" type="text" value="${escapeHtml(post ? post.slug : '')}" placeholder="everest-base-camp-guide" required></div>
            <div class="form-field">
              <label>Category</label>
              <select id="blog-cat">
                <option value="">Uncategorized</option>
                ${state.options.categories.map((c) => `<option value="${c.id}" ${post && post.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Sub-Category Badge Tag</label><input id="blog-subcat" type="text" value="${escapeHtml(post ? (post.subCategory || '') : '')}" placeholder="e.g. Comparison"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field">
              <label>Author Profile</label>
              <select id="blog-author">
                <option value="">Default (Surya Lama)</option>
                ${state.options.authors.map((a) => `<option value="${a.id}" ${post && post.authorId === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Reading Time Override (min)</label><input id="blog-readmins" type="number" min="1" value="${post && post.readingMinutes ? post.readingMinutes : ''}" placeholder="Auto from word count"></div>
            <div class="form-field">
              <label>Status</label>
              <select id="blog-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${post && post.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <label>Lead Description / Editorial Intro *</label>
            <textarea id="blog-lead" rows="3" placeholder="Compelling 2–3 sentence summary shown right beneath the H1 heading...">${escapeHtml(post ? (post.lead || post.excerpt || '') : '')}</textarea>
          </div>
        </div>

        <!-- Card 2: Hero Image & Editorial Caption -->
        <div class="admin-section-card">
          <div class="pkg-section-head" style="margin-bottom:10px;">
            <div class="admin-itin-title-wrap">
              <h4>Hero Image &amp; Editorial Caption</h4>
            </div>
            <button type="button" id="blog-pick-hero-media" class="btn btn-outline btn-sm">Choose from Media Library</button>
          </div>
          <input id="blog-hero-media-id" type="hidden" value="${escapeHtml(post && post.heroMediaId ? String(post.heroMediaId) : '')}">
          <div id="blog-media-picker-box" class="hidden"></div>
          <div class="form-row-2">
            <div class="form-field"><label>Hero Image URL / Local Path</label><input id="blog-hero-url" type="text" value="${escapeHtml(heroMediaUrl)}" placeholder="images/everest-base-camp-vs-annapurna-circuit-hero.webp"></div>
            <div class="form-field"><label>Hero Image Alt Text</label><input id="blog-hero-alt" type="text" value="${escapeHtml(heroMediaAlt)}" placeholder="Descriptive alt text for accessibility &amp; SEO"></div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <label>Photo Caption (shown in bar beneath Hero Image)</label>
            <input id="blog-hero-caption" type="text" value="${escapeHtml(post ? (post.heroCaption || '') : '')}" placeholder="Editorial Himalayan comparison: ...">
          </div>
        </div>

        <!-- Card 3: Unified Full-Article Main Content Editor (Direct Paste) -->
        <div class="admin-section-card">
          <div class="pkg-section-head" style="margin-bottom:10px;">
            <div>
              <div class="admin-itin-title-wrap">
                <h4>
                  Main Article Content (Direct Paste All Content)
                  <span class="admin-itin-count-pill" id="blog-sec-count-pill">${sectionsList.length} ${sectionsList.length === 1 ? 'Section' : 'Sections'}</span>
                </h4>
              </div>
              <small style="color:#64748B;">Paste your entire article from Google Docs, Word, or HTML right below. Any <code>H2</code> headings automatically build the live Table of Contents &amp; sections.</small>
            </div>
          </div>
          <div id="blog-toc-strip" class="admin-blog-toc-strip"></div>
          <div id="blog-main-editor"></div>
        </div>

        <!-- Card 4: Categorized FAQ Section (Mirrors .faq-layout-container & FAQPage JSON-LD) -->
        <div class="admin-section-card">
          <div class="pkg-section-head" style="margin-bottom:10px;">
            <div>
              <div class="admin-itin-title-wrap">
                <h4>
                  Frequently Asked Questions (FAQs)
                  <span class="admin-itin-count-pill" id="blog-faq-count-pill">${faqsList.length} ${faqsList.length === 1 ? 'FAQ' : 'FAQs'}</span>
                </h4>
              </div>
              <small style="color:#64748B;">Renders the categorized FAQ accordion &amp; Google <code>FAQPage</code> JSON-LD structured data on the live article.</small>
            </div>
            <button type="button" id="blog-add-faq-btn" class="btn btn-primary btn-sm">+ Add FAQ</button>
          </div>
          <div id="blog-faqs-empty" class="admin-itin-empty-card ${faqsList.length > 0 ? 'hidden' : ''}" style="padding:18px;">
            <p style="margin:0 0 10px;">No FAQs added yet. Click <strong>+ Add FAQ</strong> to include an interactive categorized FAQ section.</p>
          </div>
          <div id="blog-faqs-list" class="pkg-repeater-list">
            ${faqsList.map((f, idx) => renderBlogFaqRowHtml(f, idx)).join('')}
          </div>
        </div>

        <!-- Card 5: SEO & OpenGraph -->
        <div class="admin-section-card">
          <div class="pkg-section-head" style="margin-bottom:10px;">
            <div class="admin-itin-title-wrap">
              <h4>SEO &amp; Canonical Metadata</h4>
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-field"><label>SEO Page Title *</label><input id="blog-title" type="text" value="${escapeHtml(post ? post.title : '')}" required></div>
            <div class="form-field"><label>Canonical URL</label><input id="blog-seo-canon" type="text" value="${escapeHtml(post && post.seo ? (post.seo.canonicalUrl || '') : '')}" placeholder="https://www.igloohimalayatreks.com/blog/..."></div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <label>SEO Meta Description</label>
            <textarea id="blog-seo-desc" rows="2" placeholder="140–160 character search snippet description...">${escapeHtml(post && post.seo ? (post.seo.metaDescription || '') : '')}</textarea>
          </div>
        </div>

        <div id="blog-err" class="alert alert-error hidden"></div>
        <div class="modal-actions" style="justify-content:space-between;">
          ${post && canDelete ? '<button type="button" id="blog-del-btn" class="btn btn-danger-outline btn-sm">Delete Article</button>' : '<span></span>'}
          <div style="display:flex; gap:10px;">
            <button type="button" id="blog-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save &amp; Sync Article</button>
          </div>
        </div>
      </form>
    `;
    modal.classList.remove('hidden');

    const mainEditorHost = document.getElementById('blog-main-editor');
    const initialUnifiedHtml = sectionsToUnifiedHtml(Array.isArray(post && post.sectionsJson) ? post.sectionsJson : []);

    const syncArticleHeaderPreview = () => {
      const h1Val = document.getElementById('blog-h1')?.value.trim() || 'Untitled Blog Article';
      const crumbVal = document.getElementById('blog-breadcrumb')?.value.trim() || h1Val;
      const leadVal = document.getElementById('blog-lead')?.value.trim() || 'Write a compelling editorial lead paragraph explaining what travellers will learn...';
      const catSel = document.getElementById('blog-cat');
      const catText = catSel && catSel.value ? (catSel.options[catSel.selectedIndex]?.text || 'Trekking Guides') : 'Trekking Guides';
      const subCat = document.getElementById('blog-subcat')?.value.trim() || '';
      const badgeTxt = subCat ? `${catText} · ${subCat}` : catText;

      const authSel = document.getElementById('blog-author');
      const authId = authSel && authSel.value ? Number(authSel.value) : null;
      const authObj = state.options.authors.find((a) => a.id === authId) || null;
      const authName = authObj ? authObj.name : 'Surya Lama';
      const authRole = authObj && authObj.roleTitle ? authObj.roleTitle : 'Founder & Managing Director · 20+ Years Guiding';
      const authImg = authObj && authObj.avatarMedia
        ? previewUrl(authObj.avatarMedia.legacyLocalPath || authObj.avatarMedia.secureUrl)
        : '/images/surya-lama.webp';

      const heroUrlVal = document.getElementById('blog-hero-url')?.value.trim() || 'images/hero-himalayas.webp';
      const heroCapVal = document.getElementById('blog-hero-caption')?.value.trim() || 'Editorial photo caption shown below the hero image...';

      const rawBodyHtml = mainEditorHost ? getRichEditorHtml(mainEditorHost) : initialUnifiedHtml;
      const parsedSections = parseUnifiedHtmlToSections(rawBodyHtml);
      const faqRows = Array.from(document.querySelectorAll('#blog-faqs-list [data-blog-faq-row]'));
      const activeFaqsCount = faqRows.filter((row) => row.querySelector('[data-k="q"]')?.value.trim() && row.querySelector('[data-k="a"]')?.value.trim()).length;
      const headingSections = parsedSections.filter((s) => s.h2);
      const hasFaqInToc = headingSections.some((s) => /frequently asked|\bfaq\b/i.test(s.h2));
      const tocDisplay = activeFaqsCount > 0 && !hasFaqInToc
        ? [...headingSections, { h2: 'Frequently Asked Questions' }]
        : headingSections;

      const plainBody = rawBodyHtml.replace(/<[^>]+>/g, ' ');
      const faqWords = faqRows.map((row) => `${row.querySelector('[data-k="q"]')?.value || ''} ${row.querySelector('[data-k="a"]')?.value || ''}`).join(' ');
      const wordCount = `${leadVal} ${plainBody} ${faqWords}`.trim().split(/\s+/).filter(Boolean).length;
      const overrideMins = Number(document.getElementById('blog-readmins')?.value || 0);
      const readMins = overrideMins > 0 ? overrideMins : Math.max(1, Math.ceil(wordCount / 220));

      const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
      setTxt('blog-prev-crumb', crumbVal);
      setTxt('blog-prev-catbadge', badgeTxt);
      setTxt('blog-prev-h1', h1Val);
      setTxt('blog-prev-lead', leadVal);
      setTxt('blog-prev-author-name', authName);
      setTxt('blog-prev-author-title', authRole);
      setTxt('blog-prev-hero-caption', heroCapVal);
      setTxt('blog-prev-readtime', `${readMins} min read`);
      setTxt('blog-prev-wordpill', `${wordCount.toLocaleString()} words`);
      setTxt('blog-sec-count-pill', `${parsedSections.length} ${parsedSections.length === 1 ? 'Section' : 'Sections'}`);
      setTxt('blog-faq-count-pill', `${faqRows.length} ${faqRows.length === 1 ? 'FAQ' : 'FAQs'}`);
      document.getElementById('blog-faqs-empty')?.classList.toggle('hidden', faqRows.length > 0);
      faqRows.forEach((row, idx) => {
        const lbl = row.querySelector('[data-blog-faq-num]');
        if (lbl) lbl.textContent = `FAQ #${idx + 1}`;
      });

      const tocStrip = document.getElementById('blog-toc-strip');
      if (tocStrip) {
        tocStrip.innerHTML = tocDisplay.length > 0
          ? `<span style="font-weight:700; color:#64748B;">Detected TOC:</span> ${tocDisplay.map((s, idx) => `<span class="admin-blog-toc-pill"><b>${String(idx + 1).padStart(2, '0')}</b> ${escapeHtml(s.h2)}</span>`).join('')}`
          : '<span style="color:#64748B;">Tip: Use <strong>Heading 2</strong> inside the editor to auto-generate Table of Contents sections, or paste directly with headings included.</span>';
      }

      const prevAuthImg = document.getElementById('blog-prev-author-img');
      if (prevAuthImg && authImg) prevAuthImg.src = authImg;
      const prevHeroImg = document.getElementById('blog-prev-hero-img');
      if (prevHeroImg) prevHeroImg.src = previewUrl(heroUrlVal);
    };

    if (mainEditorHost) {
      mountRichEditor(mainEditorHost, {
        initialHtml: initialUnifiedHtml,
        minHeight: 460,
        placeholder: 'Paste your entire blog article content directly here (headings, paragraphs, tables, lists, images)...',
        onChange: syncArticleHeaderPreview
      });
    }

    syncArticleHeaderPreview();

    {
      const h1Inp = document.getElementById('blog-h1');
      const slugInp = document.getElementById('blog-slug');
      const titleInp = document.getElementById('blog-title');
      const crumbInp = document.getElementById('blog-breadcrumb');
      let slugManual = Boolean(post);
      let titleManual = false;
      let crumbManual = false;
      const initialH1 = post ? String(post.h1 || '').trim() : '';
      const initialTitle = titleInp ? titleInp.value.trim() : '';
      const initialCrumb = crumbInp ? crumbInp.value.trim() : '';

      slugInp?.addEventListener('input', () => { slugManual = true; });
      titleInp?.addEventListener('input', () => { titleManual = true; });
      crumbInp?.addEventListener('input', () => { crumbManual = true; });
      h1Inp?.addEventListener('input', () => {
        const val = h1Inp.value.trim();
        if (!post && !slugManual && slugInp) {
          slugInp.value = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        }
        if (!titleManual && titleInp) {
          if (!post) {
            titleInp.value = val ? `${val} — Igloo Himalaya Treks` : '';
          } else if (val && initialH1 && initialTitle && initialTitle.includes(initialH1)) {
            titleInp.value = initialTitle.replace(initialH1, val);
          }
        }
        if (post && !crumbManual && crumbInp && val && initialH1 && initialCrumb === initialH1) {
          crumbInp.value = val;
        }
      });
    }

    const blogForm = document.getElementById('blog-form');
    blogForm.addEventListener('input', syncArticleHeaderPreview);
    blogForm.addEventListener('change', syncArticleHeaderPreview);
    blogForm.addEventListener('blog:header-refresh', syncArticleHeaderPreview);

    document.getElementById('blog-hero-url')?.addEventListener('input', () => {
      const idEl = document.getElementById('blog-hero-media-id');
      if (idEl) idEl.value = '';
    });
    document.getElementById('blog-pick-hero-media')?.addEventListener('click', attachBlogMediaPicker);

    const faqsListEl = document.getElementById('blog-faqs-list');
    document.getElementById('blog-add-faq-btn')?.addEventListener('click', () => {
      if (!faqsListEl) return;
      const nextIdx = faqsListEl.querySelectorAll('[data-blog-faq-row]').length;
      faqsListEl.insertAdjacentHTML('beforeend', renderBlogFaqRowHtml({}, nextIdx));
      syncArticleHeaderPreview();
      faqsListEl.lastElementChild?.querySelector('[data-k="q"]')?.focus();
    });
    faqsListEl?.addEventListener('click', (e) => {
      const rem = e.target.closest('.blog-faq-remove');
      if (rem) {
        rem.closest('[data-blog-faq-row]')?.remove();
        syncArticleHeaderPreview();
        return;
      }
      const up = e.target.closest('.blog-faq-up');
      if (up) {
        const row = up.closest('[data-blog-faq-row]');
        if (row && row.previousElementSibling) {
          row.parentNode.insertBefore(row, row.previousElementSibling);
          syncArticleHeaderPreview();
        }
        return;
      }
      const down = e.target.closest('.blog-faq-down');
      if (down) {
        const row = down.closest('[data-blog-faq-row]');
        if (row && row.nextElementSibling) {
          row.parentNode.insertBefore(row.nextElementSibling, row);
          syncArticleHeaderPreview();
        }
      }
    });

    const closeModal = () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
      modal.classList.add('hidden');
    };
    document.getElementById('blog-cancel-btn')?.addEventListener('click', closeModal);
    const closeHeader = document.getElementById('close-phase2-modal');
    if (closeHeader) closeHeader.addEventListener('click', () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    }, { once: true });

    blogForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('blog-err');
      errEl.classList.add('hidden');
      try {
        const rawBodyHtml = mainEditorHost ? getRichEditorHtml(mainEditorHost) : '';
        const sectionsJson = parseUnifiedHtmlToSections(rawBodyHtml);
        const faqJson = Array.from(document.querySelectorAll('#blog-faqs-list [data-blog-faq-row]')).map((row) => ({
          category: row.querySelector('[data-k="category"]')?.value || '',
          q: row.querySelector('[data-k="q"]')?.value.trim() || '',
          a: row.querySelector('[data-k="a"]')?.value.trim() || ''
        })).filter((f) => f.q && f.a);
        const catId = document.getElementById('blog-cat').value;
        const authId = document.getElementById('blog-author').value;
        const heroMediaIdVal = document.getElementById('blog-hero-media-id')?.value;
        const heroUrlVal = document.getElementById('blog-hero-url')?.value.trim();
        const heroAltVal = document.getElementById('blog-hero-alt')?.value.trim();
        const readMinsVal = Number(document.getElementById('blog-readmins')?.value || 0);
        const leadVal = document.getElementById('blog-lead').value.trim();

        const payload = {
          h1: document.getElementById('blog-h1').value.trim(),
          breadcrumbTitle: document.getElementById('blog-breadcrumb')?.value.trim() || null,
          title: document.getElementById('blog-title').value.trim(),
          slug: document.getElementById('blog-slug').value.trim(),
          subCategory: document.getElementById('blog-subcat')?.value.trim() || null,
          lead: leadVal || null,
          excerpt: leadVal || null,
          categoryId: catId ? Number(catId) : null,
          authorId: authId ? Number(authId) : null,
          heroMediaId: heroMediaIdVal ? Number(heroMediaIdVal) : null,
          heroImageUrl: heroUrlVal || null,
          heroAlt: heroAltVal || null,
          heroCaption: document.getElementById('blog-hero-caption')?.value.trim() || null,
          isFeatured: Boolean(document.getElementById('blog-featured')?.checked),
          ...(readMinsVal > 0 ? { readingMinutes: readMinsVal } : {}),
          status: document.getElementById('blog-status').value,
          sectionsJson,
          faqJson,
          seo: {
            metaTitle: document.getElementById('blog-title').value.trim(),
            metaDescription: document.getElementById('blog-seo-desc')?.value.trim() || null,
            canonicalUrl: document.getElementById('blog-seo-canon')?.value.trim() || null
          }
        };
        let saveRes;
        if (post) {
          saveRes = await apiRequest(`/admin/blogs/${post.id}`, { method: 'PATCH', body: payload });
        } else {
          saveRes = await apiRequest('/admin/blogs', { method: 'POST', body: payload });
        }
        closeModal();
        if (saveRes && saveRes.publishedRoute) {
          showToast(`Saved & updated live article ${saveRes.publishedRoute}`, 'success', { href: saveRes.publishedRoute, label: 'View Live ↗' });
        } else {
          showToast('Blog article saved.', 'success');
        }
        draw();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });

    const delBtn = document.getElementById('blog-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (!confirm(`Delete "${post.h1}"?`)) return;
        try {
          await apiRequest(`/admin/blogs/${post.id}`, { method: 'DELETE' });
          closeModal();
          showToast(`Deleted "${post.h1}"`, 'success');
          draw();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  }

  async function draw() {
    container.innerHTML = '<div class="panel-card">Loading blog articles...</div>';
    try {
      const result = await loadBlogs();
      const { posts } = result.data;
      const meta = result.meta;

      container.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <h3>Blog Articles (${meta.total})</h3>
            <div class="toolbar-row">
              <input id="blog-search" type="search" placeholder="Search title or slug..." value="${escapeHtml(state.q)}">
              <select id="blog-status-filter">
                <option value="">All Statuses</option>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              ${canWrite ? '<button id="blog-new-btn" type="button" class="btn btn-primary btn-sm">+ New Article</button>' : ''}
            </div>
          </div>

          <div class="table-wrap">
            ${posts.length === 0
              ? '<p class="metric-sub">No blog articles found. Run <code>node backend/scripts/import_existing_content.js</code> or click "+ New Article".</p>'
              : `<table>
                  <thead><tr><th>Article</th><th>Category</th><th>Read Time</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${posts.map((p) => {
                      const catLabel = p.category ? (p.subCategory ? `${p.category.name} · ${p.subCategory}` : p.category.name) : (p.subCategory || '-');
                      return `
                      <tr>
                        <td><strong>${escapeHtml(p.h1)}</strong><br><small>/blog/${escapeHtml(p.slug)}</small></td>
                        <td>${escapeHtml(catLabel)}</td>
                        <td>${p.readingMinutes} min (${p.wordCount} words)</td>
                        <td><span class="status-pill ${p.status === 'PUBLISHED' ? 'status-active' : 'status-warn'}">${escapeHtml(p.status)}</span></td>
                        <td style="display:flex; gap:6px; flex-wrap:wrap;">
                          ${canWrite ? `<button type="button" class="btn btn-outline btn-sm blog-edit-btn" data-id="${p.id}">Edit</button>` : ''}
                          ${canPublish ? `<button type="button" class="btn btn-outline btn-sm blog-pub-btn" data-id="${p.id}">${p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</button>` : ''}
                          ${canPublish ? `<button type="button" class="btn btn-primary btn-sm blog-html-btn" data-id="${p.id}">Render HTML</button>` : ''}
                          ${p.status === 'PUBLISHED' ? `<a href="/blog/${escapeHtml(p.slug)}/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View &#8599;</a>` : ''}
                        </td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>`}
          </div>

          <div class="pagination-row">
            <span class="metric-sub">Page ${meta.page} of ${meta.totalPages}</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="blog-prev" ${meta.page <= 1 ? 'disabled' : ''}>Previous</button>
              <button type="button" class="btn btn-outline btn-sm" id="blog-next" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      const newBtn = document.getElementById('blog-new-btn');
      if (newBtn) newBtn.addEventListener('click', () => openBlogModal(null));
      document.getElementById('blog-status-filter').addEventListener('change', (e) => { state.status = e.target.value; state.page = 1; draw(); });
      const searchEl = document.getElementById('blog-search');
      searchEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { state.q = searchEl.value.trim(); state.page = 1; draw(); } });
      document.getElementById('blog-prev').addEventListener('click', () => { if (state.page > 1) { state.page--; draw(); } });
      document.getElementById('blog-next').addEventListener('click', () => { if (state.page < meta.totalPages) { state.page++; draw(); } });
      container.querySelectorAll('.blog-edit-btn').forEach((b) => b.addEventListener('click', () => openBlogModal(Number(b.getAttribute('data-id')))));
      container.querySelectorAll('.blog-pub-btn').forEach((b) => b.addEventListener('click', async () => {
        await apiRequest(`/admin/blogs/${b.getAttribute('data-id')}/publish`, { method: 'POST' });
        draw();
      }));
      container.querySelectorAll('.blog-html-btn').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        b.textContent = 'Publishing...';
        try {
          const res = await apiRequest(`/admin/publish/blog/${b.getAttribute('data-id')}`, { method: 'POST' });
          const msg = res.readOnlyFs
            ? `HTML validated for ${res.route} (serverless mode: new posts render live from DB; run "npm run cms:start" locally to sync static HTML)`
            : `Published ${res.route} successfully`;
          showToast(msg, 'success', { href: res.route, label: 'View Page ↗' });
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          b.disabled = false;
          b.textContent = 'Render HTML';
        }
      }));
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  await draw();
}
