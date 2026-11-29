window.HelpFlowStore = (() => {
  const KEYS = { tickets: 'helpflow-tickets-v2', assets: 'helpflow-assets-v1', history: 'helpflow-history-v1', counters: 'helpflow-counters-v1' };
  const read = (key, fallback) => { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const list = (type) => read(KEYS[type], []);
  const save = (type, records) => write(KEYS[type], records);
  function nextId(type, prefix) {
    const records = type === 'ticket' ? list('tickets') : list('assets');
    const highestExisting = records.reduce((highest, record) => {
      const match = new RegExp(`^${prefix}-(\\d+)$`).exec(String(record.id || ''));
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    const counters = read(KEYS.counters, {});
    counters[type] = Math.max(Number(counters[type] || 0), highestExisting) + 1;
    write(KEYS.counters, counters);
    return `${prefix}-${String(counters[type]).padStart(4, '0')}`;
  }
  return { list, save, nextId };
})();
