// ------------- CONFIG -------------
const API_KEY = "347698edaf998c1f18aa28eefd9f268f"; // <= put your real GNews token here
const PAGE_SIZE = 9;

const categoryMap = {
  Technology: "technology",
  Business: "business",
  Health: "health",
  Science: "science",
  Politics: "indian politics",
  Entertainment: "bollywood",
  Sports: "sports",
  World: "world",
  Environment: "environment",
};

// Sample markets data (static demo; can be replaced by live API later)
const marketsData = {
  sensex: { value: 72815.45, change: +0.45 },
  nifty: { value: 22110.35, change: +0.38 },
  usdInr: { value: 83.24, change: -0.10 },
};

// Facts data
const facts = [
  "India is the world’s largest democracy.",
  "Zero was discovered in India!",
  "India has the 2nd largest internet population.",
  "Aryabhata was India’s first satellite, launched in 1975.",
  "The Kumbh Mela gathering is visible from space.",
];

// ---------- State ----------
let selectedCategory = "Technology";
let searchQuery = "";
let currentPage = 1;
let currentArticles = [];
let isLoading = false;
let hasMore = true;

let savedFacts = [];
let currentFactIndex = 0;

// ---------- DOM ----------
const newsContainer = document.getElementById("newsContainer");
const scrollSentinel = document.getElementById("scrollSentinel");
const categoryList = document.getElementById("categoryList");
const searchInput = document.getElementById("searchInput");
const resultsCount = document.getElementById("resultsCount");
const todayDateSpan = document.getElementById("todayDate");

const summaryText = document.getElementById("summaryText");
const summaryDate = document.getElementById("summaryDate");

const factText = document.getElementById("factText");
const prevFactBtn = document.getElementById("prevFactBtn");
const nextFactBtn = document.getElementById("nextFactBtn");
const saveFactBtn = document.getElementById("saveFactBtn");
const savedFactCount = document.getElementById("savedFactCount");
const savedFactsList = document.getElementById("savedFactsList");
const noSavedFactsMsg = document.getElementById("noSavedFactsMsg");
const tabButtons = document.querySelectorAll(".tab-btn");
const currentFactView = document.getElementById("currentFactView");
const savedFactView = document.getElementById("savedFactView");

const loadingEl = document.getElementById("loading");
const themeToggleBtn = document.getElementById("themeToggle");

// Markets DOM
const tickerInner = document.getElementById("tickerInner");
const sensexValueEl = document.getElementById("sensexValue");
const sensexChangeEl = document.getElementById("sensexChange");
const niftyValueEl = document.getElementById("niftyValue");
const niftyChangeEl = document.getElementById("niftyChange");
const usdValueEl = document.getElementById("usdValue");
const usdChangeEl = document.getElementById("usdChange");

// ---------- Helpers ----------
function formatTodayDate() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return "";
  const then = new Date(dateStr);
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

// ---------- Markets Rendering ----------
function renderMarkets() {
  if (!tickerInner) return;

  const { sensex, nifty, usdInr } = marketsData;

  // Fill mini rows
  sensexValueEl.textContent = sensex.value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
  sensexChangeEl.textContent =
    (sensex.change > 0 ? "+" : "") + sensex.change.toFixed(2) + "%";
  sensexChangeEl.classList.toggle("up", sensex.change > 0);
  sensexChangeEl.classList.toggle("down", sensex.change < 0);

  niftyValueEl.textContent = nifty.value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
  niftyChangeEl.textContent =
    (nifty.change > 0 ? "+" : "") + nifty.change.toFixed(2) + "%";
  niftyChangeEl.classList.toggle("up", nifty.change > 0);
  niftyChangeEl.classList.toggle("down", nifty.change < 0);

  usdValueEl.textContent = usdInr.value.toFixed(2);
  usdChangeEl.textContent =
    (usdInr.change > 0 ? "+" : "") + usdInr.change.toFixed(2);
  usdChangeEl.classList.toggle("up", usdInr.change < 0 ? false : true);
  usdChangeEl.classList.toggle("down", usdInr.change < 0);

  // Running ticker text
  const sensexText = `Sensex ${sensex.value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })} (${sensex.change > 0 ? "▲" : "▼"} ${Math.abs(sensex.change).toFixed(
    2
  )}%)`;
  const niftyText = `Nifty ${nifty.value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })} (${nifty.change > 0 ? "▲" : "▼"} ${Math.abs(nifty.change).toFixed(
    2
  )}%)`;
  const usdText = `USD/INR ${usdInr.value.toFixed(2)} (${
    usdInr.change < 0 ? "▼" : "▲"
  } ${Math.abs(usdInr.change).toFixed(2)})`;

  tickerInner.textContent = `${sensexText} • ${niftyText} • ${usdText} • `;
}

