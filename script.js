const API_URL = "http://localhost:8080";

// Elementos da tela
const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");
const dashboardSection = document.getElementById("dashboardSection");

// Variável invisível para guardar a Meta/Sprint atual do usuário
let currentSprintId = null;

// ==========================================
// LÓGICA DE LOGIN, CADASTRO E NAVEGAÇÃO
// ==========================================

function toggleForms() {
  loginSection.classList.toggle("d-none");
  registerSection.classList.toggle("d-none");
}

// CADASTRO
document
  .getElementById("formRegister")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const data = {
      name: document.getElementById("regName").value,
      email: document.getElementById("regEmail").value,
      password: document.getElementById("regPassword").value,
      targetExam: document.getElementById("regExam").value,
    };

    try {
      const response = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        Swal.fire({
          title: "Bem-vindo!",
          text: "Conta criada com sucesso! Agora você pode fazer o login.",
          icon: "success",
          confirmButtonColor: "#0d6efd",
        });
        document.getElementById("formRegister").reset();
        toggleForms();
      } else {
        Swal.fire({
          title: "Ops!",
          text: "Erro ao criar conta. Verifique os dados ou se o e-mail já existe.",
          icon: "error",
          confirmButtonColor: "#dc3545",
        });
      }
    } catch (error) {
      console.error("Erro no cadastro:", error);
    }
  });

// LOGIN
document
  .getElementById("formLogin")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {
      const response = await fetch(`${API_URL}/users/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password }),
      });

      if (response.ok) {
        const token = await response.text();
        localStorage.setItem("meuTokenJWT", token);
        showDashboard();
      } else {
        Swal.fire({
          title: "Acesso Negado",
          text: "E-mail ou senha incorretos!",
          icon: "error",
          confirmButtonColor: "#dc3545",
        });
      }
    } catch (error) {
      console.error("Erro no login:", error);
    }
  });

function logout() {
  localStorage.removeItem("meuTokenJWT");
  currentSprintId = null; // Limpa a meta da memória também!
  loginSection.classList.remove("d-none");
  dashboardSection.classList.add("d-none");
  registerSection.classList.add("d-none");
  document.getElementById("formLogin").reset();
}

function checkAuth() {
  const token = localStorage.getItem("meuTokenJWT");
  if (token) {
    showDashboard();
  }
}

function showDashboard() {
  loginSection.classList.add("d-none");
  registerSection.classList.add("d-none");
  dashboardSection.classList.remove("d-none");

  loadSubjects();
  loadSessions();
  loadSprints(); // Carrega a meta de forma invisível
}

function getAuthHeaders() {
  const token = localStorage.getItem("meuTokenJWT");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

// ==========================================
// REQUISIÇÕES DA API (COM O TOKEN JWT)
// ==========================================

async function loadSubjects() {
  try {
    const response = await fetch(`${API_URL}/subjects`, {
      headers: getAuthHeaders(),
    });
    if (response.status === 403) return logout();

    const subjects = await response.json();

    const tableBody = document.getElementById("tableBody");
    const subjectSelect = document.getElementById("subjectSelect");
    tableBody.innerHTML = "";
    subjectSelect.innerHTML =
      '<option value="">Selecione uma matéria...</option>';

    subjects.forEach((subject) => {
      tableBody.innerHTML += `<tr><td>${subject.id}</td><td>${subject.name}</td><td><span class="badge bg-secondary">Peso ${subject.importanceWeight}</span></td></tr>`;
      subjectSelect.innerHTML += `<option value="${subject.id}">${subject.name}</option>`;
    });
  } catch (error) {
    console.error(error);
  }
}

// Busca a Sprint silenciosamente e guarda o ID na memória
async function loadSprints() {
  try {
    const response = await fetch(`${API_URL}/sprints`, {
      headers: getAuthHeaders(),
    });
    if (response.status === 403) return logout();

    const sprints = await response.json();

    if (sprints && sprints.length > 0) {
      currentSprintId = sprints[0].id;
    }
  } catch (error) {
    console.error(error);
  }
}

async function loadSessions() {
  try {
    const response = await fetch(`${API_URL}/sessions`, {
      headers: getAuthHeaders(),
    });
    if (response.status === 403) return logout();

    const sessions = await response.json();
    const sessionsBody = document.getElementById("sessionsBody");
    sessionsBody.innerHTML = "";

    sessions.forEach((session) => {
      let taxaAcerto =
        session.questionsAnswered > 0
          ? Math.round(
              (session.correctAnswers / session.questionsAnswered) * 100,
            )
          : 0;
      let dataFormatada = new Date(session.sessionDate).toLocaleDateString(
        "pt-BR",
      );

      sessionsBody.innerHTML += `
                <tr>
                    <td>${dataFormatada}</td>
                    <td><strong>${session.subject.name}</strong></td>
                    <td>${session.durationMinutes} min</td>
                    <td>
                        <div class="progress">
                            <div class="progress-bar ${taxaAcerto >= 70 ? "bg-success" : "bg-warning text-dark"}" style="width: ${taxaAcerto}%;">${taxaAcerto}%</div>
                        </div>
                        <small class="text-muted">${session.correctAnswers} / ${session.questionsAnswered} questões</small>
                    </td>
                </tr>
            `;
    });
  } catch (error) {
    console.error(error);
  }
}

// SALVAR NOVA MATÉRIA
document
  .getElementById("formSubject")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const data = {
      name: document.getElementById("subjectName").value,
      importanceWeight: parseInt(
        document.getElementById("subjectWeight").value,
      ),
    };

    const response = await fetch(`${API_URL}/subjects`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (response.ok) {
      Swal.fire({
        title: "Feito!",
        text: "Matéria cadastrada com sucesso.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });
      document.getElementById("formSubject").reset();
      loadSubjects();
    }
  });

// SALVAR SESSÃO DE ESTUDO
document
  .getElementById("formSession")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    // Verifica se a meta foi carregada invisivelmente
    if (!currentSprintId) {
      Swal.fire({
        title: "Atenção!",
        text: "Nenhuma Meta base encontrada no banco de dados. Crie uma nova conta para testar o sistema completo!",
        icon: "warning",
        confirmButtonColor: "#ffc107",
      });
      return;
    }

    const data = {
      sprintId: currentSprintId, // Usa a meta invisível!
      subjectId: parseInt(document.getElementById("subjectSelect").value),
      durationMinutes: parseInt(document.getElementById("duration").value),
      questionsAnswered: parseInt(document.getElementById("questions").value),
      correctAnswers: parseInt(document.getElementById("correct").value) || 0,
    };

    const response = await fetch(`${API_URL}/sessions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (response.ok) {
      Swal.fire({
        title: "Registrado!",
        text: "Seu estudo foi salvo no histórico.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });
      document.getElementById("formSession").reset();
      loadSessions();
    } else {
      Swal.fire({
        title: "Erro!",
        text: "Não foi possível salvar a sessão de estudo.",
        icon: "error",
        confirmButtonColor: "#dc3545",
      });
    }
  });

// Inicialização
checkAuth();
