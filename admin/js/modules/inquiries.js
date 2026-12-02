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

const STATUS_OPTIONS = ['NEW', 'CONTACTED', 'QUOTED', 'NEGOTIATING', 'BOOKED', 'ARCHIVED', 'SPAM'];
const PRIORITY_OPTIONS = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const SOURCE_OPTIONS = [
  { value: 'MODAL', label: 'Package Modal' },
  { value: 'CONTACT_PAGE', label: 'Contact Form' },
  { value: 'CUSTOM_PLAN', label: 'Custom Planner' },
  { value: 'WHATSAPP_CALLBACK', label: 'WhatsApp' }
];

const KNOWN_PLAN_KEYS = new Set([
  'country',
  'dateMode',
  'targetDate',
  'region',
  'duration',
  'accommodation',
  'helicopter',
  'pace',
  'travelers'
]);

function formatSourceLabel(source) {
  const found = SOURCE_OPTIONS.find((s) => s.value === source);
  return found ? found.label : (source || 'Website');
}

function statusPillClass(status) {
  if (status === 'NEW') return 'status-warn';
  if (status === 'BOOKED') return 'inq-status-booked';
  if (status === 'ARCHIVED' || status === 'SPAM') return 'inq-status-muted';
  return 'status-active';
}

function formatDateMode(mode) {
  if (!mode) return '';
  if (mode === 'exact') return 'Exact Date';
  if (mode === 'month') return 'Month / Season';
  return String(mode);
}

