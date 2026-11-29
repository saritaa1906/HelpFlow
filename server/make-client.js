class MakeError extends Error {
  constructor(message, { status = 502, code = 'MAKE_ERROR', cause } = {}) {
    super(message); this.name = 'MakeError'; this.status = status; this.code = code; this.cause = cause;
  }
}

async function callMake(url, payload, { timeoutMs = 12000 } = {}) {
  if (!url) throw new MakeError('Operação remota ainda não configurada.', { status: 503, code: 'NOT_CONFIGURED' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal: controller.signal,
    });
    const raw = await response.text();
    let body = null;
    if (raw) {
      try { body = JSON.parse(raw); } catch { throw new MakeError('O Make retornou uma resposta inválida.'); }
    }
    if (!response.ok) {
      const forwarded = new Set([400, 404, 500]);
      const status = forwarded.has(response.status) ? response.status : 502;
      const fallbackCode = status === 400 ? 'VALIDATION_ERROR' : status === 404 ? 'NOT_FOUND' : status === 500 ? 'INTERNAL_ERROR' : 'MAKE_ERROR';
      throw new MakeError(body?.message || 'O Make não conseguiu concluir a operação.', { status, code: body?.code || fallbackCode });
    }
    return { status: response.status, body };
  } catch (error) {
    if (error instanceof MakeError) throw error;
    if (error.name === 'AbortError') throw new MakeError('A comunicação com o Make excedeu o tempo limite.', { status: 504, code: 'MAKE_TIMEOUT', cause: error });
    throw new MakeError('Não foi possível comunicar com o Make.', { cause: error });
  } finally { clearTimeout(timeout); }
}

module.exports = { MakeError, callMake };

