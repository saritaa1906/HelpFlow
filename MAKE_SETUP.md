# Integração HelpFlow, Make e Google Sheets

## Estado atual

Em 28/11/2026, a planilha `HelpFlow_Database` foi criada no Google Sheets. Para adequação ao plano gratuito, o CRUD foi consolidado nos dois cenários ativos `TICKETS-CRUD` e `ASSETS-CRUD`, que recebem a ação no JSON e executam criar, listar, atualizar ou excluir.

Os dois cenários consolidados estão **ativos**. Os oito cenários antigos foram preservados como referência histórica, porém permanecem desativados e não são mais necessários para o funcionamento normal. O projeto inclui um intermediário seguro em `server/`, mas ele só entra em modo remoto quando iniciado com as variáveis privadas configuradas.

Situação comprovada:

- Planilha com as abas `CHAMADOS`, `EQUIPAMENTOS`, `HISTORICO` e `CATEGORIAS`.
- Cenários consolidados `TICKETS-CRUD` e `ASSETS-CRUD` ativos, um webhook para cada recurso.
- Conexão Google dos módulos com estado saudável no Make.
- CRUD completo de chamados e equipamentos testado nos dois cenários consolidados, diretamente no Make e pelo intermediário HelpFlow, com respostas HTTP e conferência posterior por leitura.
- Nenhuma execução incompleta armazenada ao fim dos testes.
- Registros sintéticos `HF-TESTE-MAKE`, `HF-TESTE-FINAL` e `AT-TESTE-MAKE` removidos.

Ainda não concluído:

- Implantação do intermediário em um endereço HTTPS público.
- Preenchimento das duas URLs dos cenários consolidados no ambiente privado do servidor.
- Teste completo do navegador até Make/Google Sheets com os cenários necessários ativos.
- Gravação automática dos eventos remotos na aba `HISTORICO`; o histórico local do aplicativo continua funcional.
- Uso remoto da aba `CATEGORIAS`; ela está preparada como tabela de configuração.

> Não exponha tokens, URLs privadas ou chaves de conta do Google no navegador. Para produção, use um intermediário seguro (por exemplo, uma API/serverless própria) entre o HelpFlow e o Make. Esse intermediário autentica o usuário, valida dados, guarda os segredos e chama os webhooks do Make.

## Planilha: `HelpFlow_Database`

Crie uma planilha Google com estas abas e a primeira linha exatamente como cabeçalho.

### CHAMADOS

`id, title, description, category, priority, status, requester, department, technician, equipmentId, createdAt, updatedAt`

### EQUIPAMENTOS

`id, name, type, assetTag, brand, model, department, responsible, status, createdAt, updatedAt`

### HISTORICO

`id, ticketId, eventType, description, actor, createdAt`

### CATEGORIAS

`id, name, description, active`

Use datas em ISO 8601, por exemplo `2026-11-27T18:30:00.000Z`. O campo `active` pode usar `TRUE`/`FALSE`.

## Cenários no Make

O uso atual é composto por apenas dois cenários. Cada um usa **Webhooks > Custom webhook**, um roteador por `action`, módulos do **Google Sheets** e **Webhooks > Webhook response** com `Content-Type: application/json`.

| Cenário | Entrada | Ação Google Sheets | Resposta esperada |
| --- | --- | --- | --- |
| Cenário | Valores de `action` | Ação Google Sheets | Resposta esperada |
| --- | --- | --- | --- |
| TICKETS-CRUD | `create`, `read`, `update`, `delete` | CRUD na aba `CHAMADOS` | `201`, array `200`, sucesso `200` ou `404` |
| ASSETS-CRUD | `create`, `read`, `update`, `delete` | CRUD na aba `EQUIPAMENTOS` | `201`, array `200`, sucesso `200` ou `404` |

### Configuração aplicada e referência de manutenção

