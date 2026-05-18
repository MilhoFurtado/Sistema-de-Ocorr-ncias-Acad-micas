const DEMO_PROFILES = [
  { id: "demo-aluno", name: "Aluno", role: "ALUNO" },
  { id: "demo-professor", name: "Professor", role: "PROFESSOR" },
  { id: "demo-admin", name: "Administrador", role: "ADMIN" }
];

const DEMO_USERS = [
  { email: "aluno@demo.local", password: "aluno123", profileId: "demo-aluno" },
  { email: "professor@demo.local", password: "professor123", profileId: "demo-professor" },
  { email: "admin@demo.local", password: "admin123", profileId: "demo-admin" }
];

const ROLE_CONFIG = {
  ALUNO: {
    label: "Aluno",
    canCreate: true,
    canChangeStatus: false,
    canDelete: false,
    canExport: false,
    canClearLogs: false,
    canReset: false,
    canViewInternalNote: false,
    scope: "own"
  },
  PROFESSOR: {
    label: "Professor",
    canCreate: true,
    canChangeStatus: true,
    canDelete: false,
    canExport: true,
    canClearLogs: false,
    canReset: false,
    canViewInternalNote: true,
    scope: "all"
  },
  ADMIN: {
    label: "Administrador",
    canCreate: true,
    canChangeStatus: true,
    canDelete: true,
    canExport: true,
    canClearLogs: true,
    canReset: true,
    canViewInternalNote: true,
    scope: "all"
  }
};

const STORAGE_KEYS = {
  session: "ocorrencias_demo_publica_sessao",
  occurrences: "ocorrencias_demo_publica_registros_v2",
  audit: "ocorrencias_demo_publica_logs_v2"
};

const INITIAL_OCCURRENCES = [
  {
    id: "OC-2026-1001",
    ownerId: "demo-aluno",
    studentName: "Marina Alves",
    studentId: "202300145",
    studentCpfMasked: "***.***.***-10",
    studentEmailMasked: "m***@email.local",
    studentPhoneMasked: "(**) *****-1010",
    category: "Nota",
    priority: "Média",
    description: "Solicitação de revisão de nota da avaliação bimestral.",
    internalNote: "Verificar com a coordenação antes de responder.",
    status: "Aberta",
    createdById: "demo-professor",
    createdByName: "Professor",
    createdAt: "2026-05-05T18:40:00.000Z"
  },
  {
    id: "OC-2026-1002",
    ownerId: "demo-aluno",
    studentName: "Rafael Martins",
    studentId: "202200771",
    studentCpfMasked: "***.***.***-00",
    studentEmailMasked: "r***@email.local",
    studentPhoneMasked: "(**) *****-2020",
    category: "Frequência",
    priority: "Alta",
    description: "Aluno contesta lançamento de falta em aula prática.",
    internalNote: "Conferir chamada manual.",
    status: "Em análise",
    createdById: "demo-professor",
    createdByName: "Professor",
    createdAt: "2026-05-05T18:50:00.000Z"
  },
  {
    id: "OC-2026-1003",
    ownerId: "demo-aluno",
    studentName: "Beatriz Costa",
    studentId: "202100441",
    studentCpfMasked: "***.***.***-44",
    studentEmailMasked: "b***@email.local",
    studentPhoneMasked: "(**) *****-3030",
    category: "Solicitação administrativa",
    priority: "Crítica",
    description: "Solicitação envolvendo documentação acadêmica e prazo de matrícula.",
    internalNote: "Priorizar atendimento.",
    status: "Aberta",
    createdById: "demo-admin",
    createdByName: "Administrador",
    createdAt: "2026-05-05T19:00:00.000Z"
  }
];

const loginView = document.querySelector("#loginView");
const appView = document.querySelector("#appView");
const loginForm = document.querySelector("#loginForm");
const occurrenceForm = document.querySelector("#occurrenceForm");
const logoutBtn = document.querySelector("#logoutBtn");
const exportBtn = document.querySelector("#exportBtn");
const clearLogsBtn = document.querySelector("#clearLogsBtn");
const resetBtn = document.querySelector("#resetBtn");
const searchInput = document.querySelector("#search");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");

