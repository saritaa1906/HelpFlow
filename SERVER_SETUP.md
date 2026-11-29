# Servidor seguro do HelpFlow

## Objetivo

O navegador nunca chama um webhook Make diretamente. O servidor HelpFlow autentica o acesso, valida os dados e mantém as duas URLs privadas dos cenários consolidados no ambiente do servidor.

## Requisitos

- Node.js 18 ou superior.
- Planilha e cenários Make já configurados.
- HTTPS obrigatório quando publicado.

## Configuração local

1. Copie `.env.example` para `.env` e não publique esse arquivo.
2. Defina uma senha forte em `HELPFLOW_ADMIN_PASSWORD`.
3. Gere um segredo aleatório longo para `HELPFLOW_SESSION_SECRET`.
4. Preencha as duas variáveis `HELPFLOW_WEBHOOK_TICKETS` e `HELPFLOW_WEBHOOK_ASSETS` com as URLs reais copiadas dos cenários consolidados no Make.
5. Carregue as variáveis no ambiente do processo. O servidor não lê `.env` automaticamente e não depende de bibliotecas externas.
6. Execute `npm start` e abra `http://localhost:8080`.
7. Em **Configurações**, informe a senha e use **Sincronizar**.

Para testar apenas o modo local, use um servidor estático; o arquivo público `runtime-config.js` mantém `mode: 'local'`.

## Rotas públicas do intermediário

| Método | Rota | Função |
| --- | --- | --- |
| GET | `/api/health` | Verifica o servidor sem revelar segredos |
| GET/POST/DELETE | `/api/session` | Consulta, cria e encerra a sessão |
| GET/POST | `/api/tickets` | Lista e cria chamados |
| POST | `/api/tickets/update` | Atualiza chamado |
| POST | `/api/tickets/delete` | Exclui chamado |
| GET/POST | `/api/assets` | Lista e cria equipamentos |
| POST | `/api/assets/update` | Atualiza equipamento |
| POST | `/api/assets/delete` | Exclui equipamento |

## Proteções implementadas

- Cookie de sessão `HttpOnly` e `SameSite=Strict`; `Secure` em produção.
- Segredo assinado e validade configurável.
- Validação e limites para todos os campos recebidos.
- Limite de tamanho do corpo, timeout do Make e limite por endereço de origem.
- CORS restrito e rejeição de origens não autorizadas.
- Política de conteúdo e outros cabeçalhos de segurança.
- Lista explícita de arquivos públicos: `.env`, código do servidor e documentação não são servidos.
- Respostas sem detalhes internos ou URLs privadas.

## Publicação

Hospede o projeto em um serviço capaz de executar Node.js, configure as variáveis no painel privado e use `NODE_ENV=production`. O arquivo `render.yaml` já prepara o HelpFlow para uma implantação como Web Service no Render. Como a interface e a API são servidas pelo mesmo endereço, nenhuma origem adicional é necessária; configure `HELPFLOW_ALLOWED_ORIGINS` apenas se outro domínio também for autorizado. Não grave segredos no Git, HTML, `config.js`, `runtime-config.js` ou Service Worker.

O plano Make usado no projeto permite somente dois cenários ativos simultaneamente. O HelpFlow já foi consolidado em `TICKETS-CRUD` e `ASSETS-CRUD`; configure `HELPFLOW_WEBHOOK_TICKETS` e `HELPFLOW_WEBHOOK_ASSETS` no ambiente privado. O servidor adiciona automaticamente `action: create`, `read`, `update` ou `delete` a cada solicitação.

## Testes

- `npm run check`: valida a sintaxe dos arquivos JavaScript.
- `npm test`: executa testes do intermediário com um Make simulado localmente, sem alterar a planilha real.

Antes da entrega, ative os cenários permitidos, entre pelo aplicativo publicado e registre evidências reais. Não considere a integração completa até testar o navegador, o servidor, o Make e o Google Sheets em sequência.
