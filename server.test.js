const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { createServer } = require('./server/server');

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const close = (server) => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));

test('intermediário protege, valida e encaminha as operações', async () => {
  const received = [];
  const make = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    received.push({ url: req.url, body: chunks.length ? JSON.parse(Buffer.concat(chunks)) : {} });
    if (req.url === '/delete-ticket') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: false, code: 'NOT_FOUND', message: 'Chamado não encontrado.' }));
    }
    if (req.url === '/update-ticket') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: false, code: 'INTERNAL_ERROR', message: 'Não foi possível concluir a operação no momento.' }));
    }
    res.writeHead(req.url === '/create-ticket' ? 201 : 200, { 'Content-Type': 'application/json' });
    res.end(req.url === '/read-tickets' ? '[]' : JSON.stringify({ success: true, id: received.at(-1).body.id }));
  });
  const makePort = await listen(make);
  const baseMake = `http://127.0.0.1:${makePort}`;
  const webhooks = {
    createTicket: `${baseMake}/create-ticket`, readTickets: `${baseMake}/read-tickets`,
    updateTicket: `${baseMake}/update-ticket`, deleteTicket: `${baseMake}/delete-ticket`,
    createAsset: `${baseMake}/create-asset`, readAssets: `${baseMake}/read-assets`,
    updateAsset: `${baseMake}/update-asset`, deleteAsset: `${baseMake}/delete-asset`,
  };
  const app = createServer({
    production: false, publicRoot: path.resolve(__dirname), adminPassword: 'senha-teste',
    sessionSecret: 'segredo-de-teste-com-tamanho-suficiente', sessionTtlSeconds: 3600,
    makeTimeoutMs: 1000, allowedOrigins: new Set(), webhooks,
  });
  const appPort = await listen(app);
  const base = `http://127.0.0.1:${appPort}`;
  try {
    let response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).configured, true);

    response = await fetch(`${base}/api/tickets`);
    assert.equal(response.status, 401);

    response = await fetch(`${base}/api/session`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'incorreta' }) });
    assert.equal(response.status, 401);

    response = await fetch(`${base}/api/session`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'senha-teste' }) });
    assert.equal(response.status, 200);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    const cookie = setCookie.split(';')[0];

    response = await fetch(`${base}/api/tickets`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);

    response = await fetch(`${base}/api/tickets`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '' }) });
    assert.equal(response.status, 400);

    const ticket = { id: 'HF-TESTE-API', title: 'Teste seguro', description: 'Validação automatizada', category: 'Software', priority: 'Média', status: 'Aberto', requester: 'Teste', department: 'TI', technician: '', equipmentId: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    response = await fetch(`${base}/api/tickets`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(ticket) });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).success, true);
    assert.equal(received.at(-1).body.id, ticket.id);
    assert.equal(received.at(-1).body.action, 'create');

    response = await fetch(`${base}/api/tickets/delete`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'HF-INEXISTENTE-404' }) });
    assert.equal(response.status, 404);
    assert.equal((await response.json()).code, 'NOT_FOUND');
    assert.equal(received.at(-1).body.action, 'delete');

    response = await fetch(`${base}/api/tickets/update`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(ticket) });
    assert.equal(response.status, 500);
    assert.equal((await response.json()).code, 'INTERNAL_ERROR');

    response = await fetch(`${base}/runtime-config.js`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /mode:'remote'/);
    response = await fetch(`${base}/server\/server.js`);
    assert.equal(response.status, 404);
  } finally {
    await close(app);
    await close(make);
  }
});
