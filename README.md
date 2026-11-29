# HelpFlow

Service Desk responsivo e instalável para gestão de chamados e equipamentos de TI, com funcionamento local e integração segura opcional com Make/Google Sheets.

## Executar

### Modo local

Para testar a PWA sem integração externa, sirva a pasta em `http://localhost` ou HTTPS. Com Node.js, execute `npx serve .` e abra a URL informada. Nesse modo, os dados ficam no `localStorage`.

### Modo integrado

O intermediário seguro já faz parte do projeto. Copie `.env.example` para `.env` **somente no servidor**, preencha as duas URLs privadas dos cenários consolidados, a senha e o segredo de sessão, carregue as variáveis no ambiente e execute `npm start`. Abra `http://localhost:8080`, acesse **Configurações** e entre com a senha definida. Instruções detalhadas: `SERVER_SETUP.md`.

## Link público

O protótipo PWA público está disponível em [HelpFlow — Gestão Inteligente de Chamados de TI](https://helpflow-gestao-ti-20261128.optimistictide4.chatgpt.site). Ele usa HTTPS e foi publicado em modo local demonstrativo: os dados ficam no navegador do visitante. A integração Make/Google Sheets não foi incluída nessa publicação pública porque os webhooks e segredos devem permanecer apenas no intermediário seguro.

## Funcionalidades

- CRUD de chamados com filtros, busca e ordenação.
- CRUD de equipamentos e associação aos chamados.
- Histórico local de criações, edições, alterações de status e exclusões.
- Indicadores calculados pelos registros disponíveis.
- SLA demonstrativo por prioridade: Crítica (4h), Alta (8h), Média (24h) e Baixa (48h). Essas regras não representam SLA contratado.
- Planilha Google e dois cenários Make CRUD consolidados, configurados e testados com dados sintéticos.
- Intermediário Node.js autenticado, com validação, timeout, limite de requisições e URLs privadas apenas no servidor.
- Sincronização com confirmação do servidor antes de exibir sucesso.

## Organização do código

- `data.js`: armazenamento local e geração de identificadores.
- `services.js`: validações, CRUD, SLA, histórico e indicadores.
- `app.js`: renderização e interações da interface.
- `config.js`: configuração pública de ambiente, sem segredos.
- `api.js`: cliente HTTP com timeout, erros e estados de sincronização.
- `server/`: intermediário seguro entre navegador e Make.
- `SERVER_SETUP.md`: configuração, execução e publicação do intermediário.
- `MAKE_SETUP.md`: estrutura da planilha, cenários Make e contratos JSON.
- `PWA_SETUP.md`: execução, instalação, offline e próximos passos com Capacitor.

## Figma

- [Protótipo navegável do HelpFlow](https://www.figma.com/proto/xBmyDHxcVykAiKq2O40EDk/HelpFlow?node-id=0-1&t=O4zlp9rdadpUkyDk-1) — indicado para a apresentação e a entrega acadêmica.
- [Arquivo de design do HelpFlow](https://www.figma.com/design/xBmyDHxcVykAiKq2O40EDk/HelpFlow?node-id=0-1&t=O4zlp9rdadpUkyDk-1) — indicado para edição das telas no Figma.

## Observação

Em modo local, apagar os dados do navegador remove os registros. Em modo integrado, o Google Sheets é a fonte remota e o navegador mantém apenas uma cópia local para a interface. Os webhooks nunca devem ser colocados em arquivos públicos.

## Verificação final

As operações locais e os dois cenários Make/Google Sheets consolidados foram testados com registros sintéticos posteriormente removidos. O intermediário foi testado automaticamente com servidor Make simulado: autenticação, bloqueio sem sessão, validação, encaminhamento, confirmação e proteção de arquivos privados. Ainda faltam o teste completo pelo navegador até o intermediário publicado, dispositivos físicos e aplicativos nativos.
