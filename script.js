"use strict";

/* ==========================================================
   Helpers
   ========================================================== */
const $ = (id) => document.getElementById(id);

const money = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

/** Build an element safely (text is never parsed as HTML). */
function el(tag, { className, text, attrs } = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

/* ==========================================================
   TASK 2: Stock and promotion panel
   ========================================================== */

// Opening catalogue (never modified after this point)
const catalogue = [
  { id: 101, name: "Laptop Pro",    category: "Electronics", price: 1200, inStock: true },
  { id: 102, name: "T-shirt Black", category: "Apparel",     price: 25,   inStock: true },
  { id: 103, name: "Coffee Mug",    category: "Home",        price: 10,   inStock: false },
  { id: 104, name: "Smartphone X",  category: "Electronics", price: 800,  inStock: true },
  { id: 105, name: "Jeans Blue",    category: "Apparel",     price: 75,   inStock: true },
];

// 2.1  filter() + map(): ID and name of electronics currently in stock
const electronicsInStock = catalogue
  .filter((p) => p.category === "Electronics" && p.inStock)
  .map(({ id, name }) => `${id} – ${name}`);

// 2.2  reduce(): combined list price of one unit of every original product
const totalListPrice = catalogue.reduce((sum, p) => sum + p.price, 0);

// 2.3  Arrow function for the 15% discount; object spread keeps the original record
const LAPTOP_DISCOUNT = 0.15;
const applyDiscount = (product, rate = LAPTOP_DISCOUNT) => ({
  ...product,
  originalPrice: product.price,
  promoPrice: Math.round(product.price * (1 - rate) * 100) / 100,
});
const laptop = catalogue.find((p) => p.id === 101);
const laptopPromo = applyDiscount(laptop);

// 2.4  Array spread: six-product preview; the opening array is untouched
const keyboard = { id: 106, name: "Mechanical Keyboard", category: "Electronics", price: 150, inStock: true };
const previewCatalogue = [...catalogue, keyboard];

// 2.5  Destructuring + template literal
const describeProduct = ({ name, category, price, inStock }) =>
  `${name} is a ${category} product priced at ${money(price)} and is currently ${inStock ? "in stock" : "out of stock"}.`;

/* ---------- Rendering for the stock panel ---------- */
let selectedId = 101;

function renderCatalogue() {
  const body = $("catalogue-body");
  body.replaceChildren();

  catalogue.forEach((product) => {
    const { id, name, category, price, inStock } = product;
    const row = el("tr", {
      attrs: {
        tabindex: "0",
        "aria-selected": String(id === selectedId),
        "data-id": String(id),
      },
    });
    row.append(
      el("td", { text: String(id) }),
      el("td", { text: name }),
      el("td", { text: category }),
      el("td", { className: "num", text: money(price) }),
      el("td", { className: inStock ? "" : "out", text: inStock ? "Yes" : "No" })
    );
    const select = () => {
      selectedId = id;
      renderCatalogue();
      $("catalogue-body").querySelector(`[data-id="${id}"]`).focus();
    };
    row.addEventListener("click", select);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select();
      }
    });
    body.append(row);
  });

  $("catalogue-count").textContent = `(${catalogue.length} products)`;
  $("product-sentence").textContent = describeProduct(catalogue.find((p) => p.id === selectedId));
}

function renderFacts() {
  const list = $("electronics-list");
  list.replaceChildren(...electronicsInStock.map((text) => el("li", { text })));

  $("total-price").textContent = money(totalListPrice);
  $("laptop-original").textContent = money(laptopPromo.originalPrice);
  $("laptop-promo").textContent = money(laptopPromo.promoPrice);
}

function renderPreview() {
  const list = $("preview-list");
  list.replaceChildren(
    ...previewCatalogue.map((p) =>
      el("li", {
        className: p.id === keyboard.id ? "new" : "",
        text: `${p.id} – ${p.name} (${money(p.price)})${p.id === keyboard.id ? " – new" : ""}`,
      })
    )
  );
  $("preview-summary").textContent =
    `The preview contains ${previewCatalogue.length} products. ` +
    `The opening catalogue still contains ${catalogue.length}.`;
}

/* ==========================================================
   TASK 1: Technology news (Hacker News public API, no key needed)
   ========================================================== */