1. Crie um webhook customizado para `TICKETS-CRUD` e outro para `ASSETS-CRUD`.
2. Use **Run once** e envie um JSON de exemplo para Make reconhecer a estrutura.
3. Conecte a conta Google autorizada a acessar somente a planilha necessária.
4. Para criação, use **Add a row**. Para leitura, use **Search rows** ou **Get range values**. Para atualização/exclusão, primeiro localize a linha pelo campo `id` e use o número da linha retornado.
5. A gravação remota em `HISTORICO` ainda deve ser adicionada. Sugestão de `eventType`: `created`, `updated`, `status_changed` ou `deleted`.
6. Finalize com **Webhook response**. Use código HTTP `200` apenas após a ação da planilha confirmar êxito. O intermediário valida os campos antes de chamar o Make; atualização e exclusão respondem `404` quando o ID não existe.
7. Teste criação, leitura, atualização e exclusão no Make antes de ativar o cenário.

## Contratos JSON

### TICKETS-CRUD

```json
{
  "action": "create",
  "id": "HF-0001",
  "title": "Computador não inicia",
  "description": "A tela permanece apagada.",
  "category": "Hardware",
  "priority": "Alta",
  "status": "Aberto",
  "requester": "Nome do solicitante",
  "department": "Financeiro",
  "technician": "",
  "equipmentId": "EQ-0001",
  "createdAt": "2026-11-27T18:30:00.000Z",
  "updatedAt": "2026-11-27T18:30:00.000Z"
}
```

Para leitura, envie somente `{ "action": "read" }`. Para atualizar, use `"action": "update"`; para excluir, `{ "action": "delete", "id": "HF-0001" }`.

### ASSETS-CRUD

```json
{
  "action": "create",
  "id": "EQ-0001",
  "name": "Notebook da recepção",
  "type": "Notebooks",
  "assetTag": "PAT-001",
  "brand": "Marca",
  "model": "Modelo",
  "department": "Recepção",
  "responsible": "Nome do responsável",
  "status": "Ativo",
  "createdAt": "2026-11-27T18:30:00.000Z",
  "updatedAt": "2026-11-27T18:30:00.000Z"
}
```

Para leitura, envie somente `{ "action": "read" }`. Para atualizar, use `"action": "update"`; para excluir, `{ "action": "delete", "id": "EQ-0001" }`.

### Exclusão

```json
{ "action": "delete", "id": "HF-0001" }
```

### Respostas de sucesso e erro

```json
{ "success": true, "id": "HF-0001" }
```

```json
{ "success": false, "message": "Descrição segura do problema", "code": "VALIDATION_ERROR" }
```

## Conexão segura com o HelpFlow

O `api.js` contém timeout, cancelamento, estados de carregamento/erro e autenticação por sessão. O servidor entrega a configuração remota dinamicamente; nenhum endereço Make é enviado ao navegador.

1. Copie `.env.example` para um arquivo privado no servidor.
2. Configure senha, segredo de sessão, origens permitidas e somente as duas URLs Make: `HELPFLOW_WEBHOOK_TICKETS` e `HELPFLOW_WEBHOOK_ASSETS`.
3. Inicie com `npm start`; `runtime-config.js` passa automaticamente a interface para modo remoto.
4. Entre em **Configurações**, sincronize e faça os testes CRUD. A interface só altera o cache e mostra sucesso após `success: true` do servidor.
5. Consulte `SERVER_SETUP.md` para os endpoints, medidas de segurança e publicação.

## Checklist antes de ativar

- [x] Planilha criada com quatro abas e cabeçalhos corretos.
- [x] Dois cenários CRUD consolidados criados e ativos no plano gratuito.
- [x] Operações CRUD válidas testadas no Make e no Google Sheets.
- [x] Respostas de sucesso em JSON e estados vazios de leitura validados.
- [x] Respostas JSON específicas para validação inválida (`400`) e IDs inexistentes (`404`).
- [x] Tratamento de falhas do Google Sheets com resposta genérica `500`, sem detalhes sensíveis.
- [x] Ciclo sintético de criação, atualização, exclusão, leitura e `404` executado nos dois cenários; registros de teste removidos.
- [x] Teste ponta a ponta local do intermediário até os dois cenários: login `200`, criação `201` e exclusão `200` para chamados e equipamentos.
- [ ] Registro remoto de eventos na aba `HISTORICO`.
- [x] Intermediário seguro implementado com autenticação, validação, timeout e CORS restrito.
- [x] Cliente conectado ao intermediário e confirmação remota exigida antes de sucesso.
- [ ] URLs reais configuradas no ambiente de hospedagem, fora do repositório.
- [ ] Teste ponta a ponta do navegador até o intermediário e o Make.
