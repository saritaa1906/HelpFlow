const TICKET_CATEGORIES = new Set(['Hardware', 'Software', 'Redes e conectividade', 'Impressoras e periféricos', 'Sistemas e aplicativos', 'Acessos e permissões', 'Outros']);
const TICKET_PRIORITIES = new Set(['Baixa', 'Média', 'Alta', 'Crítica']);
const TICKET_STATUSES = new Set(['Aberto', 'Em andamento', 'Aguardando', 'Concluído', 'Cancelado']);
const ASSET_TYPES = new Set(['Computadores', 'Notebooks', 'Monitores', 'Impressoras', 'Roteadores', 'Switches', 'Periféricos', 'Outros', 'Notebook', 'Computador', 'Monitor', 'Impressora', 'Roteador', 'Switch', 'Periférico']);
const ASSET_STATUSES = new Set(['Ativo', 'Em manutenção', 'Inativo']);

class ValidationError extends Error {
  constructor(message) { super(message); this.name = 'ValidationError'; this.status = 400; this.code = 'VALIDATION_ERROR'; }
}

const text = (value, name, { required = true, max = 5000 } = {}) => {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (required && !normalized) throw new ValidationError(`O campo ${name} é obrigatório.`);
  if (normalized.length > max) throw new ValidationError(`O campo ${name} excede o limite permitido.`);
  return normalized;
};

const choice = (value, name, allowed) => {
  const normalized = text(value, name, { max: 100 });
  if (!allowed.has(normalized)) throw new ValidationError(`Valor inválido para ${name}.`);
  return normalized;
};

const isoDate = (value, name) => {
  const normalized = text(value, name, { max: 64 });
  if (Number.isNaN(Date.parse(normalized))) throw new ValidationError(`Data inválida em ${name}.`);
  return normalized;
};

const identifier = (value, prefix) => {
  const normalized = text(value, 'id', { max: 40 });
  if (!new RegExp(`^${prefix}-[A-Z0-9-]+$`, 'i').test(normalized)) throw new ValidationError('Identificador inválido.');
  return normalized;
};

function ticket(input = {}) {
  return {
    id: identifier(input.id, 'HF'),
    title: text(input.title, 'title', { max: 100 }),
    description: text(input.description, 'description', { max: 5000 }),
    category: choice(input.category, 'category', TICKET_CATEGORIES),
    priority: choice(input.priority, 'priority', TICKET_PRIORITIES),
    status: choice(input.status, 'status', TICKET_STATUSES),
    requester: text(input.requester, 'requester', { max: 120 }),
    department: text(input.department, 'department', { max: 120 }),
    technician: text(input.technician, 'technician', { required: false, max: 120 }),
    equipmentId: text(input.equipmentId, 'equipmentId', { required: false, max: 40 }),
    createdAt: isoDate(input.createdAt, 'createdAt'),
    updatedAt: isoDate(input.updatedAt, 'updatedAt'),
  };
}

function asset(input = {}) {
  return {
    id: identifier(input.id, '(?:EQ|AT)'),
    name: text(input.name, 'name', { max: 120 }),
    type: choice(input.type, 'type', ASSET_TYPES),
    assetTag: text(input.assetTag, 'assetTag', { max: 80 }),
    brand: text(input.brand, 'brand', { required: false, max: 100 }),
    model: text(input.model, 'model', { required: false, max: 100 }),
    department: text(input.department, 'department', { max: 120 }),
    responsible: text(input.responsible, 'responsible', { max: 120 }),
    status: choice(input.status, 'status', ASSET_STATUSES),
    createdAt: isoDate(input.createdAt, 'createdAt'),
    updatedAt: isoDate(input.updatedAt, 'updatedAt'),
  };
}

function deletion(input = {}, prefix) { return { id: identifier(input.id, prefix) }; }

module.exports = { ValidationError, ticket, asset, deletion };

