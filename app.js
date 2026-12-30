
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* CONFIGURAÇÃO FIREBASE */

const firebaseConfig = {
  apiKey: "AIzaSyBg5gMODOjb0uTlBXu_sZ-V2X-xLLQfo3s",
  authDomain: "ebs-beauty-essencial-dev.firebaseapp.com",
  projectId: "ebs-beauty-essencial-dev",
  storageBucket: "ebs-beauty-essencial-dev.firebasestorage.app",
  messagingSenderId: "247538792217",
  appId: "1:247538792217:web:83549932a0c517d6087788"
};

const ADMIN_UID = "kUAEniwvuVVLTKcGdb0bmNuP1423";

const CLIENT_TEST_IDS = [
  "Ca3jRIxF5Xf5oEolivo6wcCOMjR2"
];

const INTERNAL_TEST_IDS = [
  "principal",
  "ycbBj9hd1qaIsZkX1qkVkXfjGmv2"
];

const REAL_CLIENT_IDS = [];

/* INICIALIZAÇÃO */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ELEMENTOS */

const loginArea = document.getElementById("loginArea");
const adminPanel = document.getElementById("adminPanel");
const errorMessage = document.getElementById("errorMessage");

const clientList = document.getElementById("clientList");
const searchInput = document.getElementById("searchClients");
const categoryFilter = document.getElementById("categoryFilter");
const licenseFilter = document.getElementById("licenseFilter");
const visibleCount = document.getElementById("visibleCount");

let allClients = [];