const sessionBadge = document.querySelector("#sessionBadge");
const currentUserName = document.querySelector("#currentUserName");
const currentUserDetails = document.querySelector("#currentUserDetails");
const occurrencesTable = document.querySelector("#occurrencesTable");
const auditLog = document.querySelector("#auditLog");
const totalOccurrences = document.querySelector("#totalOccurrences");
const criticalOccurrences = document.querySelector("#criticalOccurrences");
const lastUpdate = document.querySelector("#lastUpdate");
const internalNoteField = document.querySelector("#internalNote");
const privacyAckField = document.querySelector("#privacyAck");

function boot() {
  if (!localStorage.getItem(STORAGE_KEYS.occurrences)) {
    saveOccurrences(INITIAL_OCCURRENCES);
  }

  if (!localStorage.getItem(STORAGE_KEYS.audit)) {
    saveAuditLogs([
      {
        when: new Date().toISOString(),
        actor: "sistema",
        role: "LOCAL",
        action: "BASE_DEMO_CRIADA",
        detail: "detalhe=Base de demo criada"
      }
    ]);
  }

  migrateAuditLogs();

  const session = getSession();
  if (session) {
    showApp(session);
  } else {
    showLogin();
  }
}

function getOccurrences() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.occurrences) || "[]");
}

function saveOccurrences(occurrences) {
  localStorage.setItem(STORAGE_KEYS.occurrences, JSON.stringify(occurrences));
}

function getAuditLogs() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.audit) || "[]");
}

function saveAuditLogs(logs) {
  localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(logs.slice(0, 100)));
}

function migrateAuditLogs() {
  const logs = getAuditLogs();
  if (!Array.isArray(logs) || logs.length === 0) return;

  const migrated = logs.map((log) => {
    if (log.detail) return log;
    const entry = Object.assign({}, log);

    if (entry.targetId) {
      if (/^demo-/.test(entry.targetId)) {
        const role = entry.targetId.split("-")[1].toUpperCase();
        entry.detail = `detalhe=Perfil ativo alterado manualmente para ${role}.`;
      } else if (entry.targetId === "AUDIT") {
        entry.detail = `detalhe=Logs limpos`;
      } else if (entry.targetId === "BASE") {
        entry.detail = `detalhe=Base de demo manipulada`;
      } else {
        entry.detail = `detalhe=${entry.targetId}`;
      }
      delete entry.targetId;
      return entry;
    }

    switch (entry.action) {
      case "LOGIN_LOCAL":
        entry.detail = `detalhe=Usuário ${entry.actor || "—"} entrou no sistema.`;
        break;
      case "LOGOUT_LOCAL":
        entry.detail = `detalhe=Usuário ${entry.actor || "—"} saiu do sistema.`;
        break;
      case "OCORRENCIA_CRIADA":
        entry.detail = `detalhe=Ocorrência criada por ${entry.actor || "—"}.`;
        break;
      case "OCORRENCIA_EXCLUIDA":
        entry.detail = `detalhe=Ocorrência excluída por ${entry.actor || "—"}.`;
        break;
      case "STATUS_ALTERADO":
        entry.detail = `detalhe=Status alterado por ${entry.actor || "—"}.`;
        break;
      default:
        entry.detail = `detalhe=${entry.action || "—"}`;
    }

    return entry;
  });

  saveAuditLogs(migrated);
}

function getSession() {
  return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.session) || "null");
}

function saveSession(profile) {
  sessionStorage.setItem(STORAGE_KEYS.session, JSON.stringify(profile));
}

function clearSession() {
  sessionStorage.removeItem(STORAGE_KEYS.session);
}

function getRoleConfig(role) {
  return ROLE_CONFIG[role] || ROLE_CONFIG.ALUNO;
}

