const API_URL = "/api/tasks/";
let currentFilter = "all";
let currentTasks = [];
let editingTaskId = null;

const taskList = document.getElementById("task-list");
const taskForm = document.getElementById("task-form");
const messageBox = document.getElementById("message");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const priorityInput = document.getElementById("task-priority");

document.getElementById("today-label").textContent =
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date());

function showMessage(message, type = "error") {
  messageBox.textContent = message;
  messageBox.className = `message ${type}`;
  messageBox.classList.remove("hidden");
  window.setTimeout(() => messageBox.classList.add("hidden"), 3500);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

async function loadTasks() {
  taskList.innerHTML = '<div class="loading-state">Loading your tasks...</div>';
  const params = new URLSearchParams({ status: currentFilter });
  const search = document.getElementById("search-input").value.trim();
  if (search) params.set("q", search);

  try {
    const data = await apiRequest(`${API_URL}?${params.toString()}`);
    currentTasks = data.tasks;
    renderTasks();
    await loadStats();
  } catch (error) {
    taskList.innerHTML = '<div class="empty-state">Could not load tasks. Check that the Django server is running.</div>';
    showMessage(error.message);
  }
}

async function loadStats() {
  const data = await apiRequest(API_URL);
  const tasks = data.tasks;
  document.getElementById("total-count").textContent = tasks.length;
  document.getElementById("completed-count").textContent = tasks.filter(task => task.completed).length;
  document.getElementById("pending-count").textContent = tasks.filter(task => !task.completed).length;
}

function renderTasks() {
  document.getElementById("list-count").textContent =
    `${currentTasks.length} ${currentTasks.length === 1 ? "task" : "tasks"}`;

  if (!currentTasks.length) {
    taskList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✦</div>
        <strong>No tasks found</strong>
        <p>Add a task or try another filter.</p>
      </div>`;
    return;
  }

  taskList.innerHTML = currentTasks.map(task => `
    <article class="task-row ${task.completed ? "is-completed" : ""}">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHtml(task.title)} completed"
        data-action="toggle" data-id="${task.id}" ${task.completed ? "checked" : ""}>
      <div class="task-info">
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ""}
      </div>
      <span class="priority priority-${task.priority}">${task.priority}</span>
      <div class="row-actions">
        <button class="icon-button" type="button" title="Edit task" data-action="edit" data-id="${task.id}">✎</button>
        <button class="icon-button delete-button" type="button" title="Delete task" data-action="delete" data-id="${task.id}">⌫</button>
      </div>
    </article>
  `).join("");
}

function openForm(task = null) {
  editingTaskId = task ? task.id : null;
  document.getElementById("form-title").textContent = task ? "Edit task" : "Create a task";
  document.getElementById("save-button").textContent = task ? "Save changes" : "Create task";
  titleInput.value = task ? task.title : "";
  descriptionInput.value = task ? task.description : "";
  priorityInput.value = task ? task.priority : "medium";
  taskForm.classList.remove("hidden");
  titleInput.focus();
}

function closeForm() {
  taskForm.classList.add("hidden");
  taskForm.reset();
  editingTaskId = null;
}

document.getElementById("show-form-button").addEventListener("click", () => openForm());
document.getElementById("cancel-form-button").addEventListener("click", closeForm);
document.getElementById("cancel-form-text").addEventListener("click", closeForm);

taskForm.addEventListener("submit", async event => {
  event.preventDefault();
  const payload = {
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    priority: priorityInput.value
  };
  try {
    if (editingTaskId) {
      await apiRequest(`${API_URL}${editingTaskId}/`, {
        method: "PATCH", body: JSON.stringify(payload)
      });
      showMessage("Task updated successfully.", "success");
    } else {
      await apiRequest(API_URL, { method: "POST", body: JSON.stringify(payload) });
      showMessage("Task created successfully.", "success");
    }
    closeForm();
    await loadTasks();
  } catch (error) {
    showMessage(error.message);
  }
});

taskList.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  try {
    if (action === "edit") {
      const task = currentTasks.find(item => item.id === id);
      if (task) openForm(task);
    } else if (action === "delete") {
      if (!window.confirm("Delete this task?")) return;
      await apiRequest(`${API_URL}${id}/`, { method: "DELETE" });
      showMessage("Task deleted.", "success");
      await loadTasks();
    }
  } catch (error) {
    showMessage(error.message);
  }
});

taskList.addEventListener("change", async event => {
  const checkbox = event.target.closest('[data-action="toggle"]');
  if (!checkbox) return;
  const id = Number(checkbox.dataset.id);
  try {
    await apiRequest(`${API_URL}${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ completed: checkbox.checked })
    });
    await loadTasks();
  } catch (error) {
    showMessage(error.message);
    checkbox.checked = !checkbox.checked;
  }
});

document.querySelectorAll(".filter-tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.remove("active"));
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    loadTasks();
  });
});

let searchTimer;
document.getElementById("search-input").addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadTasks, 250);
});

loadTasks();
