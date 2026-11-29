# Changelog

## [Não publicado] - 2026-11-28

### Configurado e testado

- Planilha `HelpFlow_Database` no Google Sheets com as quatro abas documentadas.
- Oito cenários CRUD no Make para chamados e equipamentos.
- Conexão Google Sheets validada e mapeamentos corrigidos para dados reais dos webhooks.
- Respostas JSON após confirmação das operações no Google Sheets.
- Leituras com arrays JSON válidos e estado vazio representado por `[]`.
- Testes ponta a ponta dos oito cenários com registros sintéticos removidos ao final.
- Intermediário Node.js sem dependências externas, com sessão HttpOnly, validação, timeout, limite de requisições e cabeçalhos de segurança.
- Interface conectada ao intermediário, com login, sincronização e confirmação remota antes das alterações locais.
- Teste automatizado do intermediário com Make simulado: autenticação, autorização, validação, encaminhamento e proteção de arquivos.
- Respostas padronizadas nos oito cenários: `400 VALIDATION_ERROR`, `404 NOT_FOUND` e `500 INTERNAL_ERROR`, conforme a operação.
- Intermediário ajustado para preservar os códigos seguros retornados pelo Make.
- Ciclo sintético pós-correção validado: criação `201`, atualização `200`, exclusão `200`, leitura `200`, JSON válido e remoção dos registros de teste.
- Oito cenários antigos consolidados em dois cenários ativos: `TICKETS-CRUD` e `ASSETS-CRUD`, compatíveis com o limite do plano gratuito.
- Intermediário atualizado para enviar a ação CRUD automaticamente e aceitar duas URLs privadas de webhook.
- Integração consolidada validada ponta a ponta pelo intermediário local, com registros sintéticos removidos após o teste.
- PWA publicada publicamente em HTTPS no endereço documentado no README e no guia PWA.
- Link público validado para página principal, manifest, Service Worker, página offline e ícone PWA.

### Pendente

- Implantação HTTPS e configuração das variáveis privadas no ambiente publicado.
- Teste completo pelo navegador com os cenários Make ativos.
- Histórico remoto automático na aba `HISTORICO`.
- Ativação conjunta limitada pelo plano gratuito do Make.

## [Não publicado] - 2026-11-27

### Adicionado

- HelpFlow como Service Desk com chamados, ativos, histórico e SLA demonstrativo local.
- Busca, filtros, ordenação, validações, confirmações de exclusão e indicadores calculados.
- Camadas de dados, serviços e interface.
- Preparação segura para Make/Google Sheets, com configuração sem segredos, timeout e estados de comunicação.
- PWA com manifest, ícones, instalação, cache de arquivos estáticos e fallback offline.
- Documentação de Make, PWA, execução e relatório acadêmico HelpFlow.
- Modelo de relatório gerável em `output/pdf/entrega_helpflow_modelo.pdf`.

### Alterado

- Interface anterior transformada em HelpFlow, com layout responsivo para desktop e celular.
- Script de geração de relatório adaptado para HelpFlow.

### Não configurado na versão de 27/11/2026

- Webhooks Make, planilha Google Sheets, hospedagem HTTPS e builds Capacitor.

### Confirmado

- Protótipo público do HelpFlow no Figma registrado na documentação e no modelo de relatório.
