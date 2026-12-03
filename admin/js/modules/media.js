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

function resolveMediaUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.startsWith('/') || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:')) {
    return s;
  }
  return `/${s}`;
}

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readImageDimensions(file) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    return Promise.resolve({ width: null, height: null });
  }
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || null, height: img.naturalHeight || null };
      URL.revokeObjectURL(objUrl);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve({ width: null, height: null });
    };
    img.src = objUrl;
  });
}

async function copyText(text, label = 'URL copied to clipboard') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(label, 'success');
  } catch (_err) {
    showToast('Clipboard copy failed — copy manually from the input field.', 'error');
  }
}

export async function renderMediaModule(container, { hasPerm }) {
  const state = {
    folder: '',
    folderSearch: '',
    resourceType: '',
    unusedOnly: false,
    q: '',
    sort: 'newest',
    viewMode: 'grid',
    page: 1,
    limit: 24,
    cloudinaryConfigured: false,
    folders: [],
    summary: { totalAssets: 0, imageCount: 0, videoCount: 0, totalBytes: 0, unusedCount: 0, referencedCount: 0 },
    assets: [],
    selectedIds: new Set(),
    confirmBulkDelete: false,
    bulkMoveOpen: false
  };

  const canWrite = hasPerm('media:write');
  const canDelete = hasPerm('media:delete');
  let searchDebounceTimer = null;

  function attachBrokenImageFallback(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('img.media-asset-img').forEach((img) => {
      img.addEventListener('error', () => {
        const wrap = img.parentElement;
        if (!wrap || wrap.querySelector('.media-missing-fallback')) return;
        img.style.display = 'none';
        const fb = document.createElement('div');
        fb.className = 'media-missing-fallback';
        fb.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="3" x2="21" y2="21"/></svg><span>Preview Unavailable</span>';
        wrap.appendChild(fb);
      }, { once: true });
    });
  }

  async function refreshStatus() {
    const status = await apiRequest('/admin/media/status');
    state.cloudinaryConfigured = Boolean(status.cloudinaryConfigured);
    state.folders = Array.isArray(status.folders) ? status.folders : [];
    state.summary = status.summary || state.summary;
  }

  async function loadMedia() {
    const params = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit),
      sort: state.sort
    });
    if (state.folder) params.set('folder', state.folder);
    if (state.resourceType) params.set('resourceType', state.resourceType);
    if (state.unusedOnly) params.set('unusedOnly', 'true');
    if (state.q) params.set('q', state.q);

    const res = await fetch(`/api/v1/admin/media?${params.toString()}`, { credentials: 'same-origin' });
    const json = await parseJsonResponse(res, 'Failed to load media library.');
    if (!res.ok || !json.success) {
      throw new Error((json.error && json.error.message) || 'Failed to load media library.');
    }
    return json;
  }

  function renderFolderDatalistOptions() {
    const suggested = new Set([
      'images/uploads',
      'packages',
      'images/maps',
      'video/uploads',
      ...(state.cloudinaryConfigured ? ['igloo-cms/treks', 'igloo-cms/blogs', 'igloo-cms/destinations'] : []),
      ...state.folders.map((f) => f.folder)
    ]);
    return Array.from(suggested)
      .filter(Boolean)
      .sort()
      .map((f) => `<option value="${escapeHtml(f)}">`)
      .join('');
  }

  function openPreviewModal(asset) {
    const modal = document.getElementById('phase2-modal');
    const titleEl = document.getElementById('phase2-modal-title');
    const bodyEl = document.getElementById('phase2-modal-body');

    const idx = state.assets.findIndex((a) => a.id === asset.id);
    const hasPrev = idx > 0;
    const hasNext = idx >= 0 && idx < state.assets.length - 1;
    const srcUrl = resolveMediaUrl(asset.secureUrl);

    titleEl.textContent = asset.title || asset.cloudinaryPublicId;
    bodyEl.innerHTML = `
      <div class="media-preview-box">
        ${asset.resourceType === 'VIDEO'
          ? `<video src="${escapeHtml(srcUrl)}" controls autoplay muted playsinline></video>`
          : `<img class="media-asset-img" src="${escapeHtml(srcUrl)}" alt="${escapeHtml(asset.altText || asset.title || '')}">`}
      </div>
      <div class="detail-meta-grid">
        <div><strong>Folder:</strong> ${escapeHtml(asset.folder || 'general')}</div>
        <div><strong>Format:</strong> ${escapeHtml((asset.format || asset.resourceType || '').toUpperCase())}</div>
        <div><strong>Dimensions:</strong> ${asset.width && asset.height ? `${asset.width} × ${asset.height} px` : '—'}</div>
        <div><strong>File Size:</strong> ${formatBytes(asset.bytes)}</div>
        <div><strong>Public ID:</strong> <code>${escapeHtml(asset.cloudinaryPublicId)}</code></div>
        <div><strong>Usage:</strong> ${asset.usageCount > 0 ? `<span class="status-pill status-active">Used in ${asset.usageCount} place(s)</span>` : '<span class="status-pill">Unused</span>'}</div>
      </div>
      <div class="panel-inset" style="margin-bottom:12px;">
        <div><strong>Alt Text:</strong> ${escapeHtml(asset.altText || 'Not set')}</div>
        <div style="margin-top:4px; word-break:break-all;"><strong>URL:</strong> <code>${escapeHtml(asset.secureUrl)}</code></div>
      </div>
      <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
        <div style="display:flex; gap:8px;">
          <button type="button" id="preview-prev-btn" class="btn btn-outline btn-sm" ${hasPrev ? '' : 'disabled'}>← Previous</button>
          <button type="button" id="preview-next-btn" class="btn btn-outline btn-sm" ${hasNext ? '' : 'disabled'}>Next →</button>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" id="preview-copy-url" class="btn btn-outline btn-sm">Copy URL</button>
          ${canWrite ? '<button type="button" id="preview-open-edit" class="btn btn-primary btn-sm">Edit Details</button>' : ''}
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    attachBrokenImageFallback(bodyEl);

    document.getElementById('preview-copy-url').addEventListener('click', () => {
      copyText(asset.secureUrl, 'Copied asset URL!');
    });
    const prevBtn = document.getElementById('preview-prev-btn');
    if (prevBtn && hasPrev) {
      prevBtn.addEventListener('click', () => openPreviewModal(state.assets[idx - 1]));
    }
    const nextBtn = document.getElementById('preview-next-btn');
    if (nextBtn && hasNext) {
      nextBtn.addEventListener('click', () => openPreviewModal(state.assets[idx + 1]));
    }
    const editBtn = document.getElementById('preview-open-edit');
    if (editBtn) {
      editBtn.addEventListener('click', () => openEditModal(asset));
    }
  }

  function openUploadModal() {
    const modal = document.getElementById('phase2-modal');
    const titleEl = document.getElementById('phase2-modal-title');
    const bodyEl = document.getElementById('phase2-modal-body');

    let uploadMode = 'files'; // 'files' | 'url'
    let queuedFiles = [];

    titleEl.textContent = state.cloudinaryConfigured
      ? 'Upload Media to Cloudinary'
      : 'Upload & Register Media Assets';

    const defaultFolder = state.folder || (state.cloudinaryConfigured ? 'igloo-cms/treks' : 'images/uploads');

    bodyEl.innerHTML = `
      <div class="tabs-bar" style="margin-bottom:14px;">
        <button type="button" class="tab-btn active" data-up-tab="files">Upload From Computer</button>
        <button type="button" class="tab-btn" data-up-tab="url">Register External URL / Path</button>
      </div>

      ${!state.cloudinaryConfigured ? `
        <div class="panel-inset" style="margin-bottom:14px; border-left: 3px solid var(--cyan);">
          <strong>Local Server Storage Active:</strong> Uploaded files save directly into <code>/images</code> or <code>/video</code> on this server and register automatically in PostgreSQL.
        </div>
      ` : ''}

      <form id="media-upload-form" class="stack-form">
        <div class="form-row-2">
          <div class="form-field">
            <label for="media-up-folder">Destination Folder *</label>
            <input id="media-up-folder" list="media-folder-datalist" type="text" value="${escapeHtml(defaultFolder)}" required>
            <datalist id="media-folder-datalist">${renderFolderDatalistOptions()}</datalist>
          </div>
          <div class="form-field">
            <label for="media-up-tags">Tags (comma-separated, optional)</label>
            <input id="media-up-tags" type="text" placeholder="e.g. everest, hero, banner">
          </div>
        </div>

        <div id="up-pane-files" class="stack-form">
          <div id="media-dropzone" class="media-dropzone" tabindex="0" role="button">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:6px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <div style="font-weight:700; color:var(--navy); font-size:0.94rem;">Drag &amp; drop images or videos here</div>
            <div style="font-size:0.8rem; color:var(--muted); margin-top:3px;">or click to browse multiple files (WebP, JPG, PNG, SVG, MP4, WebM — up to 10 MB each)</div>
            <input id="media-up-file" type="file" accept="image/*,video/*" multiple style="display:none;">
          </div>
          <div id="media-upload-queue" class="media-upload-queue hidden"></div>
        </div>

        <div id="up-pane-url" class="stack-form hidden">
          <div class="form-row-2">
            <div class="form-field">
              <label for="media-manual-type">Resource Type</label>
              <select id="media-manual-type">
                <option value="IMAGE">Image (WebP/JPG/PNG/SVG)</option>
                <option value="VIDEO">Video (MP4/WebM)</option>
              </select>
            </div>
            <div class="form-field">
              <label for="media-manual-pid">Asset Public ID *</label>
              <input id="media-manual-pid" type="text" placeholder="e.g. treks/ruby-valley-ridge">
            </div>
          </div>
          <div class="form-field">
            <label for="media-manual-url">Secure URL or Local Path *</label>
            <input id="media-manual-url" type="text" placeholder="https://res.cloudinary.com/... or /images/...">
          </div>
        </div>

        <div class="form-field">
          <label for="media-up-alt">Default Alt Text / Description</label>
          <input id="media-up-alt" type="text" placeholder="Descriptive alt text for SEO & accessibility">
        </div>

        <div id="media-up-progress" class="metric-sub hidden"></div>
        <div id="media-up-error" class="alert alert-error hidden"></div>

        <div class="modal-actions">
          <button type="button" id="media-up-cancel" class="btn btn-outline">Cancel</button>
          <button type="submit" id="media-up-submit" class="btn btn-primary">Upload Files</button>
        </div>
      </form>
    `;

    modal.classList.remove('hidden');

    const dropzone = document.getElementById('media-dropzone');
    const fileInput = document.getElementById('media-up-file');
    const queueEl = document.getElementById('media-upload-queue');
    const submitBtn = document.getElementById('media-up-submit');
    const progressEl = document.getElementById('media-up-progress');
    const errEl = document.getElementById('media-up-error');

    document.getElementById('media-up-cancel').addEventListener('click', () => {
      modal.classList.add('hidden');
    });

    bodyEl.querySelectorAll('[data-up-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uploadMode = btn.getAttribute('data-up-tab');
        bodyEl.querySelectorAll('[data-up-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('up-pane-files').classList.toggle('hidden', uploadMode !== 'files');
        document.getElementById('up-pane-url').classList.toggle('hidden', uploadMode !== 'url');
        submitBtn.textContent = uploadMode === 'files'
          ? (queuedFiles.length > 0 ? `Upload ${queuedFiles.length} File(s)` : 'Upload Files')
          : 'Register Asset';
      });
    });

    function renderQueue() {
      if (queuedFiles.length === 0) {
        queueEl.classList.add('hidden');
        queueEl.innerHTML = '';
        submitBtn.textContent = uploadMode === 'files' ? 'Upload Files' : 'Register Asset';
        return;
      }
      queueEl.classList.remove('hidden');
      submitBtn.textContent = `Upload ${queuedFiles.length} File(s)`;
      queueEl.innerHTML = queuedFiles.map((file, i) => {
        const isVid = String(file.type || '').startsWith('video/');
        const previewSrc = isVid ? '' : URL.createObjectURL(file);
        return `
          <div class="media-queue-item">
            ${isVid
              ? '<div class="media-queue-thumb" style="display:flex;align-items:center;justify-content:center;font-size:0.68rem;font-weight:700;color:var(--navy);">VID</div>'
              : `<img src="${previewSrc}" alt="" class="media-queue-thumb">`}
            <div style="flex:1; min-width:0;">
              <div style="font-size:0.84rem; font-weight:600; color:var(--navy); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(file.name)}</div>
              <div style="font-size:0.74rem; color:var(--muted);">${formatBytes(file.size)} &bull; ${isVid ? 'Video' : 'Image'}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm remove-queue-file" data-q-idx="${i}">Remove</button>
          </div>
        `;
      }).join('');

      queueEl.querySelectorAll('.remove-queue-file').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-q-idx'));
          queuedFiles.splice(i, 1);
          renderQueue();
        });
      });
    }

    function addFiles(fileList) {
      const incoming = Array.from(fileList || []);
      for (const f of incoming) {
        if (!queuedFiles.some((q) => q.name === f.name && q.size === f.size)) {
          queuedFiles.push(f);
        }
      }
      renderQueue();
    }

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    fileInput.addEventListener('change', () => addFiles(fileInput.files));
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      addFiles(e.dataTransfer.files);
    });

    document.getElementById('media-upload-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      progressEl.classList.add('hidden');
      submitBtn.disabled = true;

      try {
        const folder = document.getElementById('media-up-folder').value.trim() || 'images/uploads';
        const altText = document.getElementById('media-up-alt').value.trim();
        const tagsRaw = document.getElementById('media-up-tags').value.trim();
        const tagsJson = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : undefined;

        if (uploadMode === 'files') {
          if (queuedFiles.length === 0) {
            throw new Error('Please choose or drop at least one image or video file.');
          }

          let uploadedCount = 0;
          for (let i = 0; i < queuedFiles.length; i++) {
            const file = queuedFiles[i];
            const isVideo = String(file.type || '').startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
            const rType = isVideo ? 'video' : 'image';
            progressEl.classList.remove('hidden');
            progressEl.textContent = `Uploading ${i + 1} of ${queuedFiles.length}: ${file.name}...`;

            if (state.cloudinaryConfigured) {
              const signed = await apiRequest('/admin/media/signature', {
                method: 'POST',
                body: { folder, resourceType: rType }
              });

              const formData = new FormData();
              formData.append('file', file);
              formData.append('api_key', signed.apiKey);
              formData.append('timestamp', String(signed.timestamp));
              formData.append('signature', signed.signature);
              formData.append('folder', signed.folder);

              const cloudRes = await fetch(signed.uploadUrl, { method: 'POST', body: formData });
              const cloudData = await parseJsonResponse(cloudRes, 'Cloudinary upload failed.');
              if (!cloudRes.ok) {
                throw new Error((cloudData.error && cloudData.error.message) || 'Cloudinary upload failed.');
              }

              await apiRequest('/admin/media', {
                method: 'POST',
                body: {
                  cloudinaryPublicId: cloudData.public_id,
                  resourceType: isVideo ? 'VIDEO' : 'IMAGE',
                  secureUrl: cloudData.secure_url,
                  format: cloudData.format || null,
                  width: cloudData.width || null,
                  height: cloudData.height || null,
                  bytes: cloudData.bytes || null,
                  folder: signed.folder,
                  title: file.name,
                  altText: altText || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
                  tagsJson
                }
              });
            } else {
              const [dataBase64, dims] = await Promise.all([
                readFileAsBase64(file),
                readImageDimensions(file)
              ]);
              await apiRequest('/admin/media/upload-local', {
                method: 'POST',
                body: {
                  filename: file.name,
                  dataBase64,
                  folder,
                  title: file.name,
                  altText: altText || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
                  width: dims.width,
                  height: dims.height,
                  tagsJson
                }
              });
            }
            uploadedCount += 1;
          }

          modal.classList.add('hidden');
          showToast(`Uploaded ${uploadedCount} media asset(s) cleanly!`, 'success');
        } else {
          const resourceType = document.getElementById('media-manual-type').value;
          const publicId = document.getElementById('media-manual-pid').value.trim();
          const secureUrl = document.getElementById('media-manual-url').value.trim();
          if (!publicId || !secureUrl) {
            throw new Error('Asset Public ID and Secure URL are both required.');
          }
          await apiRequest('/admin/media', {
            method: 'POST',
            body: {
              cloudinaryPublicId: publicId,
              resourceType,
              secureUrl,
              folder,
              title: publicId.split('/').pop(),
              altText: altText || null,
              tagsJson
            }
          });
          modal.classList.add('hidden');
          showToast('Media asset registered!', 'success');
        }

        state.page = 1;
        await draw();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        submitBtn.disabled = false;
        progressEl.classList.add('hidden');
      }
    });
  }

  async function openEditModal(asset) {
    const modal = document.getElementById('phase2-modal');
    const titleEl = document.getElementById('phase2-modal-title');
    const bodyEl = document.getElementById('phase2-modal-body');

    titleEl.textContent = `Edit Media — ${asset.title || asset.cloudinaryPublicId}`;
    const srcUrl = resolveMediaUrl(asset.secureUrl);
    const existingTags = Array.isArray(asset.tagsJson) ? asset.tagsJson.join(', ') : '';

    bodyEl.innerHTML = `
      <div class="media-preview-box" style="max-height:240px;">
        ${asset.resourceType === 'VIDEO'
          ? `<video src="${escapeHtml(srcUrl)}" controls muted playsinline style="max-height:240px;"></video>`
          : `<img class="media-asset-img" src="${escapeHtml(srcUrl)}" alt="${escapeHtml(asset.altText || asset.title || '')}" style="max-height:240px;">`}
      </div>

      <div class="detail-meta-grid">
        <div><strong>Format:</strong> ${escapeHtml((asset.format || asset.resourceType || '').toUpperCase())}</div>
        <div><strong>Dimensions:</strong> ${asset.width && asset.height ? `${asset.width} × ${asset.height} px` : '—'}</div>
        <div><strong>Size:</strong> ${formatBytes(asset.bytes)}</div>
        <div><strong>Added:</strong> ${formatDate(asset.createdAt)}</div>
      </div>

      <div id="media-used-in-panel" class="panel-inset" style="margin-bottom:14px;">
        <strong>Referenced Content:</strong> Loading usage details...
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
        <button type="button" id="ed-copy-url" class="btn btn-outline btn-sm">Copy URL</button>
        <button type="button" id="ed-copy-id" class="btn btn-outline btn-sm">Copy Public ID</button>
        <button type="button" id="ed-copy-html" class="btn btn-outline btn-sm">Copy &lt;img&gt; Tag</button>
      </div>

      <form id="media-edit-form" class="stack-form">
        <div class="form-row-2">
          <div class="form-field">
            <label for="media-ed-title">Title</label>
            <input id="media-ed-title" type="text" value="${escapeHtml(asset.title || '')}">
          </div>
          <div class="form-field">
            <label for="media-ed-folder">Folder</label>
            <input id="media-ed-folder" list="media-ed-folder-list" type="text" value="${escapeHtml(asset.folder || '')}" required>
            <datalist id="media-ed-folder-list">${renderFolderDatalistOptions()}</datalist>
          </div>
        </div>
        <div class="form-field">
          <label for="media-ed-alt">Alt Text (SEO &amp; Accessibility)</label>
          <input id="media-ed-alt" type="text" value="${escapeHtml(asset.altText || '')}">
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="media-ed-caption">Caption</label>
            <input id="media-ed-caption" type="text" value="${escapeHtml(asset.caption || '')}" placeholder="Optional display caption">
          </div>
          <div class="form-field">
            <label for="media-ed-tags">Tags (comma-separated)</label>
            <input id="media-ed-tags" type="text" value="${escapeHtml(existingTags)}" placeholder="e.g. hero, everest, camp">
          </div>
        </div>
        <div class="form-field">
          <label for="media-ed-url">Secure URL / Path *</label>
          <input id="media-ed-url" type="text" value="${escapeHtml(asset.secureUrl)}" required>
        </div>

        <div id="media-ed-error" class="alert alert-error hidden"></div>

        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <div id="media-delete-controls" style="display:flex; gap:8px; align-items:center;">
            ${canDelete ? '<button type="button" id="media-delete-btn" class="btn btn-danger-outline btn-sm">Delete Asset</button>' : ''}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" id="media-ed-cancel" class="btn btn-outline btn-sm">Cancel</button>
            <button type="submit" id="media-ed-save" class="btn btn-primary btn-sm">Save Changes</button>
          </div>
        </div>
      </form>
    `;

    modal.classList.remove('hidden');
    attachBrokenImageFallback(bodyEl);

    document.getElementById('media-ed-cancel').addEventListener('click', () => {
      modal.classList.add('hidden');
    });
    document.getElementById('ed-copy-url').addEventListener('click', () => copyText(asset.secureUrl, 'Copied URL!'));
    document.getElementById('ed-copy-id').addEventListener('click', () => copyText(asset.cloudinaryPublicId, 'Copied Public ID!'));
    document.getElementById('ed-copy-html').addEventListener('click', () => {
      const alt = escapeHtml(asset.altText || asset.title || '');
      copyText(`<img src="${asset.secureUrl}" alt="${alt}" loading="lazy">`, 'Copied HTML <img> tag!');
    });

    // Fetch exact usage links from backend
    apiRequest(`/admin/media/${asset.id}`)
      .then((detailData) => {
        const panel = document.getElementById('media-used-in-panel');
        if (!panel) return;
        const d = detailData.asset || {};
        const refs = [];
        (d.packageGalleries || []).forEach((pg) => pg.package && refs.push(`Package Gallery: ${pg.package.title}`));
        (d.packageRouteMaps || []).forEach((p) => refs.push(`Route Map: ${p.title}`));
        (d.destinationHeroes || []).forEach((dest) => refs.push(`Destination: ${dest.name}`));
        (d.blogHeroes || []).forEach((b) => refs.push(`Blog Hero: ${b.title}`));
        (d.teamAvatars || []).forEach((t) => refs.push(`Team Member: ${t.name || t.fullName}`));

        if (d.usageCount > 0) {
          const extra = d.usageCount > refs.length ? ` (+${d.usageCount - refs.length} more)` : '';
          panel.innerHTML = `<strong>Referenced Content (${d.usageCount}):</strong> ${escapeHtml(refs.join(' • ') || `${d.usageCount} active content link(s)`)}${escapeHtml(extra)}`;
        } else {
          panel.innerHTML = '<strong>Referenced Content:</strong> <span style="color:var(--muted);">Not referenced by any package, destination, blog, or team record.</span>';
        }
      })
      .catch(() => {
        const panel = document.getElementById('media-used-in-panel');
        if (panel) panel.innerHTML = `<strong>Referenced Content:</strong> ${asset.usageCount || 0} link(s)`;
      });

    document.getElementById('media-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('media-ed-error');
      const saveBtn = document.getElementById('media-ed-save');
      errEl.classList.add('hidden');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const tagsRaw = document.getElementById('media-ed-tags').value.trim();
        const tagsJson = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];
        await apiRequest(`/admin/media/${asset.id}`, {
          method: 'PATCH',
          body: {
            title: document.getElementById('media-ed-title').value.trim() || null,
            altText: document.getElementById('media-ed-alt').value.trim() || null,
            caption: document.getElementById('media-ed-caption').value.trim() || null,
            tagsJson,
            folder: document.getElementById('media-ed-folder').value.trim(),
            secureUrl: document.getElementById('media-ed-url').value.trim()
          }
        });
        modal.classList.add('hidden');
        showToast('Media metadata updated!', 'success');
        await draw();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Changes';
      }
    });

    const delWrap = document.getElementById('media-delete-controls');
    if (delWrap && canDelete) {
      const bindInitialDelete = () => {
        delWrap.innerHTML = '<button type="button" id="media-delete-btn" class="btn btn-danger-outline btn-sm">Delete Asset</button>';
        document.getElementById('media-delete-btn').addEventListener('click', () => {
          delWrap.innerHTML = `
            <span style="font-size:0.8rem; color:var(--danger); font-weight:600;">Delete permanently?</span>
            <button type="button" id="media-confirm-del" class="btn btn-danger-outline btn-sm">Yes, Delete</button>
            <button type="button" id="media-cancel-del" class="btn btn-outline btn-sm">Cancel</button>
          `;
          document.getElementById('media-cancel-del').addEventListener('click', bindInitialDelete);
          document.getElementById('media-confirm-del').addEventListener('click', async () => {
            const errEl = document.getElementById('media-ed-error');
            errEl.classList.add('hidden');
            try {
              await apiRequest(`/admin/media/${asset.id}`, { method: 'DELETE' });
              modal.classList.add('hidden');
              state.selectedIds.delete(asset.id);
              showToast('Media asset deleted.', 'success');
              await draw();
            } catch (err) {
              errEl.textContent = err.message;
              errEl.classList.remove('hidden');
              bindInitialDelete();
            }
          });
        });
      };
      bindInitialDelete();
    }
  }

  async function draw() {
    container.innerHTML = '<div class="panel-card">Loading media library...</div>';
    try {
      const [_, result] = await Promise.all([refreshStatus(), loadMedia()]);
      const { assets } = result.data;
      const meta = result.meta;
      state.assets = assets;
      const sum = state.summary;

      const visibleFolders = state.folders.filter((f) =>
        !state.folderSearch || f.folder.toLowerCase().includes(state.folderSearch.toLowerCase())
      );

      const startIdx = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
      const endIdx = Math.min(meta.page * meta.limit, meta.total);

      container.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3>Media Library (${meta.total.toLocaleString()} ${meta.total === 1 ? 'asset' : 'assets'}${state.folder ? ` in "${escapeHtml(state.folder)}"` : ''})</h3>
              <span class="metric-sub">${state.cloudinaryConfigured ? 'Cloudinary Cloud CDN Active (Direct Signed Uploads Enabled)' : 'Local Server Storage Active (/images & /video uploads + Asset Catalog)'}</span>
            </div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <div class="media-view-toggle" role="group" aria-label="View mode">
                <button type="button" id="media-view-grid" class="media-view-btn ${state.viewMode === 'grid' ? 'active' : ''}" title="Grid view" aria-label="Grid view">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                </button>
                <button type="button" id="media-view-list" class="media-view-btn ${state.viewMode === 'list' ? 'active' : ''}" title="List view" aria-label="List view">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                </button>
              </div>
              ${canWrite ? '<button id="media-open-upload" type="button" class="btn btn-primary btn-sm">+ Upload Media</button>' : ''}
            </div>
          </div>

          <div class="media-stats-grid">
            <div class="media-stat-card">
              <div class="media-stat-icon" style="background:#EFF6FF; color:#1D4ED8;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </div>
              <div>
                <div class="media-stat-value">${Number(sum.totalAssets || 0).toLocaleString()}</div>
                <div class="media-stat-label">Total Assets (${state.folders.length} folders)</div>
              </div>
            </div>
            <div class="media-stat-card">
              <div class="media-stat-icon" style="background:#ECFDF5; color:#047857;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
              </div>
              <div>
                <div class="media-stat-value">${Number(sum.imageCount || 0).toLocaleString()}</div>
                <div class="media-stat-label">Images Indexed</div>
              </div>
            </div>
            <div class="media-stat-card">
              <div class="media-stat-icon" style="background:#FFF7ED; color:#C2410C;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
              </div>
              <div>
                <div class="media-stat-value">${Number(sum.videoCount || 0).toLocaleString()}</div>
                <div class="media-stat-label">Videos Indexed</div>
              </div>
            </div>
            <div class="media-stat-card">
              <div class="media-stat-icon" style="background:#F5F3FF; color:#6D28D9;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
              </div>
              <div>
                <div class="media-stat-value">${formatBytes(sum.totalBytes)}</div>
                <div class="media-stat-label">${Number(sum.referencedCount || 0).toLocaleString()} Linked &bull; ${Number(sum.unusedCount || 0).toLocaleString()} Unused</div>
              </div>
            </div>
          </div>

          <div class="media-workspace">
            <aside class="media-folder-sidebar">
              <div class="media-folder-title">
                <span>Folders</span>
                <span>${state.folders.length}</span>
              </div>
              <input id="media-folder-search" class="media-folder-filter-input" type="search" placeholder="Filter folders..." value="${escapeHtml(state.folderSearch)}">
              <div class="media-folder-list">
                <button type="button" class="media-folder-btn ${state.folder === '' ? 'active' : ''}" data-folder="">
                  <span class="media-folder-name">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    All Folders
                  </span>
                  <span class="media-folder-count">${Number(sum.totalAssets || 0).toLocaleString()}</span>
                </button>
                ${visibleFolders.map((f) => `
                  <button type="button" class="media-folder-btn ${state.folder === f.folder ? 'active' : ''}" data-folder="${escapeHtml(f.folder)}" title="${escapeHtml(f.folder)}">
                    <span class="media-folder-name">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                      ${escapeHtml(f.folder)}
                    </span>
                    <span class="media-folder-count">${f.count}</span>
                  </button>
                `).join('')}
              </div>
            </aside>

            <div>
              <div class="media-controls-bar">
                <div class="media-filter-pills" role="group" aria-label="Filter media type">
                  <button type="button" class="media-pill-btn ${!state.resourceType && !state.unusedOnly ? 'active' : ''}" data-type-pill="all">All</button>
                  <button type="button" class="media-pill-btn ${state.resourceType === 'IMAGE' && !state.unusedOnly ? 'active' : ''}" data-type-pill="IMAGE">Images</button>
                  <button type="button" class="media-pill-btn ${state.resourceType === 'VIDEO' && !state.unusedOnly ? 'active' : ''}" data-type-pill="VIDEO">Videos</button>
                  <button type="button" class="media-pill-btn ${state.unusedOnly ? 'active' : ''}" data-type-pill="unused">Unused Only</button>
                </div>

                <div class="toolbar-row">
                  <input id="media-search-input" type="search" placeholder="Search title, alt, folder, ID..." value="${escapeHtml(state.q)}" style="min-width:210px;">
                  <button id="media-search-btn" type="button" class="btn btn-outline btn-sm">Search</button>
                  <select id="media-sort-select" aria-label="Sort media">
                    <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>Newest First</option>
                    <option value="oldest" ${state.sort === 'oldest' ? 'selected' : ''}>Oldest First</option>
                    <option value="largest" ${state.sort === 'largest' ? 'selected' : ''}>Largest File</option>
                    <option value="name_asc" ${state.sort === 'name_asc' ? 'selected' : ''}>Name A–Z</option>
                    <option value="name_desc" ${state.sort === 'name_desc' ? 'selected' : ''}>Name Z–A</option>
                  </select>
                  ${(state.folder || state.resourceType || state.unusedOnly || state.q)
                    ? '<button id="media-clear-filters" type="button" class="btn btn-outline btn-sm">Reset</button>'
                    : ''}
                </div>
              </div>

              ${state.selectedIds.size > 0 ? `
                <div class="media-bulk-bar">
                  <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <strong style="font-size:0.86rem; color:var(--navy);">${state.selectedIds.size} selected</strong>
                    <button type="button" id="media-select-page-btn" class="btn btn-outline btn-sm">Select Page (${assets.length})</button>
                    <button type="button" id="media-clear-sel-btn" class="btn btn-outline btn-sm">Clear</button>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    ${canWrite ? (
                      state.bulkMoveOpen
                        ? `<input id="media-bulk-move-folder" list="media-bulk-folder-list" type="text" placeholder="Target folder..." style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">
                           <datalist id="media-bulk-folder-list">${renderFolderDatalistOptions()}</datalist>
                           <button type="button" id="media-bulk-move-apply" class="btn btn-primary btn-sm">Apply Move</button>
                           <button type="button" id="media-bulk-move-cancel" class="btn btn-outline btn-sm">Cancel</button>`
                        : '<button type="button" id="media-bulk-move-btn" class="btn btn-outline btn-sm">Move Folder</button>'
                    ) : ''}
                    ${canDelete ? (
                      state.confirmBulkDelete
                        ? `<span style="font-size:0.8rem; color:var(--danger); font-weight:700;">Delete unreferenced?</span>
                           <button type="button" id="media-bulk-del-confirm" class="btn btn-danger-outline btn-sm">Confirm Delete</button>
                           <button type="button" id="media-bulk-del-cancel" class="btn btn-outline btn-sm">Cancel</button>`
                        : '<button type="button" id="media-bulk-del-btn" class="btn btn-danger-outline btn-sm">Delete Selected</button>'
                    ) : ''}
                  </div>
                </div>
              ` : ''}

              ${assets.length === 0
                ? `<div class="panel-inset" style="text-align:center; padding:32px 16px;">
                    <p style="margin:0 0 8px 0; font-weight:600; color:var(--navy);">No matching media assets found.</p>
                    <span class="metric-sub">Try clearing search/folder filters or upload a new image or video.</span>
                   </div>`
                : (state.viewMode === 'list'
                    ? `<div class="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th style="width:32px;"><input type="checkbox" id="media-list-select-all" ${assets.length > 0 && assets.every((a) => state.selectedIds.has(a.id)) ? 'checked' : ''}></th>
                              <th>Asset</th>
                              <th>Folder</th>
                              <th>Specs</th>
                              <th>Usage</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${assets.map((asset) => {
                              const srcUrl = resolveMediaUrl(asset.secureUrl);
                              const isSel = state.selectedIds.has(asset.id);
                              return `
                                <tr>
                                  <td><input type="checkbox" class="media-row-check" data-id="${asset.id}" ${isSel ? 'checked' : ''}></td>
                                  <td>
                                    <div style="display:flex; align-items:center; gap:10px;">
                                      <button type="button" class="preview-media-trigger" data-id="${asset.id}" style="border:0;padding:0;background:transparent;cursor:pointer;flex-shrink:0;">
                                        ${asset.resourceType === 'VIDEO'
                                          ? '<div style="width:52px;height:38px;border-radius:6px;background:#0F172A;color:#FFF;display:flex;align-items:center;justify-content:center;font-size:0.68rem;font-weight:700;">VIDEO</div>'
                                          : `<img src="${escapeHtml(srcUrl)}" alt="${escapeHtml(asset.altText || asset.title || '')}" loading="lazy" style="width:52px;height:38px;border-radius:6px;object-fit:cover;border:1px solid var(--border);">`}
                                      </button>
                                      <div style="min-width:0;">
                                        <div style="font-weight:600;color:var(--navy);max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(asset.title || asset.cloudinaryPublicId)}</div>
                                        <small style="color:var(--muted);font-size:0.74rem;">${escapeHtml(asset.altText || asset.cloudinaryPublicId)}</small>
                                      </div>
                                    </div>
                                  </td>
                                  <td><span class="status-pill">${escapeHtml(asset.folder)}</span></td>
                                  <td>
                                    <div>${escapeHtml((asset.format || asset.resourceType || '').toUpperCase())} ${asset.width && asset.height ? `&bull; ${asset.width}×${asset.height}` : ''}</div>
                                    <small style="color:var(--muted);">${formatBytes(asset.bytes)}</small>
                                  </td>
                                  <td>${asset.usageCount > 0 ? `<span class="status-pill status-active">In Use (${asset.usageCount})</span>` : '<span class="status-pill">Unused</span>'}</td>
                                  <td style="white-space:nowrap;">
                                    <div style="display:inline-flex; gap:6px; align-items:center;">
                                      <button type="button" class="btn btn-outline btn-sm preview-media-trigger" data-id="${asset.id}">View</button>
                                      <button type="button" class="btn btn-outline btn-sm copy-media-url" data-url="${escapeHtml(asset.secureUrl)}">Copy URL</button>
                                      ${canWrite ? `<button type="button" class="btn btn-outline btn-sm edit-media-btn" data-id="${asset.id}">Edit</button>` : ''}
                                    </div>
                                  </td>
                                </tr>`;
                            }).join('')}
                          </tbody>
                        </table>
                      </div>`
                    : `<div class="media-grid">
                        ${assets.map((asset) => {
                          const srcUrl = resolveMediaUrl(asset.secureUrl);
                          const isSel = state.selectedIds.has(asset.id);
                          const extLabel = asset.format || (asset.secureUrl.split('.').pop() || asset.resourceType).split('?')[0].slice(0, 6);
                          return `
                            <div class="media-card ${isSel ? 'selected' : ''}">
                              <div class="media-thumb preview-media-trigger" data-id="${asset.id}">
                                ${(canWrite || canDelete) ? `<input type="checkbox" class="media-select-check media-row-check" data-id="${asset.id}" ${isSel ? 'checked' : ''} aria-label="Select ${escapeHtml(asset.title || asset.cloudinaryPublicId)}">` : ''}
                                <div class="media-thumb-badges">
                                  ${asset.usageCount > 0 ? `<span class="media-usage-badge">In Use (${asset.usageCount})</span>` : ''}
                                  <span class="media-ext-badge">${escapeHtml(extLabel)}</span>
                                </div>
                                ${asset.resourceType === 'VIDEO'
                                  ? `<div style="width:100%;height:100%;background:linear-gradient(135deg,#0F172A 0%,#1E293B 100%);"></div>
                                     <div class="media-video-play-overlay"><span class="media-video-play-circle"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg></span></div>`
                                  : `<img class="media-asset-img" src="${escapeHtml(srcUrl)}" alt="${escapeHtml(asset.altText || asset.title || '')}" loading="lazy">`}
                              </div>
                              <div class="media-info">
                                <strong title="${escapeHtml(asset.title || asset.cloudinaryPublicId)}">${escapeHtml(asset.title || asset.cloudinaryPublicId)}</strong>
                                <small title="${escapeHtml(asset.folder)}">${escapeHtml(asset.folder)}</small>
                                <small>${asset.width && asset.height ? `${asset.width}×${asset.height} • ` : ''}${formatBytes(asset.bytes)}</small>
                                <div class="media-actions">
                                  <button type="button" class="btn btn-outline btn-sm copy-media-url" data-url="${escapeHtml(asset.secureUrl)}">Copy URL</button>
                                  ${canWrite ? `<button type="button" class="btn btn-outline btn-sm edit-media-btn" data-id="${asset.id}">Edit</button>` : ''}
                                </div>
                              </div>
                            </div>`;
                        }).join('')}
                      </div>`)}

              <div class="pagination-row">
                <span class="metric-sub">Showing ${startIdx}–${endIdx} of ${meta.total.toLocaleString()} (Page ${meta.page} of ${meta.totalPages})</span>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-outline btn-sm" id="media-prev-btn" ${meta.page <= 1 ? 'disabled' : ''}>Previous</button>
                  <button type="button" class="btn btn-outline btn-sm" id="media-next-btn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      // Header actions
      attachBrokenImageFallback(container);
      const uploadBtn = document.getElementById('media-open-upload');
      if (uploadBtn) uploadBtn.addEventListener('click', openUploadModal);

      document.getElementById('media-view-grid').addEventListener('click', () => {
        if (state.viewMode !== 'grid') { state.viewMode = 'grid'; draw(); }
      });
      document.getElementById('media-view-list').addEventListener('click', () => {
        if (state.viewMode !== 'list') { state.viewMode = 'list'; draw(); }
      });

      // Folder sidebar filtering
      const folderSearchEl = document.getElementById('media-folder-search');
      folderSearchEl.addEventListener('input', () => {
        state.folderSearch = folderSearchEl.value;
        const filtered = state.folders.filter((f) =>
          !state.folderSearch || f.folder.toLowerCase().includes(state.folderSearch.toLowerCase())
        );
        const listEl = container.querySelector('.media-folder-list');
        if (listEl) {
          listEl.innerHTML = `
            <button type="button" class="media-folder-btn ${state.folder === '' ? 'active' : ''}" data-folder="">
              <span class="media-folder-name"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>All Folders</span>
              <span class="media-folder-count">${Number(sum.totalAssets || 0).toLocaleString()}</span>
            </button>
            ${filtered.map((f) => `
              <button type="button" class="media-folder-btn ${state.folder === f.folder ? 'active' : ''}" data-folder="${escapeHtml(f.folder)}" title="${escapeHtml(f.folder)}">
                <span class="media-folder-name"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>${escapeHtml(f.folder)}</span>
                <span class="media-folder-count">${f.count}</span>
              </button>`).join('')}
          `;
          bindFolderButtons();
        }
      });

      function bindFolderButtons() {
        container.querySelectorAll('.media-folder-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.folder = btn.getAttribute('data-folder') || '';
            state.page = 1;
            draw();
          });
        });
      }
      bindFolderButtons();

      // Type & usage filter pills
      container.querySelectorAll('[data-type-pill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-type-pill');
          if (val === 'unused') {
            state.unusedOnly = true;
            state.resourceType = '';
          } else if (val === 'all') {
            state.unusedOnly = false;
            state.resourceType = '';
          } else {
            state.unusedOnly = false;
            state.resourceType = val;
          }
          state.page = 1;
          draw();
        });
      });

      // Search & Sort
      const searchEl = document.getElementById('media-search-input');
      const runSearch = () => {
        state.q = searchEl.value.trim();
        state.page = 1;
        draw();
      };
      searchEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          clearTimeout(searchDebounceTimer);
          runSearch();
        }
      });
      searchEl.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
          if (searchEl.value.trim() !== state.q) {
            runSearch();
          }
        }, 420);
      });
      document.getElementById('media-search-btn').addEventListener('click', runSearch);

      document.getElementById('media-sort-select').addEventListener('change', (e) => {
        state.sort = e.target.value;
        state.page = 1;
        draw();
      });

      const clearBtn = document.getElementById('media-clear-filters');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          state.folder = '';
          state.resourceType = '';
          state.unusedOnly = false;
          state.q = '';
          state.sort = 'newest';
          state.page = 1;
          draw();
        });
      }

      // Pagination
      document.getElementById('media-prev-btn').addEventListener('click', () => {
        if (state.page > 1) { state.page -= 1; draw(); }
      });
      document.getElementById('media-next-btn').addEventListener('click', () => {
        if (state.page < meta.totalPages) { state.page += 1; draw(); }
      });

      // Selection checkboxes & bulk actions
      container.querySelectorAll('.media-row-check').forEach((chk) => {
        chk.addEventListener('click', (e) => e.stopPropagation());
        chk.addEventListener('change', () => {
          const id = Number(chk.getAttribute('data-id'));
          if (chk.checked) state.selectedIds.add(id);
          else state.selectedIds.delete(id);
          state.confirmBulkDelete = false;
          state.bulkMoveOpen = false;
          draw();
        });
      });

      const listSelectAll = document.getElementById('media-list-select-all');
      if (listSelectAll) {
        listSelectAll.addEventListener('change', () => {
          assets.forEach((a) => {
            if (listSelectAll.checked) state.selectedIds.add(a.id);
            else state.selectedIds.delete(a.id);
          });
          draw();
        });
      }

      const selPageBtn = document.getElementById('media-select-page-btn');
      if (selPageBtn) {
        selPageBtn.addEventListener('click', () => {
          assets.forEach((a) => state.selectedIds.add(a.id));
          draw();
        });
      }
      const clearSelBtn = document.getElementById('media-clear-sel-btn');
      if (clearSelBtn) {
        clearSelBtn.addEventListener('click', () => {
          state.selectedIds.clear();
          state.confirmBulkDelete = false;
          state.bulkMoveOpen = false;
          draw();
        });
      }

      const bulkMoveBtn = document.getElementById('media-bulk-move-btn');
      if (bulkMoveBtn) {
        bulkMoveBtn.addEventListener('click', () => {
          state.bulkMoveOpen = true;
          state.confirmBulkDelete = false;
          draw();
        });
      }
      const bulkMoveCancel = document.getElementById('media-bulk-move-cancel');
      if (bulkMoveCancel) {
        bulkMoveCancel.addEventListener('click', () => { state.bulkMoveOpen = false; draw(); });
      }
      const bulkMoveApply = document.getElementById('media-bulk-move-apply');
      if (bulkMoveApply) {
        bulkMoveApply.addEventListener('click', async () => {
          const folder = document.getElementById('media-bulk-move-folder').value.trim();
          if (!folder) {
            showToast('Enter a target folder name first.', 'error');
            return;
          }
          try {
            const res = await apiRequest('/admin/media/bulk-move', {
              method: 'PATCH',
              body: { ids: Array.from(state.selectedIds), folder }
            });
            state.bulkMoveOpen = false;
            state.selectedIds.clear();
            showToast(`Moved ${res.updatedCount} asset(s) to "${res.folder}".`, 'success');
            await draw();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      }

      const bulkDelBtn = document.getElementById('media-bulk-del-btn');
      if (bulkDelBtn) {
        bulkDelBtn.addEventListener('click', () => {
          state.confirmBulkDelete = true;
          state.bulkMoveOpen = false;
          draw();
        });
      }
      const bulkDelCancel = document.getElementById('media-bulk-del-cancel');
      if (bulkDelCancel) {
        bulkDelCancel.addEventListener('click', () => { state.confirmBulkDelete = false; draw(); });
      }
      const bulkDelConfirm = document.getElementById('media-bulk-del-confirm');
      if (bulkDelConfirm) {
        bulkDelConfirm.addEventListener('click', async () => {
          try {
            const res = await apiRequest('/admin/media/bulk-delete', {
              method: 'POST',
              body: { ids: Array.from(state.selectedIds) }
            });
            state.confirmBulkDelete = false;
            (res.deletedIds || []).forEach((id) => state.selectedIds.delete(id));
            const skipped = (res.skippedReferenced || []).length;
            const msg = skipped > 0
              ? `Deleted ${res.deletedIds.length} asset(s); skipped ${skipped} referenced asset(s) in use.`
              : `Deleted ${res.deletedIds.length} asset(s).`;
            showToast(msg, 'success');
            await draw();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      }

      // Card & row triggers
      container.querySelectorAll('.preview-media-trigger').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('.media-row-check')) return;
          const id = Number(el.getAttribute('data-id'));
          const asset = assets.find((a) => a.id === id);
          if (asset) openPreviewModal(asset);
        });
      });

      container.querySelectorAll('.copy-media-url').forEach((btn) => {
        btn.addEventListener('click', () => {
          copyText(btn.getAttribute('data-url'), 'Copied URL to clipboard!');
        });
      });

      container.querySelectorAll('.edit-media-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-id'));
          const asset = assets.find((a) => a.id === id);
          if (asset) openEditModal(asset);
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  await draw();
}