function humanizeKey(key) {
  return String(key || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildFieldTile(label, valueHtml) {
  return `
    <div class="inq-crm-field">
      <span class="inq-crm-field-label">${escapeHtml(label)}</span>
      <div class="inq-crm-field-val">${valueHtml}</div>
    </div>
  `;
}

export async function renderInquiriesModule(container, { hasPerm }) {
  const state = {
    status: '',
    priority: '',
    source: '',
    q: '',
    page: 1,
    staff: [],
    transport: null
  };

  const canWrite = hasPerm('inquiries:write');
  const canAssign = hasPerm('inquiries:assign');
  const canExport = hasPerm('inquiries:export');

  await Promise.all([
    canAssign
      ? apiRequest('/admin/inquiries/staff-options')
          .then((staffRes) => {
            state.staff = staffRes.staff || [];
          })
          .catch(() => {
            state.staff = [];
          })
      : Promise.resolve(),
    apiRequest('/admin/inquiries/email-status')
      .then((mailRes) => {
        state.transport = mailRes.transport || null;
      })
      .catch(() => {
        state.transport = null;
      })
  ]);

  function buildFilterParams(includePagination = true) {
    const params = new URLSearchParams();
    if (includePagination) {
      params.set('page', String(state.page));
      params.set('limit', '20');
    }
    if (state.status) params.set('status', state.status);
    if (state.priority) params.set('priority', state.priority);
    if (state.source) params.set('source', state.source);
    if (state.q) params.set('q', state.q);
    return params;
  }

  async function loadList() {
    const params = buildFilterParams(true);
    const res = await fetch(`/api/v1/admin/inquiries?${params.toString()}`, { credentials: 'same-origin' });
    const json = await parseJsonResponse(res, 'Failed to load inquiries.');
    if (!res.ok || !json.success) {
      throw new Error((json.error && json.error.message) || 'Failed to load inquiries.');
    }
    return json;
  }

  async function openInquiryDetail(id) {
    const detailData = await apiRequest(`/admin/inquiries/${id}`);
    const inq = detailData.inquiry;
    const cp = inq.customPlanJson && typeof inq.customPlanJson === 'object' ? inq.customPlanJson : {};

    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    if (modalPanel) modalPanel.classList.add('modal-panel-xl');

    const titleEl = document.getElementById('phase2-modal-title');
    const bodyEl = document.getElementById('phase2-modal-body');

    const pkgTitle = inq.packageTitleSnapshot || (inq.package && inq.package.title) || String(inq.subject || '').replace(/^Inquiry:\s*/i, '').trim() || 'General Inquiry';
    const pkgRoute = inq.package && inq.package.slug
      ? `/${inq.package.type === 'TOUR' ? 'tour' : 'trek'}/${encodeURIComponent(inq.package.slug)}/`
      : '';
    const pkgValueHtml = pkgRoute
      ? `<a href="${pkgRoute}" target="_blank" rel="noopener">${escapeHtml(pkgTitle)} &#8599;</a>`
      : escapeHtml(pkgTitle);

    const targetDate = inq.preferredDate || cp.targetDate || 'Flexible';
    const dateModeLabel = formatDateMode(cp.dateMode);
    const dateValueHtml = `${escapeHtml(targetDate)}${dateModeLabel ? `<span class="inq-crm-mode-tag">${escapeHtml(dateModeLabel)}</span>` : ''}`;
    const travelersDisplay = inq.travelersLabel || cp.travelers || 'Not specified';
    const cleanPhone = String(inq.phone || '').trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    const waDigits = phoneDigits.length >= 7 ? phoneDigits : '9779860843980';
    const phoneValueHtml = cleanPhone && cleanPhone !== 'Not provided'
      ? `<a href="tel:${escapeHtml(cleanPhone.replace(/[^\d+]/g, ''))}">${escapeHtml(cleanPhone)}</a>`
      : '<span style="color:#64748B;">Not provided</span>';

    const tripFields = [
      buildFieldTile(inq.source === 'CUSTOM_PLAN' ? 'Custom Trip Request' : 'Trek or Tour Package', pkgValueHtml),
      buildFieldTile('Target Travel Dates', dateValueHtml),
      buildFieldTile('Travelers', escapeHtml(travelersDisplay))
    ];

    if (cp.region) tripFields.push(buildFieldTile('Preferred Region', escapeHtml(cp.region)));
    if (cp.duration) tripFields.push(buildFieldTile('Target Duration', escapeHtml(cp.duration)));
    if (cp.accommodation) tripFields.push(buildFieldTile('Accommodation Preference', escapeHtml(cp.accommodation)));
    if (cp.helicopter) tripFields.push(buildFieldTile('Helicopter Option', escapeHtml(cp.helicopter)));
    if (cp.pace) tripFields.push(buildFieldTile('Trekking Pace', escapeHtml(cp.pace)));

    Object.entries(cp).forEach(([k, v]) => {
      if (KNOWN_PLAN_KEYS.has(k) || v === null || v === undefined || v === '') return;
      const valText = typeof v === 'object' ? JSON.stringify(v) : String(v);
      tripFields.push(buildFieldTile(humanizeKey(k), escapeHtml(valText)));
    });

    const safeSourceUrl = inq.sourceUrl && /^https?:\/\//i.test(inq.sourceUrl) ? inq.sourceUrl : '';
    const waReplyText =
      `Namaste ${inq.name}, thank you for contacting Igloo Himalaya Treks (${inq.referenceCode}). ` +
      `Regarding your inquiry for ${pkgTitle} (Target dates: ${targetDate}, Travelers: ${travelersDisplay}): `;
    const mailReplySubject = `Re: ${inq.subject} (${inq.referenceCode})`;

    titleEl.textContent = `Inquiry ${inq.referenceCode} — ${inq.name}`;
    bodyEl.innerHTML = `
      <div class="inq-crm-top-strip">
        <div class="inq-crm-badges">
          <span class="inq-source-pill">${escapeHtml(formatSourceLabel(inq.source))}</span>
          <span class="status-pill ${statusPillClass(inq.status)}">${escapeHtml(inq.status)}</span>
          <span class="inq-priority-pill priority-${escapeHtml(String(inq.priority || 'NORMAL').toLowerCase())}">${escapeHtml(inq.priority || 'NORMAL')} PRIORITY</span>
          <span style="color:#64748B;">Submitted ${new Date(inq.createdAt).toLocaleString()}</span>
        </div>
        ${safeSourceUrl ? `<a href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener" style="color:#0284C7; font-weight:600; text-decoration:none;">Submitted Page &#8599;</a>` : ''}
      </div>

      <div class="inq-crm-card">
        <h4 class="inq-crm-card-title">Traveler Contact Details</h4>
        <div class="inq-crm-field-grid">
          ${buildFieldTile('Full Name', escapeHtml(inq.name))}
          ${buildFieldTile('Country', cp.country ? escapeHtml(cp.country) : '<span style="color:#64748B;">Not specified</span>')}
          ${buildFieldTile('Email Address', `<a href="mailto:${escapeHtml(inq.email)}">${escapeHtml(inq.email)}</a>`)}
          ${buildFieldTile('WhatsApp / Phone', phoneValueHtml)}
        </div>
      </div>

      <div class="inq-crm-card">
        <h4 class="inq-crm-card-title">Trip &amp; Form Details</h4>
        <div class="inq-crm-field-grid">
          ${tripFields.join('')}
        </div>
        ${inq.message ? `
          <div style="margin-top:12px;">
            <span class="inq-crm-field-label">Traveler Message</span>
            <div class="inq-crm-message-box">${escapeHtml(inq.message)}</div>
          </div>
        ` : ''}
      </div>

      ${canWrite ? `
        <div class="inq-crm-card">
          <h4 class="inq-crm-card-title">Lead Workflow &amp; Response</h4>
          <form id="inq-update-form" class="form-row-3">
            <div class="form-field">
              <label>Status</label>
              <select id="inq-detail-status">
                ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${inq.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label>Priority</label>
              <select id="inq-detail-priority">
                ${PRIORITY_OPTIONS.map((p) => `<option value="${p}" ${inq.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label>Assigned Staff</label>
              <select id="inq-detail-assignee" ${!canAssign ? 'disabled' : ''}>
                <option value="">Unassigned</option>
                ${state.staff.map((u) => `<option value="${u.id}" ${inq.assignedToId === u.id ? 'selected' : ''}>${escapeHtml(u.fullName)}</option>`).join('')}
              </select>
            </div>
            <div id="inq-detail-err" class="alert alert-error hidden" style="grid-column: 1 / -1; margin:0;"></div>
            <div style="grid-column: 1 / -1; display:flex; gap:8px; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-top:4px;">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <a href="https://wa.me/${escapeHtml(waDigits)}?text=${encodeURIComponent(waReplyText)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Reply on WhatsApp &#8599;</a>
                <a href="mailto:${escapeHtml(inq.email)}?subject=${encodeURIComponent(mailReplySubject)}" class="btn btn-outline btn-sm">Reply via Email &#8599;</a>
                <button type="button" id="inq-resend-email-btn" class="btn btn-outline btn-sm">Resend Alert Email</button>
                <button type="button" id="inq-delete-btn" class="btn btn-danger-outline btn-sm">Delete</button>
              </div>
              <button type="submit" id="inq-update-btn" class="btn btn-primary btn-sm">Update Lead</button>
            </div>
          </form>

          <form id="inq-note-form" class="stack-form" style="margin-top: 14px; border-top: 1px solid var(--border); padding-top: 14px;">
            <div class="form-field">
              <label>Add Follow-Up Note</label>
              <textarea id="inq-note-text" rows="2" placeholder="Sent quote PDF, waiting for flight confirmation..." required></textarea>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
              <label style="display:inline-flex; align-items:center; gap:8px; font-size:0.8rem; color:#475569; font-weight:600;">
                <span>Next Follow-Up:</span>
                <input id="inq-note-followup" type="datetime-local" style="padding:7px 10px; border:1px solid #CBD5E1; border-radius:8px;">
              </label>
              <button type="submit" id="inq-note-btn" class="btn btn-outline btn-sm">+ Add Note</button>
            </div>
          </form>
        </div>
      ` : ''}

      <div class="inq-crm-card" style="margin-bottom:0;">
        <h4 class="inq-crm-card-title">Follow-Up History (${inq.notes.length})</h4>
        ${inq.notes.length === 0
          ? '<p class="metric-sub" style="margin:0;">No follow-up notes yet.</p>'
          : inq.notes.map((n) => `
              <div class="note-item">
                <div class="note-head">
                  <strong>${escapeHtml(n.author ? n.author.fullName : 'Staff')}</strong>
                  <span>${new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <p style="margin:4px 0 0;">${escapeHtml(n.noteText)}</p>
                ${n.nextFollowUpAt ? `<small style="color:var(--cyan);">Next follow-up: ${new Date(n.nextFollowUpAt).toLocaleString()}</small>` : ''}
              </div>
            `).join('')}
      </div>
    `;

    modal.classList.remove('hidden');

    const closeModalClean = () => {
      modal.classList.add('hidden');
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    };
    document.getElementById('close-phase2-modal')?.addEventListener('click', () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    }, { once: true });

    const updateForm = document.getElementById('inq-update-form');
    if (updateForm) {
      updateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('inq-detail-err');
        const btn = document.getElementById('inq-update-btn');
        errEl.classList.add('hidden');
        btn.disabled = true;
        btn.textContent = 'Updating...';
        try {
          const assigneeVal = document.getElementById('inq-detail-assignee').value;
          const body = {
            status: document.getElementById('inq-detail-status').value,
            priority: document.getElementById('inq-detail-priority').value
          };
          if (canAssign) {
            body.assignedToId = assigneeVal ? Number(assigneeVal) : null;
          }
          await apiRequest(`/admin/inquiries/${id}`, { method: 'PATCH', body });
          showToast(`Updated ${inq.referenceCode} (${body.status})`, 'success');
          await openInquiryDetail(id);
          await draw();
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Update Lead';
        }
      });
    }

    const resendBtn = document.getElementById('inq-resend-email-btn');
    if (resendBtn) {
      resendBtn.addEventListener('click', async () => {
        const errEl = document.getElementById('inq-detail-err');
        if (errEl) errEl.classList.add('hidden');
        resendBtn.disabled = true;
        resendBtn.textContent = 'Sending Email...';
        try {
          if (state.transport && state.transport.web3formsConfigured && state.transport.web3formsAccessKey && !state.transport.serverEmailConfigured) {
            const fd = new FormData();
            fd.append('access_key', state.transport.web3formsAccessKey);
            fd.append('from_name', 'Igloo Himalaya Treks');
            fd.append('subject', `[${inq.referenceCode}] ${inq.subject} — ${inq.name}`);
            fd.append('name', inq.name);
            fd.append('email', inq.email);
            fd.append('replyto', inq.email);
            fd.append('Reference Code', inq.referenceCode || '');
            fd.append('Source', inq.source || 'WEBSITE');
            fd.append('Full Name', inq.name);
            fd.append('Email Address', inq.email);
            fd.append('WhatsApp / Phone', inq.phone || 'Not provided');
            fd.append('Travelers', travelersDisplay);
            fd.append('Target Travel Dates', targetDate);
            fd.append('Package', pkgTitle);
            if (cp.country) fd.append('Country', cp.country);
            if (cp.region) fd.append('Preferred Region', cp.region);
            if (cp.duration) fd.append('Trip Duration', cp.duration);
            if (cp.accommodation) fd.append('Accommodation Preference', cp.accommodation);
            if (cp.helicopter) fd.append('Helicopter Option', cp.helicopter);
            if (cp.pace) fd.append('Trekking Pace', cp.pace);
            fd.append('message', inq.message || '');
            if (inq.sourceUrl) fd.append('Source Page URL', inq.sourceUrl);

            const w3Res = await fetch('https://api.web3forms.com/submit', {
              method: 'POST',
              headers: { 'Accept': 'application/json' },
              body: fd
            });
            const w3Data = await w3Res.json().catch(() => null);
            if (w3Res.ok && w3Data && (w3Data.success === true || w3Data.success === 'true')) {
              showToast(`Email delivered via Web3Forms (${state.transport.recipientEmail || 'inbox'})`, 'success');
              return;
            }
          }

          const res = await apiRequest(`/admin/inquiries/${id}/resend-email`, { method: 'POST' });
          const info = res.emailResult || {};
          showToast(
            `Email delivered to ${info.recipientEmail || 'inbox'} (${info.provider || 'relay'})`,
            'success'
          );
        } catch (err) {
          if (errEl) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
          }
          showToast(err.message, 'error');
        } finally {
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend Alert Email';
        }
      });
    }

    const delBtn = document.getElementById('inq-delete-btn');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (!confirm(`Permanently delete inquiry ${inq.referenceCode} (${inq.name})?`)) return;
        delBtn.disabled = true;
        try {
          await apiRequest(`/admin/inquiries/${id}`, { method: 'DELETE' });
          closeModalClean();
          showToast(`Deleted inquiry ${inq.referenceCode}`, 'success');
          await draw();
        } catch (err) {
          showToast(err.message, 'error');
          delBtn.disabled = false;
        }
      });
    }

    const noteForm = document.getElementById('inq-note-form');
    if (noteForm) {
      noteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const noteText = document.getElementById('inq-note-text').value.trim();
        const followVal = document.getElementById('inq-note-followup').value;
        const btn = document.getElementById('inq-note-btn');
        btn.disabled = true;
        try {
          await apiRequest(`/admin/inquiries/${id}/notes`, {
            method: 'POST',
            body: {
              noteText,
              nextFollowUpAt: followVal ? new Date(followVal).toISOString() : null
            }
          });
          showToast('Follow-up note added', 'success');
          await openInquiryDetail(id);
          await draw();
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
        }
      });
    }
  }

  async function draw() {
    container.innerHTML = '<div class="panel-card">Loading inquiries...</div>';
    try {
      const result = await loadList();
      const { inquiries, statusSummary } = result.data;
      const meta = result.meta;
      const exportParams = buildFilterParams(false).toString();
      const exportHref = `/api/v1/admin/inquiries/export.csv${exportParams ? `?${exportParams}` : ''}`;

      container.innerHTML = `
        <div class="metrics-grid">
          <div class="metric-card"><div class="metric-label">New Leads</div><div class="metric-value">${statusSummary.NEW || 0}</div></div>
          <div class="metric-card"><div class="metric-label">Contacted</div><div class="metric-value">${statusSummary.CONTACTED || 0}</div></div>
          <div class="metric-card"><div class="metric-label">Quoted</div><div class="metric-value">${statusSummary.QUOTED || 0}</div></div>
          <div class="metric-card"><div class="metric-label">Booked</div><div class="metric-value">${statusSummary.BOOKED || 0}</div></div>
        </div>

        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3>Customer Inquiries (${meta.total})</h3>
              ${state.transport ? `
                <div style="font-size:0.78rem;color:#64748B;margin-top:4px;">
                  Email Alert Target: <strong>${escapeHtml(state.transport.recipientEmail)}</strong>
                  &bull; Mode: <strong>${state.transport.fastEmailConfigured ? escapeHtml(`${state.transport.activeProvider.toUpperCase()} (Instant)`) : 'FormSubmit Web Relay (Add WEB3FORMS_ACCESS_KEY, SMTP, or Resend in .env for instant alerts)'}</strong>
                </div>
              ` : ''}
            </div>
            <div class="toolbar-row">
              <input id="inq-search-input" type="search" placeholder="Search ref, name, email, package..." value="${escapeHtml(state.q)}">
              <select id="inq-source-filter">
                <option value="">All Forms</option>
                ${SOURCE_OPTIONS.map((s) => `<option value="${s.value}" ${state.source === s.value ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
              <select id="inq-status-filter">
                <option value="">All Statuses</option>
                ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              <select id="inq-priority-filter">
                <option value="">All Priorities</option>
                ${PRIORITY_OPTIONS.map((p) => `<option value="${p}" ${state.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
              ${canExport ? `<a href="${exportHref}" class="btn btn-outline btn-sm">Export CSV</a>` : ''}
            </div>
          </div>

          <div class="table-wrap">
            ${inquiries.length === 0
              ? '<p class="metric-sub">No matching inquiries found.</p>'
              : `<table>
                  <thead>
                    <tr>
                      <th>Ref / Date</th>
                      <th>Traveler &amp; Country</th>
                      <th>Package / Trip Details</th>
                      <th>Form Source</th>
                      <th>Assigned To</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${inquiries.map((inq) => {
                      const cp = inq.customPlanJson && typeof inq.customPlanJson === 'object' ? inq.customPlanJson : {};
                      const pkgTitle = inq.packageTitleSnapshot || (inq.package && inq.package.title) || String(inq.subject || '').replace(/^Inquiry:\s*/i, '');
                      const targetDate = inq.preferredDate || cp.targetDate || '';
                      const travelersTxt = inq.travelersLabel || cp.travelers || '';
                      const subMeta = [
                        targetDate ? `Date: ${targetDate}` : '',
                        travelersTxt,
                        cp.region && cp.duration ? `${cp.region} (${cp.duration})` : ''
                      ].filter(Boolean).join(' • ');
                      const prioLower = String(inq.priority || 'NORMAL').toLowerCase();

                      return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(inq.referenceCode)}</strong>
                          ${inq.priority && inq.priority !== 'NORMAL' ? `<br><span class="inq-priority-pill priority-${escapeHtml(prioLower)}">${escapeHtml(inq.priority)}</span>` : ''}
                          <br><small>${new Date(inq.createdAt).toLocaleDateString()}</small>
                        </td>
                        <td>
                          <strong>${escapeHtml(inq.name)}</strong>${cp.country ? ` <span class="inq-crm-mode-tag">${escapeHtml(cp.country)}</span>` : ''}
                          <br><small>${escapeHtml(inq.email)} &bull; ${escapeHtml(inq.phone)}</small>
                        </td>
                        <td>
                          <strong>${escapeHtml(pkgTitle)}</strong>
                          ${subMeta ? `<br><small>${escapeHtml(subMeta)}</small>` : ''}
                        </td>
                        <td><span class="inq-source-pill">${escapeHtml(formatSourceLabel(inq.source))}</span></td>
                        <td>${escapeHtml(inq.assignedTo ? inq.assignedTo.fullName : 'Unassigned')}</td>
                        <td><span class="status-pill ${statusPillClass(inq.status)}">${escapeHtml(inq.status)}</span></td>
                        <td><button type="button" class="btn btn-outline btn-sm view-inq-btn" data-id="${inq.id}">Manage (${inq._count.notes})</button></td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>`}
          </div>

          <div class="pagination-row">
            <span class="metric-sub">Page ${meta.page} of ${meta.totalPages}</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="inq-prev-btn" ${meta.page <= 1 ? 'disabled' : ''}>Previous</button>
              <button type="button" class="btn btn-outline btn-sm" id="inq-next-btn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('inq-source-filter').addEventListener('change', (e) => {
        state.source = e.target.value;
        state.page = 1;
        draw();
      });
      document.getElementById('inq-status-filter').addEventListener('change', (e) => {
        state.status = e.target.value;
        state.page = 1;
        draw();
      });
      document.getElementById('inq-priority-filter').addEventListener('change', (e) => {
        state.priority = e.target.value;
        state.page = 1;
        draw();
      });
      const searchEl = document.getElementById('inq-search-input');
      let searchTimer = null;
      searchEl.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.q = searchEl.value.trim();
          state.page = 1;
          draw();
        }, 320);
      });
      searchEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          clearTimeout(searchTimer);
          state.q = searchEl.value.trim();
          state.page = 1;
          draw();
        }
      });

      document.getElementById('inq-prev-btn').addEventListener('click', () => {
        if (state.page > 1) { state.page--; draw(); }
      });
      document.getElementById('inq-next-btn').addEventListener('click', () => {
        if (state.page < meta.totalPages) { state.page++; draw(); }
      });

      container.querySelectorAll('.view-inq-btn').forEach((btn) => {
        btn.addEventListener('click', () => openInquiryDetail(Number(btn.getAttribute('data-id'))));
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  await draw();
}
