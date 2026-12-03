const DAYS = [
  { key: "monday", name: "Понедельник", short: "ПН" },
  { key: "tuesday", name: "Вторник", short: "ВТ" },
  { key: "wednesday", name: "Среда", short: "СР" },
  { key: "thursday", name: "Четверг", short: "ЧТ" },
  { key: "friday", name: "Пятница", short: "ПТ" },
  { key: "saturday", name: "Суббота", short: "СБ" },
];

const DEFAULT_BELLS = ["08:30", "09:20", "10:20", "11:20", "12:10", "13:00", "13:50", "14:40", "15:20", "16:10"];
const GROUP = "60ТО";
const CACHE_KEY = "sleme.60to.cloud-cache.v1";

const DEFAULT_SCHEDULE = {
  monday: ["ТОиRemТиСхМаш", "УстСмашС/хНазн", "РусЛит", "УстрИЭкспАвтом", "Математика", "ОБЕД", "ИстБельвКонтВи", "РусЯзык", "Обществовед", ""],
  tuesday: ["", "БелЛит", "ФизКультура", "Физика", "УстрАгрТехОбор", "УстСмашС/хНазн", "ОБЕД", "Математика", "", ""],
  wednesday: ["", "УстрКолТрактСМ", "УстрИЭкспАвтом", "БелЯзык", "УстрКолТрактСМ", "ТОиRemТиСхМаш", "ОБЕД", "Биология", "", ""],
  thursday: ["", "Математика", "Биология", "ФизКультура", "ЗащитаНасОтЧС", "Физика", "ОБЕД", "ФизКультура", "Химия", ""],
  friday: ["ПДД", "Обществовед", "Химия", "ИнострЯ/ИнострЯ", "ОБЕД", "ТОиRemТиСхМаш", "УстрАгрТехОбор", "", "", ""],
  saturday: Array(10).fill(""),
};

const DEFAULT_ROOMS = {
  monday: ["27", "28", "6", "31", "5", "", "1", "6", "1", ""],
  tuesday: ["", "32", "", "18", "31", "28", "", "5", "", ""],
  wednesday: ["", "27", "31", "14", "27", "27", "", "3", "", ""],
  thursday: ["", "5", "3", "", "19", "18", "", "", "9", ""],
  friday: ["13", "1", "9", "22/15", "", "27", "31", "", "", ""],
  saturday: Array(10).fill(""),
};

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBo705pNQFL6IpMBHKmKyy1QnwbVEyfBVc",
  appId: "1:527483403919:android:bbc7c85eaf0f73fe887afa",
  projectId: "sleme-program",
  authDomain: "sleme-program.firebaseapp.com",
  messagingSenderId: "527483403919",
};

const state = {
  bells: [...DEFAULT_BELLS],
  schedule: cloneDayMap(DEFAULT_SCHEDULE),
  rooms: cloneDayMap(DEFAULT_ROOMS),
  studyDays: 5,
};

const dayNav = document.getElementById("day-nav");
const lessonsEl = document.getElementById("lessons");
const dayTitle = document.getElementById("day-title");
const dayKicker = document.getElementById("day-kicker");
const lessonCount = document.getElementById("lesson-count");
const todayLabel = document.getElementById("today-label");
const cloudStatus = document.getElementById("cloud-status");

let selectedDay = todayKey();

function cloneDayMap(source) {
  return Object.fromEntries(DAYS.map((day) => [day.key, [...(source[day.key] || Array(10).fill(""))]]));
}

function normalizeTime(value) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value || ""));
  if (!match || Number(match[1]) > 23) return "";
  return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
}

function normalizeBells(value) {
  if (!Array.isArray(value)) return [...DEFAULT_BELLS];
  return [...value.slice(0, 10), ...DEFAULT_BELLS.slice(value.length, 10)]
    .slice(0, 10)
    .map((item, index) => normalizeTime(item) || DEFAULT_BELLS[index]);
}

function normalizeDayMap(source, fallback) {
  return Object.fromEntries(DAYS.map((day) => {
    const values = source && source[day.key];
    const safeFallback = fallback[day.key] || Array(10).fill("");
    return [day.key, Array.isArray(values)
      ? [...values.slice(0, 10), ...Array(10).fill("")].slice(0, 10).map((item) => String(item))
      : [...safeFallback]];
  }));
}

function visibleDays() {
  return DAYS.slice(0, state.studyDays === 6 ? 6 : 5);
}

function todayKey() {
  const day = new Date().getDay();
  const key = day >= 1 && day <= 6 ? DAYS[day - 1].key : "monday";
  return visibleDays().some((item) => item.key === key) ? key : "monday";
}

function isToday(dayKey) {
  const day = new Date().getDay();
  return day >= 1 && day <= 6 && DAYS[day - 1].key === dayKey;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

function setCloudStatus(text) {
  if (cloudStatus) cloudStatus.textContent = text;
}

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      bells: state.bells,
      schedule: state.schedule,
      rooms: state.rooms,
      studyDays: state.studyDays,
      savedAt: Date.now(),
    }));
  } catch (error) {
    console.warn("Failed to save schedule cache", error);
  }
}

function loadCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return false;
    const cached = JSON.parse(raw);
    if (!cached || typeof cached !== "object") return false;
    state.bells = normalizeBells(cached.bells);
    state.schedule = normalizeDayMap(cached.schedule, DEFAULT_SCHEDULE);
    state.rooms = normalizeDayMap(cached.rooms, DEFAULT_ROOMS);
    state.studyDays = cached.studyDays === 6 ? 6 : 5;
    return true;
  } catch (error) {
    console.warn("Failed to load schedule cache", error);
    return false;
  }
}

function renderNav() {
  const days = visibleDays();
  dayNav.style.gridTemplateColumns = `repeat(${days.length}, minmax(0, 1fr))`;
  dayNav.innerHTML = days.map((day) => `
    <button class="day-btn ${day.key === selectedDay ? "active" : ""}" data-day="${day.key}" type="button">
      <strong>${day.short}</strong>
      <small>${isToday(day.key) ? "Сегодня" : ""}</small>
    </button>
  `).join("");
}

function renderDay() {
  const days = visibleDays();
  if (!days.some((day) => day.key === selectedDay)) selectedDay = days[0].key;
  const day = days.find((item) => item.key === selectedDay);
  const items = state.schedule[day.key]
    .map((name, index) => ({
      name: String(name).trim(),
      room: String(state.rooms[day.key][index] || "").trim(),
      time: state.bells[index],
      index,
    }))
    .filter((item) => item.name);

  dayTitle.textContent = day.name;
  dayKicker.textContent = isToday(day.key) ? "Сегодня" : "Расписание дня";
  lessonCount.textContent = `${items.length} ${items.length === 1 ? "урок" : items.length > 1 && items.length < 5 ? "урока" : "уроков"}`;

  if (!items.length) {
    lessonsEl.innerHTML = '<div class="empty">На этот день занятий нет</div>';
    return;
  }

  lessonsEl.innerHTML = items.map((item) => `
    <div class="lesson">
      <span class="num">${String(item.index + 1).padStart(2, "0")}</span>
      <span class="name">${escapeHtml(item.name)}</span>
      <span class="meta">
        ${item.room ? `<span class="room">${escapeHtml(item.room)}</span>` : ""}
        <span class="time">${escapeHtml(item.time)}</span>
      </span>
    </div>
  `).join("");
}

function render() {
  renderNav();
  renderDay();
}

function applyCloudData(data) {
  if (!data || typeof data !== "object") return;
  state.bells = normalizeBells(data.bells);

  const groups = data.groups && typeof data.groups === "object" ? data.groups : {};
  const rooms = data.rooms && typeof data.rooms === "object" ? data.rooms : {};
  const studyDays = data.studyDays && typeof data.studyDays === "object" ? data.studyDays : {};

  if (groups[GROUP] && typeof groups[GROUP] === "object") {
    state.schedule = normalizeDayMap(groups[GROUP], DEFAULT_SCHEDULE);
    state.rooms = normalizeDayMap(rooms[GROUP], DEFAULT_ROOMS);
  } else if (DAYS.some((day) => Array.isArray(data[day.key]))) {
    // Legacy format where 60ТО schedule was stored at root.
    state.schedule = normalizeDayMap(data, DEFAULT_SCHEDULE);
  }

  state.studyDays = studyDays[GROUP] === 6 ? 6 : 5;
  if (!visibleDays().some((day) => day.key === selectedDay)) selectedDay = todayKey();
  saveCache();
  setCloudStatus("Облако подключено");
  render();
}

async function initCloud() {
  try {
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js"),
    ]);

    const app = appSdk.initializeApp(FIREBASE_CONFIG);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);

    authSdk.onAuthStateChanged(auth, async (user) => {
      if (!user) {
        try {
          await authSdk.signInAnonymously(auth);
        } catch (error) {
          console.error("Anonymous auth failed", error);
          setCloudStatus(localStorage.getItem(CACHE_KEY) ? "Кеш облака" : "Локальные данные");
        }
        return;
      }

      const ref = firestoreSdk.doc(db, "config", "main");
      firestoreSdk.onSnapshot(ref, (snapshot) => {
        if (snapshot.exists()) {
          applyCloudData(snapshot.data());
        } else {
          setCloudStatus(localStorage.getItem(CACHE_KEY) ? "Кеш облака" : "Облако подключено");
        }
      }, (error) => {
        console.error("Firestore snapshot failed", error);
        setCloudStatus(localStorage.getItem(CACHE_KEY) ? "Кеш облака" : "Ошибка облака");
      });
    });
  } catch (error) {
    console.error("Cloud init failed", error);
    setCloudStatus(localStorage.getItem(CACHE_KEY) ? "Кеш облака" : "Локальные данные");
  }
}

dayNav.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-day]");
  if (!btn) return;
  selectedDay = btn.dataset.day;
  render();
});

const now = new Date();
todayLabel.textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long", day: "numeric", month: "long",
}).format(now);

const hasCache = loadCache();
if (hasCache) setCloudStatus("Кеш облака");
render();
initCloud();
