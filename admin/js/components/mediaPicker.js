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

function attachMissingFallbacks(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('img.mp-img').forEach((img) => {
    img.addEventListener('error', () => {
      const wrap = img.parentElement;
      if (!wrap || wrap.querySelector('.mp-missing-fallback')) return;
      img.style.display = 'none';
      const fb = document.createElement('div');
      fb.className = 'mp-missing-fallback';
      fb.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="3" x2="21" y2="21"/></svg><span>Unavailable</span>';
      wrap.appendChild(fb);
    }, { once: true });
  });
}

/**
 * Renders an interactive, searchable, folder-filtered, paginated Media Library
 * picker inside `hostEl`, with inline quick-upload support.
 */
export function mountMediaPicker(hostEl, options = {}) {
  if (!hostEl) return;
  const {
    title = 'Pick Image from Media Library',
    resourceType = 'IMAGE',
    limit = 24,
    defaultFolder = '',
    multiple = false,
    maxSelect = 0,
    confirmLabel = 'Add Selected Images',
    onSelect = () => {},
    onSelectMultiple = null,
    onClose = null
  } = options;

  const isAllTypes = resourceType === 'ALL';
  const acceptAttr = isAllTypes
    ? 'image/*,video/mp4,video/webm,video/quicktime,video/*'
    : (resourceType === 'VIDEO' ? 'video/mp4,video/webm,video/quicktime,video/*' : 'image/*');
  const uploadBtnLabel = isAllTypes
    ? (multiple ? '+ Upload Photos / Videos' : '+ Upload Photo / Video')
    : (resourceType === 'VIDEO' ? (multiple ? '+ Upload Videos' : '+ Upload Video') : (multiple ? '+ Upload Photos' : '+ Upload Photo'));

  const state = {
    q: '',
    folder: defaultFolder,
    typeFilter: isAllTypes ? '' : resourceType,
    sort: 'newest',
    page: 1,
    total: 0,
    totalPages: 1,
    folders: [],
    cloudinaryConfigured: false,
    uploadOpen: false,
    currentAssets: []
  };

  /** Preserves exact selection order across filters and pagination pages. */
  const selectedMap = new Map();
  let debounceTimer = null;

  const closePicker = () => {
    hostEl.classList.add('hidden');
    hostEl.innerHTML = '';
    if (typeof onClose === 'function') onClose();
  };

  const formatItem = (asset, fallbackAlt = '') => {
    const url = asset.legacyLocalPath || asset.secureUrl || '';
    const isVideo = asset.resourceType === 'VIDEO' || /\.(mp4|webm|mov)(\?|$)/i.test(url);
    const titleText = asset.title || url.split('/').pop() || (isVideo ? 'Video' : 'Image');
    return {
      id: asset.id,
      url,
      preview: resolveMediaUrl(url),
      alt: asset.altText || fallbackAlt || titleText,
      resourceType: isVideo ? 'VIDEO' : 'IMAGE',
      isVideo,
      asset
    };
  };

  hostEl.classList.remove('hidden');
  hostEl.innerHTML = `
    <div class="mp-panel ${multiple ? 'mp-panel--multi' : ''}">
      <div class="mp-head">
        <div class="mp-title-wrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <h4>${escapeHtml(title)}</h4>
          <span class="mp-count-badge" data-mp-count>...</span>
        </div>
        <div class="mp-head-actions">
          <button type="button" class="btn btn-primary btn-sm" data-mp-toggle-upload>${escapeHtml(uploadBtnLabel)}</button>
          <button type="button" class="btn btn-outline btn-sm" data-mp-close>Close</button>
        </div>
      </div>

      <div class="mp-upload-drawer hidden" data-mp-upload-drawer>
        <div class="mp-upload-row">
          <input type="file" accept="${acceptAttr}" ${multiple ? 'multiple' : ''} data-mp-up-file style="flex:1; min-width:180px;">
          <input type="text" data-mp-up-folder list="mp-folder-datalist" value="${resourceType === 'VIDEO' ? 'video/uploads' : 'images/uploads'}" placeholder="Folder (e.g. images/uploads or video/uploads)" style="width:185px;">
          <datalist id="mp-folder-datalist"></datalist>
          <input type="text" data-mp-up-alt placeholder="${multiple ? 'Shared title / alt prefix (optional)' : 'Title / alt text (optional)'}" style="width:190px;">
          <button type="button" class="btn btn-primary btn-sm" data-mp-up-submit>${multiple ? 'Upload All &amp; Add' : 'Upload &amp; Select'}</button>
        </div>
        <div class="alert alert-error hidden" data-mp-up-err style="margin-top:8px; margin-bottom:0;"></div>
      </div>

      <div class="mp-toolbar">
        <div class="mp-search-wrap">
          <input type="search" data-mp-search placeholder="Search filename, alt text, or folder..." value="">
          <button type="button" class="btn btn-outline btn-sm" data-mp-search-btn>Search</button>
        </div>
        ${isAllTypes ? `
          <select data-mp-type aria-label="Filter by media type">
            <option value="">All Media</option>
            <option value="IMAGE">Images</option>
            <option value="VIDEO">Videos</option>
          </select>
        ` : ''}
        <select data-mp-folder aria-label="Filter by folder">
          <option value="">All Folders</option>
        </select>
        <select data-mp-sort aria-label="Sort media">
          <option value="newest">Newest First</option>
          <option value="name_asc">Name A–Z</option>
          <option value="largest">Largest File</option>
          <option value="oldest">Oldest First</option>
        </select>
        <button type="button" class="btn btn-outline btn-sm hidden" data-mp-reset>Reset</button>
      </div>

      ${multiple ? `
        <div class="mp-multi-bar">
          <div class="mp-multi-left">
            <span class="mp-selected-pill" data-mp-sel-count>0 selected</span>
            <span class="metric-sub">Click items in the order you want them added${maxSelect > 0 ? ` (max ${maxSelect})` : ''}.</span>
          </div>
          <div class="mp-multi-actions">
            <button type="button" class="btn btn-outline btn-sm" data-mp-select-page>Select Page</button>
            <button type="button" class="btn btn-outline btn-sm hidden" data-mp-clear-sel>Clear</button>
            <button type="button" class="btn btn-primary btn-sm" data-mp-confirm-multi-top disabled>${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      ` : ''}

      <div class="mp-grid" data-mp-grid>
        <div class="mp-loading">Loading media from Media Library...</div>
      </div>

      <div class="mp-footer">
        <span class="metric-sub" data-mp-page-info>Loading...</span>
        <div class="mp-footer-actions">
          <button type="button" class="btn btn-outline btn-sm" data-mp-prev disabled>← Previous</button>
          <button type="button" class="btn btn-outline btn-sm" data-mp-next disabled>Next →</button>
          ${multiple ? `<button type="button" class="btn btn-primary btn-sm" data-mp-confirm-multi disabled>${escapeHtml(confirmLabel)}</button>` : ''}
        </div>
      </div>
    </div>
  `;

  const gridEl = hostEl.querySelector('[data-mp-grid]');
  const countBadge = hostEl.querySelector('[data-mp-count]');
  const searchInp = hostEl.querySelector('[data-mp-search]');
  const typeSel = hostEl.querySelector('[data-mp-type]');
  const folderSel = hostEl.querySelector('[data-mp-folder]');
  const sortSel = hostEl.querySelector('[data-mp-sort]');
  const resetBtn = hostEl.querySelector('[data-mp-reset]');
  const pageInfoEl = hostEl.querySelector('[data-mp-page-info]');
  const prevBtn = hostEl.querySelector('[data-mp-prev]');
  const nextBtn = hostEl.querySelector('[data-mp-next]');
  const uploadDrawer = hostEl.querySelector('[data-mp-upload-drawer]');
  const uploadToggleBtn = hostEl.querySelector('[data-mp-toggle-upload]');
  const upFileInp = hostEl.querySelector('[data-mp-up-file]');
  const upFolderInp = hostEl.querySelector('[data-mp-up-folder]');
  const upAltInp = hostEl.querySelector('[data-mp-up-alt]');
  const upSubmitBtn = hostEl.querySelector('[data-mp-up-submit]');
  const upErrEl = hostEl.querySelector('[data-mp-up-err]');
  const folderDatalist = hostEl.querySelector('#mp-folder-datalist');
  const selCountEl = hostEl.querySelector('[data-mp-sel-count]');
  const selectPageBtn = hostEl.querySelector('[data-mp-select-page]');
  const clearSelBtn = hostEl.querySelector('[data-mp-clear-sel]');
  const confirmTopBtn = hostEl.querySelector('[data-mp-confirm-multi-top]');
  const confirmBotBtn = hostEl.querySelector('[data-mp-confirm-multi]');

  hostEl.querySelector('[data-mp-close]').addEventListener('click', closePicker);

  uploadToggleBtn.addEventListener('click', () => {
    state.uploadOpen = !state.uploadOpen;
    uploadDrawer.classList.toggle('hidden', !state.uploadOpen);
    uploadToggleBtn.textContent = state.uploadOpen ? 'Hide Upload' : uploadBtnLabel;
  });

  function syncMultiUi() {
    if (!multiple) return;
    const count = selectedMap.size;
    if (selCountEl) selCountEl.textContent = `${count} selected`;
    if (clearSelBtn) clearSelBtn.classList.toggle('hidden', count === 0);
    const labelText = count > 0 ? `${confirmLabel} (${count})` : confirmLabel;
    [confirmTopBtn, confirmBotBtn].forEach((btn) => {
      if (!btn) return;
      btn.disabled = count === 0;
      btn.textContent = labelText;
    });

    const selectedKeys = Array.from(selectedMap.keys());
    const orderByKey = new Map(selectedKeys.map((k, idx) => [k, idx + 1]));
    gridEl.querySelectorAll('.mp-card').forEach((card) => {
      const id = String(card.getAttribute('data-id'));
      const orderNum = orderByKey.get(id) || 0;
      const isSelected = orderNum > 0;
      card.classList.toggle('is-selected', isSelected);
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      const chk = card.querySelector('.mp-select-check');
      if (chk) chk.textContent = isSelected ? String(orderNum) : '';
    });
  }

  function toggleAssetSelection(asset, forceState = null) {
    const key = String(asset.id);
    const currentlySelected = selectedMap.has(key);
    const shouldSelect = forceState !== null ? forceState : !currentlySelected;
    if (shouldSelect) {
      if (!currentlySelected && maxSelect > 0 && selectedMap.size >= maxSelect) {
        showToast(`You can select up to ${maxSelect} images at a time.`, 'error');
        return false;
      }
      if (!currentlySelected) selectedMap.set(key, formatItem(asset));
    } else {
      selectedMap.delete(key);
    }
    return true;
  }

  function commitMultiSelection(overrideItems = null) {
    const items = overrideItems || Array.from(selectedMap.values());
    if (!items.length) return;
    if (typeof onSelectMultiple === 'function') {
      onSelectMultiple(items);
    } else {
      onSelect(items[0]);
    }
    closePicker();
  }

  if (multiple) {
    [confirmTopBtn, confirmBotBtn].forEach((btn) => {
      btn?.addEventListener('click', () => commitMultiSelection());
    });
    clearSelBtn?.addEventListener('click', () => {
      selectedMap.clear();
      syncMultiUi();
    });
    selectPageBtn?.addEventListener('click', () => {
      for (const asset of state.currentAssets) {
        if (!toggleAssetSelection(asset, true)) break;
      }
      syncMultiUi();
    });
  }

  function syncResetVisibility() {
    const active = Boolean(state.q || state.folder || state.sort !== 'newest' || (isAllTypes && state.typeFilter));
    resetBtn.classList.toggle('hidden', !active);
  }

  async function loadFolders() {
    try {
      const status = await apiRequest('/admin/media/status');
      state.cloudinaryConfigured = Boolean(status.cloudinaryConfigured);
      state.folders = Array.isArray(status.folders) ? status.folders : [];
      folderSel.innerHTML = `<option value="">All Folders (${state.folders.reduce((s, f) => s + Number(f.count || 0), 0).toLocaleString()})</option>` +
        state.folders.map((f) => `<option value="${escapeHtml(f.folder)}" ${state.folder === f.folder ? 'selected' : ''}>${escapeHtml(f.folder)} (${f.count})</option>`).join('');
      const dlSet = new Set(['images/uploads', 'video/uploads', 'packages', 'images/maps', ...state.folders.map((f) => f.folder)]);
      folderDatalist.innerHTML = Array.from(dlSet).sort().map((f) => `<option value="${escapeHtml(f)}">`).join('');
      if (state.cloudinaryConfigured && (upFolderInp.value === 'images/uploads' || upFolderInp.value === 'video/uploads')) {
        upFolderInp.value = 'igloo-cms/treks';
      }
    } catch (_err) {
      // Non-fatal; list still works
    }
  }

  async function loadGrid() {
    if (!gridEl) return;
    syncResetVisibility();
    gridEl.innerHTML = '<div class="mp-loading">Loading media...</div>';

    try {
      const params = new URLSearchParams({
        page: String(state.page),
        limit: String(limit),
        sort: state.sort
      });
      if (state.typeFilter) params.set('resourceType', state.typeFilter);
      if (state.q) params.set('q', state.q);
      if (state.folder) params.set('folder', state.folder);

      const res = await fetch(`/api/v1/admin/media?${params.toString()}`, { credentials: 'same-origin' });
      const json = await parseJsonResponse(res, 'Failed to load media.');
      if (!res.ok || !json.success) {
        throw new Error((json.error && json.error.message) || 'Failed to load media.');
      }

      const assets = (json.data && json.data.assets) || [];
      state.currentAssets = assets;
      const meta = json.meta || { page: 1, limit, total: assets.length, totalPages: 1 };
      state.total = meta.total;
      state.totalPages = meta.totalPages;

      const unitLabel = state.typeFilter === 'VIDEO'
        ? (meta.total === 1 ? 'video' : 'videos')
        : (state.typeFilter === 'IMAGE'
          ? (meta.total === 1 ? 'image' : 'images')
          : (meta.total === 1 ? 'item' : 'items'));
      countBadge.textContent = `${meta.total.toLocaleString()} ${unitLabel}`;
      const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
      const end = Math.min(meta.page * meta.limit, meta.total);
      pageInfoEl.textContent = `Showing ${start}–${end} of ${meta.total.toLocaleString()} (Page ${meta.page} of ${meta.totalPages})`;
      prevBtn.disabled = meta.page <= 1;
      nextBtn.disabled = meta.page >= meta.totalPages;

      if (!assets.length) {
        gridEl.innerHTML = '<div class="mp-loading">No matching media found. Try another keyword, type, or folder.</div>';
        return;
      }

      gridEl.innerHTML = assets.map((a) => {
        const url = a.legacyLocalPath || a.secureUrl || '';
        const isVideo = a.resourceType === 'VIDEO' || /\.(mp4|webm|mov)(\?|$)/i.test(url);
        const ext = (a.format || url.split('.').pop() || (isVideo ? 'mp4' : 'img')).split('?')[0].slice(0, 6).toUpperCase();
        const titleText = a.title || url.split('/').pop() || (isVideo ? 'Video' : 'Image');
        const altText = a.altText || titleText;
        const resolvedUrl = resolveMediaUrl(url);
        return `
          <button type="button" class="mp-card" data-id="${a.id}" data-url="${escapeHtml(url)}" data-alt="${escapeHtml(altText)}" title="${escapeHtml(titleText)}" ${multiple ? 'aria-pressed="false"' : ''}>
            <div class="mp-thumb">
              ${multiple ? '<span class="mp-select-check" aria-hidden="true"></span>' : ''}
              <span class="mp-ext-badge">${isVideo ? `VID &bull; ${escapeHtml(ext)}` : escapeHtml(ext)}</span>
              ${isVideo
                ? `<div class="mp-img mp-video-tile" style="width:100%;height:100%;background:linear-gradient(135deg,#0F172A 0%,#1E293B 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#F8FAFC;">
                    <span style="width:36px;height:36px;border-radius:999px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);display:flex;align-items:center;justify-content:center;">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style="margin-left:2px;"><polygon points="6 3 20 12 6 21 6 3"/></svg>
                    </span>
                    <span style="font-size:0.68rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#93C5FD;">Video</span>
                  </div>`
                : `<img class="mp-img" src="${escapeHtml(resolvedUrl)}" alt="${escapeHtml(altText)}" loading="lazy">`}
            </div>
            <div class="mp-card-body">
              <div class="mp-card-title">${escapeHtml(titleText)}</div>
              <div class="mp-card-meta">${escapeHtml(a.folder || (isVideo ? 'video' : 'images'))}${a.width && a.height ? ` • ${a.width}×${a.height}` : ''}</div>
            </div>
          </button>`;
      }).join('');

      attachMissingFallbacks(gridEl);
      syncMultiUi();

      gridEl.querySelectorAll('.mp-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-id'));
          const asset = assets.find((x) => x.id === id);
          if (!asset) return;
          if (multiple) {
            toggleAssetSelection(asset);
            syncMultiUi();
          } else {
            onSelect(formatItem(asset, btn.getAttribute('data-alt') || ''));
            closePicker();
          }
        });
      });
    } catch (err) {
      gridEl.innerHTML = `<div class="mp-loading" style="color:var(--danger);">${escapeHtml(err.message)}</div>`;
    }
  }

  async function uploadSingleFile(file, folder, altPrefix) {
    const cleanStem = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    const altText = altPrefix ? (multiple && upFileInp.files.length > 1 ? `${altPrefix} — ${cleanStem}` : altPrefix) : cleanStem;
    const isVideo = String(file.type || '').startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
    const targetFolder = !state.cloudinaryConfigured && isVideo && folder === 'images/uploads' ? 'video/uploads' : folder;

    if (state.cloudinaryConfigured) {
      const signed = await apiRequest('/admin/media/signature', {
        method: 'POST',
        body: { folder: targetFolder, resourceType: isVideo ? 'video' : 'image' }
      });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', signed.apiKey);
      fd.append('timestamp', String(signed.timestamp));
      fd.append('signature', signed.signature);
      fd.append('folder', signed.folder);

      const cloudRes = await fetch(signed.uploadUrl, { method: 'POST', body: fd });
      const cloudData = await parseJsonResponse(cloudRes, 'Cloudinary upload failed.');
      if (!cloudRes.ok) {
        throw new Error((cloudData.error && cloudData.error.message) || 'Cloudinary upload failed.');
      }

      const regRes = await apiRequest('/admin/media', {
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
          altText
        }
      });
      return regRes.asset;
    }

    const [dataBase64, dims] = await Promise.all([
      readFileAsBase64(file),
      isVideo ? Promise.resolve({ width: null, height: null }) : readImageDimensions(file)
    ]);
    const upRes = await apiRequest('/admin/media/upload-local', {
      method: 'POST',
      body: {
        filename: file.name,
        dataBase64,
        folder: targetFolder,
        title: file.name,
        altText,
        width: dims.width,
        height: dims.height
      }
    });
    return upRes.asset;
  }

  upSubmitBtn.addEventListener('click', async () => {
    upErrEl.classList.add('hidden');
    const files = Array.from(upFileInp.files || []);
    if (!files.length) {
      upErrEl.textContent = multiple ? 'Choose one or more image/video files first.' : 'Choose an image or video file first.';
      upErrEl.classList.remove('hidden');
      return;
    }
    if (multiple && maxSelect > 0 && files.length > maxSelect) {
      upErrEl.textContent = `Select at most ${maxSelect} files at a time.`;
      upErrEl.classList.remove('hidden');
      return;
    }

    const origLabel = multiple ? 'Upload All & Add' : 'Upload & Select';
    upSubmitBtn.disabled = true;
    upSubmitBtn.textContent = files.length > 1 ? `Uploading 1/${files.length}...` : 'Uploading...';

    const uploadedItems = [];
    try {
      const folder = upFolderInp.value.trim() || 'images/uploads';
      const altPrefix = upAltInp.value.trim();
      for (let idx = 0; idx < files.length; idx += 1) {
        if (files.length > 1) {
          upSubmitBtn.textContent = `Uploading ${idx + 1}/${files.length}...`;
        }
        const createdAsset = await uploadSingleFile(files[idx], folder, altPrefix);
        const formatted = formatItem(createdAsset, altPrefix);
        uploadedItems.push(formatted);
        if (multiple) {
          selectedMap.set(String(createdAsset.id), formatted);
        }
      }

      if (multiple) {
        showToast(`${uploadedItems.length} file${uploadedItems.length === 1 ? '' : 's'} uploaded & added!`, 'success');
        commitMultiSelection(Array.from(selectedMap.values()));
      } else {
        showToast('Media uploaded & selected!', 'success');
        onSelect(uploadedItems[0]);
        closePicker();
      }
    } catch (err) {
      if (uploadedItems.length > 0 && multiple) {
        loadFolders();
        loadGrid();
      }
      upErrEl.textContent = err.message;
      upErrEl.classList.remove('hidden');
      upSubmitBtn.disabled = false;
      upSubmitBtn.textContent = origLabel;
    }
  });

  const triggerSearch = () => {
    state.q = searchInp.value.trim();
    state.page = 1;
    loadGrid();
  };

  searchInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(debounceTimer);
      triggerSearch();
    }
  });
  searchInp.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (searchInp.value.trim() !== state.q) triggerSearch();
    }, 350);
  });
  hostEl.querySelector('[data-mp-search-btn]').addEventListener('click', triggerSearch);

  if (typeSel) {
    typeSel.addEventListener('change', () => {
      state.typeFilter = typeSel.value;
      state.page = 1;
      loadGrid();
    });
  }
  folderSel.addEventListener('change', () => {
    state.folder = folderSel.value;
    state.page = 1;
    loadGrid();
  });
  sortSel.addEventListener('change', () => {
    state.sort = sortSel.value;
    state.page = 1;
    loadGrid();
  });
  resetBtn.addEventListener('click', () => {
    state.q = '';
    state.folder = '';
    if (isAllTypes) state.typeFilter = '';
    state.sort = 'newest';
    state.page = 1;
    searchInp.value = '';
    if (typeSel) typeSel.value = '';
    folderSel.value = '';
    sortSel.value = 'newest';
    loadGrid();
  });
  prevBtn.addEventListener('click', () => {
    if (state.page > 1) { state.page -= 1; loadGrid(); }
  });
  nextBtn.addEventListener('click', () => {
    if (state.page < state.totalPages) { state.page += 1; loadGrid(); }
  });

  loadFolders();
  loadGrid();
}