function writeLog(action, detail = "—") {
  const session = getSession();
  const logs = getAuditLogs();

  logs.unshift({
    when: new Date().toISOString(),
    actor: session ? session.email || session.name : "anonimo",
    role: session ? session.role : "SEM_SESSAO",
    action,
    detail
  });

  saveAuditLogs(logs);
}

function showLogin() {
  loginView.classList.remove("hidden");
  appView.classList.add("hidden");
  logoutBtn.classList.add("hidden");
  sessionBadge.textContent = "Sessão não iniciada";
  sessionBadge.className = "badge muted";
}

function showApp(session) {
  loginView.classList.add("hidden");
  appView.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");

  sessionBadge.textContent = `${session.name} — ${session.role}`;
  sessionBadge.className = "badge";
  currentUserName.textContent = session.name;
  currentUserDetails.textContent = `${getRoleConfig(session.role).label} | sessão em sessionStorage | escopo ${getRoleConfig(session.role).scope === "own" ? "somente registros próprios" : "todos os registros da demo"}`;

  const canViewInternalNote = getRoleConfig(session.role).canViewInternalNote;
  internalNoteField.disabled = !canViewInternalNote;
  internalNoteField.placeholder = canViewInternalNote
    ? "Informação visível apenas para professor/admin na demo."
    : "Campo desabilitado para este perfil.";

  exportBtn.disabled = !getRoleConfig(session.role).canExport;
  clearLogsBtn.disabled = !getRoleConfig(session.role).canClearLogs;
  resetBtn.disabled = !getRoleConfig(session.role).canReset;

  render();
}

function login(email, password) {
  const normalizedEmail = normalizeText(email).toLowerCase();
  const user = DEMO_USERS.find(
    (item) => item.email === normalizedEmail && item.password === password
  );

  if (!user) {
    alert("Credenciais inválidas. Use um e-mail e senha de demonstração.");
    return;
  }

  const profile = DEMO_PROFILES.find((item) => item.id === user.profileId);
  if (!profile) {
    alert("Perfil de demonstração não encontrado.");
    return;
  }

  const sessionObj = Object.assign({}, profile, { email: user.email });
  saveSession(sessionObj);
  writeLog("LOGIN_LOCAL", `detalhe=Usuário ${user.email} entrou no sistema.`);
  showApp(sessionObj);
}

function logout() {
  const session = getSession();
  writeLog(
    "LOGOUT_LOCAL",
    session ? `detalhe=Usuário ${session.email || session.name} saiu do sistema.` : "detalhe=—"
  );
  clearSession();
  showLogin();
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ");
}

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function maskCpf(value) {
  const digits = digitsOnly(value);
  if (!digits) return "Não informado";
  const suffix = digits.slice(-2).padStart(2, "0");
  return `***.***.***-${suffix}`;
}

function maskPhone(value) {
  const digits = digitsOnly(value);
  if (!digits) return "Não informado";
  const suffix = digits.slice(-4).padStart(4, "0");
  return `(**) *****-${suffix}`;
}

function maskEmail(value) {
  const email = normalizeText(value).toLowerCase();
  if (!email) return "Não informado";
  const [localPart, domain] = email.split("@");
  if (!domain) return "Não informado";
  const visible = localPart ? localPart.charAt(0) : "*";
  return `${visible}***@${domain}`;
}

function priorityClass(priority) {
  const map = {
    Baixa: "priority--baixa",
    Média: "priority--media",
    Alta: "priority--alta",
    Crítica: "priority--critica"
  };
  return map[priority] || "priority--baixa";
}

