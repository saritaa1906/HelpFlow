const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { loadConfig } = require('./config');
const { callMake, MakeError } = require('./make-client');
const validate = require('./validation');

const PUBLIC_FILES = new Set(['index.html', 'styles.css', 'runtime-config.js', 'config.js', 'api.js', 'data.js', 'services.js', 'app.js', 'sw.js', 'manifest.webmanifest', 'offline.html']);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml' };

const json = (res, status, body, extra = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
};

const readBody = async (req, limit = 131072) => {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) { const error = new Error('Corpo da requisição muito grande.'); error.status = 413; throw error; } chunks.push(chunk); }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { const error = new Error('JSON inválido.'); error.status = 400; throw error; }
};

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a)); const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

const sessionToken = (config) => {
  const expires = Math.floor(Date.now() / 1000) + config.sessionTtlSeconds;
  const value = String(expires);
  const signature = crypto.createHmac('sha256', config.sessionSecret).update(value).digest('base64url');
  return `${value}.${signature}`;
};

const authenticated = (req, config) => {
  if (!config.sessionSecret) return false;
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map((part) => part.trim().split('=').map(decodeURIComponent)).filter((part) => part.length === 2));
  const [expires, signature] = String(cookies.helpflow_session || '').split('.');
  if (!expires || !signature || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  const expected = crypto.createHmac('sha256', config.sessionSecret).update(expires).digest('base64url');
  return safeEqual(signature, expected);
};

const originAllowed = (req, config) => {
  const origin = req.headers.origin;
  if (!origin) return true;
  const protocol = String(req.headers['x-forwarded-proto'] || (config.production ? 'https' : 'http')).split(',')[0].trim();
  const sameOrigin = `${protocol}://${req.headers.host}`;
  return origin === sameOrigin || config.allowedOrigins.has(origin);
};

function createServer(config = loadConfig()) {
  const rate = new Map();
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; img-src 'self' data:; script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'");

    const origin = req.headers.origin;
    if (origin && originAllowed(req, config)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Credentials', 'true'); }
    if (req.method === 'OPTIONS') {
      if (!originAllowed(req, config)) return json(res, 403, { success: false, code: 'ORIGIN_DENIED', message: 'Origem não permitida.' });
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }); return res.end();
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now(); const entry = rate.get(ip) || { start: now, count: 0 };
    if (now - entry.start > 60000) { entry.start = now; entry.count = 0; }
    entry.count += 1; rate.set(ip, entry);
    if (entry.count > 120) return json(res, 429, { success: false, code: 'RATE_LIMIT', message: 'Muitas requisições. Tente novamente em instantes.' });

    try {
      if (url.pathname === '/api/health' && req.method === 'GET') return json(res, 200, { success: true, service: 'HelpFlow', configured: Object.values(config.webhooks).every(Boolean) });
      if (url.pathname === '/api/session' && req.method === 'GET') return json(res, 200, { success: true, authenticated: authenticated(req, config) });
      if (url.pathname === '/api/session' && req.method === 'POST') {
        if (!originAllowed(req, config)) return json(res, 403, { success: false, code: 'ORIGIN_DENIED', message: 'Origem não permitida.' });
        if (!config.adminPassword || !config.sessionSecret) return json(res, 503, { success: false, code: 'AUTH_NOT_CONFIGURED', message: 'Autenticação ainda não configurada no servidor.' });
        const body = await readBody(req);
        if (!safeEqual(body.password || '', config.adminPassword)) return json(res, 401, { success: false, code: 'INVALID_CREDENTIALS', message: 'Senha inválida.' });
        const secure = config.production ? '; Secure' : '';
        return json(res, 200, { success: true, authenticated: true }, { 'Set-Cookie': `helpflow_session=${encodeURIComponent(sessionToken(config))}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${config.sessionTtlSeconds}${secure}` });
      }
      if (url.pathname === '/api/session' && req.method === 'DELETE') return json(res, 200, { success: true, authenticated: false }, { 'Set-Cookie': 'helpflow_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' });

      if (url.pathname.startsWith('/api/')) {
        if (!originAllowed(req, config)) return json(res, 403, { success: false, code: 'ORIGIN_DENIED', message: 'Origem não permitida.' });
        if (!authenticated(req, config)) return json(res, 401, { success: false, code: 'AUTH_REQUIRED', message: 'Autenticação necessária.' });
        const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : {};
        const routes = {
          'GET /api/tickets': ['readTickets', () => ({ action: 'read' })],
          'POST /api/tickets': ['createTicket', () => ({ action: 'create', ...validate.ticket(body) })],
          'POST /api/tickets/update': ['updateTicket', () => ({ action: 'update', ...validate.ticket(body) })],
          'POST /api/tickets/delete': ['deleteTicket', () => ({ action: 'delete', ...validate.deletion(body, 'HF') })],
          'GET /api/assets': ['readAssets', () => ({ action: 'read' })],
          'POST /api/assets': ['createAsset', () => ({ action: 'create', ...validate.asset(body) })],
          'POST /api/assets/update': ['updateAsset', () => ({ action: 'update', ...validate.asset(body) })],
          'POST /api/assets/delete': ['deleteAsset', () => ({ action: 'delete', ...validate.deletion(body, '(?:EQ|AT)') })],
        };
        const route = routes[`${req.method} ${url.pathname}`];
        if (!route) return json(res, 404, { success: false, code: 'NOT_FOUND', message: 'Endpoint não encontrado.' });
        const [operation, payload] = route;
        const result = await callMake(config.webhooks[operation], payload(), { timeoutMs: config.makeTimeoutMs });
        const status = operation.startsWith('create') ? 201 : 200;
        return json(res, status, result.body ?? { success: true });
      }

      if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { success: false, code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' });
      const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^\/+/, '');
      if (requested === 'runtime-config.js') {
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end("window.HELPFLOW_RUNTIME_CONFIG=Object.freeze({mode:'remote',apiBaseUrl:'/api'});");
      }
      const allowed = PUBLIC_FILES.has(requested) || requested.startsWith('icons/');
      if (!allowed || requested.includes('..')) return json(res, 404, { success: false, code: 'NOT_FOUND', message: 'Arquivo não encontrado.' });
      const file = path.resolve(config.publicRoot, requested);
      if (!file.startsWith(config.publicRoot)) return json(res, 404, { success: false, code: 'NOT_FOUND', message: 'Arquivo não encontrado.' });
      const data = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': requested === 'sw.js' ? 'no-cache' : 'public, max-age=300' });
      if (req.method === 'HEAD') return res.end();
      return res.end(data);
    } catch (error) {
      const status = error.status || (error instanceof validate.ValidationError ? 400 : error instanceof MakeError ? error.status : 500);
      const code = error.code || (error instanceof validate.ValidationError ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR');
      return json(res, status, { success: false, code, message: status >= 500 && !(error instanceof MakeError) ? 'Erro interno do servidor.' : error.message });
    }
  });
  server.on('close', () => rate.clear());
  return server;
}

if (require.main === module) {
  const config = loadConfig();
  createServer(config).listen(config.port, () => console.log(`HelpFlow disponível em http://localhost:${config.port}`));
}

module.exports = { createServer };

