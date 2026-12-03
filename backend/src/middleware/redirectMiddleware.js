'use strict';

const { prisma } = require('../db/prisma');

let cachedRedirects = null;
let cacheExpiresAt = 0;

function invalidateRedirectCache() {
  cachedRedirects = null;
  cacheExpiresAt = 0;
}

function normalizeComparablePath(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const withSlash = s.startsWith('/') ? s : `/${s}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

async function loadRedirectMap() {
  const now = Date.now();
  if (cachedRedirects && now < cacheExpiresAt) {
    return cachedRedirects;
  }

  try {
    const rules = await prisma.redirectRule.findMany({
      where: { isActive: true },
      select: { fromPath: true, toPath: true, statusCode: true }
    });
    const map = new Map();
    for (const r of rules) {
      if (!/^https?:\/\//i.test(r.toPath) && normalizeComparablePath(r.fromPath) === normalizeComparablePath(r.toPath)) {
        continue;
      }
      map.set(r.fromPath, { toPath: r.toPath, statusCode: r.statusCode || 301 });
    }
    cachedRedirects = map;
    cacheExpiresAt = now + 60 * 1000;
    return map;
  } catch (_err) {
    return new Map();
  }
}

async function redirectMiddleware(req, res, next) {
  if (req.path.startsWith('/api/') || req.path.startsWith('/admin')) {
    return next();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  const map = await loadRedirectMap();
  const normalizedPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
  const match = map.get(req.path) || map.get(normalizedPath);
  if (match) {
    const isExternal = /^https?:\/\//i.test(match.toPath);
    if (!isExternal && normalizeComparablePath(match.toPath) === normalizeComparablePath(req.path)) {
      return next();
    }
    return res.redirect(match.statusCode, match.toPath);
  }
  return next();
}

module.exports = {
  redirectMiddleware,
  invalidateRedirectCache
};
