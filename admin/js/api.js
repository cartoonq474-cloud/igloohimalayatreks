let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export function getCsrfToken() {
  return csrfToken;
}

export function showToast(message, type = 'success', link = null) {
  let root = document.getElementById('cms-toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'cms-toast-root';
    root.className = 'cms-toast-root';
    document.body.appendChild(root);
  }

  const toast = document.createElement('div');
  toast.className = `cms-toast cms-toast-${type === 'error' ? 'error' : 'success'}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (link && link.href) {
    const a = document.createElement('a');
    a.href = link.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.className = 'cms-toast-link';
    a.textContent = link.label || 'View Page';
    toast.appendChild(a);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'cms-toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => toast.remove());
  toast.appendChild(closeBtn);

  root.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 5500);
}

/**
 * Safely parses a Fetch Response as JSON, surfacing clear HTTP/server diagnostics
 * when an empty or non-JSON (e.g. HTML error or static server) body is returned.
 */
export async function parseJsonResponse(res, fallbackMessage = 'Request failed') {
  const rawText = await res.text().catch(() => '');
  const cleanText = rawText.replace(/^\uFEFF/, '').trim();

  if (!cleanText) {
    if (res.ok) {
      return { success: true, data: {} };
    }
    const emptyHint =
      res.status === 405
        ? 'The backend API endpoint rejected POST/write requests (HTTP 405 Method Not Allowed) — verify the Vercel /api deployment or run "npm run cms:start".'
        : `${fallbackMessage} (HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''})`;
    return {
      success: false,
      error: {
        code: res.status === 405 ? 'METHOD_NOT_ALLOWED' : 'EMPTY_RESPONSE',
        message: emptyHint
      }
    };
  }

  try {
    return JSON.parse(cleanText);
  } catch (_err) {
    const plainSnippet = cleanText
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    const hint = res.status === 404 || res.status === 405
      ? ' Ensure the CMS server (npm run cms:start) is running.'
      : '';
    return {
      success: false,
      error: {
        code: 'INVALID_RESPONSE',
        message: `Server returned a non-JSON response (HTTP ${res.status}${plainSnippet ? `: ${plainSnippet}` : ''}).${hint}`
      }
    };
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Accept': 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let res;
  const controller = new AbortController();
  const timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 15000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      signal: controller.signal,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch (networkErr) {
    const isTimeout = networkErr && networkErr.name === 'AbortError';
    const err = new Error(
      isTimeout
        ? 'The CMS server took too long to respond. Please retry.'
        : `Unable to reach the CMS server (${networkErr && networkErr.message ? networkErr.message : 'network error'}).`
    );
    err.code = isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR';
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const payload = await parseJsonResponse(res, `Request failed (${res.status})`);

  if (!res.ok || !payload.success) {
    let msg = (payload.error && payload.error.message) || `Request failed (${res.status})`;
    const details = payload.error && payload.error.details;
    if (details && details.fieldErrors && !msg.includes('(')) {
      const parts = [];
      for (const [field, errs] of Object.entries(details.fieldErrors)) {
        if (Array.isArray(errs) && errs.length > 0) parts.push(`${field}: ${errs.join(', ')}`);
      }
      if (Array.isArray(details.formErrors) && details.formErrors.length > 0) {
        parts.push(details.formErrors.join(', '));
      }
      if (parts.length > 0) msg = `${msg} (${parts.join('; ')})`;
    }
    const err = new Error(msg);
    err.status = res.status;
    err.code = payload.error && payload.error.code;
    err.details = details;
    throw err;
  }

  return payload.data;
}
