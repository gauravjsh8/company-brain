// Company Brain – frontend. Vanilla JS, talks to the Express API through Nginx (/api/...).
const app = document.getElementById("app");

// ---------- helpers ----------
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const pick = (obj, ...keys) => {
  for (const k of keys)
    if (obj && obj[k] != null && obj[k] !== "") return obj[k];
  return "";
};

const fmtDate = (v) => {
  if (v == null || v === "") return "";
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s;
};

async function api(path) {
  const res = await fetch("/api" + path);
  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* not JSON */
  }
  if (!res.ok) throw new Error((data && data.error) || `Virhe ${res.status}`);
  return data;
}

const LABELS = {
  customer_id: "Asiakas-ID",
  organisation_name: "Organisaatio",
  contact_email: "Tuen sähköposti",
  support_contact_email: "Tuen sähköposti",
  email: "Tuen sähköposti",
  site: "Toimipaikka",
  office: "Toimipaikka",
  device_id: "Laite-ID",
  manufacturer: "Valmistaja",
  model: "Malli",
  serial_number: "Sarjanumero",
  operating_system: "Käyttöjärjestelmä",
  os: "Käyttöjärjestelmä",
  status: "Tila",
  device_status: "Tila",
};
const label = (k) => LABELS[k] || k.replace(/_/g, " ");

// Shows every plain field of a record, so nothing is lost if a field name differs from what we expected.
function facts(obj, skip = []) {
  const rows = Object.entries(obj)
    .filter(
      ([k, v]) =>
        !skip.includes(k) &&
        k !== "date" &&
        (v === null || typeof v !== "object"),
    )
    .map(
      ([k, v]) => `<dt>${esc(label(k))}</dt><dd>${esc(fmtDate(v)) || "–"}</dd>`,
    )
    .join("");
  return `<dl class="facts">${rows}</dl>`;
}

const STATUS_FI = {
  current: "Voimassa",
  upcoming: "Alkamassa",
  expired: "Päättynyt",
};
const agreementBadge = (s) =>
  `<span class="badge ${esc(s)}">${esc(STATUS_FI[s] || s)}</span>`;

const custLink = (id, text) =>
  `<a href="#/customer/${encodeURIComponent(id)}">${esc(text || id)}</a>`;
const devLink = (id, text) =>
  `<a href="#/device/${encodeURIComponent(id)}">${esc(text || id)}</a>`;

function agreementRows(list) {
  if (!list.length) return `<p class="empty">Ei tukisopimuksia.</p>`;
  return `<div class="table-wrap"><table>
    <thead><tr><th>Sopimus</th><th>Tukitaso</th><th>Voimassa</th><th>Tila</th><th>PDF</th></tr></thead>
    <tbody>${list
      .map(
        (a) => `<tr>
      <td>${esc(a.title)}</td>
      <td>${esc(a.support_plan)}</td>
      <td>${esc(fmtDate(a.valid_from))} – ${esc(fmtDate(a.valid_until))}</td>
      <td>${agreementBadge(a.status)}</td>
      <td><a href="${esc(a.pdf_url)}" target="_blank" rel="noopener">Avaa PDF</a></td>
    </tr>`,
      )
      .join("")}</tbody></table></div>`;
}

function ticketList(list, showDevice) {
  if (!list.length) return `<p class="empty">Ei tikettejä.</p>`;
  return list
    .map((t) => {
      const title = pick(t, "title", "subject") || t.ticket_id;
      const desc = pick(t, "problem_description", "description", "problem");
      const status = String(pick(t, "status"));
      const cls = /resolv|closed|ratk/i.test(status) ? "resolved" : "open";
      return `<article class="ticket">
      <h3>${esc(t.ticket_id)} · ${esc(title)} <span class="badge ${cls}">${esc(status)}</span></h3>
      <p class="meta">Avattu ${esc(fmtDate(t.opened_at))}${showDevice && t.device_id ? " · laite " + devLink(t.device_id) : ""}</p>
      ${desc ? `<p>${esc(desc)}</p>` : ""}
      ${t.resolution ? `<p class="res"><strong>Ratkaisu:</strong> ${esc(t.resolution)}</p>` : ""}
    </article>`;
    })
    .join("");
}

function setActive(id) {
  document
    .querySelectorAll(".top nav a")
    .forEach((a) => a.classList.toggle("active", a.id === id));
}

function searchForm(action, value, placeholder, name) {
  return `<form class="search" data-action="${action}" role="search">
    <input type="search" name="q" value="${esc(value)}" placeholder="${esc(placeholder)}" aria-label="${esc(name)}" autofocus>
    <button type="submit">Hae</button>
  </form>`;
}

