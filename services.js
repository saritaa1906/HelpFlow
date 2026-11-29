window.HelpFlowService = (() => {
  const db = window.HelpFlowStore;
  const api = window.HelpFlowApi;
  const SLA_HOURS = { 'Crítica': 4, 'Alta': 8, 'Média': 24, 'Baixa': 48 };
  const now = () => new Date().toISOString();
  const readable = (date) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
  const required = (value, label) => { if (!String(value || '').trim()) throw new Error(`Preencha o campo “${label}”.`); };
  const history = (entity, entityId, action, detail) => { const entries = db.list('history'); entries.unshift({ id: crypto.randomUUID(), entity, entityId, action, detail, createdAt: now() }); db.save('history', entries); };
  const normalizeTicket = (ticket) => ({ id: ticket.id, title: ticket.title || ticket.subject || 'Chamado sem título', description: ticket.description || '', category: ticket.category || 'Outros', priority: ticket.priority || 'Média', status: ticket.status || 'Aberto', requester: ticket.requester || 'Não informado', department: ticket.department || 'Não informado', technician: ticket.technician || '', equipmentId: ticket.equipmentId || ticket.equipment || '', createdAt: ticket.createdAt || now(), updatedAt: ticket.updatedAt || now() });
  const ticketInput = (data) => { ['title', 'description', 'category', 'priority', 'status', 'requester', 'department'].forEach((key) => required(data[key], ({ title: 'Título', description: 'Descrição', category: 'Categoria', priority: 'Prioridade', status: 'Status', requester: 'Solicitante', department: 'Departamento' })[key])); return { title: data.title.trim(), description: data.description.trim(), category: data.category, priority: data.priority, status: data.status, requester: data.requester.trim(), department: data.department.trim(), technician: data.technician.trim(), equipmentId: data.equipmentId || '' }; };
  function getTickets() { return db.list('tickets').map(normalizeTicket); }
  function saveTickets(items) { db.save('tickets', items); }
  const isRemote = () => api?.isConfigured();
  async function syncRemote() { if (!isRemote()) return { tickets: getTickets(), assets: getAssets() }; const [tickets, assets] = await Promise.all([api.readTickets(), api.readAssets()]); if (!Array.isArray(tickets) || !Array.isArray(assets)) throw new Error('O servidor retornou dados inválidos.'); const normalizedTickets = tickets.map(normalizeTicket); const normalizedAssets = assets.map((asset) => ({ ...asset, patrimony: asset.patrimony || asset.assetTag || '' })); saveTickets(normalizedTickets); db.save('assets', normalizedAssets); return { tickets: normalizedTickets, assets: normalizedAssets }; }
  async function createTicket(data) {
    const input = ticketInput(data);
    if (isRemote()) {
      const remoteTickets = await api.readTickets();
      if (!Array.isArray(remoteTickets)) throw new Error('Não foi possível atualizar os chamados antes do cadastro.');
      saveTickets(remoteTickets.map(normalizeTicket));
    }
    const ticket = { id: db.nextId('ticket', 'HF'), ...input, createdAt: now(), updatedAt: now() };
    if (isRemote()) await api.createTicket(ticket);
    const items = getTickets(); items.unshift(ticket); saveTickets(items); history('Chamado', ticket.id, 'Chamado criado', ticket.title); return ticket;
  }
  async function updateTicket(id, data) { const items = getTickets(); const index = items.findIndex((item) => item.id === id); if (index < 0) throw new Error('Chamado não encontrado.'); const previous = items[index]; const next = { ...previous, ...ticketInput(data), updatedAt: now() }; if (isRemote()) await api.updateTicket(next); items[index] = next; saveTickets(items); history('Chamado', id, 'Chamado atualizado', next.title); if (previous.status !== next.status) history('Chamado', id, 'Status alterado', `${previous.status} → ${next.status}`); return next; }
  async function deleteTicket(id) { const ticket = getTickets().find((item) => item.id === id); if (!ticket) throw new Error('Chamado não encontrado.'); if (isRemote()) await api.deleteTicket(id); saveTickets(getTickets().filter((item) => item.id !== id)); history('Chamado', id, 'Chamado excluído', ticket.title); }
  const assetInput = (data) => { ['name', 'type', 'patrimony', 'department', 'responsible', 'status'].forEach((key) => required(data[key], ({ name: 'Nome', type: 'Tipo', patrimony: 'Patrimônio', department: 'Departamento', responsible: 'Responsável', status: 'Status' })[key])); return { name: data.name.trim(), type: data.type, patrimony: data.patrimony.trim(), brand: data.brand.trim(), model: data.model.trim(), department: data.department.trim(), responsible: data.responsible.trim(), status: data.status }; };
  function getAssets() { return db.list('assets'); }
  async function createAsset(data) {
    const input = assetInput(data);
    if (isRemote()) {
      const remoteAssets = await api.readAssets();
      if (!Array.isArray(remoteAssets)) throw new Error('Não foi possível atualizar os equipamentos antes do cadastro.');
      db.save('assets', remoteAssets.map((asset) => ({ ...asset, patrimony: asset.patrimony || asset.assetTag || '' })));
    }
    const asset = { id: db.nextId('asset', 'EQ'), ...input, createdAt: now(), updatedAt: now() };
    if (isRemote()) await api.createAsset(asset);
    const items = getAssets(); items.unshift(asset); db.save('assets', items); history('Equipamento', asset.id, 'Equipamento cadastrado', asset.name); return asset;
  }
  async function updateAsset(id, data) { const items = getAssets(); const index = items.findIndex((item) => item.id === id); if (index < 0) throw new Error('Equipamento não encontrado.'); const asset = { ...items[index], ...assetInput(data), updatedAt: now() }; if (isRemote()) await api.updateAsset(asset); items[index] = asset; db.save('assets', items); history('Equipamento', id, 'Equipamento atualizado', asset.name); return asset; }
  async function deleteAsset(id) { const asset = getAssets().find((item) => item.id === id); if (!asset) throw new Error('Equipamento não encontrado.'); if (isRemote()) await api.deleteAsset(id); db.save('assets', getAssets().filter((item) => item.id !== id)); const tickets = getTickets().map((ticket) => ticket.equipmentId === id ? { ...ticket, equipmentId: '', updatedAt: now() } : ticket); saveTickets(tickets); history('Equipamento', id, 'Equipamento excluído', asset.name); }
  function sla(ticket) { const hours = SLA_HOURS[ticket.priority] || 24; const deadline = new Date(new Date(ticket.createdAt).getTime() + hours * 3600000); if (['Concluído', 'Cancelado'].includes(ticket.status)) return { hours, deadline, state: 'closed', label: 'Encerrado' }; const remaining = deadline - new Date(); const state = remaining < 0 ? 'late' : remaining <= hours * 3600000 * .25 ? 'near' : 'within'; return { hours, deadline, state, label: state === 'late' ? 'Atrasado' : state === 'near' ? 'Próximo do vencimento' : 'Dentro do prazo' }; }
  function dashboard() { const tickets = getTickets(); const active = tickets.filter((ticket) => !['Concluído', 'Cancelado'].includes(ticket.status)); const days = Array.from({ length: 7 }, (_, i) => { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - i)); return { date, count: tickets.filter((ticket) => new Date(ticket.createdAt) >= date && new Date(ticket.createdAt) < new Date(date.getTime() + 86400000)).length }; }); return { open: tickets.filter((ticket) => ticket.status === 'Aberto').length, progress: tickets.filter((ticket) => ticket.status === 'Em andamento').length, completed: tickets.filter((ticket) => ticket.status === 'Concluído').length, late: active.filter((ticket) => sla(ticket).state === 'late').length, days, recent: tickets.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4) }; }
  return { SLA_HOURS, readable, isRemote, syncRemote, getTickets, createTicket, updateTicket, deleteTicket, getAssets, createAsset, updateAsset, deleteAsset, getHistory: () => db.list('history'), dashboard, sla };
})();
