const apiBase = "";
const authEl = document.getElementById("auth");
const appEl = document.getElementById("app");
const emailEl = document.getElementById("email");
const usernameEl = document.getElementById("username");
const passwordEl = document.getElementById("password");
const modeLoginBtn = document.getElementById("modeLogin");
const modeRegisterBtn = document.getElementById("modeRegister");
const submitAuthBtn = document.getElementById("submitAuth");
const logoutBtn = document.getElementById("logout");
const userLabel = document.getElementById("userLabel");
const newTodoEl = document.getElementById("newTodo");
const addTodoBtn = document.getElementById("addTodo");
const listEl = document.getElementById("list");
const todoContainer = document.getElementById("todo");
// No toggle controls; both buttons visible

function getToken() {
  return localStorage.getItem("token");
}
function setToken(t) {
  localStorage.setItem("token", t);
}
function clearToken() {
  localStorage.removeItem("token");
}

function setAuthed(nameToShow) {
  authEl.classList.add("hidden");
  appEl.classList.remove("hidden");
  if (todoContainer) todoContainer.classList.remove("hidden");
  userLabel.textContent = nameToShow;
  loadTodos();
}
function setLoggedOut() {
  appEl.classList.add("hidden");
  authEl.classList.remove("hidden");
  listEl.innerHTML = "";
  if (todoContainer) todoContainer.classList.add("hidden");
}

// Auth mode state and UI
let authMode = 'login';
function updateAuthUI() {
  const isRegister = authMode === 'register';
  if (isRegister) {
    usernameEl.classList.remove("hidden");
    submitAuthBtn.textContent = "Register";
    modeRegisterBtn.classList.remove('secondary');
    modeLoginBtn.classList.add('secondary');
  } else {
    usernameEl.classList.add("hidden");
    submitAuthBtn.textContent = "Login";
    modeLoginBtn.classList.remove('secondary');
    modeRegisterBtn.classList.add('secondary');
  }
}
if (modeLoginBtn && modeRegisterBtn && submitAuthBtn) {
  modeLoginBtn.onclick = () => { authMode = 'login'; updateAuthUI(); };
  modeRegisterBtn.onclick = () => { authMode = 'register'; updateAuthUI(); };
  updateAuthUI();
}

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  const token = getToken();
  if (token) headers["Authorization"] = "Bearer " + token;
  const res = await fetch(apiBase + path, { ...options, headers });
  if (!res.ok) throw new Error((await res.json()).message || "Request failed");
  return res.json();
}

if (submitAuthBtn) {
  submitAuthBtn.onclick = async () => {
    try {
      const email = emailEl.value.trim();
      const password = passwordEl.value;
      if (authMode === 'register') {
        const username = usernameEl.value.trim();
        await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, password, username }),
        });
        const { token, user } = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setToken(token);
        localStorage.setItem("username", user.username || username);
        setAuthed(user.username || username);
      } else {
        const { token, user } = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setToken(token);
        localStorage.setItem("username", user.username || user.email);
        setAuthed(user.username || user.email);
      }
    } catch (e) {
      alert(e.message);
    }
  };
}
logoutBtn.onclick = () => {
  clearToken();
  setLoggedOut();
};

