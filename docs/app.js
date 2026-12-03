const DAYS = [
  { key: "monday", name: "Понедельник", short: "ПН" },
  { key: "tuesday", name: "Вторник", short: "ВТ" },
  { key: "wednesday", name: "Среда", short: "СР" },
  { key: "thursday", name: "Четверг", short: "ЧТ" },
  { key: "friday", name: "Пятница", short: "ПТ" },
];

const BELLS = ["08:30", "09:20", "10:20", "11:20", "12:10", "13:00", "13:50", "14:40", "15:20", "16:10"];

const SCHEDULE = {
  monday: ["ТОиRemТиСхМаш", "УстСмашС/хНазн", "РусЛит", "УстрИЭкспАвтом", "Математика", "ОБЕД", "ИстБельвКонтВи", "РусЯзык", "Обществовед", ""],
  tuesday: ["", "БелЛит", "ФизКультура", "Физика", "УстрАгрТехОбор", "УстСмашС/хНазн", "ОБЕД", "Математика", "", ""],
  wednesday: ["", "УстрКолТрактСМ", "УстрИЭкспАвтом", "БелЯзык", "УстрКолТрактСМ", "ТОиRemТиСхМаш", "ОБЕД", "Биология", "", ""],
  thursday: ["", "Математика", "Биология", "ФизКультура", "ЗащитаНасОтЧС", "Физика", "ОБЕД", "ФизКультура", "Химия", ""],
  friday: ["ПДД", "Обществовед", "Химия", "ИнострЯ/ИнострЯ", "ОБЕД", "ТОиRemТиСхМаш", "УстрАгрТехОбор", "", "", ""],
};

const ROOMS = {
  monday: ["27", "28", "6", "31", "5", "", "1", "6", "1", ""],
  tuesday: ["", "32", "", "18", "31", "28", "", "5", "", ""],
  wednesday: ["", "27", "31", "14", "27", "27", "", "3", "", ""],
  thursday: ["", "5", "3", "", "19", "18", "", "", "9", ""],
  friday: ["13", "1", "9", "22/15", "", "27", "31", "", "", ""],
};

const dayNav = document.getElementById("day-nav");
const lessonsEl = document.getElementById("lessons");
const dayTitle = document.getElementById("day-title");
const dayKicker = document.getElementById("day-kicker");
const lessonCount = document.getElementById("lesson-count");
const todayLabel = document.getElementById("today-label");

function todayKey() {
  const day = new Date().getDay();
  return day >= 1 && day <= 5 ? DAYS[day - 1].key : "monday";
}

function isToday(dayKey) {
  const day = new Date().getDay();
  return day >= 1 && day <= 5 && DAYS[day - 1].key === dayKey;
}

let selectedDay = todayKey();

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

function renderNav() {
  dayNav.innerHTML = DAYS.map((day) => `
    <button class="day-btn ${day.key === selectedDay ? "active" : ""}" data-day="${day.key}" type="button">
      <strong>${day.short}</strong>
      <small>${isToday(day.key) ? "Сегодня" : ""}</small>
    </button>
  `).join("");
}

function renderDay() {
  const day = DAYS.find((d) => d.key === selectedDay);
  const items = SCHEDULE[day.key]
    .map((name, index) => ({ name: name.trim(), room: (ROOMS[day.key][index] || "").trim(), time: BELLS[index], index }))
    .filter((item) => item.name);

  dayTitle.textContent = day.name;
  dayKicker.textContent = isToday(day.key) ? "Сегодня" : "Расписание дня";
  lessonCount.textContent = `${items.length} ${items.length === 1 ? "урок" : items.length > 1 && items.length < 5 ? "урока" : "уроков"}`;

  if (!items.length) {
    lessonsEl.innerHTML = '<div class="empty">На этот день занятий нет</div>';
    return;
  }

  lessonsEl.innerHTML = items.map((item) => `
    <div class="lesson ${isToday(day.key) ? "today" : ""}">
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

render();
