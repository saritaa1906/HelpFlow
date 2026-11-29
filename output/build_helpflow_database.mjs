import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SpreadsheetFile, Workbook } from 'file:///C:/Users/Sara%20Martins/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs';

const outputPath = new URL('./HelpFlow_Database.xlsx', import.meta.url);
const workbook = Workbook.create();
const purple = '#7C5CFC';
const dark = '#111827';
const surface = '#1F2937';
const white = '#F9FAFB';
const muted = '#9CA3AF';
const cyan = '#22D3EE';
const font = 'Arial';

const definitions = [
  {
    name: 'CHAMADOS',
    headers: ['id', 'title', 'description', 'category', 'priority', 'status', 'requester', 'department', 'technician', 'equipmentId', 'createdAt', 'updatedAt'],
    widths: [90, 180, 260, 170, 90, 120, 150, 140, 150, 110, 155, 155],
  },
  {
    name: 'EQUIPAMENTOS',
    headers: ['id', 'name', 'type', 'assetTag', 'brand', 'model', 'department', 'responsible', 'status', 'createdAt', 'updatedAt'],
    widths: [90, 190, 120, 110, 110, 140, 140, 150, 120, 155, 155],
  },
  {
    name: 'HISTORICO',
    headers: ['id', 'ticketId', 'eventType', 'description', 'actor', 'createdAt'],
    widths: [100, 100, 130, 320, 150, 155],
  },
  {
    name: 'CATEGORIAS',
    headers: ['id', 'name', 'description', 'active'],
    widths: [100, 210, 340, 90],
  },
];

for (const definition of definitions) {
  const sheet = workbook.worksheets.add(definition.name);
  sheet.showGridLines = false;
  sheet.freezePanes.freezeRows(1);
  const lastColumn = String.fromCharCode(64 + definition.headers.length);
  const header = sheet.getRange(`A1:${lastColumn}1`);
  header.values = [definition.headers];
  header.format = {
    fill: purple,
    font: { name: font, size: 10, bold: true, color: white },
    horizontalAlignment: 'center',
    verticalAlignment: 'center',
    rowHeightPx: 34,
    borders: { preset: 'outside', style: 'thin', color: dark },
  };
  const body = sheet.getRange(`A2:${lastColumn}2000`);
  body.format = {
    fill: dark,
    font: { name: font, size: 10, color: white },
    verticalAlignment: 'center',
  };
  definition.widths.forEach((width, index) => {
    sheet.getRangeByIndexes(0, index, 2000, 1).format.columnWidthPx = width;
  });
  sheet.tabColor = definition.name === 'CHAMADOS' ? purple : definition.name === 'EQUIPAMENTOS' ? cyan : surface;
}

const categories = workbook.worksheets.getItem('CATEGORIAS');
categories.getRange('A2:D8').values = [
  ['CAT-001', 'Hardware', 'Componentes físicos e dispositivos', true],
  ['CAT-002', 'Software', 'Programas e sistemas operacionais', true],
  ['CAT-003', 'Redes e conectividade', 'Acesso à rede e comunicação', true],
  ['CAT-004', 'Impressoras e periféricos', 'Impressoras e dispositivos periféricos', true],
  ['CAT-005', 'Sistemas e aplicativos', 'Sistemas corporativos e aplicativos', true],
  ['CAT-006', 'Acessos e permissões', 'Contas, perfis e autorizações', true],
  ['CAT-007', 'Outros', 'Solicitações não classificadas nas demais categorias', true],
];
categories.getRange('A2:D8').format = {
  fill: '#1F2937',
  font: { name: font, size: 10, color: white },
  verticalAlignment: 'center',
};
categories.getRange('D2:D8').format.horizontalAlignment = 'center';
categories.getRange('A10:D10').values = [['Configuração demonstrativa', 'Categorias definidas pelo HelpFlow', 'Podem ser alteradas após validação do processo de suporte', '']];
categories.getRange('A10:D10').format = {
  fill: '#273449',
  font: { name: font, size: 9, italic: true, color: muted },
};

workbook.recalculate();
const inspect = await workbook.inspect({ kind: 'sheet,table', maxChars: 4000, tableMaxRows: 10, tableMaxCols: 12 });
console.log(inspect.ndjson);
const errorScan = await workbook.inspect({
  kind: 'match',
  searchTerm: '#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',
  options: { useRegex: true, maxResults: 100 },
  summary: 'final formula error scan',
});
console.log(errorScan.ndjson);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(fileURLToPath(outputPath));
console.log(fileURLToPath(outputPath));