const HN_BASE = "https://hacker-news.firebaseio.com/v0";
const NEWS_LIMIT = 5;
let newsRequestId = 0;

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The server replied with status ${response.status}.`);
  return response.json();
}

async function fetchHeadlines() {
  if ($("fail-news").checked) throw new Error("Simulated news failure.");

  const ids = await fetchJson(`${HN_BASE}/topstories.json`);
  if (!Array.isArray(ids)) throw new Error("Unexpected response from the news service.");

  // Request a few extra IDs in case some items are not stories
  const items = await Promise.all(ids.slice(0, NEWS_LIMIT + 5).map((id) => fetchJson(`${HN_BASE}/item/${id}.json`)));

  return items
    .filter((item) => item && item.title && !item.dead && !item.deleted)
    .slice(0, NEWS_LIMIT)
    .map(({ id, title, url }) => {
      const link = url || `https://news.ycombinator.com/item?id=${id}`;
      return { title, link, source: new URL(link).hostname.replace(/^www\./, "") };
    });
}

function renderNews(articles) {
  const panel = $("news-panel");
  if (articles.length === 0) {
    panel.replaceChildren(el("p", { className: "hint", text: "No technology headlines are available right now. Try again in a few minutes." }));
    return;
  }
  const list = el("ul", { className: "news-list" });
  articles.forEach(({ title, link, source }) => {
    const li = el("li");
    const a = el("a", { text: title, attrs: { href: link, target: "_blank", rel: "noopener noreferrer" } });
    li.append(a, el("span", { className: "news-source", text: `Source: ${source}` }));
    list.append(li);
  });
  panel.replaceChildren(list);
}

function renderNewsError(error) {
  const box = el("div", { className: "error-box", attrs: { role: "alert" } });
  box.append(el("p", { text: `Headlines could not be loaded. ${error.message}` }));
  const retry = el("button", { className: "btn", text: "Retry", attrs: { type: "button" } });
  retry.addEventListener("click", loadNews);
  box.append(retry);
  $("news-panel").replaceChildren(box);
}

async function loadNews() {
  const requestId = ++newsRequestId;
  $("news-panel").replaceChildren(el("p", { className: "hint", text: "Loading headlines…" }));
  try {
    const articles = await fetchHeadlines();
    if (requestId !== newsRequestId) return; // a newer request replaced this one
    renderNews(articles);
  } catch (error) {
    if (requestId !== newsRequestId) return;
    renderNewsError(error);
  }
}

/* ==========================================================
   TASK 3: Customer welcome card
   ========================================================== */

/** Resolves after 1.5 seconds with a welcome message for the given name. */
function generateCustomBio(firstName) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if ($("fail-bio").checked) {
        reject(new Error("Simulated welcome-message failure."));
        return;
      }
      resolve(`Welcome to the campus store, ${firstName}! We hope orientation week is going well. Ask us about student offers.`);
    }, 1500);
  });
}

async function fetchCustomer() {
  if ($("fail-profile").checked) throw new Error("Simulated profile failure.");
  const response = await fetch("https://randomuser.me/api/");
  if (!response.ok) throw new Error(`The server replied with status ${response.status}.`);
  const data = await response.json();
  const customer = data.results && data.results[0];
  if (!customer) throw new Error("The profile response contained no customer.");
  return customer;
}

async function loadCustomer() {
  const card = $("customer-card");
  const button = $("load-customer-btn");

  // Clear the previous customer as soon as a new request begins
  card.replaceChildren(el("p", { className: "hint", text: "Loading customer profile…" }));
  button.disabled = true;

  try {
    let customer;
    try {
      customer = await fetchCustomer();
    } catch (error) {
      card.replaceChildren(
        el("p", { className: "error-box", text: `The customer profile could not be loaded. ${error.message} Please try again.`, attrs: { role: "alert" } })
      );
      return;
    }

    // Show name and email immediately
    const { name: { first, last }, email } = customer;
    const bio = el("p", { className: "bio", text: "Preparing welcome message…" });
    card.replaceChildren(
      el("p", { className: "name", text: `${first} ${last}` }),
      el("p", { className: "email", text: email }),
      bio
    );

    // The welcome message needs the first name from the profile, so we wait for it
    try {
      bio.textContent = await generateCustomBio(first);
    } catch (error) {
      bio.className = "bio error";
      bio.setAttribute("role", "alert");
      bio.textContent = `The welcome message could not be prepared. ${error.message}`;
    }
  } finally {
    button.disabled = false;
  }
}

/* ==========================================================
   Start-up
   ========================================================== */
$("load-customer-btn").addEventListener("click", loadCustomer);
$("reload-news-btn").addEventListener("click", loadNews);
$("preview-btn").addEventListener("click", renderPreview);

renderCatalogue();
renderFacts();
loadNews();

// Quick self-check of the acceptance values (visible in the browser console)
console.assert(totalListPrice === 2110, "Total should be 2110");
console.assert(laptopPromo.promoPrice === 1020 && laptopPromo.originalPrice === 1200, "Laptop promo should be 1020");
console.assert(previewCatalogue.length === 6 && catalogue.length === 5, "Preview 6, original 5");
