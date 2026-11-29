
(() => {
  const service = window.HelpFlowService;
  const api = window.HelpFlowApi;
  const $ = (id) => document.getElementById(id);

  const views = [
    'dashboard', 'tickets', 'form', 'detail',
    'assets', 'assetForm', 'history', 'settings'
  ];

  let confirmAction = null;

  const esc = (value) => {
    const node = document.createElement('div');
    node.textContent = value || '';
    return node.innerHTML;
  };

  const statusClass = (status) => ({
    'Aberto': 'status-open',
    'Em andamento': 'status-working',
    'Aguardando': 'status-waiting',
    'Concluído': 'status-done',
    'Cancelado': 'status-cancelled'
  })[status] || 'status-open';

  const assetName = (id) =>
    service.getAssets().find((asset) => asset.id === id)?.name ||
    'Equipamento removido';

  function toast(message, error = false) {
    const node = $('toast');
    node.textContent = message;
    node.classList.toggle('error', error);
    node.classList.remove('hidden');

    clearTimeout(window.helpflowToast);

    window.helpflowToast = setTimeout(
      () => node.classList.add('hidden'),
      3200
    );
  }

  function showView(name) {
    views.forEach((view) =>
      $(`${view}View`).classList.toggle('active', view === name)
    );

    document.querySelectorAll('[data-nav]').forEach((item) =>
      item.classList.toggle('active', item.dataset.nav === name)
    );

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function priorityWeight(priority) {
    return ({
      'Crítica': 4,
      'Alta': 3,
      'Média': 2,
      'Baixa': 1
    })[priority] || 0;
  }

  function renderDashboard() {
    const data = service.dashboard();

    $('openCount').textContent = data.open;
    $('progressCount').textContent = data.progress;
    $('completedCount').textContent = data.completed;
    $('lateCount').textContent = data.late;

    const max = Math.max(
      1,
      ...data.days.map((day) => day.count)
    );

    $('chart').innerHTML = data.days.map((day) => `
      <div class="bar-col">
        <span>${day.count || ''}</span>
        <i style="height:${Math.max(5, day.count / max * 118)}px"></i>
        <small>
          ${day.date.toLocaleDateString('pt-BR', {
            weekday: 'narrow'
          })}
        </small>
      </div>
    `).join('');

    $('recentTickets').innerHTML = data.recent.length
      ? data.recent.map(ticketCard).join('')
      : `
        <div class="empty-inline">
          <span>◫</span>
          <div>
            <strong>Nenhum chamado registrado</strong>
            <p>Abra o primeiro chamado para iniciar o acompanhamento.</p>
          </div>
          <button class="button secondary" data-action="new-ticket">
            Criar chamado
          </button>
        </div>
      `;
  }

  function ticketCard(ticket) {
    const sla = service.sla(ticket);

    return `
      <article class="ticket-row">
        <span class="ticket-symbol">◫</span>

        <div class="ticket-main">
          <h2>${esc(ticket.title)}</h2>
          <p>
            ${esc(ticket.id)} ·
            ${esc(ticket.requester)} ·
            ${esc(ticket.category)}
          </p>
        </div>

        <span class="sla ${sla.state}">
          ${sla.label}
        </span>

        <span class="pill ${statusClass(ticket.status)}">
          ${esc(ticket.status)}
        </span>

        <button
          class="text-button"
          data-action="details"
          data-id="${ticket.id}">
          Ver
        </button>
      </article>
    `;
  }

  function renderTickets() {
    const search = $('ticketSearch')
      .value.trim().toLocaleLowerCase('pt-BR');

    const filters = {
      status: $('statusFilter').value,
      priority: $('priorityFilter').value,
      category: $('categoryFilter').value
    };

    let tickets = service.getTickets().filter((ticket) =>
      (
        !search ||
        `${ticket.id} ${ticket.title} ${ticket.requester}`
          .toLocaleLowerCase('pt-BR').includes(search)
      ) &&
      (!filters.status || ticket.status === filters.status) &&
      (!filters.priority || ticket.priority === filters.priority) &&
      (!filters.category || ticket.category === filters.category)
    );

    const sort = $('sortTickets').value;

    tickets.sort((a, b) =>
      sort === 'oldest'
        ? a.createdAt.localeCompare(b.createdAt)
        : sort === 'priority'
          ? priorityWeight(b.priority) - priorityWeight(a.priority)
          : sort === 'created'
            ? b.createdAt.localeCompare(a.createdAt)
            : b.updatedAt.localeCompare(a.updatedAt)
    );

    $('ticketList').innerHTML = tickets.length
      ? tickets.map(ticketCard).join('')
      : `
        <article class="panel empty-state">
          <span>◫</span>

          <h2>
            ${service.getTickets().length
              ? 'Nenhum chamado encontrado'
              : 'Sua central está vazia'}
          </h2>

          <p>
            ${service.getTickets().length
              ? 'Ajuste a busca ou os filtros selecionados.'
              : 'Registre a primeira solicitação para começar.'}
          </p>

          ${service.getTickets().length
            ? ''
            : '<button class="button primary" data-action="new-ticket">Abrir primeiro chamado</button>'}
        </article>
      `;
  }

  function setEquipmentOptions(value = '') {
    $('equipmentId').innerHTML = `
      <option value="">Nenhum equipamento selecionado</option>

      ${service.getAssets().map((asset) => `
        <option value="${asset.id}">
          ${esc(asset.id)} — ${esc(asset.name)}
        </option>
      `).join('')}
    `;

    $('equipmentId').value = value;
  }

  function openTicketForm(ticket) {
    $('ticketForm').reset();

    setEquipmentOptions(ticket?.equipmentId);

    [
      'ticketId', 'title', 'category', 'priority',
      'status', 'requester', 'department',
      'technician', 'description'
    ].forEach((key) => {
      const property = key === 'ticketId' ? 'id' : key;

      $(key).value =
        ticket?.[property] ||
        (key === 'status' ? 'Aberto' : '');
    });

    $('formEyebrow').textContent = ticket
      ? 'ATUALIZAR CHAMADO'
      : 'NOVO CHAMADO';

    $('formTitle').textContent = ticket
      ? 'Atualize o chamado'
      : 'Como podemos ajudar?';

    showView('form');
  }

  function showTicketDetail(id) {
    const ticket = service.getTickets()
      .find((item) => item.id === id);

    if (!ticket) {
      return toast('Chamado não encontrado.', true);
    }

    const sla = service.sla(ticket);

    $('ticketDetail').innerHTML = `
      <article class="panel detail-card">

        <div class="detail-top">
          <div>
            <p class="eyebrow">${esc(ticket.id)}</p>
            <h1>${esc(ticket.title)}</h1>
          </div>

          <span class="pill ${statusClass(ticket.status)}">
            ${esc(ticket.status)}
          </span>
        </div>

        <div class="detail-meta">
          <span class="meta-tag">
            ${esc(ticket.category)}
          </span>

          <span class="meta-tag">
            Prioridade ${esc(ticket.priority)}
          </span>

          <span class="sla ${sla.state}">
            ${sla.label} · regra demonstrativa de ${sla.hours}h
          </span>
        </div>

        <div class="detail-grid">

          <div>
            <small>SOLICITANTE</small>
            <strong>${esc(ticket.requester)}</strong>
          </div>

          <div>
            <small>DEPARTAMENTO</small>
            <strong>${esc(ticket.department)}</strong>
          </div>

          <div>
            <small>TÉCNICO</small>
            <strong>
              ${esc(ticket.technician || 'Não atribuído')}
            </strong>
          </div>

          <div>
            <small>EQUIPAMENTO</small>
            <strong>
              ${esc(ticket.equipmentId
                ? assetName(ticket.equipmentId)
                : 'Não relacionado')}
            </strong>
          </div>

          <div>
            <small>CRIADO EM</small>
            <strong>${service.readable(ticket.createdAt)}</strong>
          </div>

          <div>
            <small>ATUALIZADO EM</small>
            <strong>${service.readable(ticket.updatedAt)}</strong>
          </div>

        </div>

        <div>
          <p class="eyebrow">DESCRIÇÃO</p>
          <div class="detail-content">
            ${esc(ticket.description)}
          </div>
        </div>

        <div class="detail-actions">

          <button
            class="button secondary"
            data-action="edit-ticket"
            data-id="${ticket.id}">
            Editar chamado
          </button>

          <button
            class="button danger"
            data-action="delete-ticket"
            data-id="${ticket.id}">
            Excluir
          </button>

        </div>

      </article>
    `;

    showView('detail');
  }

  function renderAssets() {
    const query = $('assetSearch')
      .value.trim().toLocaleLowerCase('pt-BR');

    const status = $('assetStatusFilter').value;

    const assets = service.getAssets().filter((asset) =>
      (!status || asset.status === status) &&
      (
        !query ||
        `${asset.id} ${asset.name} ${asset.patrimony} ${asset.responsible}`
          .toLocaleLowerCase('pt-BR').includes(query)
      )
    );

    $('assetList').innerHTML = assets.length
      ? assets.map((asset) => `
        <article class="ticket-row">

          <span class="ticket-symbol asset">▣</span>

          <div class="ticket-main">
            <h2>${esc(asset.name)}</h2>
            <p>
              ${esc(asset.id)} ·
              ${esc(asset.type)} ·
              Patrimônio ${esc(asset.patrimony)}
            </p>
          </div>

          <span class="pill asset-${String(asset.status ?? '').replaceAll(' ', '-').toLowerCase()}">
            ${esc(asset.status)}
          </span>

          <button
            class="text-button"
            data-action="edit-asset"
            data-id="${asset.id}">
            Editar
          </button>

          <button
            class="text-button danger-link"
            data-action="delete-asset"
            data-id="${asset.id}">
            Excluir
          </button>

        </article>
      `).join('')
      : `
        <article class="panel empty-state">
          <span>▣</span>

          <h2>
            ${service.getAssets().length
              ? 'Nenhum equipamento encontrado'
              : 'Inventário vazio'}
          </h2>

          <p>
            ${service.getAssets().length
              ? 'Ajuste sua busca ou filtro.'
              : 'Cadastre ativos para vinculá-los aos chamados.'}
          </p>

          <button
            class="button primary"
            data-action="new-asset">
            Cadastrar equipamento
          </button>
        </article>
      `;
  }

  function openAssetForm(asset) {
    $('assetForm').reset();

    [
      'assetId', 'assetName', 'assetType',
      'assetStatus', 'patrimony', 'assetDepartment',
      'brand', 'model', 'responsible'
    ].forEach((key) => {

      const property = ({
        assetId: 'id',
        assetName: 'name',
        assetType: 'type',
        assetStatus: 'status',
        assetDepartment: 'department'
      })[key] || key;

      $(key).value =
        asset?.[property] ||
        (key === 'assetStatus' ? 'Ativo' : '');
    });

    $('assetFormEyebrow').textContent = asset
      ? 'ATUALIZAR EQUIPAMENTO'
      : 'NOVO EQUIPAMENTO';

    $('assetFormTitle').textContent = asset
      ? 'Atualize o ativo'
      : 'Cadastrar ativo';

    showView('assetForm');
  }

  function renderHistory() {
    const entries = service.getHistory();

    $('historyList').innerHTML = entries.length
      ? entries.map((entry) => `
        <article class="panel history-item">

          <span>
            ${entry.entity === 'Chamado' ? '◫' : '▣'}
          </span>

          <div>
            <strong>${esc(entry.action)}</strong>

            <p>
              ${esc(entry.entity)}
              ${esc(entry.entityId)} ·
              ${esc(entry.detail)}
            </p>

            <small>
              ${service.readable(entry.createdAt)}
            </small>
          </div>

        </article>
      `).join('')
      : `
        <article class="panel empty-state">
          <span>◷</span>
          <h2>Ainda não há atividades</h2>
          <p>
            Criações, edições, alterações de status
            e exclusões aparecerão aqui.
          </p>
        </article>
      `;
  }

  function refresh() {
    renderDashboard();
    renderTickets();
    renderAssets();
    renderHistory();
  }

  function askDelete(kind, id) {
    confirmAction = { kind, id };

    $('confirmTitle').textContent =
      `Excluir ${kind === 'ticket' ? 'chamado' : 'equipamento'}?`;

    $('confirmText').textContent = kind === 'asset'
      ? 'Chamados associados deixarão de ter este equipamento vinculado.'
      : 'Esta ação remove o chamado deste dispositivo e não pode ser desfeita.';

    $('confirmDialog').showModal();
  }

  document.addEventListener('click', (event) => {
    const nav = event.target.closest('[data-nav]');
    const action = event.target.closest('[data-action]');

    if (nav) {
      showView(nav.dataset.nav);
      return;
    }

    if (!action) return;

    const { action: name, id } = action.dataset;

    if (name === 'new-ticket') {
      openTicketForm();
    }

    if (name === 'details') {
      showTicketDetail(id);
    }

    if (name === 'edit-ticket') {
      openTicketForm(
        service.getTickets().find((item) => item.id === id)
      );
    }

    if (name === 'delete-ticket') {
      askDelete('ticket', id);
    }

    if (name === 'new-asset') {
      openAssetForm();
    }

    if (name === 'edit-asset') {
      openAssetForm(
        service.getAssets().find((item) => item.id === id)
      );
    }

    if (name === 'delete-asset') {
      askDelete('asset', id);
    }
  });

  $('ticketForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const button = event.submitter;

    if (button) button.disabled = true;

    try {
      const data = Object.fromEntries([
        'title', 'description', 'category',
        'priority', 'status', 'requester',
        'department', 'technician', 'equipmentId'
      ].map((key) => [key, $(key).value]));

      const updated = $('ticketId').value;

      await (
        updated
          ? service.updateTicket(updated, data)
          : service.createTicket(data)
      );

      refresh();

      toast(
        updated
          ? 'Chamado atualizado com sucesso.'
          : 'Chamado criado com sucesso.'
      );

      showView('tickets');

    } catch (error) {
      toast(
        error.message || 'Não foi possível salvar o chamado.',
        true
      );

    } finally {
      if (button) button.disabled = false;
    }
  });

  $('assetForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const button = event.submitter;

    if (button) button.disabled = true;

    try {
      const data = {
        name: $('assetName').value,
        type: $('assetType').value,
        status: $('assetStatus').value,
        patrimony: $('patrimony').value,
        department: $('assetDepartment').value,
        brand: $('brand').value,
        model: $('model').value,
        responsible: $('responsible').value
      };

      const updated = $('assetId').value;

      await (
        updated
          ? service.updateAsset(updated, data)
          : service.createAsset(data)
      );

      refresh();

      toast(
        updated
          ? 'Equipamento atualizado com sucesso.'
          : 'Equipamento cadastrado com sucesso.'
      );

      showView('assets');

    } catch (error) {
      toast(
        error.message || 'Não foi possível salvar o equipamento.',
        true
      );

    } finally {
      if (button) button.disabled = false;
    }
  });

  [
    'ticketSearch', 'statusFilter', 'priorityFilter',
    'categoryFilter', 'sortTickets'
  ].forEach((id) =>
    $(id).addEventListener(
      id === 'ticketSearch' ? 'input' : 'change',
      renderTickets
    )
  );

  ['assetSearch', 'assetStatusFilter'].forEach((id) =>
    $(id).addEventListener(
      id === 'assetSearch' ? 'input' : 'change',
      renderAssets
    )
  );

  $('confirmDelete').onclick = async () => {
    const button = $('confirmDelete');

    button.disabled = true;

    try {
      if (confirmAction?.kind === 'ticket') {
        await service.deleteTicket(confirmAction.id);
      }

      if (confirmAction?.kind === 'asset') {
        await service.deleteAsset(confirmAction.id);
      }

      refresh();

      toast('Registro excluído com sucesso.');

      $('confirmDialog').close();

      showView(
        confirmAction?.kind === 'ticket'
          ? 'tickets'
          : 'assets'
      );

    } catch (error) {
      toast(
        error.message || 'Não foi possível excluir o registro.',
        true
      );

    } finally {
      button.disabled = false;
    }
  };

  $('cancelDelete').onclick = () =>
    $('confirmDialog').close();

  $('helpButton').onclick = () =>
    toast('Use os menus para gerenciar chamados e equipamentos.');

  window.addEventListener('helpflow:request', (event) => {
    const { state, error } = event.detail;

    const loading = $('loadingState');
    const sync = $('syncState');

    loading.classList.toggle('hidden', state !== 'loading');
    sync.classList.toggle('loading', state === 'loading');
    sync.classList.toggle('error', state === 'error');

    if (state === 'loading') {
      sync.lastChild.textContent = ' Sincronizando…';
    }

    if (state === 'success') {
      sync.lastChild.textContent = ' Dados sincronizados';
    }

    if (state === 'error') {
      sync.lastChild.textContent = ' Falha na sincronização';

      toast(
        error?.message || 'Não foi possível sincronizar os dados.',
        true
      );
    }

    if (
      state === 'idle' &&
      window.HelpFlowConfig.mode === 'local'
    ) {
      sync.lastChild.textContent = ' Dados neste dispositivo';
    }
  });

  // ==========================================
  // INSTALAÇÃO AUTOMÁTICA DO HELPFLOW
  // ==========================================

  let installPrompt;

  const mobile =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (
      navigator.platform === 'MacIntel' &&
      navigator.maxTouchPoints > 1
    );

  const ios =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (
      navigator.platform === 'MacIntel' &&
      navigator.maxTouchPoints > 1
    );

  const installed = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true;

  let dismissed = false;

  try {
    dismissed =
      sessionStorage.getItem('helpflowInstallDismissed') === 'true';
  } catch (_) {}

  const installDialog = document.createElement('dialog');

  installDialog.setAttribute(
    'aria-labelledby',
    'installHeading'
  );

  installDialog.style.cssText = `
    background: #111827;
    color: #ffffff;
    width: calc(100% - 40px);
    max-width: 380px;
    padding: 30px 24px;
    border: 1px solid #334155;
    border-radius: 24px;
    text-align: center;
    box-sizing: border-box;
    box-shadow: 0 20px 60px rgba(0,0,0,.4);
  `;

  installDialog.innerHTML = `
    <img
      src="./icons/helpflow-icon.svg"
      alt="HelpFlow"
      width="76"
      height="76"
      style="border-radius:18px;margin-bottom:16px;"
    >

    <h2
      id="installHeading"
      style="color:#ffffff;font-size:25px;margin:0 0 12px;">
      Instale o HelpFlow
    </h2>

    <p
      id="installInstructions"
      style="color:#cbd5e1;font-size:15px;line-height:1.6;margin-bottom:24px;">
      Gerencie seus chamados e equipamentos diretamente
      pela tela inicial do seu celular.
    </p>

    <div style="display:flex;flex-direction:column;gap:12px;">

      <button
        type="button"
        class="button primary"
        id="installNow"
        style="
          width:100%;
          padding:15px;
          border:none;
          border-radius:12px;
          background:#7c3aed;
          color:#ffffff;
          font-size:15px;
          font-weight:bold;
          cursor:pointer;
        ">
        Instalar aplicativo
      </button>

      <button
        type="button"
        class="button secondary"
        id="installLater"
        style="
          width:100%;
          padding:14px;
          border:1px solid #475569;
          border-radius:12px;
          background:transparent;
          color:#cbd5e1;
          font-size:14px;
          cursor:pointer;
        ">
        Continuar pelo navegador
      </button>

    </div>
  `;

  document.body.appendChild(installDialog);

  const showInstall = () => {
    if (!installed() && !installDialog.open) {
      installDialog.showModal();
    }
  };

  const dismissInstall = () => {
    dismissed = true;

    try {
      sessionStorage.setItem(
        'helpflowInstallDismissed',
        'true'
      );
    } catch (_) {}

    if (installDialog.open) {
      installDialog.close();
    }
  };

  installDialog.addEventListener('cancel', dismissInstall);

  $('installLater').onclick = dismissInstall;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();

    installPrompt = event;

    $('installButton').classList.remove('hidden');

    if (mobile && !dismissed) {
      showInstall();
    }
  });

  $('installNow').onclick = async () => {

    if (!installPrompt) {

      if (ios) {
        $('installInstructions').innerHTML = `
          <strong>Como instalar no iPhone:</strong><br><br>
          1. Abra este site no Safari.<br>
          2. Toque no botão Compartilhar.<br>
          3. Selecione Adicionar à Tela de Início.<br>
          4. Confirme em Adicionar.
        `;
      } else {
        $('installInstructions').innerHTML = `
          <strong>Como instalar no Android:</strong><br><br>
          1. Abra este site no Google Chrome.<br>
          2. Toque nos três pontos do navegador.<br>
          3. Selecione Instalar aplicativo ou
          Adicionar à tela inicial.<br>
          4. Confirme a instalação.
        `;
      }

      return;
    }

    const prompt = installPrompt;

    installPrompt = null;

    try {
      await prompt.prompt();

      const result = await prompt.userChoice;

      dismissInstall();

      if (result.outcome === 'accepted') {
        $('installButton').classList.add('hidden');

        toast('Instalação iniciada pelo navegador.');
      }

    } catch (_) {
      $('installInstructions').textContent =
        'Use o menu do navegador para adicionar o aplicativo à tela inicial.';
    }
  };

  $('installButton').onclick = showInstall;

  window.addEventListener('appinstalled', () => {
    installPrompt = null;

    dismissInstall();

    $('installButton').classList.add('hidden');

    toast('HelpFlow instalado neste dispositivo.');
  });

  if (mobile && !installed()) {
    $('installButton').classList.remove('hidden');

    setTimeout(() => {
      if (!dismissed) {
        showInstall();
      }
    }, 1200);
  }

  // ==========================================
  // SERVICE WORKER
  // ==========================================

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() =>
        toast('Não foi possível ativar os recursos offline.', true)
      );
  }

  // ==========================================
  // INTEGRAÇÃO COM MAKE E GOOGLE SHEETS
  // ==========================================

  function setIntegrationUi(authenticated = false) {
    const remote = window.HelpFlowConfig.mode === 'remote';

    $('integrationTitle').textContent = remote
      ? authenticated
        ? 'Make conectado'
        : 'Acesso necessário'
      : 'Modo local';

    $('integrationText').textContent = remote
      ? authenticated
        ? 'Dados sincronizados pelo intermediário seguro.'
        : 'Entre para acessar os dados do Google Sheets.'
      : 'Use o servidor HelpFlow para conectar ao Make.';

    $('loginForm').classList.toggle(
      'hidden',
      !remote || authenticated
    );

    $('remoteActions').classList.toggle(
      'hidden',
      !remote || !authenticated
    );

    $('storageTitle').textContent = remote
      ? 'Google Sheets + cache local'
      : 'Neste dispositivo';

    $('storageText').textContent = remote
      ? 'O navegador não recebe endereços nem credenciais do Make'
      : 'Dados permanecem no navegador atual';

    if (remote && !authenticated) {
      $('syncState').lastChild.textContent =
        ' Integração desconectada';
    }
  }

  function demoAccessDialog() {
    let dialog = $('demoAccessDialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'demoAccessDialog';
    dialog.innerHTML = '<span class="dialog-icon" style="background:#7c5cfc22;color:#c4b5fd">↯</span><p class="eyebrow">ACESSO DE DEMONSTRAÇÃO</p><h2>Conecte ao Google Sheets</h2><p>Para testar o CRUD com dados reais, informe a senha de demonstração indicada no relatório de entrega.</p><div class="dialog-actions"><button class="button primary" type="button">Ir para configurações</button></div>';
    document.body.append(dialog);
    dialog.querySelector('button').onclick = () => {
      dialog.close();
      showView('settings');
      $('integrationPassword').focus();
    };
    return dialog;
  }

  function showDemoAccess() {
    const dialog = demoAccessDialog();
    if (!dialog.open) dialog.showModal();
  }

  async function syncRemote() {
    try {
      await service.syncRemote();

      refresh();

      toast('Dados sincronizados com sucesso.');

    } catch (error) {
      toast(
        error.message || 'Não foi possível sincronizar os dados.',
        true
      );

      throw error;
    }
  }

  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const button = event.submitter;

    if (button) button.disabled = true;

    try {
      await api.login($('integrationPassword').value);

      $('integrationPassword').value = '';

      setIntegrationUi(true);

      await syncRemote();

    } catch (error) {
      toast(
        error.message || 'Não foi possível entrar.',
        true
      );

    } finally {
      if (button) button.disabled = false;
    }
  });

  $('syncButton').onclick = async () => {
    const button = $('syncButton');

    button.disabled = true;

    try {
      await syncRemote();

    } catch (_) {
      // A mensagem já foi exibida.

    } finally {
      button.disabled = false;
    }
  };

  $('logoutButton').onclick = async () => {
    const button = $('logoutButton');

    button.disabled = true;

    try {
      await api.logout();

      setIntegrationUi(false);

      toast(
        'Sessão encerrada. Os dados já sincronizados permanecem como cache local.'
      );

    } catch (error) {
      toast(
        error.message || 'Não foi possível sair.',
        true
      );

    } finally {
      button.disabled = false;
    }
  };

  async function initIntegration() {

    if (window.HelpFlowConfig.mode !== 'remote') {
      setIntegrationUi(false);
      return;
    }

    try {
      const state = await api.session();

      const authenticated = Boolean(state?.authenticated);
      setIntegrationUi(authenticated);

      if (authenticated) {
        await syncRemote();
      } else {
        showDemoAccess();
      }

    } catch (_) {
      setIntegrationUi(false);
      showDemoAccess();
    }
  }

  refresh();

  initIntegration();

})();