async function carregarHistoricoCliente(clientId) {
  const historicoRef = collection(
    db,
    "saloes",
    clientId,
    "historico_acessos"
  );

  const historicoQuery = query(
    historicoRef,
    orderBy("occurredAt", "desc")
  );

  const snapshot = await getDocs(historicoQuery);

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

/* LOGIN */

function showLogin(message = "") {
  loginArea.style.display = "grid";
  adminPanel.style.display = "none";
  errorMessage.textContent = message;
}

function showPanel() {
  loginArea.style.display = "none";
  adminPanel.style.display = "block";
}

/* CLASSIFICAÇÃO */

function getCategory(id, salonName = "") {
  const normalizedId = String(id || "").trim();
  const normalizedName = String(salonName || "")
    .trim()
    .toLocaleLowerCase("pt-PT");

  if (normalizedId === ADMIN_UID) return "Conta administrativa";

  if (
    CLIENT_TEST_IDS.includes(normalizedId) ||
    normalizedName === "espaço01".toLocaleLowerCase("pt-PT")
  ) return "Teste de cliente";

  if (INTERNAL_TEST_IDS.includes(normalizedId)) return "Teste interno";
  if (REAL_CLIENT_IDS.includes(normalizedId)) return "Cliente real";

  return "Por classificar";
}

/* LICENÇAS */

function getLicense(license) {
  if (
    license?.status === "active" &&
    license?.paymentStatus === "paid"
  ) {
    return {
      label: "Licença paga",
      key: "paid",
      paid: true
    };
  }

  if (
    license?.status === "trial" &&
    license?.paymentStatus === "pending"
  ) {
    const start = license.trialStartedAt?.toDate?.();

    const valid =
      start &&
      Date.now() < start.getTime() + 7 * 86400000;

    return valid
      ? { label: "Teste ativo", key: "trial", paid: false }
      : { label: "Teste expirado", key: "expired", paid: false };
  }

  return {
    label: "Sem licença",
    key: "none",
    paid: false
  };
}

/* ETIQUETAS */

function categoryClass(category) {
  const classes = {
    "Teste de cliente": "tag tag-client",
    "Teste interno": "tag tag-internal",
    "Conta administrativa": "tag tag-admin",
    "Cliente real": "tag tag-real"
  };

  return classes[category] || "tag tag-none";
}

function licenseClass(key) {
  const classes = {
    paid: "tag tag-paid",
    trial: "tag tag-trial",
    expired: "tag tag-expired",
    none: "tag tag-none"
  };

  return classes[key] || "tag tag-none";
}

/* TABELA E FILTROS */

function renderTable() {
  const query = searchInput.value
    .trim()
    .toLocaleLowerCase("pt-PT");

  const category = categoryFilter.value;
  const license = licenseFilter.value;

  const filtered = allClients.filter(client => {
    const matchesText =
      !query ||
      client.name.toLocaleLowerCase("pt-PT").includes(query) ||
      client.id.toLocaleLowerCase("pt-PT").includes(query);

    const matchesCategory =
      !category || client.category === category;

    const matchesLicense =
      !license || client.licenseKey === license;

    return matchesText && matchesCategory && matchesLicense;
  });

  clientList.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      "Nenhum registo corresponde aos filtros selecionados.";

    clientList.append(empty);

  } else {
    const table = document.createElement("table");

    table.innerHTML = `
      <thead>
        <tr>
          <th>Espaço / conta</th>
        <th>Classificação</th>
        <th>Estado da licença</th>
        <th>Histórico de acessos</th>
<th>Ações</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

    const tbody = table.querySelector("tbody");

    filtered.forEach(client => {
      const tr = document.createElement("tr");

      const nameCell = document.createElement("td");

      const name = document.createElement("span");
      name.className = "client-name";
      name.textContent = client.name;

      const id = document.createElement("small");
      id.className = "client-id";
      id.textContent = "ID: " + client.id;

      nameCell.append(name, id);

      const categoryCell = document.createElement("td");

      const categoryTag = document.createElement("span");
      categoryTag.className = categoryClass(client.category);
      categoryTag.textContent = client.category;

      categoryCell.append(categoryTag);

      const licenseCell = document.createElement("td");

      const licenseTag = document.createElement("span");
      licenseTag.className = licenseClass(client.licenseKey);
      licenseTag.textContent = client.licenseLabel;

      licenseCell.append(licenseTag);

const historyCell = document.createElement("td");

const historyButton = document.createElement("button");
historyButton.className = "btn btn-outline";
historyButton.textContent = "Ver histórico";
historyButton.dataset.clientId = client.id;
historyButton.type = "button";

historyCell.append(historyButton);

      const actionsCell = document.createElement("td");

if (
  client.category === "Teste de cliente" ||
  client.category === "Cliente real"
) {
  if (client.licenseKey !== "paid") {
    const activateButton = document.createElement("button");

    activateButton.className = "btn btn-primary";
    activateButton.textContent = "Ativar licença";
    activateButton.dataset.activateId = client.id;
    activateButton.type = "button";

    actionsCell.append(activateButton);
  }
}

tr.append(
  nameCell,
  categoryCell,
  licenseCell,
  historyCell,
  actionsCell
);

tbody.append(tr);
    });

    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    wrap.append(table);

    clientList.append(wrap);
  }
    visibleCount.textContent =
    `${filtered.length} de ${allClients.length} registos`;
}




function mostrarHistorico(historico, nomeCliente, createdAt) {
  const janela = document.createElement("div");
  janela.className = "history-modal";

  const conteudo = document.createElement("div");
  conteudo.className = "history-content";

  const titulo = document.createElement("h2");
titulo.textContent = `Histórico — ${nomeCliente}`;

  const dataCriacao = document.createElement("p");

const dataCriacaoFormatada = createdAt?.toDate
  ? createdAt.toDate().toLocaleDateString("pt-PT")
  : "Data histórica a confirmar";

dataCriacao.textContent = `Data de criação da conta: ${dataCriacaoFormatada}`;

const primeiroAcesso = historico
  .filter(evento => evento.occurredAt?.toDate)
  .map(evento => evento.occurredAt.toDate())
  .sort((a, b) => a - b)[0];


const ultimoAcesso = historico
  .filter(evento =>
    evento.eventType === "login" &&
    evento.occurredAt?.toDate
  )
  .map(evento => evento.occurredAt.toDate())
  .sort((a, b) => b - a)[0];


const totalEntradas = historico.filter(
  evento => evento.eventType === "login"
).length;

const resumo = document.createElement("p");

resumo.textContent =
  `Primeiro acesso: ${
    primeiroAcesso
      ? primeiroAcesso.toLocaleDateString("pt-PT")
      : "—"
  } | Último acesso: ${
    ultimoAcesso
      ? ultimoAcesso.toLocaleDateString("pt-PT") + " às " +
        ultimoAcesso.toLocaleTimeString("pt-PT")
      : "—"
  } | Total de entradas: ${totalEntradas}`;



  const fechar = document.createElement("button");
  fechar.className = "btn btn-outline";
  fechar.textContent = "Fechar";
  fechar.type = "button";
  fechar.addEventListener("click", () => janela.remove());

  const tabela = document.createElement("table");
  const cabecalho = document.createElement("thead");
  const linhaCabecalho = document.createElement("tr");

["Data", "Hora", "Evento", "Duração", "Sessão"].forEach(texto => {
  const th = document.createElement("th");
    th.textContent = texto;
    linhaCabecalho.append(th);
  });

  cabecalho.append(linhaCabecalho);

  const corpo = document.createElement("tbody");

  if (historico.length === 0) {
    const linha = document.createElement("tr");
    const celula = document.createElement("td");
    celula.colSpan = 4;
    celula.textContent = "Nenhum acesso registado.";
    linha.append(celula);
    corpo.append(linha);
  } else {
    historico.forEach(evento => {
      const linha = document.createElement("tr");
      const data = evento.occurredAt?.toDate?.();

     const eventoPar = historico.find(item =>
  item.sessionId === evento.sessionId &&
  item.eventType !== evento.eventType &&
  item.occurredAt?.toDate
);

let duracao = "Em curso";

if (eventoPar && data) {
  const dataPar = eventoPar.occurredAt.toDate();
  const diferenca = Math.abs(data.getTime() - dataPar.getTime());

  const horas = Math.floor(diferenca / 3600000);
  const minutos = Math.floor((diferenca % 3600000) / 60000);
  const segundos = Math.floor((diferenca % 60000) / 1000);

  duracao = `${horas}h ${minutos}min ${segundos}s`;
}

const valores = [
  data ? data.toLocaleDateString("pt-PT") : "—",
  data ? data.toLocaleTimeString("pt-PT") : "—",
  evento.eventType === "login" ? "Entrada" :
evento.eventType === "logout" ? "Saída" :
evento.eventType === "session_interrupted" ? "Sessão interrompida" :
evento.eventType === "session_expired" ? "Sessão expirada" :
evento.eventType || "—",
  duracao,
  evento.sessionId || "—"
];

      valores.forEach(valor => {
        const celula = document.createElement("td");
        celula.textContent = String(valor);
        linha.append(celula);
      });

      corpo.append(linha);
    });
  }

  tabela.append(cabecalho, corpo);

  const tabelaWrap = document.createElement("div");
  tabelaWrap.className = "table-wrap";
  tabelaWrap.append(tabela);

conteudo.append(titulo, dataCriacao, resumo, fechar, tabelaWrap);
  janela.append(conteudo);
  document.body.append(janela);
}

  

clientList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-client-id]");

  if (!button) return;

  const clientId = button.dataset.clientId;
  const client = allClients.find(item => item.id === clientId);

  if (!client) return;

  button.disabled = true;
  button.textContent = "A carregar...";

  try {
    const historico = await carregarHistoricoCliente(clientId);
mostrarHistorico(historico, client.name, client.createdAt);
  } catch (error) {
    console.error("Erro ao carregar histórico:", error);
    alert("Não foi possível carregar o histórico de acessos.");
  } finally {
    button.disabled = false;
    button.textContent = "Ver histórico";
  }
});


clientList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-activate-id]");

  if (!button) return;

  const clientId = button.dataset.activateId;
  const client = allClients.find(item => item.id === clientId);

  if (!client) return;

  const confirmed = confirm(
    `Confirma que o pagamento de ${client.name} foi recebido e deseja ativar a licença?`
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = "A ativar...";

  try {
    await updateDoc(
      doc(db, "saloes", clientId, "licencas", "estado"),
      {
        status: "active",
        paymentStatus: "paid"
      }
    );

    alert("Licença ativada com sucesso!");

    await loadDashboard();

  } catch (error) {
    console.error("Erro ao ativar licença:", error);
    alert("Não foi possível ativar a licença. Verifique as permissões e tente novamente.");

    button.disabled = false;
    button.textContent = "Ativar licença";
  }
});  


/* CARREGAR DADOS */

async function loadDashboard() {
  clientList.textContent = "A carregar dados...";

  try {
    const snapshot = await getDocs(
      collection(db, "saloes")
    );

    let clientTests = 0;
    let internalTests = 0;
    let adminAccounts = 0;
    let realClients = 0;
    let paidLicenses = 0;

    const records = [];

    for (const salonDoc of snapshot.docs) {
      const id = salonDoc.id;
      const salon = salonDoc.data();

      const category = getCategory(id, salon.name || salon.nome || "");
      
      if (category === "Teste de cliente") clientTests++;
      if (category === "Teste interno") internalTests++;
      if (category === "Conta administrativa") adminAccounts++;
      if (category === "Cliente real") realClients++;

      const licenseRef = doc(
        db,
        "saloes",
        id,
        "licencas",
        "estado"
      );

      const licenseSnapshot = await getDoc(licenseRef);

      const license = licenseSnapshot.exists()
        ? licenseSnapshot.data()
        : null;

const licenseInfo =
  category === "Teste interno"
    ? { label: "Teste interno", key: "none", paid: false }
    : category === "Conta administrativa"
      ? { label: "Conta administrativa", key: "none", paid: false }
      : getLicense(license);
      if (
        category === "Cliente real" &&
        licenseInfo.paid
      ) {
        paidLicenses++;
      }

      
records.push({
  id,
  name: salon.name || salon.nome || id,
  category,
  licenseLabel: licenseInfo.label,
  licenseKey: licenseInfo.key,
  createdAt: salon.createdAt || null
});

    }

    document.getElementById("paidClients").textContent =
      realClients;

    document.getElementById("clientTests").textContent =
      clientTests;

    document.getElementById("internalTests").textContent =
      internalTests;

    document.getElementById("adminAccounts").textContent =
      adminAccounts;

    document.getElementById("paidLicenses").textContent =
      paidLicenses;

    allClients = records;

    renderTable();

  } catch (error) {
    console.error("Erro ao consultar Firestore:", error);

    clientList.textContent =
      "Não foi possível carregar os dados. Verifique as regras do Firestore.";
  }
}

/* EVENTOS DOS FILTROS */

searchInput.addEventListener("input", renderTable);

categoryFilter.addEventListener("change", renderTable);

licenseFilter.addEventListener("change", renderTable);

/* AUTENTICAÇÃO */

document.getElementById("loginForm")
  .addEventListener("submit", async event => {
    event.preventDefault();

    errorMessage.textContent = "A verificar acesso...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (result.user.uid !== ADMIN_UID) {
        await signOut(auth);
        showLogin("Esta conta não tem autorização administrativa.");
      }

    } catch (error) {
      console.error(error);

      showLogin(
        "Não foi possível entrar. Verifique o email e a palavra-passe."
      );
    }
  });

document.getElementById("logoutButton")
  .addEventListener("click", async () => {
    await signOut(auth);
    showLogin();
  });

/* VERIFICAR SESSÃO */

onAuthStateChanged(auth, async user => {
  if (!user) {
    showLogin();
    return;
  }

  if (user.uid !== ADMIN_UID) {
    await signOut(auth);
    showLogin("Acesso não autorizado.");
    return;
  }

  showPanel();
  await loadDashboard();
});