// ---------- views ----------
async function viewSearch(q) {
  setActive("nav-search");
  app.innerHTML = `<h1>Asiakkaat ja laitteet</h1>
    <p class="sub">Hae organisaation nimellä, asiakas-ID:llä tai laitteen ID:llä (esim. LT-1042).</p>
    ${searchForm("search", q, "Organisaatio, asiakas-ID tai laite-ID", "Haku")}
    <div id="out"></div>`;
  if (q === "") return;
  const out = document.getElementById("out");
  out.innerHTML = `<p class="empty">Haetaan…</p>`;
  try {
    const [customers, devices] = await Promise.all([
      api("/customers?q=" + encodeURIComponent(q)),
      api("/devices?q=" + encodeURIComponent(q)),
    ]);
    const custHtml = customers.length
      ? `<ul class="results">${customers
          .map(
            (
              c,
            ) => `<li><a href="#/customer/${encodeURIComponent(c.customer_id)}">
          <span><span class="id">${esc(c.customer_id)}</span>${esc(c.organisation_name)}</span>
          <span class="meta">${esc(pick(c, "site", "office"))}</span></a></li>`,
          )
          .join("")}</ul>`
      : `<p class="empty">Ei asiakkaita haulla “${esc(q)}”.</p>`;
    const devHtml = devices.length
      ? `<ul class="results">${devices
          .map(
            (d) => `<li><a href="#/device/${encodeURIComponent(d.device_id)}">
          <span><span class="id">${esc(d.device_id)}</span>${esc(d.model)}</span>
          <span class="meta">${esc(d.organisation_name)}</span></a></li>`,
          )
          .join("")}</ul>`
      : `<p class="empty">Ei laitteita haulla “${esc(q)}”.</p>`;
    out.innerHTML = `<section class="panel"><h2>Asiakkaat (${customers.length})</h2>${custHtml}</section>
      <section class="panel"><h2>Laitteet (${devices.length})</h2>${devHtml}</section>`;
  } catch (e) {
    out.innerHTML = `<p class="error">Haku epäonnistui: ${esc(e.message)}</p>`;
  }
}

async function viewCustomer(id) {
  setActive("nav-search");
  app.innerHTML = `<p class="empty">Ladataan…</p>`;
  try {
    const c = await api("/customers/" + encodeURIComponent(id));
    app.innerHTML = `<a class="back" href="#/">← Takaisin hakuun</a>
      <h1>${esc(c.organisation_name)}</h1>
      <p class="sub">Asiakas ${esc(c.customer_id)}</p>
      <section class="panel">${facts(c, ["laptops", "agreements", "tickets"])}</section>
      <section class="panel"><h2>Tukisopimukset</h2>${agreementRows(c.agreements)}</section>
      <section class="panel"><h2>Laitteet (${c.laptops.length})</h2>${
        c.laptops.length
          ? `<div class="table-wrap"><table>
              <thead><tr><th>Laite-ID</th><th>Valmistaja</th><th>Malli</th><th>Käyttöjärjestelmä</th><th>Tila</th></tr></thead>
              <tbody>${c.laptops
                .map(
                  (l) => `<tr>
                <td>${devLink(l.device_id)}</td>
                <td>${esc(l.manufacturer)}</td>
                <td>${esc(l.model)}</td>
                <td>${esc(pick(l, "operating_system", "os"))}</td>
                <td>${esc(pick(l, "device_status", "status"))}</td></tr>`,
                )
                .join("")}</tbody></table></div>`
          : `<p class="empty">Ei laitteita.</p>`
      }</section>
      <section class="panel"><h2>Tiketit (${c.tickets.length})</h2>${ticketList(c.tickets, true)}</section>`;
  } catch (e) {
    app.innerHTML = `<a class="back" href="#/">← Takaisin hakuun</a><p class="error">${esc(e.message)}</p>`;
  }
}

async function viewDevice(id) {
  setActive("nav-search");
  app.innerHTML = `<p class="empty">Ladataan…</p>`;
  try {
    const d = await api("/devices/" + encodeURIComponent(id));
    const a = d.current_agreement;
    const agreementHtml = a
      ? `<section class="panel agreement-hero"><h2>Voimassa oleva tukisopimus</h2>
          <p><strong>${esc(a.title)}</strong> · ${esc(a.support_plan)} ${agreementBadge(a.status)}</p>
          <p class="meta">${esc(fmtDate(a.valid_from))} – ${esc(fmtDate(a.valid_until))}</p>
          <p><a href="${esc(a.pdf_url)}" target="_blank" rel="noopener">Avaa sopimus (PDF)</a></p></section>`
      : `<section class="panel agreement-hero none"><h2>Tukisopimus</h2>
          <p class="none-text">Asiakkaalla ei ole voimassa olevaa tukisopimusta.</p></section>`;
    app.innerHTML = `<a class="back" href="#/">← Takaisin hakuun</a>
      <h1>${esc(d.device_id)}</h1>
      <p class="sub">${esc([d.manufacturer, d.model].filter(Boolean).join(" "))} · omistaja ${d.customer ? custLink(d.customer.customer_id, d.customer.organisation_name) : esc(d.customer_id)}</p>
      ${agreementHtml}
      <section class="panel">${facts(d, ["customer", "current_agreement", "tickets"])}</section>
      <section class="panel"><h2>Laitteen tiketit (${d.tickets.length})</h2>${ticketList(d.tickets, false)}</section>`;
  } catch (e) {
    app.innerHTML = `<a class="back" href="#/">← Takaisin hakuun</a><p class="error">${esc(e.message)}</p>`;
  }
}

