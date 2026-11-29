const path = require('node:path');

const asInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

function loadConfig(env = process.env) {
  const allowedOrigins = new Set(String(env.HELPFLOW_ALLOWED_ORIGINS || '')
    .split(',').map((value) => value.trim()).filter(Boolean));

  return Object.freeze({
    port: asInteger(env.PORT, 8080),
    production: env.NODE_ENV === 'production',
    publicRoot: path.resolve(__dirname, '..'),
    adminPassword: env.HELPFLOW_ADMIN_PASSWORD || '',
    sessionSecret: env.HELPFLOW_SESSION_SECRET || '',
    sessionTtlSeconds: asInteger(env.HELPFLOW_SESSION_TTL_SECONDS, 28800),
    makeTimeoutMs: asInteger(env.HELPFLOW_MAKE_TIMEOUT_MS, 12000),
    allowedOrigins,
    webhooks: Object.freeze({
      // Cenários consolidados: uma URL por recurso. Os nomes antigos continuam
      // aceitos apenas para compatibilidade com a configuração anterior.
      createTicket: env.HELPFLOW_WEBHOOK_TICKETS || env.HELPFLOW_WEBHOOK_CREATE_TICKET || '',
      readTickets: env.HELPFLOW_WEBHOOK_TICKETS || env.HELPFLOW_WEBHOOK_READ_TICKETS || '',
      updateTicket: env.HELPFLOW_WEBHOOK_TICKETS || env.HELPFLOW_WEBHOOK_UPDATE_TICKET || '',
      deleteTicket: env.HELPFLOW_WEBHOOK_TICKETS || env.HELPFLOW_WEBHOOK_DELETE_TICKET || '',
      createAsset: env.HELPFLOW_WEBHOOK_ASSETS || env.HELPFLOW_WEBHOOK_CREATE_ASSET || '',
      readAssets: env.HELPFLOW_WEBHOOK_ASSETS || env.HELPFLOW_WEBHOOK_READ_ASSETS || '',
      updateAsset: env.HELPFLOW_WEBHOOK_ASSETS || env.HELPFLOW_WEBHOOK_UPDATE_ASSET || '',
      deleteAsset: env.HELPFLOW_WEBHOOK_ASSETS || env.HELPFLOW_WEBHOOK_DELETE_ASSET || '',
    }),
  });
}

module.exports = { loadConfig };

