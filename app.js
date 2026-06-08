const contentUrl = "lumora_nest_practice_content.md?v=20260606-3";

const state = {
  company: null,
  dailyPlan: [],
  positions: [],
  currentText: "",
};

const output = document.querySelector("#output");
const outputTitle = document.querySelector("#output-title");
const positionGrid = document.querySelector("#position-grid");
const toast = document.querySelector("#toast");

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const imagePathForPosition = (number) =>
  `assets/positions/position-${String(number).padStart(2, "0")}.${number <= 2 ? "jpg" : "webp"}`;

const getField = (source, label) => {
  const pattern = new RegExp(`\\*\\*${escapeRegExp(label)}:\\*\\*\\s*([^\\n]+)`);
  const match = source.match(pattern);
  return match ? match[1].trim() : "";
};

const clearMarkdown = (value) =>
  value
    .replace(/\*\*/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

function parseContent(markdown) {
  const sections = markdown.split(/\n---\n\n/);
  const companySection = sections[0];

  const company = {
    name: getField(companySection, "Company name"),
    field: getField(companySection, "Field of activity"),
    concept: getField(companySection, "Brand concept"),
    logo: getField(companySection, "Logo concept"),
    logoPrompt: getField(companySection, "Logo image generation prompt in English"),
  };

  const dailyPlan = [...companySection.matchAll(/\*\*(Day \d+):\*\*\s*([^\n]+)/g)].map((match) => ({
    day: match[1],
    positions: match[2],
  }));

  const positions = sections.slice(1).map((block, index) => {
    const articleMatch = block.match(/\*\*English article\/description:\*\*\n\n([\s\S]*)$/);
    const article = articleMatch ? articleMatch[1].trim() : "";

    return {
      number: index + 1,
      title: getField(block, "Product title in English"),
      prompt: getField(block, "Image generation prompt in English"),
      seoTitle: getField(block, "SEO title"),
      seoDescription: getField(block, "SEO description"),
      category: getField(block, "Category suggestion"),
      language: getField(block, "Language suggestion"),
      article,
      characterCount: article.length,
      image: imagePathForPosition(index + 1),
    };
  });

  return { company, dailyPlan, positions };
}

function setActive(action) {
  document.querySelectorAll(".control-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.action === action);
  });
}

function showToast(message = "Скопировано") {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 1400);
}

async function copyText(text) {
  if (!text.trim()) return;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  showToast();
}

function fieldTemplate(label, value, className = "") {
  return `
    <article class="field ${className}">
      <header>
        <h3>${escapeHtml(label)}</h3>
        <button class="copy-field" type="button" data-copy="${escapeHtml(value)}">Копировать</button>
      </header>
      <p>${escapeHtml(value)}</p>
    </article>
  `;
}

function setOutput(title, html, plainText) {
  outputTitle.textContent = title;
  output.innerHTML = html;
  state.currentText = plainText;
}

function showEmptyState() {
  setActive("");
  state.currentText = "";
  setOutput(
    "Ожидает запроса",
    `<div class="empty-state">
      <p class="eyebrow">Генератор готов</p>
      <h3>Нажмите кнопку генерации</h3>
      <p>Результат появится здесь только после запроса: компания, план, день или отдельная позиция.</p>
      <div class="empty-actions">
        <button class="button primary" type="button" data-action="show-company">Сгенерировать компанию</button>
        <button class="button secondary" type="button" data-action="show-random">Сгенерировать позицию</button>
      </div>
    </div>`,
    ""
  );
}

function showCompany() {
  setActive("show-company");
  const { company } = state;
  const plainText = [
    `Название компании: ${company.name}`,
    `Сфера деятельности: ${company.field}`,
    `Концепция бренда: ${company.concept}`,
    `Концепция логотипа: ${company.logo}`,
    `Промпт для генерации логотипа на английском: ${company.logoPrompt}`,
  ].join("\n\n");

  setOutput(
    "Сгенерирована компания",
    `<div class="generated-block">
      ${fieldTemplate("Название компании", company.name)}
      ${fieldTemplate("Сфера деятельности", company.field)}
      ${fieldTemplate("Концепция бренда", company.concept)}
      ${fieldTemplate("Концепция логотипа", company.logo)}
      ${fieldTemplate("Промпт для генерации логотипа на английском", company.logoPrompt, "prompt-field")}
    </div>`,
    plainText
  );
}

function positionText(position) {
  return [
    `Позиция ${position.number}`,
    `Название позиции на английском: ${position.title}`,
    `Сгенерированное изображение: ${position.image}`,
    `Промпт для генерации картинки на английском: ${position.prompt}`,
    `SEO title: ${position.seoTitle}`,
    `SEO description: ${position.seoDescription}`,
    `Рубрика: ${position.category}`,
    `Язык: ${position.language}`,
    `Статья/описание на английском:`,
    position.article,
  ].join("\n\n");
}

