const STORAGE_KEYS = {
  goal: "summerPlanner.goal",
  notes: "summerPlanner.notes",
  markdownNotes: "summerPlanner.markdownNotes",
  codeNotes: "summerPlanner.codeNotes",
  gallery: "summerPlanner.gallery",
  timer: "summerPlanner.timerSettings"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn("저장 데이터를 불러오지 못했습니다.", error);
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

let notes = loadData(STORAGE_KEYS.notes, []);
let markdownNotes = loadData(STORAGE_KEYS.markdownNotes, []);
let codeNotes = loadData(STORAGE_KEYS.codeNotes, []);
let galleryImages = loadData(STORAGE_KEYS.gallery, []);
let timerSettings = loadData(STORAGE_KEYS.timer, {
  normalMinutes: 25,
  studyMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15
});

let timerInterval = null;
let remainingSeconds = timerSettings.normalMinutes * 60;
let isRunning = false;
let pomodoroRound = 1;
let pomodoroPhase = "study";

function initNavigation() {
  $$(".nav-button").forEach((button) => {
    button.addEventListener("click", () => {
      const pageId = button.dataset.page;

      $$(".nav-button").forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");

      $$(".page").forEach((page) => page.classList.remove("active-page"));
      $("#" + pageId).classList.add("active-page");
    });
  });
}

function initGoal() {
  const savedGoal = loadData(STORAGE_KEYS.goal, "");
  if (savedGoal) {
    $("#goalInput").value = savedGoal;
    $("#savedGoal").textContent = "🍉 " + savedGoal;
  }

  $("#saveGoalBtn").addEventListener("click", () => {
    const goal = $("#goalInput").value.trim();
    if (!goal) {
      alert("학습 목표를 입력해 주세요.");
      return;
    }
    saveData(STORAGE_KEYS.goal, goal);
    $("#savedGoal").textContent = "🍉 " + goal;
  });
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function updateTimerDisplay() {
  $("#timeDisplay").textContent = formatTime(remainingSeconds);

  const mode = $("#timerMode").value;
  if (mode === "pomodoro") {
    const phaseText = pomodoroPhase === "study" ? "공부 시간" : pomodoroPhase === "short" ? "짧은 휴식" : "긴 휴식";
    $("#timerModeLabel").textContent = `포모도로 ${pomodoroRound}회차`;
    $("#timerStatus").textContent = phaseText;
  } else {
    $("#timerModeLabel").textContent = "일반 타이머";
    $("#timerStatus").textContent = isRunning ? "진행 중" : "대기 중";
  }
}

function readTimerSettingsFromForm() {
  timerSettings = {
    normalMinutes: Number($("#normalMinutes").value) || 25,
    studyMinutes: Number($("#studyMinutes").value) || 25,
    shortBreakMinutes: Number($("#shortBreakMinutes").value) || 5,
    longBreakMinutes: Number($("#longBreakMinutes").value) || 15
  };
  saveData(STORAGE_KEYS.timer, timerSettings);
}

function setTimerFormValues() {
  $("#normalMinutes").value = timerSettings.normalMinutes;
  $("#studyMinutes").value = timerSettings.studyMinutes;
  $("#shortBreakMinutes").value = timerSettings.shortBreakMinutes;
  $("#longBreakMinutes").value = timerSettings.longBreakMinutes;
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  pomodoroRound = 1;
  pomodoroPhase = "study";
  const mode = $("#timerMode").value;
  remainingSeconds = mode === "pomodoro" ? timerSettings.studyMinutes * 60 : timerSettings.normalMinutes * 60;
  updateTimerDisplay();
}

function moveToNextPomodoroPhase() {
  if (pomodoroPhase === "study") {
    if (pomodoroRound % 4 === 0) {
      pomodoroPhase = "long";
      remainingSeconds = timerSettings.longBreakMinutes * 60;
      alert("긴 휴식 시간입니다. 시원하게 쉬어가세요! 🏖️");
    } else {
      pomodoroPhase = "short";
      remainingSeconds = timerSettings.shortBreakMinutes * 60;
      alert("짧은 휴식 시간입니다. 물 한 잔 마셔요! 🍉");
    }
  } else {
    pomodoroRound += 1;
    pomodoroPhase = "study";
    remainingSeconds = timerSettings.studyMinutes * 60;
    alert("다시 집중할 시간입니다! 🌴");
  }
}

function tickTimer() {
  if (remainingSeconds > 0) {
    remainingSeconds -= 1;
    updateTimerDisplay();
    return;
  }

  const mode = $("#timerMode").value;
  if (mode === "pomodoro") {
    moveToNextPomodoroPhase();
    updateTimerDisplay();
  } else {
    clearInterval(timerInterval);
    isRunning = false;
    alert("타이머가 종료되었습니다! 🐚");
    updateTimerDisplay();
  }
}

function initTimer() {
  setTimerFormValues();
  resetTimer();

  $("#startTimerBtn").addEventListener("click", () => {
    if (isRunning) return;
    isRunning = true;
    timerInterval = setInterval(tickTimer, 1000);
    updateTimerDisplay();
  });

  $("#pauseTimerBtn").addEventListener("click", () => {
    clearInterval(timerInterval);
    isRunning = false;
    updateTimerDisplay();
  });

  $("#resetTimerBtn").addEventListener("click", resetTimer);

  $("#applyTimerSettingsBtn").addEventListener("click", () => {
    readTimerSettingsFromForm();
    resetTimer();
    alert("타이머 설정이 적용되었습니다.");
  });

  $("#timerMode").addEventListener("change", resetTimer);
}

function renderNotes() {
  const list = $("#notesList");
  list.innerHTML = "";

  if (notes.length === 0) {
    list.innerHTML = '<p class="empty-text">저장된 노트가 없습니다.</p>';
    return;
  }

  notes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <p>${escapeHtml(note.content)}</p>
      <div class="item-actions">
        <button class="secondary-btn" data-edit-note="${note.id}">수정</button>
        <button class="danger-btn" data-delete-note="${note.id}">삭제</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function initNotes() {
  $("#saveNoteBtn").addEventListener("click", () => {
    const title = $("#noteTitle").value.trim();
    const content = $("#noteContent").value.trim();
    const editingId = $("#saveNoteBtn").dataset.editingId;

    if (!title || !content) {
      alert("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    if (editingId) {
      notes = notes.map((note) => note.id === editingId ? { ...note, title, content } : note);
      delete $("#saveNoteBtn").dataset.editingId;
      $("#saveNoteBtn").textContent = "노트 저장";
    } else {
      notes.unshift({ id: createId(), title, content, createdAt: new Date().toISOString() });
    }

    saveData(STORAGE_KEYS.notes, notes);
    $("#noteTitle").value = "";
    $("#noteContent").value = "";
    renderNotes();
  });

  $("#notesList").addEventListener("click", (event) => {
    const editId = event.target.dataset.editNote;
    const deleteId = event.target.dataset.deleteNote;

    if (editId) {
      const note = notes.find((item) => item.id === editId);
      $("#noteTitle").value = note.title;
      $("#noteContent").value = note.content;
      $("#saveNoteBtn").dataset.editingId = note.id;
      $("#saveNoteBtn").textContent = "수정 저장";
    }

    if (deleteId && confirm("이 노트를 삭제할까요?")) {
      notes = notes.filter((note) => note.id !== deleteId);
      saveData(STORAGE_KEYS.notes, notes);
      renderNotes();
    }
  });

  renderNotes();
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderMarkdownPreview() {
  const value = $("#markdownInput").value;
  if (!value.trim()) {
    $("#markdownPreview").textContent = "미리보기가 여기에 표시됩니다.";
    return;
  }

  if (window.marked) {
    $("#markdownPreview").innerHTML = marked.parse(value);
  } else {
    $("#markdownPreview").textContent = value;
  }
}

function renderMarkdownList() {
  const list = $("#markdownList");
  list.innerHTML = "";

  if (markdownNotes.length === 0) {
    list.innerHTML = '<p class="empty-text">저장된 마크다운 노트가 없습니다.</p>';
    return;
  }

  markdownNotes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <div class="item-actions">
        <button class="secondary-btn" data-load-md="${note.id}">불러오기</button>
        <button class="danger-btn" data-delete-md="${note.id}">삭제</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function initMarkdown() {
  $("#markdownInput").addEventListener("input", renderMarkdownPreview);
  $("#clearMarkdownBtn").addEventListener("click", () => {
    $("#markdownTitle").value = "";
    $("#markdownInput").value = "";
    renderMarkdownPreview();
  });

  $("#saveMarkdownBtn").addEventListener("click", () => {
    const title = $("#markdownTitle").value.trim();
    const content = $("#markdownInput").value.trim();

    if (!title || !content) {
      alert("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    markdownNotes.unshift({ id: createId(), title, content, createdAt: new Date().toISOString() });
    saveData(STORAGE_KEYS.markdownNotes, markdownNotes);
    $("#markdownTitle").value = "";
    $("#markdownInput").value = "";
    renderMarkdownPreview();
    renderMarkdownList();
  });

  $("#markdownList").addEventListener("click", (event) => {
    const loadId = event.target.dataset.loadMd;
    const deleteId = event.target.dataset.deleteMd;

    if (loadId) {
      const note = markdownNotes.find((item) => item.id === loadId);
      $("#markdownTitle").value = note.title;
      $("#markdownInput").value = note.content;
      renderMarkdownPreview();
    }

    if (deleteId && confirm("이 마크다운 노트를 삭제할까요?")) {
      markdownNotes = markdownNotes.filter((note) => note.id !== deleteId);
      saveData(STORAGE_KEYS.markdownNotes, markdownNotes);
      renderMarkdownList();
    }
  });

  renderMarkdownPreview();
  renderMarkdownList();
}

function runCode() {
  const html = $("#htmlCode").value;
  const css = $("#cssCode").value;
  const js = $("#jsCode").value;

  const output = `
    <!DOCTYPE html>
    <html lang="ko">
      <head>
        <style>${css}</style>
      </head>
      <body>
        ${html}
        <script>${js}<\/script>
      </body>
    </html>
  `;

  $("#codePreview").srcdoc = output;
}

function renderCodeList() {
  const list = $("#codeList");
  list.innerHTML = "";

  if (codeNotes.length === 0) {
    list.innerHTML = '<p class="empty-text">저장된 코드가 없습니다.</p>';
    return;
  }

  codeNotes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <div class="item-actions">
        <button class="secondary-btn" data-load-code="${note.id}">불러오기</button>
        <button class="danger-btn" data-delete-code="${note.id}">삭제</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function initCodeNotes() {
  $("#runCodeBtn").addEventListener("click", runCode);

  $("#saveCodeBtn").addEventListener("click", () => {
    const title = $("#codeTitle").value.trim();
    const html = $("#htmlCode").value;
    const css = $("#cssCode").value;
    const js = $("#jsCode").value;

    if (!title) {
      alert("코드 노트 제목을 입력해 주세요.");
      return;
    }

    codeNotes.unshift({ id: createId(), title, html, css, js, createdAt: new Date().toISOString() });
    saveData(STORAGE_KEYS.codeNotes, codeNotes);
    renderCodeList();
  });

  $("#codeList").addEventListener("click", (event) => {
    const loadId = event.target.dataset.loadCode;
    const deleteId = event.target.dataset.deleteCode;

    if (loadId) {
      const note = codeNotes.find((item) => item.id === loadId);
      $("#codeTitle").value = note.title;
      $("#htmlCode").value = note.html;
      $("#cssCode").value = note.css;
      $("#jsCode").value = note.js;
      runCode();
    }

    if (deleteId && confirm("이 코드 노트를 삭제할까요?")) {
      codeNotes = codeNotes.filter((note) => note.id !== deleteId);
      saveData(STORAGE_KEYS.codeNotes, codeNotes);
      renderCodeList();
    }
  });

  renderCodeList();
}

function renderGallery() {
  const grid = $("#galleryGrid");
  grid.innerHTML = "";

  if (galleryImages.length === 0) {
    grid.innerHTML = '<p class="empty-text">첨부된 이미지가 없습니다.</p>';
    return;
  }

  galleryImages.forEach((image) => {
    const card = document.createElement("article");
    card.className = "gallery-card";
    card.innerHTML = `
      <img src="${image.src}" alt="${escapeHtml(image.title)}" data-open-image="${image.id}" />
      <h4>${escapeHtml(image.title)}</h4>
      <button class="danger-btn" data-delete-image="${image.id}">삭제</button>
    `;
    grid.appendChild(card);
  });
}

function initGallery() {
  $("#imageInput").addEventListener("change", (event) => {
    const file = event.target.files[0];
    const title = $("#imageTitle").value.trim() || file?.name || "이미지";

    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      galleryImages.unshift({ id: createId(), title, src: reader.result, createdAt: new Date().toISOString() });
      saveData(STORAGE_KEYS.gallery, galleryImages);
      $("#imageTitle").value = "";
      $("#imageInput").value = "";
      renderGallery();
    };
    reader.readAsDataURL(file);
  });

  $("#galleryGrid").addEventListener("click", (event) => {
    const openId = event.target.dataset.openImage;
    const deleteId = event.target.dataset.deleteImage;

    if (openId) {
      const image = galleryImages.find((item) => item.id === openId);
      $("#modalImage").src = image.src;
      $("#imageModal").classList.remove("hidden");
    }

    if (deleteId && confirm("이 이미지를 삭제할까요?")) {
      galleryImages = galleryImages.filter((image) => image.id !== deleteId);
      saveData(STORAGE_KEYS.gallery, galleryImages);
      renderGallery();
    }
  });

  $("#closeModalBtn").addEventListener("click", closeModal);
  $("#imageModal").addEventListener("click", (event) => {
    if (event.target.id === "imageModal") closeModal();
  });

  renderGallery();
}

function closeModal() {
  $("#imageModal").classList.add("hidden");
  $("#modalImage").src = "";
}

function initApp() {
  initNavigation();
  initGoal();
  initTimer();
  initNotes();
  initMarkdown();
  initCodeNotes();
  initGallery();
}

document.addEventListener("DOMContentLoaded", initApp);