function generateOccurrenceId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return `OC-${window.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  return `OC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function validateOccurrenceForm(session) {
  const studentName = normalizeText(document.querySelector("#studentName").value);
  const studentId = digitsOnly(document.querySelector("#studentId").value);
  const studentCpf = digitsOnly(document.querySelector("#studentCpf").value);
  const studentEmail = normalizeText(document.querySelector("#studentEmail").value).toLowerCase();
  const studentPhone = digitsOnly(document.querySelector("#studentPhone").value);
  const category = document.querySelector("#category").value;
  const priority = document.querySelector("#priority").value;
  const description = normalizeText(document.querySelector("#description").value);
  const internalNote = normalizeText(document.querySelector("#internalNote").value);
  const privacyAck = privacyAckField.checked;

  if (!studentName || studentName.length < 3 || studentName.length > 80) {
    throw new Error("Informe um nome com 3 a 80 caracteres.");
  }

  if (!/^\d{6,12}$/.test(studentId)) {
    throw new Error("A matrícula deve conter de 6 a 12 dígitos numéricos.");
  }

  if (studentCpf && !/^\d{11}$/.test(studentCpf)) {
    throw new Error("O CPF deve conter 11 dígitos ou ficar em branco.");
  }

  if (studentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) {
    throw new Error("Informe um e-mail válido ou deixe o campo em branco.");
  }

  if (studentPhone && !/^\d{10,11}$/.test(studentPhone)) {
    throw new Error("O telefone deve conter 10 ou 11 dígitos ou ficar em branco.");
  }

  if (!description || description.length < 10 || description.length > 600) {
    throw new Error("A descrição deve conter de 10 a 600 caracteres.");
  }

  if (internalNote.length > 300) {
    throw new Error("A observação interna deve ter no máximo 300 caracteres.");
  }

  if (!privacyAck) {
    throw new Error("O consentimento é obrigatório para salvar.");
  }

  return {
    id: generateOccurrenceId(),
    ownerId: session.id,
    studentName,
    studentId,
    studentCpfMasked: maskCpf(studentCpf),
    studentEmailMasked: maskEmail(studentEmail),
    studentPhoneMasked: maskPhone(studentPhone),
    category,
    priority,
    description,
    internalNote: getRoleConfig(session.role).canViewInternalNote ? internalNote : "",
    status: "Aberta",
    createdById: session.id,
    createdByName: session.name,
    createdAt: new Date().toISOString()
  };
}

function createOccurrence(event) {
  event.preventDefault();

  const session = getSession();
  if (!session || !getRoleConfig(session.role).canCreate) {
    alert("Sessão inválida para criar ocorrência.");
    return;
  }

  try {
    const occurrence = validateOccurrenceForm(session);
    const occurrences = getOccurrences();
    occurrences.unshift(occurrence);
    saveOccurrences(occurrences);
    writeLog(
      "OCORRENCIA_CRIADA",
      `detalhe=Ocorrência ${occurrence.id} criada por ${session.email || session.name}.`
    );
    occurrenceForm.reset();
    render();
  } catch (error) {
    alert(error.message);
  }
}

function confirmDangerousAction(expectedText, message) {
  const answer = window.prompt(message, "");
  return answer === expectedText;
}

function deleteOccurrence(id) {
  const session = getSession();
  if (!session || !getRoleConfig(session.role).canDelete) {
    alert("Somente o perfil administrador demo pode excluir na interface.");
    return;
  }

  if (!confirmDangerousAction("EXCLUIR", `Digite EXCLUIR para remover a ocorrência ${id}.`)) {
    return;
  }

  const occurrences = getOccurrences();
  const updated = occurrences.filter((item) => item.id !== id);
  saveOccurrences(updated);
  writeLog("OCORRENCIA_EXCLUIDA", `detalhe=Ocorrência ${id} excluída por ${session.email || session.name}.`);
  render();
}

function changeStatus(id, status) {
  const session = getSession();
  if (!session || !getRoleConfig(session.role).canChangeStatus) {
    alert("Seu perfil não pode alterar status nesta demo.");
    return;
  }

  const occurrences = getOccurrences();
  const occurrence = occurrences.find((item) => item.id === id);
  if (!occurrence) {
    return;
  }

  occurrence.status = status;
  occurrence.updatedAt = new Date().toISOString();
  saveOccurrences(occurrences);
  writeLog(
    "STATUS_ALTERADO",
    `detalhe=Status da ocorrência ${id} alterado para ${status} por ${session.email || session.name}.`
  );
  render();
}

