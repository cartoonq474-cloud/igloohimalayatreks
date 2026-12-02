import { apiRequest, parseJsonResponse, showToast } from '../api.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function fetchJsonWithMeta(url, fallbackMsg) {
  const res = await fetch(url, { credentials: 'same-origin' });
  const json = await parseJsonResponse(res, fallbackMsg);
  if (!res.ok || !json.success) {
    throw new Error((json.error && json.error.message) || fallbackMsg);
  }
  return { data: json.data, meta: json.meta || {} };
}

function titleLengthBadge(title) {
  const len = String(title || '').trim().length;
  if (len >= 25 && len <= 65) return `<span class="status-pill status-active">${len} chars</span>`;
  return `<span class="status-pill status-warn">${len} chars</span>`;
}

function descLengthBadge(desc) {
  const len = String(desc || '').trim().length;
  if (len === 0) return '<span class="status-pill status-inactive">Missing desc</span>';
  if (len >= 50 && len <= 160) return `<span class="status-pill status-active">${len} chars</span>`;
  return `<span class="status-pill status-warn">${len} chars</span>`;
}

export async function renderSeoModule(container, { hasPerm }) {
  const canWrite = hasPerm('seo:write');
  const canPublish = hasPerm('seo:publish');

  const state = {
    activeTab: 'meta',
    meta: { q: '', entityType: '', page: 1, limit: 25, data: null, meta: null },
    audit: { q: '', entityType: '', severity: '', page: 1, limit: 25, data: null, meta: null },
    redirects: { q: '', statusCode: '', page: 1, limit: 25, data: null, meta: null }
  };

  let searchTimer = null;

  async function loadMetaTab() {
    const params = new URLSearchParams({
      page: String(state.meta.page),
      limit: String(state.meta.limit)
    });
    if (state.meta.q) params.set('q', state.meta.q);
    if (state.meta.entityType) params.set('entityType', state.meta.entityType);
    const res = await fetchJsonWithMeta(`/api/v1/admin/seo?${params.toString()}`, 'Failed to load SEO metadata.');
    state.meta.data = res.data;
    state.meta.meta = res.meta;
  }

  async function loadAuditTab() {
    const params = new URLSearchParams({
      page: String(state.audit.page),
      limit: String(state.audit.limit)
    });
    if (state.audit.q) params.set('q', state.audit.q);
    if (state.audit.entityType) params.set('entityType', state.audit.entityType);
    if (state.audit.severity) params.set('severity', state.audit.severity);
    const res = await fetchJsonWithMeta(`/api/v1/admin/seo/audit?${params.toString()}`, 'Failed to load SEO health audit.');
    state.audit.data = res.data;
    state.audit.meta = res.meta;
  }

  async function loadRedirectsTab() {
    const params = new URLSearchParams({
      page: String(state.redirects.page),
      limit: String(state.redirects.limit)
    });
    if (state.redirects.q) params.set('q', state.redirects.q);
    if (state.redirects.statusCode) params.set('statusCode', state.redirects.statusCode);
    const res = await fetchJsonWithMeta(`/api/v1/admin/seo/redirects?${params.toString()}`, 'Failed to load redirects.');
    state.redirects.data = res.data;
    state.redirects.meta = res.meta;
  }

  function openSeoModal(rec) {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');

    const titleText = rec.entityTitle
      ? `Edit SEO — ${rec.entityTitle} (${rec.entityType})`
      : `Edit SEO #${rec.id} (${rec.entityType})`;
    document.getElementById('phase2-modal-title').textContent = titleText;

    const currentRobots = rec.robotsDirective || 'index,follow';
    const robotPresets = ['index,follow', 'noindex,follow', 'noindex,nofollow', 'index,nofollow'];
    if (!robotPresets.includes(currentRobots)) robotPresets.unshift(currentRobots);

    document.getElementById('phase2-modal-body').innerHTML = `
      <form id="seo-edit-form" class="stack-form">
        ${rec.liveUrl ? `<div class="panel-inset" style="font-size:0.86rem;"><strong>Target Route:</strong> <code>${escapeHtml(rec.liveUrl)}</code> &bull; Status: <strong>${escapeHtml(rec.entityStatus || 'UNKNOWN')}</strong></div>` : ''}

        <div class="panel-inset" style="background:#ffffff; border:1px solid #e2e8f0;">
          <div style="font-size:0.72rem; text-transform:uppercase; letter-spacing:0.05em; color:#64748b; margin-bottom:6px;">Google SERP Preview</div>
          <div id="seo-serp-url" style="font-size:0.78rem; color:#0f766e; word-break:break-all;">${escapeHtml(rec.canonicalUrl || 'https://www.igloohimalayatreks.com/')}</div>
          <div id="seo-serp-title" style="font-size:1.02rem; font-weight:600; color:#1d4ed8; margin:2px 0;">${escapeHtml(rec.metaTitle || '')}</div>
          <div id="seo-serp-desc" style="font-size:0.84rem; color:#475569; line-height:1.45;">${escapeHtml(rec.metaDescription || 'Meta description preview will appear here...')}</div>
        </div>

        <div class="form-field">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <label for="seo-title">Meta Title *</label>
            <small id="seo-title-cnt" style="font-weight:600;"></small>
          </div>
          <input id="seo-title" type="text" value="${escapeHtml(rec.metaTitle || '')}" required>
        </div>

        <div class="form-field">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <label for="seo-desc">Meta Description</label>
            <small id="seo-desc-cnt" style="font-weight:600;"></small>
          </div>
          <textarea id="seo-desc" rows="3">${escapeHtml(rec.metaDescription || '')}</textarea>
        </div>

        <div class="form-row-2">
          <div class="form-field"><label for="seo-canon">Canonical URL</label><input id="seo-canon" type="url" value="${escapeHtml(rec.canonicalUrl || '')}" placeholder="https://www.igloohimalayatreks.com/..."></div>
          <div class="form-field">
            <label for="seo-robots">Robots Directive</label>
            <select id="seo-robots">
              ${robotPresets.map((opt) => `<option value="${escapeHtml(opt)}" ${currentRobots === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row-2">
          <div class="form-field"><label for="seo-schema">Schema Type</label><input id="seo-schema" type="text" value="${escapeHtml(rec.schemaType || '')}" placeholder="e.g. TouristTrip, Article"></div>
          <div class="form-field"><label for="seo-kw">Keywords</label><input id="seo-kw" type="text" value="${escapeHtml(rec.keywords || '')}"></div>
        </div>

        <div class="form-row-2">
          <div class="form-field"><label for="seo-og-title">Open Graph Title (Optional)</label><input id="seo-og-title" type="text" value="${escapeHtml(rec.ogTitle || '')}"></div>
          <div class="form-field"><label for="seo-og-desc">Open Graph Description (Optional)</label><input id="seo-og-desc" type="text" value="${escapeHtml(rec.ogDescription || '')}"></div>
        </div>

        <div id="seo-err" class="alert alert-error hidden"></div>
        <div class="modal-actions">
          <button type="button" id="seo-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="seo-save-btn" class="btn btn-primary btn-sm">Save SEO</button>
        </div>
      </form>
    `;
    modal.classList.remove('hidden');

    const titleEl = document.getElementById('seo-title');
    const descEl = document.getElementById('seo-desc');
    const canonEl = document.getElementById('seo-canon');
    const updatePreview = () => {
      const tVal = titleEl.value.trim();
      const dVal = descEl.value.trim();
      const cVal = canonEl.value.trim();
      const tCnt = document.getElementById('seo-title-cnt');
      const dCnt = document.getElementById('seo-desc-cnt');
      tCnt.textContent = `${tVal.length} / 65`;
      tCnt.style.color = tVal.length > 65 || tVal.length < 25 ? '#b45309' : '#059669';
      dCnt.textContent = `${dVal.length} / 160`;
      dCnt.style.color = dVal.length === 0 ? '#dc2626' : (dVal.length > 160 || dVal.length < 50 ? '#b45309' : '#059669');
      document.getElementById('seo-serp-url').textContent = cVal || 'https://www.igloohimalayatreks.com/';
      document.getElementById('seo-serp-title').textContent = tVal || 'Meta Title Preview';
      document.getElementById('seo-serp-desc').textContent = dVal || 'Meta description preview will appear here...';
    };
    [titleEl, descEl, canonEl].forEach((el) => el.addEventListener('input', updatePreview));
    updatePreview();

    document.getElementById('seo-cancel-btn').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('seo-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('seo-err');
      const saveBtn = document.getElementById('seo-save-btn');
      errEl.classList.add('hidden');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const res = await apiRequest(`/admin/seo/${rec.id}`, {
          method: 'PATCH',
          body: {
            metaTitle: titleEl.value.trim(),
            metaDescription: descEl.value.trim() || null,
            canonicalUrl: canonEl.value.trim() || null,
            robotsDirective: document.getElementById('seo-robots').value,
            schemaType: document.getElementById('seo-schema').value.trim() || null,
            keywords: document.getElementById('seo-kw').value.trim() || null,
            ogTitle: document.getElementById('seo-og-title').value.trim() || null,
            ogDescription: document.getElementById('seo-og-desc').value.trim() || null
          }
        });
        modal.classList.add('hidden');
        if (res.publishWarning) {
          showToast(`SEO saved, static sync notice: ${res.publishWarning}`, 'error');
        } else {
          showToast(res.staticSynced ? 'SEO metadata saved & static HTML synced.' : 'SEO metadata saved.', 'success');
        }
        await Promise.all([loadMetaTab(), loadAuditTab()]);
        renderTabs();
      } catch (err) {
        errEl.textContent = err.message || 'Failed to save SEO metadata.';
        errEl.classList.remove('hidden');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save SEO';
      }
    });
  }

  function openRedirectModal(rd) {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');

    document.getElementById('phase2-modal-title').textContent = `Edit Redirect #${rd.id}`;
    document.getElementById('phase2-modal-body').innerHTML = `
      <form id="redir-edit-form" class="stack-form">
        <div class="form-field"><label for="re-from">From Path *</label><input id="re-from" type="text" value="${escapeHtml(rd.fromPath)}" required></div>
        <div class="form-field"><label for="re-to">To Path *</label><input id="re-to" type="text" value="${escapeHtml(rd.toPath)}" required></div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="re-code">Status Code</label>
            <select id="re-code">
              <option value="301" ${rd.statusCode === 301 ? 'selected' : ''}>301 Permanent</option>
              <option value="302" ${rd.statusCode === 302 ? 'selected' : ''}>302 Temporary</option>
            </select>
          </div>
          <div class="form-field"><label for="re-note">Note</label><input id="re-note" type="text" value="${escapeHtml(rd.note || '')}" placeholder="Optional reason"></div>
        </div>
        <label class="checkbox-inline">
          <input id="re-active" type="checkbox" ${rd.isActive ? 'checked' : ''}>
          <span>Redirect rule is active</span>
        </label>
        <div id="re-err" class="alert alert-error hidden"></div>
        <div class="modal-actions">
          <button type="button" id="re-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="re-save-btn" class="btn btn-primary btn-sm">Save Redirect</button>
        </div>
      </form>
    `;
    modal.classList.remove('hidden');

    document.getElementById('re-cancel-btn').addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('redir-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('re-err');
      const saveBtn = document.getElementById('re-save-btn');
      errEl.classList.add('hidden');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const res = await apiRequest(`/admin/seo/redirects/${rd.id}`, {
          method: 'PATCH',
          body: {
            fromPath: document.getElementById('re-from').value.trim(),
            toPath: document.getElementById('re-to').value.trim(),
            statusCode: Number(document.getElementById('re-code').value),
            note: document.getElementById('re-note').value.trim() || null,
            isActive: document.getElementById('re-active').checked
          }
        });
        modal.classList.add('hidden');
        if (res.chainWarning) {
          showToast(res.chainWarning, 'error');
        } else {
          showToast('Redirect rule updated.', 'success');
        }
        await loadRedirectsTab();
        renderTabs();
      } catch (err) {
        errEl.textContent = err.message || 'Failed to update redirect rule.';
        errEl.classList.remove('hidden');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Redirect';
      }
    });
  }

  function renderTabs() {
    const metaTotal = state.meta.meta?.total ?? (state.meta.data?.records?.length || 0);
    const auditTotal = state.audit.data?.totalIssueCount ?? state.audit.data?.issueCount ?? 0;
    const redirTotal = state.redirects.meta?.total ?? (state.redirects.data?.redirects?.length || 0);

    container.innerHTML = `
      <div class="tabs-bar">
        <button type="button" class="tab-btn ${state.activeTab === 'meta' ? 'active' : ''}" data-tab="meta">Meta &amp; Schema (${metaTotal})</button>
        <button type="button" class="tab-btn ${state.activeTab === 'audit' ? 'active' : ''}" data-tab="audit">SEO Health Audit (${auditTotal})</button>
        <button type="button" class="tab-btn ${state.activeTab === 'redirects' ? 'active' : ''}" data-tab="redirects">301 Redirects (${redirTotal})</button>
      </div>
      <div id="seo-sub-body"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => {
      state.activeTab = b.getAttribute('data-tab');
      renderTabs();
    }));

    const bodyEl = document.getElementById('seo-sub-body');

    if (state.activeTab === 'meta') {
      const records = state.meta.data?.records || [];
      const orphanCount = state.meta.data?.orphanCount ?? 0;
      const pgMeta = state.meta.meta || { page: 1, totalPages: 1, total: records.length };

      bodyEl.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3>SEO Metadata &amp; Canonical URLs</h3>
              <p class="metric-sub" style="margin:2px 0 0;">Showing ${pgMeta.total} active linked records (${orphanCount} orphaned DB rows excluded)</p>
            </div>
            <div class="toolbar-row">
              <input id="seo-meta-q" type="search" placeholder="Search title, slug, URL..." value="${escapeHtml(state.meta.q)}">
              <select id="seo-meta-type">
                <option value="">All Types</option>
                ${['Package', 'Destination', 'BlogPost', 'Page'].map((t) => `<option value="${t}" ${state.meta.entityType === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
              ${canPublish ? '<button id="seo-rebuild-sitemap" type="button" class="btn btn-primary btn-sm">Rebuild sitemap.xml</button>' : ''}
            </div>
          </div>

          <div class="table-wrap">
            ${records.length === 0
              ? '<p class="metric-sub">No matching SEO records found.</p>'
              : `<table>
                  <thead><tr><th>Page / Entity</th><th>Meta Title &amp; Description</th><th>Canonical &amp; Robots</th>${canWrite ? '<th>Actions</th>' : ''}</tr></thead>
                  <tbody>
                    ${records.map((r) => `
                      <tr>
                        <td>
                          <strong>${escapeHtml(r.entityTitle || r.metaTitle)}</strong><br>
                          <small>${escapeHtml(r.entityType)}${r.liveUrl ? ` &bull; <code>${escapeHtml(r.liveUrl)}</code>` : ''}</small><br>
                          <span class="status-pill ${r.entityStatus === 'PUBLISHED' ? 'status-active' : 'status-warn'}">${escapeHtml(r.entityStatus || 'LINKED')}</span>
                        </td>
                        <td>
                          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span>${escapeHtml(r.metaTitle)}</span>
                            ${titleLengthBadge(r.metaTitle)}
                          </div>
                          <small style="display:block; margin-top:4px; color:#475569;">${escapeHtml((r.metaDescription || '').slice(0, 110))}${(r.metaDescription || '').length > 110 ? '…' : ''}</small>
                          <div style="margin-top:4px;">${descLengthBadge(r.metaDescription)}</div>
                        </td>
                        <td>
                          <small style="word-break:break-all;">${escapeHtml(r.canonicalUrl || '-')}</small><br>
                          <span class="status-pill ${/noindex/i.test(r.robotsDirective || '') ? 'status-warn' : 'status-active'}" style="margin-top:4px;">${escapeHtml(r.robotsDirective || 'index,follow')}</span>
                        </td>
                        ${canWrite ? `<td>
                          <div class="btn-group-inline">
                            <button type="button" class="btn btn-outline btn-sm seo-edit-btn" data-id="${r.id}">Edit</button>
                            ${r.liveUrl && r.entityStatus === 'PUBLISHED' ? `<a href="${escapeHtml(r.liveUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View &#8599;</a>` : ''}
                          </div>
                        </td>` : ''}
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>

          <div class="pagination-row">
            <span class="metric-sub">Page ${pgMeta.page || 1} of ${pgMeta.totalPages || 1} (${pgMeta.total || 0} records)</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="seo-meta-prev" ${(pgMeta.page || 1) <= 1 ? 'disabled' : ''}>Previous</button>
              <button type="button" class="btn btn-outline btn-sm" id="seo-meta-next" ${(pgMeta.page || 1) >= (pgMeta.totalPages || 1) ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      const qInput = document.getElementById('seo-meta-q');
      qInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(async () => {
          state.meta.q = qInput.value.trim();
          state.meta.page = 1;
          await loadMetaTab();
          renderTabs();
        }, 280);
      });
      document.getElementById('seo-meta-type').addEventListener('change', async (e) => {
        state.meta.entityType = e.target.value;
        state.meta.page = 1;
        await loadMetaTab();
        renderTabs();
      });
      document.getElementById('seo-meta-prev').addEventListener('click', async () => {
        if (state.meta.page > 1) {
          state.meta.page--;
          await loadMetaTab();
          renderTabs();
        }
      });
      document.getElementById('seo-meta-next').addEventListener('click', async () => {
        if (state.meta.page < (pgMeta.totalPages || 1)) {
          state.meta.page++;
          await loadMetaTab();
          renderTabs();
        }
      });
      bodyEl.querySelectorAll('.seo-edit-btn').forEach((b) => b.addEventListener('click', () => {
        const found = records.find((r) => r.id === Number(b.getAttribute('data-id')));
        if (found) openSeoModal(found);
      }));
      const smBtn = document.getElementById('seo-rebuild-sitemap');
      if (smBtn) {
        smBtn.addEventListener('click', async () => {
          smBtn.disabled = true;
          try {
            const res = await apiRequest('/admin/publish/sitemap', { method: 'POST' });
            const msg = res.readOnlyFs
              ? `Validated ${res.count} sitemap URLs (run "npm run cms:start" locally to write sitemap.xml)`
              : `Rebuilt sitemap.xml with ${res.count} URLs.`;
            showToast(msg, 'success', { href: '/sitemap.xml', label: 'View Sitemap ↗' });
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            smBtn.disabled = false;
          }
        });
      }
      return;
    }

    if (state.activeTab === 'audit') {
      const auditData = state.audit.data || { totalRecords: 0, orphanCount: 0, missingSeoCount: 0, issueCount: 0, summary: {}, issues: [] };
      const pgAudit = state.audit.meta || { page: 1, totalPages: 1, total: auditData.issueCount };
      const sum = auditData.summary || {};

      bodyEl.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3>SEO Health Check (${auditData.issueCount} flagged of ${auditData.totalRecords} active)</h3>
              <p class="metric-sub" style="margin:2px 0 0;">
                Critical: <strong>${sum.criticalCount || 0}</strong> &bull;
                Warnings: <strong>${sum.warningCount || 0}</strong> &bull;
                Missing SEO: <strong>${auditData.missingSeoCount || 0}</strong> &bull;
                Orphans Ignored: <strong>${auditData.orphanCount || 0}</strong>
              </p>
            </div>
            <div class="toolbar-row">
              <input id="seo-audit-q" type="search" placeholder="Filter issues..." value="${escapeHtml(state.audit.q)}">
              <select id="seo-audit-type">
                <option value="">All Types</option>
                ${['Package', 'Destination', 'BlogPost', 'Page'].map((t) => `<option value="${t}" ${state.audit.entityType === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
              <select id="seo-audit-sev">
                <option value="">All Severities</option>
                <option value="critical" ${state.audit.severity === 'critical' ? 'selected' : ''}>Critical Only</option>
                <option value="warning" ${state.audit.severity === 'warning' ? 'selected' : ''}>Warnings Only</option>
              </select>
            </div>
          </div>

          <div class="table-wrap">
            ${auditData.issues.length === 0
              ? '<p class="metric-sub">All active SEO records pass title, description, canonical, and indexability checks!</p>'
              : `<table>
                  <thead><tr><th>Entity</th><th>Meta Title</th><th>Severity</th><th>Issues</th>${canWrite ? '<th>Action</th>' : ''}</tr></thead>
                  <tbody>
                    ${auditData.issues.map((iss) => `
                      <tr>
                        <td>
                          <strong>${escapeHtml(iss.entityTitle || iss.entityType)}</strong><br>
                          <small>${escapeHtml(iss.entityType)}${iss.liveUrl ? ` &bull; <code>${escapeHtml(iss.liveUrl)}</code>` : ''}</small>
                        </td>
                        <td>${escapeHtml(iss.metaTitle)}</td>
                        <td><span class="status-pill ${iss.severity === 'critical' ? 'status-inactive' : 'status-warn'}">${escapeHtml((iss.severity || 'warning').toUpperCase())}</span></td>
                        <td>${iss.problems.map((p) => `<span class="status-pill status-warn" style="margin:2px 4px 2px 0;">${escapeHtml(p)}</span>`).join('')}</td>
                        ${canWrite ? `<td><button type="button" class="btn btn-outline btn-sm audit-fix-btn" data-id="${iss.id}">Fix</button></td>` : ''}
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>

          <div class="pagination-row">
            <span class="metric-sub">Page ${pgAudit.page || 1} of ${pgAudit.totalPages || 1} (${pgAudit.total || 0} flagged)</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="seo-audit-prev" ${(pgAudit.page || 1) <= 1 ? 'disabled' : ''}>Previous</button>
              <button type="button" class="btn btn-outline btn-sm" id="seo-audit-next" ${(pgAudit.page || 1) >= (pgAudit.totalPages || 1) ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      const aq = document.getElementById('seo-audit-q');
      aq.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(async () => {
          state.audit.q = aq.value.trim();
          state.audit.page = 1;
          await loadAuditTab();
          renderTabs();
        }, 280);
      });
      document.getElementById('seo-audit-type').addEventListener('change', async (e) => {
        state.audit.entityType = e.target.value;
        state.audit.page = 1;
        await loadAuditTab();
        renderTabs();
      });
      document.getElementById('seo-audit-sev').addEventListener('change', async (e) => {
        state.audit.severity = e.target.value;
        state.audit.page = 1;
        await loadAuditTab();
        renderTabs();
      });
      document.getElementById('seo-audit-prev').addEventListener('click', async () => {
        if (state.audit.page > 1) {
          state.audit.page--;
          await loadAuditTab();
          renderTabs();
        }
      });
      document.getElementById('seo-audit-next').addEventListener('click', async () => {
        if (state.audit.page < (pgAudit.totalPages || 1)) {
          state.audit.page++;
          await loadAuditTab();
          renderTabs();
        }
      });
      bodyEl.querySelectorAll('.audit-fix-btn').forEach((b) => b.addEventListener('click', () => {
        const found = auditData.issues.find((iss) => iss.id === Number(b.getAttribute('data-id')));
        if (found) openSeoModal(found);
      }));
      return;
    }

    const redirData = state.redirects.data || { redirects: [] };
    const pgRedir = state.redirects.meta || { page: 1, totalPages: 1, total: redirData.redirects.length };

    bodyEl.innerHTML = `
      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h3>301 / 302 Redirect Rules (${pgRedir.total || 0})</h3>
          </div>
          <div class="toolbar-row">
            <input id="redir-q" type="search" placeholder="Search path or note..." value="${escapeHtml(state.redirects.q)}">
            <select id="redir-status-filter">
              <option value="">All Codes</option>
              <option value="301" ${state.redirects.statusCode === '301' ? 'selected' : ''}>301 Permanent</option>
              <option value="302" ${state.redirects.statusCode === '302' ? 'selected' : ''}>302 Temporary</option>
            </select>
            ${canPublish ? '<button id="seo-sync-redirects" type="button" class="btn btn-outline btn-sm">Sync _redirects File</button>' : ''}
          </div>
        </div>

        ${canWrite ? `
          <form id="redir-form" class="toolbar-row" style="margin-bottom: 14px; flex-wrap:wrap;">
            <input id="redir-from" type="text" placeholder="/old-slug/" required style="min-width:200px;">
            <input id="redir-to" type="text" placeholder="/trek/new-slug/" required style="min-width:200px;">
            <select id="redir-code">
              <option value="301">301</option>
              <option value="302">302</option>
            </select>
            <input id="redir-note" type="text" placeholder="Note (optional)" style="min-width:150px;">
            <button type="submit" id="redir-add-btn" class="btn btn-primary btn-sm">+ Add Redirect</button>
          </form>
          <div id="redir-err" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
        ` : ''}

        <div class="table-wrap">
          ${redirData.redirects.length === 0
            ? '<p class="metric-sub">No matching redirect rules found.</p>'
            : `<table>
                <thead><tr><th>From</th><th>To</th><th>Code</th><th>Status</th><th>Note</th>${canWrite ? '<th>Actions</th>' : ''}</tr></thead>
                <tbody>
                  ${redirData.redirects.map((rd) => `
                    <tr>
                      <td><code>${escapeHtml(rd.fromPath)}</code></td>
                      <td><code>${escapeHtml(rd.toPath)}</code></td>
                      <td>${rd.statusCode}</td>
                      <td><span class="status-pill ${rd.isActive ? 'status-active' : 'status-inactive'}">${rd.isActive ? 'Active' : 'Paused'}</span></td>
                      <td><small>${escapeHtml(rd.note || '-')}</small></td>
                      ${canWrite ? `<td>
                        <div class="btn-group-inline">
                          <button type="button" class="btn btn-outline btn-sm redir-edit-btn" data-id="${rd.id}">Edit</button>
                          <button type="button" class="btn btn-danger-outline btn-sm redir-del-btn" data-id="${rd.id}">Delete</button>
                        </div>
                      </td>` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>`}
        </div>

        <div class="pagination-row">
          <span class="metric-sub">Page ${pgRedir.page || 1} of ${pgRedir.totalPages || 1} (${pgRedir.total || 0} rules)</span>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="redir-prev" ${(pgRedir.page || 1) <= 1 ? 'disabled' : ''}>Previous</button>
            <button type="button" class="btn btn-outline btn-sm" id="redir-next" ${(pgRedir.page || 1) >= (pgRedir.totalPages || 1) ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    const rq = document.getElementById('redir-q');
    rq.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async () => {
        state.redirects.q = rq.value.trim();
        state.redirects.page = 1;
        await loadRedirectsTab();
        renderTabs();
      }, 280);
    });
    document.getElementById('redir-status-filter').addEventListener('change', async (e) => {
      state.redirects.statusCode = e.target.value;
      state.redirects.page = 1;
      await loadRedirectsTab();
      renderTabs();
    });
    document.getElementById('redir-prev').addEventListener('click', async () => {
      if (state.redirects.page > 1) {
        state.redirects.page--;
        await loadRedirectsTab();
        renderTabs();
      }
    });
    document.getElementById('redir-next').addEventListener('click', async () => {
      if (state.redirects.page < (pgRedir.totalPages || 1)) {
        state.redirects.page++;
        await loadRedirectsTab();
        renderTabs();
      }
    });

    const rf = document.getElementById('redir-form');
    if (rf) {
      rf.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('redir-err');
        const addBtn = document.getElementById('redir-add-btn');
        errEl.classList.add('hidden');
        addBtn.disabled = true;
        addBtn.textContent = 'Adding...';
        try {
          const res = await apiRequest('/admin/seo/redirects', {
            method: 'POST',
            body: {
              fromPath: document.getElementById('redir-from').value.trim(),
              toPath: document.getElementById('redir-to').value.trim(),
              statusCode: Number(document.getElementById('redir-code').value),
              note: document.getElementById('redir-note').value.trim() || null
            }
          });
          if (res.chainWarning) {
            showToast(res.chainWarning, 'error');
          } else {
            showToast('Redirect rule added.', 'success');
          }
          state.redirects.page = 1;
          await loadRedirectsTab();
          renderTabs();
        } catch (err) {
          errEl.textContent = err.message || 'Failed to add redirect.';
          errEl.classList.remove('hidden');
        } finally {
          addBtn.disabled = false;
          addBtn.textContent = '+ Add Redirect';
        }
      });
    }

    bodyEl.querySelectorAll('.redir-edit-btn').forEach((b) => b.addEventListener('click', () => {
      const found = redirData.redirects.find((rd) => rd.id === Number(b.getAttribute('data-id')));
      if (found) openRedirectModal(found);
    }));
    bodyEl.querySelectorAll('.redir-del-btn').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-id');
      const found = redirData.redirects.find((rd) => rd.id === Number(id));
      if (!confirm(`Delete redirect ${found ? found.fromPath : `#${id}`}?`)) return;
      b.disabled = true;
      try {
        await apiRequest(`/admin/seo/redirects/${id}`, { method: 'DELETE' });
        showToast('Redirect rule deleted.', 'success');
        await loadRedirectsTab();
        renderTabs();
      } catch (err) {
        showToast(err.message || 'Failed to delete redirect.', 'error');
        b.disabled = false;
      }
    }));

    const syncBtn = document.getElementById('seo-sync-redirects');
    if (syncBtn) {
      syncBtn.addEventListener('click', async () => {
        syncBtn.disabled = true;
        try {
          const res = await apiRequest('/admin/publish/redirects', { method: 'POST' });
          const msg = res.readOnlyFs
            ? `${res.count} active redirect rules are live in PostgreSQL (run "npm run cms:start" locally to write _redirects)`
            : `Synced _redirects with ${res.count} active rules.`;
          showToast(msg, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          syncBtn.disabled = false;
        }
      });
    }
  }

  container.innerHTML = '<div class="panel-card">Loading SEO &amp; Redirects...</div>';
  try {
    await Promise.all([loadMetaTab(), loadAuditTab(), loadRedirectsTab()]);
    renderTabs();
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
  }
}