function positionTemplate(position) {
  return `
    <article class="generated-image">
      <img src="${escapeHtml(position.image)}" alt="${escapeHtml(position.title)}" loading="lazy">
      <div>
        <h3>Сгенерированное изображение</h3>
        <p>${escapeHtml(position.image)}</p>
        <button class="copy-field" type="button" data-copy="${escapeHtml(position.image)}">Копировать путь</button>
      </div>
    </article>
    <div class="position-output">
      ${fieldTemplate("Название позиции на английском", position.title)}
      ${fieldTemplate("Рубрика", position.category)}
      ${fieldTemplate("Язык", position.language)}
      ${fieldTemplate("Количество символов статьи", String(position.characterCount))}
      ${fieldTemplate("Промпт для генерации картинки на английском", position.prompt, "prompt-field")}
      ${fieldTemplate("SEO title", position.seoTitle)}
      ${fieldTemplate("SEO description", position.seoDescription)}
      ${fieldTemplate("Статья/описание на английском", position.article, "article-field")}
    </div>
  `;
}

function showPosition(number) {
  setActive("");
  const position = state.positions.find((item) => item.number === number);
  if (!position) return;
  setOutput(`Сгенерирована позиция ${number}: ${position.title}`, positionTemplate(position), positionText(position));
  document.querySelector("#generator").scrollIntoView({ behavior: "smooth", block: "start" });
}

function showDailyPlan() {
  setActive("show-daily-plan");
  const plainText = state.dailyPlan.map((item) => `${item.day.replace("Day", "День")}: ${item.positions}`).join("\n");
  const html = `<div class="generated-block">${state.dailyPlan
    .map((item) => fieldTemplate(item.day.replace("Day", "День"), item.positions))
    .join("")}</div>`;
  setOutput("Сгенерирован план загрузки", html, plainText);
}

function showDay(day) {
  setActive("");
  const start = (day - 1) * 2;
  const items = state.positions.slice(start, start + 2);
  const plainText = items.map(positionText).join("\n\n---\n\n");
  const html = `<div class="generated-block">${items
    .map((position) => `
      <article class="field">
        <header>
          <h3>День ${day} / Позиция ${position.number}</h3>
          <button class="copy-field" type="button" data-copy="${escapeHtml(positionText(position))}">Копировать позицию</button>
        </header>
        <p><strong>${escapeHtml(position.title)}</strong></p>
      </article>
      ${positionTemplate(position)}
    `)
    .join("")}</div>`;
  setOutput(`Сгенерирован день ${day}: 2 позиции`, html, plainText);
  document.querySelector("#generator").scrollIntoView({ behavior: "smooth", block: "start" });
}

function showAll() {
  setActive("show-all");
  const plainText = state.positions.map(positionText).join("\n\n---\n\n");
  const html = `<div class="generated-block">${state.positions
    .map((position) => `
      <article class="field">
        <header>
          <h3>Позиция ${position.number}: ${escapeHtml(position.title)}</h3>
          <button class="copy-field" type="button" data-copy="${escapeHtml(positionText(position))}">Копировать позицию</button>
        </header>
        <p>${escapeHtml(position.category)} · ${escapeHtml(position.language)} · ${position.characterCount} символов</p>
      </article>
      ${positionTemplate(position)}
    `)
    .join("")}</div>`;
  setOutput("Сгенерированы все позиции", html, plainText);
}

function showRandom() {
  const number = Math.floor(Math.random() * state.positions.length) + 1;
  showPosition(number);
}

function renderPositionGrid() {
  positionGrid.innerHTML = state.positions
    .map(
      (position) => `
        <button class="position-card" type="button" data-position="${position.number}">
          <img src="${escapeHtml(position.image)}" alt="${escapeHtml(position.title)}" loading="lazy">
          <small>Позиция ${position.number}</small>
          <strong>${escapeHtml(position.title)}</strong>
          <span>${escapeHtml(position.category)}</span>
          <em>Сгенерировать позицию</em>
        </button>
      `
    )
    .join("");
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button, a");
    if (!target) return;

    if (target.dataset.action === "show-company") showCompany();
    if (target.dataset.action === "show-daily-plan") showDailyPlan();
    if (target.dataset.action === "show-all") showAll();
    if (target.dataset.action === "show-random") showRandom();
    if (target.dataset.action === "copy-output") copyText(state.currentText);
    if (target.dataset.day) showDay(Number(target.dataset.day));
    if (target.dataset.position) showPosition(Number(target.dataset.position));
    if (target.dataset.copy) copyText(target.dataset.copy);
  });
}

async function init() {
  bindEvents();

  try {
    const response = await fetch(contentUrl, { cache: "no-store" });
    if (!response.ok) throw new Error(`Could not load ${contentUrl}`);
    const markdown = await response.text();
    const parsed = parseContent(markdown);
    state.company = parsed.company;
    state.dailyPlan = parsed.dailyPlan;
    state.positions = parsed.positions;
    renderPositionGrid();
    showEmptyState();
  } catch (error) {
    setOutput(
      "Файл контента не загрузился",
      `<div class="generated-block">
        ${fieldTemplate(
          "Как открыть сервис",
          "Запустите локальный сервер в этой папке и откройте локальный URL. Пример: python3 -m http.server 4173"
        )}
        ${fieldTemplate("Ошибка", error.message)}
      </div>`,
      clearMarkdown(error.message)
    );
  }
}

init();