async function loadTodos() {
  try {
    const todos = await api("/api/todos");
    listEl.innerHTML = "";
    todos.forEach((t) => addTodoRow(t));
  } catch (e) {
    if (e.message.includes("token")) setLoggedOut();
  }
}
function addTodoRow(t) {
  const card = document.createElement("div");
  card.dataset.id = t._id;
  card.className = "card" + (t.completed ? " done" : "");

  const titleEl = document.createElement("div");
  titleEl.className = "title";
  titleEl.textContent = t.title;

  const meta = document.createElement("div");
  meta.className = "meta";
  try {
    const created = t.createdAt ? new Date(t.createdAt) : null;
    const updated = t.updatedAt ? new Date(t.updatedAt) : null;
    const createdStr = created ? created.toLocaleString() : "";
    const updatedStr = updated ? updated.toLocaleString() : "";
    meta.textContent = updatedStr && updatedStr !== createdStr
      ? `Created: ${createdStr} · Updated: ${updatedStr}`
      : `Created: ${createdStr}`;
  } catch (_) {
    meta.textContent = "";
  }

  const actions = document.createElement("div");
  actions.className = "actions";

  // Edit button and inline editor
  const editBtn = document.createElement("button");
  editBtn.textContent = "Edit";
  editBtn.className = "secondary";

  let isEditing = false;
  let editorWrap = null;
  function buildMetaText(fromTodo) {
    try {
      const created = fromTodo.createdAt ? new Date(fromTodo.createdAt) : null;
      const updated = fromTodo.updatedAt ? new Date(fromTodo.updatedAt) : null;
      const createdStr = created ? created.toLocaleString() : "";
      const updatedStr = updated ? updated.toLocaleString() : "";
      return updatedStr && updatedStr !== createdStr
        ? `Created: ${createdStr} · Updated: ${updatedStr}`
        : `Created: ${createdStr}`;
    } catch (_) {
      return "";
    }
  }

  editBtn.onclick = () => {
    if (isEditing) return;
    isEditing = true;
    titleEl.style.display = "none";

    editorWrap = document.createElement("div");
    editorWrap.className = "editor";
    const input = document.createElement("input");
    input.type = "text";
    input.value = t.title;
    input.style.width = "100%";

    const saveBtn = document.createElement("button");
    saveBtn.textContent = "Save";
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Cancel";
    cancelBtn.className = "secondary";

    const finish = () => {
      if (editorWrap) editorWrap.remove();
      titleEl.style.display = "";
      isEditing = false;
    };

    saveBtn.onclick = async () => {
      const newTitle = input.value.trim();
      if (!newTitle || newTitle === t.title) { finish(); return; }
      const updated = await api("/api/todos/" + t._id, {
        method: "PATCH",
        body: JSON.stringify({ title: newTitle }),
      });
      t.title = updated.title;
      titleEl.textContent = updated.title;
      meta.textContent = buildMetaText(updated);
      finish();
    };
    cancelBtn.onclick = finish;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveBtn.click();
      if (e.key === "Escape") cancelBtn.click();
    });

    editorWrap.appendChild(input);
    editorWrap.appendChild(saveBtn);
    editorWrap.appendChild(cancelBtn);
    card.insertBefore(editorWrap, actions);
    input.focus();
  };

  const toggleBtn = document.createElement("button");
  toggleBtn.textContent = t.completed ? "Mark as Undone" : "Mark as Done";
  toggleBtn.className = "secondary";
  toggleBtn.onclick = async () => {
    const updated = await api("/api/todos/" + t._id, {
      method: "PATCH",
      body: JSON.stringify({ completed: !t.completed }),
    });
    t.completed = updated.completed;
    card.className = "card" + (updated.completed ? " done" : "");
    toggleBtn.textContent = updated.completed ? "Mark as Undone" : "Mark as Done";
  };

  const del = document.createElement("button");
  del.textContent = "Delete";
  del.className = "secondary";
  del.onclick = async () => {
    await api("/api/todos/" + t._id, { method: "DELETE" });
    card.remove();
  };

  actions.appendChild(editBtn);
  actions.appendChild(toggleBtn);
  actions.appendChild(del);
  card.appendChild(titleEl);
  card.appendChild(meta);
  card.appendChild(actions);
  listEl.appendChild(card);
}
addTodoBtn.onclick = async () => {
  const title = newTodoEl.value.trim();
  if (!title) return;
  const todo = await api("/api/todos", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
  newTodoEl.value = "";
  addTodoRow(todo);
};

// If already logged in
(async function init() {
  const token = getToken();
  if (!token) return;
  try {
    const me = await api("/api/todos");
    const storedName = localStorage.getItem("username");
    setAuthed(storedName || "signed in");
    listEl.innerHTML = "";
    me.forEach((t) => addTodoRow(t));
  } catch (e) {
    clearToken();
  }
})();

// No hover interactions for auth mode; click-only handled above
