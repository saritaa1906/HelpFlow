# HelpFlow PWA e uso móvel

## O que está configurado

- Manifest com nome, tema escuro, modo `standalone`, escopo local e metadados em português.
- Ícones vetoriais do HelpFlow, incluindo variante `maskable`.
- Service Worker que armazena **somente arquivos estáticos da aplicação**.
- Página offline para falhas de navegação sem conexão.
- Instalação acionada pelo navegador quando os critérios da plataforma são atendidos.
- Ajustes para toque, áreas mínimas de interação, barra segura do iPhone, formulários em 16px e navegação inferior em telas pequenas.

Os dados de chamados e equipamentos continuam no armazenamento local do navegador. Eles não são colocados no cache do Service Worker. Chamadas futuras de API também não são cacheadas.

## Publicação HTTPS

Link público validado: [https://helpflow-gestao-ti-20261128.optimistictide4.chatgpt.site](https://helpflow-gestao-ti-20261128.optimistictide4.chatgpt.site)

Em 28/11/2026, foram verificados pelo link público: página principal, manifest, Service Worker, página offline e ícone PWA — todos responderam com HTTP `200`. A publicação é uma demonstração estática em modo local; não expõe os webhooks Make nem as credenciais do servidor.

## Executar localmente

O Service Worker requer um contexto seguro: `https://` ou `http://localhost`. Abrir `index.html` diretamente pelo sistema de arquivos pode impedir a instalação e o funcionamento offline.

Com Node.js instalado, na pasta do projeto execute um servidor estático, por exemplo:

```powershell
npx serve .
```

Abra a URL local mostrada pelo comando. Para uso por outras pessoas, publique a mesma pasta em um host estático com HTTPS.

## Instalar como PWA

### Android e Chrome/Edge

1. Abra o HelpFlow pela URL HTTPS ou localhost.
2. Aguarde o carregamento completo.
3. Use o botão **Instalar** exibido no cabeçalho, ou o menu do navegador e a opção **Instalar aplicativo**.
4. Confirme a instalação. O app será aberto em janela própria, sem a barra tradicional do navegador.

**Validação pendente em aparelho real:** abra o link público em um Android, conclua a instalação e registre uma captura da tela inicial/ícone para evidência acadêmica.

### iPhone/iPad e Safari

1. Abra o site por HTTPS no Safari.
2. Toque em **Compartilhar**.
3. Escolha **Adicionar à Tela de Início**.
4. Confirme o nome HelpFlow e conclua.

O Safari usa seu próprio fluxo de instalação e pode não exibir o botão de instalação da aplicação.

**Validação pendente em aparelho real:** abra o link público no Safari do iPhone/iPad, use “Adicionar à Tela de Início” e registre uma captura da tela inicial/ícone.

## Verificação recomendada

1. Em DevTools, confira se o manifest é reconhecido e o Service Worker está ativo.
2. Instale a PWA e confirme o modo standalone.
3. Abra a tela inicial uma vez conectado.
4. Desative temporariamente a conexão e recarregue: a interface já aberta deve continuar disponível pelo shell estático. A página offline é usada como último recurso caso esse shell não esteja disponível.
5. Reative a conexão e atualize para receber a versão mais recente do cache estático.

## Possibilidade de usar Capacitor

O HelpFlow pode ser empacotado com Capacitor porque é uma aplicação web estática. Isso **não cria automaticamente** aplicativos nativos prontos para publicação: são necessários SDKs, assinatura, ícones nativos, testes em aparelho e as etapas de cada loja.

### Pré-requisitos

- Node.js LTS.
- Android Studio e Android SDK para Android.
- macOS, Xcode e conta Apple para iOS.
- Uma cópia versionada do projeto e um fluxo de build/publicação definido.

### Passos sugeridos

1. Instale o Capacitor no projeto:

```powershell
npm init -y
npm install @capacitor/core @capacitor/cli
npx cap init HelpFlow com.helpflow.app --web-dir .
```

2. Adicione cada plataforma necessária:

```powershell
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
```

3. Copie/sincronize os arquivos web e abra os projetos nativos:

```powershell
npx cap sync
npx cap open android
npx cap open ios
```

4. Configure ícones/splash nativos, permissões necessárias e URL segura da futura API.
5. Teste em emuladores e aparelhos reais, incluindo conexão instável, persistência local e retorno do aplicativo ao primeiro plano.
6. Gere builds assinados e siga as exigências do Google Play e App Store.

Antes de adicionar Capacitor, defina uma estratégia para os dados: o armazenamento local é adequado apenas para o protótipo. Produção deve usar autenticação, API segura e sincronização de dados.