function getVisibleOccurrences(session) {
  const occurrences = getOccurrences();
  if (!session) return [];
  const config = getRoleConfig(session.role);

  if (config.scope === "own") {
    return occurrences.filter((item) => item.ownerId === session.id);
  }

  return occurrences;
}

function buildSearchableText(item, role) {
  const values = [
    item.id,
    item.studentName,
    item.studentId,
    item.category,
    item.priority,
    item.status,
    item.description
  ];

  if (getRoleConfig(role).canViewInternalNote) {
    values.push(item.internalNote);
  }

  return values.join(" ").toLowerCase();
}

function exportVisibleData() {
  const session = getSession();
  if (!session || !getRoleConfig(session.role).canExport) {
    alert("Seu perfil não pode exportar nesta demo.");
    return;
  }

  const visibleOccurrences = getVisibleOccurrences(session).map((item) => ({
    id: item.id,
    aluno: item.studentName,
    matricula: item.studentId,
    documento: item.studentCpfMasked,
    contato: `${item.studentEmailMasked} | ${item.studentPhoneMasked}`,
    tipo: item.category,
    prioridade: item.priority,
    status: item.status,
    descricao: item.description,
    observacaoInterna: getRoleConfig(session.role).canViewInternalNote ? item.internalNote : "Oculta para este perfil",
    criadoPor: item.createdByName,
    criadoEm: item.createdAt
  }));

  const payload = {
    exportedAt: new Date().toISOString(),
    exportedBy: { profile: session.name, role: session.role },
    policy: "Exportação mínima da visão atual. Sem usuários, senha, token, logs completos ou cópia integral do storage.",
    records: visibleOccurrences
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `ocorrencias-visao-atual-${session.role.toLowerCase()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);

  writeLog("EXPORTACAO_MINIMA", `detalhe=Exportação mínima realizada por ${session.email || session.name}.`);
}

function clearLogs() {
  const session = getSession();
  if (!session || !getRoleConfig(session.role).canClearLogs) {
    alert("Somente o perfil administrador demo pode limpar logs locais.");
    return;
  }

  if (!confirmDangerousAction("LIMPAR-LOGS", "Digite LIMPAR-LOGS para apagar o histórico local resumido.")) {
    return;
  }

  saveAuditLogs([]);
  writeLog("LOGS_LIMPOS", `detalhe=Logs limpos por ${session.email || session.name}.`);
  render();
}

function resetData() {
  const session = getSession();
  if (!session || !getRoleConfig(session.role).canReset) {
    alert("Somente o perfil administrador demo pode restaurar a base.");
    return;
  }

  if (!confirmDangerousAction("RESTAURAR-DEMO", "Digite RESTAURAR-DEMO para recarregar a base fictícia.")) {
    return;
  }

  saveOccurrences(INITIAL_OCCURRENCES);
  saveAuditLogs([]);
  writeLog("BASE_RESTAURADA", `detalhe=Base restaurada por ${session.email || session.name}.`);
  render();
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (typeof text === "string") element.textContent = text;
  return element;
}

function appendLine(container, label, value) {
  const row = createElement("div", "cell-line");
  const strong = createElement("strong", null, `${label}: `);
  const span = createElement("span", null, value);
  row.append(strong, span);
  container.appendChild(row);
}

function buildActionButton(text, action, id, extra) {
  const button = createElement("button", `btn ${extra || "secondary"}`, text);
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

function renderTable(rows, session) {
  occurrencesTable.replaceChildren();

  if (rows.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.appendChild(createElement("div", "notice compact", "Nenhuma ocorrência encontrada para o perfil atual."));
    tr.appendChild(td);
    occurrencesTable.appendChild(tr);
    return;
  }

  rows.forEach((item) => {
    const tr = document.createElement("tr");

    const studentCell = document.createElement("td");
    studentCell.appendChild(createElement("strong", null, item.studentName));
    studentCell.appendChild(document.createElement("br"));
    studentCell.appendChild(createElement("span", "muted-text", item.studentId));

    const documentCell = createElement("td", null, item.studentCpfMasked);

    const contactCell = document.createElement("td");
    contactCell.appendChild(createElement("div", null, item.studentEmailMasked));
    contactCell.appendChild(createElement("div", null, item.studentPhoneMasked));

    const categoryCell = createElement("td", null, item.category);

    const priorityCell = document.createElement("td");
    priorityCell.appendChild(createElement("span", `priority ${priorityClass(item.priority)}`, item.priority));

    const statusCell = createElement("td", null, item.status);

    const descriptionCell = document.createElement("td");
    appendLine(descriptionCell, "Descrição", item.description);
    if (getRoleConfig(session.role).canViewInternalNote) {
      appendLine(descriptionCell, "Obs. interna", item.internalNote || "—");
    }

    const actionsCell = document.createElement("td");
    const actionRow = createElement("div", "row-actions");

    if (getRoleConfig(session.role).canChangeStatus) {
      actionRow.appendChild(buildActionButton("Em análise", "status-analise", item.id, "secondary"));
      actionRow.appendChild(buildActionButton("Resolver", "status-resolvida", item.id, "secondary"));
    }

    if (getRoleConfig(session.role).canDelete) {
      actionRow.appendChild(buildActionButton("Excluir", "delete", item.id, "danger"));
    }

    if (!actionRow.children.length) {
      actionRow.appendChild(createElement("span", "muted-text", "Sem ações disponíveis"));
    }

    actionsCell.appendChild(actionRow);

    tr.append(studentCell, documentCell, contactCell, categoryCell, priorityCell, statusCell, descriptionCell, actionsCell);
    occurrencesTable.appendChild(tr);
  });
}

function renderLogs(session) {
  auditLog.replaceChildren();
  const currentSession = session || getSession();

  if (!currentSession || !getRoleConfig(currentSession.role).canClearLogs) {
    auditLog.appendChild(
      createElement("div", "notice compact", "Visualização de logs restrita a administradores.")
    );
    return;
  }

  const logs = getAuditLogs();

  if (logs.length === 0) {
    auditLog.appendChild(createElement("div", "notice compact", "Nenhum log registrado."));
    return;
  }

  logs.forEach((log) => {
    const item = createElement("div", "log-item");
    item.appendChild(createElement("strong", null, new Date(log.when).toLocaleString("pt-BR")));
    item.appendChild(
      createElement("div", null, `ator=${log.actor || "—"} | perfil=${log.role || "—"}`)
    );
    const detailText = (log.detail || "—").replace(/^detalhe=/, "");
    item.appendChild(createElement("div", null, `ação=${log.action} | detalhe=${detailText}`));
    auditLog.appendChild(item);
  });
}

function render() {
  const session = getSession();
  if (!session) {
    showLogin();
    return;
  }

  const term = normalizeText(searchInput.value).toLowerCase();
  const visibleOccurrences = getVisibleOccurrences(session);
  const filtered = visibleOccurrences.filter((item) => buildSearchableText(item, session.role).includes(term));

  totalOccurrences.textContent = String(visibleOccurrences.length);
  criticalOccurrences.textContent = String(visibleOccurrences.filter((item) => item.priority === "Crítica").length);
  lastUpdate.textContent = `Atualizado em ${new Date().toLocaleTimeString("pt-BR")}`;

  renderTable(filtered, session);
  renderLogs(session);
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  login(emailInput.value, passwordInput.value);
});

occurrenceForm.addEventListener("submit", createOccurrence);
logoutBtn.addEventListener("click", logout);
exportBtn.addEventListener("click", exportVisibleData);
clearLogsBtn.addEventListener("click", clearLogs);
resetBtn.addEventListener("click", resetData);
searchInput.addEventListener("input", render);

occurrencesTable.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === "status-analise") {
    changeStatus(id, "Em análise");
  }
  if (action === "status-resolvida") {
    changeStatus(id, "Resolvida");
  }
  if (action === "delete") {
    deleteOccurrence(id);
  }
});

boot();
