/* Cliente HTTP para o intermediário seguro que conversa com Make. */
window.HelpFlowApi = (() => {
  const config = window.HelpFlowConfig;
  const event = (state, detail = {}) => window.dispatchEvent(new CustomEvent('helpflow:request', { detail: { state, ...detail } }));
  class ApiError extends Error { constructor(message, { code = 'API_ERROR', cause } = {}) { super(message); this.name = 'ApiError'; this.code = code; this.cause = cause; } }
  function endpoint(name) { const url = config.endpoints?.[name]; if (!url) throw new ApiError(`Integração não configurada para ${name}.`, { code: 'NOT_CONFIGURED' }); if (/^https?:\/\//i.test(url)) return url; return `${String(config.apiBaseUrl || '').replace(/\/$/, '')}/${String(url).replace(/^\//, '')}`; }
  async function request(name, { method = 'POST', body, signal } = {}) {
    if (config.mode !== 'remote') throw new ApiError('A integração remota está desativada. O HelpFlow está em modo local.', { code: 'LOCAL_MODE' });
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs);
    const abort = () => controller.abort(); signal?.addEventListener('abort', abort, { once: true });
    event('loading', { operation: name });
    try {
      const response = await fetch(endpoint(name), { method, credentials: 'same-origin', headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: controller.signal });
      const isJson = response.headers.get('content-type')?.includes('application/json'); const payload = isJson ? await response.json() : null;
      if (!response.ok) throw new ApiError(payload?.message || `O servidor respondeu com erro ${response.status}.`, { code: `HTTP_${response.status}` });
      event('success', { operation: name }); return payload;
    } catch (error) {
      const normalized = error.name === 'AbortError' ? new ApiError('A comunicação excedeu o tempo limite. Tente novamente.', { code: 'TIMEOUT', cause: error }) : error instanceof ApiError ? error : new ApiError('Não foi possível comunicar com o serviço de integração.', { code: 'NETWORK_ERROR', cause: error });
      event('error', { operation: name, error: normalized }); throw normalized;
    } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); event('idle', { operation: name }); }
  }
  const ticketBody = (ticket) => ({ id: ticket.id, title: ticket.title, description: ticket.description, category: ticket.category, priority: ticket.priority, status: ticket.status, requester: ticket.requester, department: ticket.department, technician: ticket.technician, equipmentId: ticket.equipmentId, createdAt: ticket.createdAt, updatedAt: ticket.updatedAt });
  const assetBody = (asset) => ({ id: asset.id, name: asset.name, type: asset.type, assetTag: asset.assetTag ?? asset.patrimony, brand: asset.brand, model: asset.model, department: asset.department, responsible: asset.responsible, status: asset.status, createdAt: asset.createdAt, updatedAt: asset.updatedAt });
  const confirmed = async (promise) => { const payload = await promise; if (payload?.success !== true) throw new ApiError('O servidor não confirmou a operação.', { code: 'UNCONFIRMED' }); return payload; };
  return {
    ApiError, request, ticketBody, assetBody,
    isConfigured: () => config.mode === 'remote' && Boolean(config.apiBaseUrl),
    session: () => request('session', { method: 'GET' }),
    login: (password) => confirmed(request('session', { body: { password } })),
    logout: () => confirmed(request('session', { method: 'DELETE' })),
    createTicket: (ticket) => confirmed(request('createTicket', { body: ticketBody(ticket) })),
    readTickets: () => request('readTickets', { method: 'GET' }),
    updateTicket: (ticket) => confirmed(request('updateTicket', { body: ticketBody(ticket) })),
    deleteTicket: (id) => confirmed(request('deleteTicket', { body: { id } })),
    createAsset: (asset) => confirmed(request('createAsset', { body: assetBody(asset) })),
    readAssets: () => request('readAssets', { method: 'GET' }),
    updateAsset: (asset) => confirmed(request('updateAsset', { body: assetBody(asset) })),
    deleteAsset: (id) => confirmed(request('deleteAsset', { body: { id } })),
  };
})();