// ---------- API Fetch ----------
async function fetchNews(reset = false) {
  if (isLoading) return;
  if (!hasMore && !reset) return;

  if (reset) {
    currentPage = 1;
    currentArticles = [];
    hasMore = true;
    newsContainer.innerHTML = "";
  }

  const keyword = categoryMap[selectedCategory] || "india";
  const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(
    keyword
  )}&lang=en&country=in&max=${PAGE_SIZE}&page=${currentPage}&token=${API_KEY}`;

  isLoading = true;
  loadingEl.classList.remove("hidden");

  try {
    const res = await fetch(url);
    const data = await res.json();
    const articles = data.articles || [];

    if (articles.length === 0) {
      hasMore = false;
    } else {
      currentArticles = currentArticles.concat(
        articles.map((a) => ({
          title: a.title,
          description: a.description || "",
          source: a.source?.name || "News",
          timeAgo: formatTimeAgo(a.publishedAt),
          image: a.image || "https://picsum.photos/500/300?random",
          url: a.url,
          category: selectedCategory,
        }))
      );
      currentPage++;
    }
  } catch (e) {
    console.error("API Error:", e);
    if (currentArticles.length === 0) {
      currentArticles.push({
        title: "Error loading news",
        description: "Check your API key or internet connection.",
        source: "NewsHub",
        timeAgo: "",
        image: "https://picsum.photos/seed/error/500/300",
        url: "#",
        category: selectedCategory,
      });
      hasMore = false;
    }
  } finally {
    isLoading = false;
    loadingEl.classList.add("hidden");
    renderNews();
  }
}

// ---------- Quick Summary ----------
function updateSummary() {
  if (!summaryText || !summaryDate) return;

  if (currentArticles.length === 0) {
    summaryText.textContent =
      "News is still loading. Scroll down a bit to fetch today’s latest headlines.";
    summaryDate.textContent = formatTodayDate();
    return;
  }

  const top = currentArticles.slice(0, 3);
  const titles = top
    .map((a) => (a.title || "").replace(/["“”]/g, "").trim())
    .filter(Boolean);

  const categoryLabel = selectedCategory || "India";

  if (titles.length === 0) {
    summaryText.textContent = `Today in ${categoryLabel}, multiple new stories are being reported across various topics.`;
  } else if (titles.length === 1) {
    summaryText.textContent = `Today in ${categoryLabel}, a key story is: ${titles[0]}.`;
  } else if (titles.length === 2) {
    summaryText.textContent = `Today in ${categoryLabel}, top stories include: ${titles[0]} and ${titles[1]}.`;
  } else {
    summaryText.textContent = `Today in ${categoryLabel}, top stories include: ${titles[0]}, ${titles[1]} and ${titles[2]}.`;
  }

  summaryDate.textContent = formatTodayDate();
}

// ---------- Render ----------
function renderNews() {
  const filtered = currentArticles.filter((n) =>
    (n.title + n.description).toLowerCase().includes(searchQuery.toLowerCase())
  );

  newsContainer.innerHTML = "";
  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    card.onclick = () => {
      if (item.url && item.url !== "#") {
        window.open(item.url, "_blank");
      }
    };

    card.innerHTML = `
      <div class="card-img-wrapper">
        <img src="${item.image}">
        <span class="category-pill">${item.category}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.title}</h3>
        <p class="card-desc">${item.description}</p>
        <div class="card-meta">
          <span>${item.source}</span>
          <span>${item.timeAgo}</span>
        </div>
      </div>`;
    newsContainer.appendChild(card);
  });

  resultsCount.textContent = `${filtered.length} article${
    filtered.length !== 1 ? "s" : ""
  } loaded`;

  updateSummary();
}

// ---------- Facts ----------
function showCurrentFact() {
  factText.textContent = facts[currentFactIndex];
}
function nextFact() {
  currentFactIndex = (currentFactIndex + 1) % facts.length;
  showCurrentFact();
}
function prevFact() {
  currentFactIndex =
    (currentFactIndex - 1 + facts.length) % facts.length;
  showCurrentFact();
}
function saveCurrentFact() {
  const fact = facts[currentFactIndex];
  if (!savedFacts.includes(fact)) {
    savedFacts.push(fact);
    localStorage.setItem("savedFacts", JSON.stringify(savedFacts));
    updateSavedFactsUI();
  }
}
function updateSavedFactsUI() {
  savedFactsList.innerHTML = "";
  savedFacts.forEach((f) => {
    const li = document.createElement("li");
    li.textContent = f;
    savedFactsList.appendChild(li);
  });
  savedFactCount.textContent = savedFacts.length;
  noSavedFactsMsg.style.display = savedFacts.length ? "none" : "block";
}
function switchTab(tab) {
  tabButtons.forEach((btn) =>
    btn.classList.toggle("active", btn.dataset.tab === tab)
  );
  currentFactView.classList.toggle("hidden", tab !== "current");
  savedFactView.classList.toggle("hidden", tab !== "saved");
}

// ---------- Theme ----------
function loadTheme() {
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
    themeToggleBtn.textContent = "☀ Light";
  }
}
function toggleTheme() {
  document.body.classList.toggle("dark");
  localStorage.setItem(
    "theme",
    document.body.classList.contains("dark") ? "dark" : "light"
  );
  themeToggleBtn.textContent = document.body.classList.contains("dark")
    ? "☀ Light"
    : "🌙 Dark";
}

// ---------- Infinite Scroll ----------
const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && !isLoading && hasMore) {
    fetchNews();
  }
});
observer.observe(scrollSentinel);

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  todayDateSpan.textContent = formatTodayDate();
  if (summaryDate) summaryDate.textContent = formatTodayDate();
  if (summaryText)
    summaryText.textContent =
      "Waiting for headlines... scroll a bit to load today’s top stories.";

  loadTheme();
  renderMarkets(); // new widget

  savedFacts = JSON.parse(localStorage.getItem("savedFacts") || "[]");
  updateSavedFactsUI();
  showCurrentFact();

  fetchNews(true);

  categoryList.addEventListener("click", (e) => {
    const li = e.target.closest("[data-category]");
    if (!li) return;
    selectedCategory = li.dataset.category;
    searchQuery = "";
    searchInput.value = "";
    categoryList.querySelectorAll("li").forEach((el) =>
      el.classList.toggle("active", el === li)
    );
    fetchNews(true);
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderNews();
  });

  // facts
  nextFactBtn.addEventListener("click", nextFact);
  prevFactBtn.addEventListener("click", prevFact);
  saveFactBtn.addEventListener("click", saveCurrentFact);
  tabButtons.forEach((b) =>
    b.addEventListener("click", () => switchTab(b.dataset.tab))
  );

  themeToggleBtn.addEventListener("click", toggleTheme);
});
