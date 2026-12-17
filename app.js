
import {
  watchAuth,
  loginUser,
  createUser,
  googleLogin,
  logoutUser,
  db
} from "./firebase.js";

import {
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);

const authScreen = $("auth-screen");
const appShell = $("app");

let authMode = "login";
let currentUser = null;
let tasks = [];
let events = [];
let timerSeconds = 25 * 60;
let timerInterval = null;
let sessions = 0;
let saveQueue = Promise.resolve();

/* AUTHENTICATION */

document.querySelectorAll("[data-auth-mode]").forEach(button => {
  button.addEventListener("click", () => {
    authMode = button.dataset.authMode;

    document.querySelectorAll("[data-auth-mode]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("auth-submit").textContent =
      authMode === "login" ? "Log in" : "Create account";

    $("password").autocomplete =
      authMode === "login" ? "current-password" : "new-password";

    $("auth-message").textContent = "";
  });
});

$("auth-form").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  $("auth-submit").disabled = true;
  $("auth-message").textContent = "Please wait…";

  try {
    if (authMode === "login") {
      await loginUser(email, password);
    } else {
      await createUser(email, password);
    }
  } catch (error) {
    $("auth-message").textContent = friendlyError(error);
  } finally {
    $("auth-submit").disabled = false;
  }
});

$("google-login").addEventListener("click", async () => {
  $("auth-message").textContent = "Opening Google sign-in…";

  try {
    await googleLogin();
  } catch (error) {
    $("auth-message").textContent = friendlyError(error);
  }
});

$("logout").addEventListener("click", async () => {
  try {
    await logoutUser();
  } catch (error) {
    alert(friendlyError(error));
  }
});

watchAuth(async user => {
  currentUser = user;

  authScreen.classList.toggle("hidden", Boolean(user));
  appShell.classList.toggle("hidden", !user);

  if (user) {
    $("profile-email").textContent =
      user.displayName || user.email || "Student";

    $("avatar").textContent =
      (user.displayName || user.email || "S")
        .charAt(0)
        .toUpperCase();

    await loadUserData();
  } else {
    tasks = [];
    events = [];
  }
});

function friendlyError(error) {
  const messages = {
    "auth/invalid-credential":
      "Email or password is incorrect.",

    "auth/email-already-in-use":
      "An account with this email already exists.",

    "auth/weak-password":
      "Please use a password with at least 6 characters.",

    "auth/invalid-email":
      "Please enter a valid email address.",

    "auth/popup-blocked":
      "Your browser blocked the sign-in window. Allow pop-ups and try again.",

    "auth/operation-not-allowed":
      "Enable this sign-in method in Firebase Authentication.",

    "auth/unauthorized-domain":
      "Add this website domain to Firebase Authentication's authorized domains.",

    "permission-denied":
      "Firebase Firestore permissions need to be configured."
  };

  return messages[error.code] ||
    error.message ||
    "Something went wrong. Please try again.";
}

/* NAVIGATION */

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle(
      "active",
      page.id === `page-${name}`
    );
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === name
    );
  });

  const active = $(`page-${name}`);

  $("page-title").textContent =
    active?.querySelector("h1")?.textContent?.replace(" ✦", "") ||
    "Dashboard";
}

/* THEMES */

const themeSelect = $("theme-select");

const savedTheme =
  localStorage.getItem("studia-theme") || "pink";

themeSelect.value = savedTheme;
document.documentElement.dataset.theme = savedTheme;

themeSelect.addEventListener("change", () => {
  document.documentElement.dataset.theme = themeSelect.value;

  localStorage.setItem(
    "studia-theme",
    themeSelect.value
  );
});

/* TASKS */

$("task-form").addEventListener("submit", async event => {
  event.preventDefault();

  const title = $("task-input").value.trim();

  if (!title) return;

  tasks.push({
    id: crypto.randomUUID(),
    title,
    done: false
  });

  $("task-input").value = "";

  renderTasks();
  await saveUserData();
});

