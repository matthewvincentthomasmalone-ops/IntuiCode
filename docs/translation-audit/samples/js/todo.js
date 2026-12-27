const form = document.querySelector("#todo-form");
const input = document.getElementById("todo-input");
const list = document.querySelector(".todo-list");
let todos = JSON.parse(localStorage.getItem("todos")) || [];
let filter = "all";

function save() {
  localStorage.setItem("todos", JSON.stringify(todos));
}

function render() {
  list.innerHTML = "";
  const visible = todos.filter((todo) => {
    if (filter === "active") return !todo.done;
    if (filter === "done") return todo.done;
    return true;
  });
  visible.forEach((todo) => {
    const li = document.createElement("li");
    li.className = todo.done ? "todo done" : "todo";
    li.dataset.id = todo.id;
    li.innerHTML = `
      <span>${todo.text}</span>
      <button class="delete">&times;</button>
    `;
    list.appendChild(li);
  });
  document.querySelector("#count").textContent = `${todos.filter((t) => !t.done).length} left`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.push({ id: Date.now(), text, done: false });
  input.value = "";
  save();
  render();
});

list.addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const id = Number(li.dataset.id);
  if (e.target.matches(".delete")) {
    todos = todos.filter((t) => t.id !== id);
  } else {
    todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  }
  save();
  render();
});

document.querySelectorAll(".filters button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector(".filters .active")?.classList.remove("active");
    btn.classList.add("active");
    filter = btn.dataset.filter;
    render();
  });
});

document.addEventListener("DOMContentLoaded", render);
