/*
 * Configuração pública do cliente HelpFlow.
 * Não inclua chaves, tokens ou URLs privadas neste arquivo.
 * Em produção, injete HELPFLOW_RUNTIME_CONFIG antes deste script, por exemplo
 * em uma página gerada pelo seu backend seguro.
 */
const runtime = window.HELPFLOW_RUNTIME_CONFIG || {};
const defaultEndpoints = {
  session: '/session',
  createTicket: '/tickets',
  readTickets: '/tickets',
  updateTicket: '/tickets/update',
  deleteTicket: '/tickets/delete',
  createAsset: '/assets',
  readAssets: '/assets',
  updateAsset: '/assets/update',
  deleteAsset: '/assets/delete',
};

window.HelpFlowConfig = Object.freeze({
  mode: runtime.mode || 'local',
  requestTimeoutMs: runtime.requestTimeoutMs || 12000,
  apiBaseUrl: runtime.apiBaseUrl || '/api',
  endpoints: Object.freeze({ ...defaultEndpoints, ...(runtime.endpoints || {}) }),
});