function renderTasks() {
  const list = $("task-list");

  list.replaceChildren();

  if (!tasks.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Your tasks will appear here.";
    list.append(empty);
  }

  tasks.forEach(task => {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const span = document.createElement("span");

    label.className =
      `task-row${task.done ? " done" : ""}`;

    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.done);

    span.textContent = task.title;

    checkbox.addEventListener("change", async () => {
      task.done = checkbox.checked;

      renderTasks();
      await saveUserData();
    });

    label.append(checkbox, span);
    li.append(label);
    list.append(li);
  });

  $("task-count").textContent =
    tasks.filter(task => task.done).length;
}

/* CALENDAR EVENTS */

$("event-form").addEventListener("submit", async event => {
  event.preventDefault();

  events.push({
    id: crypto.randomUUID(),
    name: $("event-name").value.trim(),
    date: $("event-date").value,
    type: $("event-type").value
  });

  event.target.reset();

  renderEvents();
  await saveUserData();
});

function renderEvents() {
  const list = $("event-list");

  list.replaceChildren();

  const sorted = [...events].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  if (!sorted.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No events added yet.";
    list.append(empty);
  }

  sorted.forEach(item => {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    const date = document.createElement("span");

    title.textContent =
      `${item.name} · ${item.type}`;

    date.className = "event-date";

    date.textContent = item.date
      ? new Date(`${item.date}T12:00:00`).toLocaleDateString()
      : "";

    li.append(title, date);
    list.append(li);
  });

  $("event-count").textContent = events.length;
}

/* NOTES */

$("save-notes").addEventListener("click", async () => {
  $("notes-message").textContent = "Saving…";

  try {
    await saveUserData();

    $("notes-message").textContent =
      "Saved to your account.";
  } catch (error) {
    $("notes-message").textContent =
      friendlyError(error);
  }
});

/* POMODORO TIMER */

$("timer-start").addEventListener("click", () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;

    $("timer-start").textContent = "Resume";
    $("timer-status").textContent = "Paused";

    return;
  }

  $("timer-start").textContent = "Pause";

  $("timer-status").textContent =
    "You're doing great — stay focused";

  timerInterval = setInterval(() => {
    timerSeconds--;

    renderTimer();

    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;

      sessions++;

      $("session-count").textContent = sessions;
      $("timer-start").textContent = "Start";

      $("timer-status").textContent =
        "Focus session complete! Take a short break.";

      timerSeconds = 5 * 60;

      renderTimer();
    }
  }, 1000);
});

$("timer-reset").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;

  timerSeconds = 25 * 60;

  $("timer-start").textContent = "Start";
  $("timer-status").textContent = "Time to focus";

  renderTimer();
});

function renderTimer() {
  $("timer").textContent =
    `${String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:${String(timerSeconds % 60).padStart(2, "0")}`;
}

/* FIRESTORE DATABASE */

async function loadUserData() {
  try {
    const ref = doc(
      db,
      "users",
      currentUser.uid,
      "private",
      "workspace"
    );

    const snapshot = await getDoc(ref);

    if (snapshot.exists()) {
      const data = snapshot.data();

      tasks = Array.isArray(data.tasks)
        ? data.tasks
        : [];

      events = Array.isArray(data.events)
        ? data.events
        : [];

      $("notes").value =
        typeof data.notes === "string"
          ? data.notes
          : "";
    } else {
      tasks = [];
      events = [];
      $("notes").value = "";
    }
  } catch (error) {
    console.error("Could not load STUDIA data:", error);

    $("notes-message").textContent =
      friendlyError(error);
  }

  renderTasks();
  renderEvents();
}

async function saveUserData() {
  if (!currentUser) return;

  const uid = currentUser.uid;

  const data = {
    tasks,
    events,
    notes: $("notes").value || "",
    updatedAt: new Date().toISOString()
  };

  saveQueue = saveQueue.then(() =>
    setDoc(
      doc(db, "users", uid, "private", "workspace"),
      data,
      { merge: true }
    )
  );

  return saveQueue;
}

/* DATE */

$("today-label").textContent =
  new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).toUpperCase();

renderTimer();