async function viewGuides(q) {
  setActive("nav-guides");
  app.innerHTML = `<h1>Tukioppaat</h1>
    <p class="sub">Hae oppaan otsikosta tai sisällöstä, esim. “varallaolo” tai “lainakone”.</p>
    ${searchForm("guides", q, "Hakusana", "Oppaan haku")}
    <div id="out"></div>`;
  const out = document.getElementById("out");
  out.innerHTML = `<p class="empty">Haetaan…</p>`;
  try {
    const rows = await api("/guides?q=" + encodeURIComponent(q));
    // The API returns one row per version; show each guide once (newest version comes first).
    const seen = new Set();
    const guides = rows.filter((g) =>
      seen.has(g.guide_id) ? false : seen.add(g.guide_id),
    );
    out.innerHTML = guides.length
      ? `<section class="panel"><ul class="results">${guides
          .map(
            (g) => `<li><a href="#/guide/${encodeURIComponent(g.guide_id)}">
          <span><span class="id">${esc(g.guide_id)}</span>${esc(g.title)}</span>
          <span class="meta">versio ${esc(g.version)}</span></a></li>`,
          )
          .join("")}</ul></section>`
      : `<p class="empty">Ei oppaita haulla “${esc(q)}”.</p>`;
  } catch (e) {
    out.innerHTML = `<p class="error">Haku epäonnistui: ${esc(e.message)}</p>`;
  }
}

async function viewGuide(id, version) {
  setActive("nav-guides");
  app.innerHTML = `<p class="empty">Ladataan…</p>`;
  try {
    const [g, versions] = await Promise.all([
      api(
        "/guides/" +
          encodeURIComponent(id) +
          (version ? "?version=" + encodeURIComponent(version) : ""),
      ),
      api("/guides/" + encodeURIComponent(id) + "/versions"),
    ]);
    // guide:GUIDE-103 (from the import) → #/guide/GUIDE-103 (an app link)
    const md = (g.content_md || "").replace(
      /\]\(guide:([^)]+)\)/g,
      "](#/guide/$1)",
    );
    const html = DOMPurify.sanitize(marked.parse(md));
    app.innerHTML = `<a class="back" href="#/guides">← Takaisin oppaisiin</a>
      <h1>${esc(g.title)}</h1>
      <div class="guide-meta">
        <span>Versio ${esc(g.version)} <span class="badge ${g.status === "published" ? "current" : ""}">${esc(g.status)}</span></span>
        <span>Voimassa ${esc(fmtDate(g.effective_from))}${g.effective_until ? " – " + esc(fmtDate(g.effective_until)) : " alkaen"}</span>
        ${
          versions.length > 1
            ? `<label>Versio: <select id="ver">${versions
                .map(
                  (v) =>
                    `<option value="${esc(v.version)}" ${String(v.version) === String(g.version) ? "selected" : ""}>${esc(v.version)} (${esc(v.status)})</option>`,
                )
                .join("")}</select></label>`
            : ""
        }
      </div>
      <article class="panel md">${html}</article>`;
    const sel = document.getElementById("ver");
    if (sel)
      sel.addEventListener(
        "change",
        () =>
          (location.hash = `#/guide/${encodeURIComponent(id)}/${encodeURIComponent(sel.value)}`),
      );
  } catch (e) {
    app.innerHTML = `<a class="back" href="#/guides">← Takaisin oppaisiin</a><p class="error">${esc(e.message)}</p>`;
  }
}

// External links in guides open in a new tab; links to other guides stay in the app.
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (
    node.tagName === "A" &&
    /^https?:/i.test(node.getAttribute("href") || "")
  ) {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

// ---------- routing ----------
function route() {
  const parts = location.hash
    .replace(/^#\/?/, "")
    .split("/")
    .map(decodeURIComponent);
  const [page, a, b] = parts;
  if (page === "customer" && a) viewCustomer(a);
  else if (page === "device" && a) viewDevice(a);
  else if (page === "guides") viewGuides(a || "");
  else if (page === "guide" && a) viewGuide(a, b);
  else if (page === "search") viewSearch(a || "");
  else viewSearch("");
  window.scrollTo(0, 0);
}

app.addEventListener("submit", (e) => {
  const form = e.target.closest("form.search");
  if (!form) return;
  e.preventDefault();
  const q = form.q.value.trim();
  location.hash =
    (form.dataset.action === "guides" ? "#/guides/" : "#/search/") +
    encodeURIComponent(q);
});

window.addEventListener("hashchange", route);
route();
