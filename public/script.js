const apiBase = "";
const authEl = document.getElementById("auth");
const appEl = document.getElementById("app");
const emailEl = document.getElementById("email");
const passwordEl = document.getElementById("password");
const registerBtn = document.getElementById("register");
const loginBtn = document.getElementById("login");
const logoutBtn = document.getElementById("logout");
const userLabel = document.getElementById("userLabel");
const newTodoEl = document.getElementById("newTodo");
const addTodoBtn = document.getElementById("addTodo");
const listEl = document.getElementById("list");

function getToken() {
  return localStorage.getItem("token");
}
function setToken(t) {
  localStorage.setItem("token", t);
}
function clearToken() {
  localStorage.removeItem("token");
}

function setAuthed(email) {
  authEl.classList.add("hidden");
  appEl.classList.remove("hidden");
  userLabel.textContent = email;
  loadTodos();
}
function setLoggedOut() {
  appEl.classList.add("hidden");
  authEl.classList.remove("hidden");
  listEl.innerHTML = "";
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

registerBtn.onclick = async () => {
  try {
    const email = emailEl.value.trim();
    const password = passwordEl.value;
    await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const { token } = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(token);
    setAuthed(email);
  } catch (e) {
    alert(e.message);
  }
};
loginBtn.onclick = async () => {
  try {
    const email = emailEl.value.trim();
    const password = passwordEl.value;
    const { token, user } = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(token);
    setAuthed(user.email);
  } catch (e) {
    alert(e.message);
  }
};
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
  const li = document.createElement("li");
  li.dataset.id = t._id;
  li.className = "todo" + (t.completed ? " done" : "");
  const left = document.createElement("div");
  left.className = "todo" + (t.completed ? " done" : "");
  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = t.completed;
  cb.onchange = async () => {
    const updated = await api("/api/todos/" + t._id, {
      method: "PATCH",
      body: JSON.stringify({ completed: cb.checked }),
    });
    li.className = "todo" + (updated.completed ? " done" : "");
  };
  const span = document.createElement("span");
  span.textContent = t.title;
  left.appendChild(cb);
  left.appendChild(span);
  const del = document.createElement("button");
  del.textContent = "Delete";
  del.className = "secondary";
  del.onclick = async () => {
    await api("/api/todos/" + t._id, { method: "DELETE" });
    li.remove();
  };
  li.appendChild(left);
  li.appendChild(del);
  listEl.appendChild(li);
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
    setAuthed("signed in");
    listEl.innerHTML = "";
    me.forEach((t) => addTodoRow(t));
  } catch (e) {
    clearToken();
  }
})();
