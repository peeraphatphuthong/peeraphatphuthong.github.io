import { SITE_DATA } from "./data.js";

const params = new URLSearchParams(window.location.search);
const urlLang = params.get("lang");
const urlTheme = params.get("theme");

const state = {
  lang: urlLang === "th" || urlLang === "en" ? urlLang : localStorage.getItem("pp_lang") || "en",
  theme:
    urlTheme === "light" || urlTheme === "dark"
      ? urlTheme
      : localStorage.getItem("pp_theme") ||
        (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"),
  activeStage: 0,
  systemFilter: "all",
  expTrack: "all",
  stackQuery: "",
  cmdHistory: [],
  historyIdx: -1,
};

const COMMANDS = ["help", "whoami", "projects", "experience", "skills", "certs", "contact", "lang en", "lang th", "theme dark", "theme light", "clear"];

const $ = (sel) => document.querySelector(sel);
const esc = (str) =>
  String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function applyTheme(theme) {
  state.theme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", state.theme);
  localStorage.setItem("pp_theme", state.theme);
  const btn = $("#theme-toggle");
  if (btn) {
    btn.innerHTML =
      state.theme === "dark"
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    btn.setAttribute("aria-label", state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function showToast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function renderAll() {
  const t = SITE_DATA.i18n[state.lang];
  document.documentElement.lang = state.lang;
  document.title = t.metaTitle;

  // Nav
  $("#lang-toggle").textContent = state.lang === "en" ? "TH" : "EN";
  $("#nav-overview").textContent = t.nav.overview;
  $("#nav-pipeline").textContent = t.nav.pipeline;
  $("#nav-systems").textContent = t.nav.systems;
  $("#nav-experience").textContent = t.nav.experience;
  $("#nav-stack").textContent = t.nav.stack;
  $("#nav-credentials").textContent = t.nav.credentials;
  $("#m-nav-overview").textContent = t.nav.overview;
  $("#m-nav-pipeline").textContent = t.nav.pipeline;
  $("#m-nav-systems").textContent = t.nav.systems;
  $("#m-nav-experience").textContent = t.nav.experience;
  $("#m-nav-stack").textContent = t.nav.stack;
  $("#m-nav-credentials").textContent = t.nav.credentials;
  $("#cli-btn-label").textContent = t.nav.cliBtn;

  // Hero
  $("#hero-status").textContent = t.hero.status;
  $("#hero-name").textContent = t.hero.name;
  $("#hero-roles").innerHTML = `
    <span class="role-em">${esc(t.hero.roles[0])}</span>
    <span class="role-sep">/</span>
    <span class="role-am">${esc(t.hero.roles[1])}</span>
    <span class="role-sep">/</span>
    <span>${esc(t.hero.roles[2])}</span>
  `;
  $("#hero-summary").textContent = t.hero.summary;
  $("#cta-systems").textContent = t.hero.ctaSystems;
  $("#cta-terminal").textContent = t.hero.ctaTerminal;
  $("#cta-copy-email").textContent = t.hero.ctaCopyEmail;
  $("#cta-print").textContent = t.hero.ctaPrint;

  $("#metrics-grid").innerHTML = t.hero.metrics
    .map(
      (m) => `
      <div class="metric-card">
        <div class="metric-val">${esc(m.value)}</div>
        <div class="metric-label">${esc(m.label)}</div>
        <div class="metric-sub">${esc(m.sub)}</div>
      </div>`
    )
    .join("");

  // Terminal chrome & presets
  $("#term-title").textContent = t.terminal.title;
  $("#term-badge").textContent = t.terminal.badge;
  $("#term-input").placeholder = t.terminal.placeholder;
  $("#term-presets").innerHTML = t.terminal.presets
    .map((cmd) => `<button type="button" class="preset-chip" data-cmd="${esc(cmd)}">${esc(cmd)}</button>`)
    .join("");

  renderPipeline();
  renderSystems();
  renderExperience();
  renderStack();
  renderCredentials();

  // Footer
  $("#footer-left").textContent = t.footer.left;
  $("#footer-right").textContent = t.footer.right;
}

function renderPipeline() {
  const p = SITE_DATA.i18n[state.lang].pipeline;
  $("#pipeline-tag").textContent = p.tag;
  $("#pipeline-title").textContent = p.title;
  $("#pipeline-subtitle").textContent = p.subtitle;

  $("#pipeline-track").innerHTML = p.stages
    .map(
      (s, i) => `
      <button type="button" class="stage-node ${i === state.activeStage ? "active" : ""}" data-stage="${i}">
        <div class="stage-head">
          <span class="stage-num">${esc(s.num)}</span>
          <span>${esc(s.name)}</span>
        </div>
        <div class="stage-lines">
          ${s.short.map((line) => `<span>${esc(line)}</span>`).join("")}
        </div>
      </button>`
    )
    .join("");

  const cur = p.stages[state.activeStage];
  $("#stage-inspector").innerHTML = `
    <div>
      <div class="inspector-kicker">${esc(p.inspectorLabel)} // ${esc(cur.num)} ${esc(cur.name)}</div>
      <h3 class="inspector-title">${esc(cur.headline)}</h3>
      <p class="inspector-desc">${esc(cur.description)}</p>
      <ul class="inspector-list">
        ${cur.practices.map((item) => `<li>${esc(item)}</li>`).join("")}
      </ul>
    </div>
    <div>
      <div class="inspector-kicker">STACK IN THIS STAGE</div>
      <div class="inspector-tools">
        ${cur.tools.map((tool, idx) => `<span class="tag ${idx < 2 ? "em" : ""}">${esc(tool)}</span>`).join("")}
      </div>
    </div>
  `;
}

function renderSystems() {
  const s = SITE_DATA.i18n[state.lang].systems;
  $("#systems-tag").textContent = s.tag;
  $("#systems-title").textContent = s.title;
  $("#systems-subtitle").textContent = s.subtitle;

  $("#system-filters").innerHTML = s.filters
    .map(
      (f) =>
        `<button type="button" class="filter-pill ${state.systemFilter === f.id ? "active" : ""}" data-sys-filter="${esc(f.id)}">${esc(f.label)}</button>`
    )
    .join("");

  const list = state.systemFilter === "all" ? s.items : s.items.filter((x) => x.category === state.systemFilter);

  $("#systems-grid").innerHTML = list
    .map((item, idx) => {
      const fullSpan = list.length % 2 === 1 && idx === list.length - 1 ? "full-span" : "";
      const action = item.repo
        ? `<a class="repo-link" href="${esc(item.repo)}" target="_blank" rel="noopener noreferrer">${esc(s.viewRepo)} ↗</a>`
        : `<span class="tag am">${esc(s.privateBadge)}</span>`;

      return `
      <article class="system-card ${fullSpan}">
        <div class="system-top">
          <div>
            <h3 class="system-name">${esc(item.name)}</h3>
            <p class="system-sub">${esc(item.subtitle)}</p>
          </div>
          ${action}
        </div>
        <div class="system-badges">
          ${item.badges.map((b, idx) => `<span class="tag ${idx === 0 ? "em" : ""}">${esc(b)}</span>`).join("")}
        </div>
        <p class="system-summary">${esc(item.summary)}</p>
        <div class="topology-box">
          <div class="topology-title">${esc(s.archLabel)}</div>
          <div class="topology-grid">
            ${item.topology
              .map(
                (node) => `
              <div class="topo-node">
                <div class="topo-node-label">${esc(node.label)}</div>
                <div class="topo-node-detail">${esc(node.detail)}</div>
              </div>`
              )
              .join("")}
          </div>
        </div>
        <ul class="system-highlights">
          ${item.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
        </ul>
        <div class="system-stack">
          ${item.stack.map((st) => `<span class="tag">${esc(st)}</span>`).join("")}
        </div>
      </article>`;
    })
    .join("");
}

function renderExperience() {
  const e = SITE_DATA.i18n[state.lang].experience;
  $("#exp-tag").textContent = e.tag;
  $("#exp-title").textContent = e.title;
  $("#exp-subtitle").textContent = e.subtitle;

  $("#exp-tracks").innerHTML = e.tracks
    .map(
      (tr) =>
        `<button type="button" class="filter-pill ${state.expTrack === tr.id ? "active" : ""}" data-exp-track="${esc(tr.id)}">${esc(tr.label)}</button>`
    )
    .join("");

  $("#exp-timeline").innerHTML = e.roles
    .map((r) => {
      const dimmed = state.expTrack !== "all" && !r.tracks.includes(state.expTrack) ? "dimmed" : "";
      return `
      <article class="exp-card ${dimmed}">
        <div class="exp-top">
          <h3 class="exp-role">${esc(r.role)} <span class="exp-company">@ ${esc(r.company)}</span></h3>
          <div class="exp-meta">
            <span>${esc(r.period)}</span>
            <span class="tag">${esc(r.type)}</span>
          </div>
        </div>
        <ul class="exp-bullets">
          ${r.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
        </ul>
        <div class="exp-tags">
          ${r.tags.map((tg) => `<span class="tag">${esc(tg)}</span>`).join("")}
        </div>
      </article>`;
    })
    .join("");
}

function renderStack() {
  const st = SITE_DATA.i18n[state.lang].stack;
  $("#stack-tag").textContent = st.tag;
  $("#stack-title").textContent = st.title;
  $("#stack-subtitle").textContent = st.subtitle;
  $("#stack-search").placeholder = st.searchPlaceholder;

  const q = state.stackQuery.trim().toLowerCase();
  let totalMatches = 0;

  $("#stack-grid").innerHTML = st.categories
    .map((cat) => {
      const tagsHtml = cat.items
        .map((item) => {
          const hit = q && item.toLowerCase().includes(q);
          if (hit) totalMatches++;
          const cls = !q ? "" : hit ? "matched" : "faded";
          return `<span class="stack-tag ${cls}">${esc(item)}</span>`;
        })
        .join("");

      return `
      <div class="stack-panel">
        <div class="stack-panel-head">
          <span class="stack-panel-num">${esc(cat.num)}</span>
          <span>// ${esc(cat.title.toUpperCase())}</span>
        </div>
        <div class="stack-items">${tagsHtml}</div>
      </div>`;
    })
    .join("");

  const emptyEl = $("#stack-empty");
  if (q && totalMatches === 0) {
    emptyEl.textContent = st.noMatch;
    emptyEl.style.display = "block";
  } else {
    emptyEl.style.display = "none";
  }
}

function renderCredentials() {
  const c = SITE_DATA.i18n[state.lang].credentials;
  const p = SITE_DATA.profile;
  $("#cred-tag").textContent = c.tag;
  $("#cred-title").textContent = c.title;
  $("#edu-heading").textContent = c.eduHeading;
  $("#cert-heading").textContent = c.certHeading;
  $("#connect-heading").textContent = c.connectHeading;
  $("#connect-note").textContent = c.connectNote;
  $("#lang-summary").textContent = c.languages;

  $("#edu-list").innerHTML = c.education
    .map(
      (ed) => `
      <div class="edu-item">
        <div class="edu-top">
          <span class="edu-degree">${esc(ed.degree)}</span>
          <span class="tag em">${esc(ed.result)}</span>
        </div>
        <div class="edu-school">${esc(ed.school)} · <span class="mono">${esc(ed.period)}</span></div>
        ${
          ed.coursework.length
            ? `<div class="coursework">${ed.coursework.map((cw) => `<span class="tag">${esc(cw)}</span>`).join("")}</div>`
            : ""
        }
      </div>`
    )
    .join("");

  $("#cert-list").innerHTML = c.certs
    .map(
      (ct) => `
      <div class="cert-row">
        <span class="cert-year">${esc(ct.year)}</span>
        <div>
          <strong>${esc(ct.name)}</strong>
          <span class="cert-issuer">${esc(ct.issuer)}</span>
        </div>
      </div>`
    )
    .join("");

  $("#connect-channels").innerHTML = `
    <div class="channel-row">
      <div>
        <div class="channel-label">EMAIL</div>
        <a class="channel-val" href="mailto:${esc(p.email)}">${esc(p.email)}</a>
      </div>
      <button type="button" class="ctrl-btn" data-copy-email="1">Copy</button>
    </div>
    <a class="channel-row" href="${esc(p.linkedin)}" target="_blank" rel="noopener noreferrer">
      <div>
        <div class="channel-label">LINKEDIN</div>
        <div class="channel-val">linkedin.com/in/peeraphat-phuthong</div>
      </div>
      <span class="mono" style="color:var(--emerald-bright)">↗</span>
    </a>
    <a class="channel-row" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">
      <div>
        <div class="channel-label">GITHUB</div>
        <div class="channel-val">github.com/${esc(p.handle)}</div>
      </div>
      <span class="mono" style="color:var(--emerald-bright)">↗</span>
    </a>
  `;
}

/* ==================== TERMINAL ENGINE ==================== */
function appendTermLine(html) {
  const out = $("#term-output");
  const div = document.createElement("div");
  div.className = "term-line";
  div.innerHTML = html;
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}

function resetTerminalWelcome() {
  const out = $("#term-output");
  out.innerHTML = "";
  const lines = SITE_DATA.i18n[state.lang].terminal.welcome;
  for (const line of lines) {
    if (line.type === "cmd") {
      appendTermLine(`<span class="term-prompt">➜</span><span class="term-dir">~</span><span class="term-cmd">${esc(line.text)}</span>`);
    } else if (line.type === "kv") {
      appendTermLine(`<div class="term-kv"><span class="term-k">${esc(line.k)}</span><span class="term-eq">=</span><span class="term-v">${esc(line.v)}</span></div>`);
    } else {
      appendTermLine(`<span class="term-muted">${esc(line.text)}</span>`);
    }
  }
}

function runCommand(raw) {
  const cmd = raw.trim();
  if (!cmd) return;
  state.cmdHistory.unshift(cmd);
  state.historyIdx = -1;

  appendTermLine(`<span class="term-prompt">➜</span><span class="term-dir">~</span><span class="term-cmd">${esc(cmd)}</span>`);

  const lower = cmd.toLowerCase();
  const t = SITE_DATA.i18n[state.lang];
  const p = SITE_DATA.profile;

  if (lower === "clear") {
    $("#term-output").innerHTML = "";
    return;
  }

  if (lower === "help") {
    appendTermLine(`<span class="term-ok">Available commands:</span>`);
    appendTermLine(`<span class="term-k">whoami</span><span class="term-v">${state.lang === "th" ? "สรุปข้อมูลโปรไฟล์" : "Profile overview"}</span>`);
    appendTermLine(`<span class="term-k">projects</span><span class="term-v">${state.lang === "th" ? "รายการโปรเจกต์เด่นพร้อมลิงก์" : "Featured systems & GitHub repos"}</span>`);
    appendTermLine(`<span class="term-k">experience</span><span class="term-v">${state.lang === "th" ? "ประวัติการทำงาน" : "Production career timeline"}</span>`);
    appendTermLine(`<span class="term-k">skills</span><span class="term-v">${state.lang === "th" ? "ชุดเทคโนโลยีหลัก (kubectl style)" : "Core technical stack"}</span>`);
    appendTermLine(`<span class="term-k">certs</span><span class="term-v">${state.lang === "th" ? "การศึกษาและใบรับรอง" : "Education & certifications"}</span>`);
    appendTermLine(`<span class="term-k">contact</span><span class="term-v">${state.lang === "th" ? "อีเมล, LinkedIn และ GitHub" : "Email, LinkedIn & GitHub"}</span>`);
    appendTermLine(`<span class="term-k">lang th|en</span><span class="term-v">${state.lang === "th" ? "สลับภาษาไทย / อังกฤษ" : "Switch between EN and TH"}</span>`);
    appendTermLine(`<span class="term-k">theme dark|light</span><span class="term-v">${state.lang === "th" ? "สลับโหมดมืด / สว่าง" : "Toggle dark or light theme"}</span>`);
    appendTermLine(`<span class="term-k">clear</span><span class="term-v">${state.lang === "th" ? "ล้างหน้าจอ Terminal" : "Clear console output"}</span>`);
    return;
  }

  if (lower === "whoami") {
    appendTermLine(`<span class="term-ok">${esc(t.hero.name)}</span> — ${esc(t.hero.roles.join(" / "))}`);
    appendTermLine(`<span class="term-v">${esc(t.hero.summary)}</span>`);
    return;
  }

  if (lower === "projects" || lower === "ls projects" || lower === "ls projects/") {
    t.systems.items.forEach((item, idx) => {
      const linkHtml = item.repo
        ? ` <a class="term-link" href="${esc(item.repo)}" target="_blank" rel="noopener noreferrer">[github ↗]</a>`
        : ` <span class="term-muted">[community build]</span>`;
      appendTermLine(`<span class="term-warn">0${idx + 1}</span> <span class="term-cmd">${esc(item.name)}</span> — ${esc(item.subtitle)}${linkHtml}`);
    });
    return;
  }

  if (lower === "experience" || lower === "git log") {
    t.experience.roles.forEach((r) => {
      appendTermLine(`<span class="term-ok">${esc(r.period)}</span> · <span class="term-cmd">${esc(r.role)}</span> @ ${esc(r.company)}`);
    });
    return;
  }

  if (lower === "skills" || lower === "kubectl get stack") {
    appendTermLine(`<span class="term-muted">DOMAIN                TOOLS                                        STATUS</span>`);
    appendTermLine(`<span class="term-ok">k8s-cloud</span>             GKE, RKE2, Helm, Terraform, AWS, GCP         READY`);
    appendTermLine(`<span class="term-ok">cicd-gitops</span>           GitHub Actions, Jenkins, GitLab CI, ArgoCD   PASSING`);
    appendTermLine(`<span class="term-ok">edge-net</span>              NGINX LB/Ingress, Cloudflare API, Certbot    LIVE`);
    appendTermLine(`<span class="term-warn">obs-sec</span>               Prometheus, Grafana, Loki, ELK, Trivy, SSO   ACTIVE`);
    appendTermLine(`<span class="term-ok">app-data</span>              Java Spring Boot, Go, Python, React, SQL     OK`);
    return;
  }

  if (lower === "certs" || lower === "education") {
    appendTermLine(`<span class="term-ok">2022–2026</span> B.Sc. Digital Tech & IT — PIM (<span class="term-warn">GPAX 3.91</span>)`);
    t.credentials.certs.forEach((c) => {
      appendTermLine(`<span class="term-ok">${esc(c.year)}</span>      ${esc(c.name)} (${esc(c.issuer)})`);
    });
    return;
  }

  if (lower === "contact") {
    appendTermLine(`email    = <a class="term-link" href="mailto:${esc(p.email)}">${esc(p.email)}</a>`);
    appendTermLine(`linkedin = <a class="term-link" href="${esc(p.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin.com/in/peeraphat-phuthong</a>`);
    appendTermLine(`github   = <a class="term-link" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">github.com/${esc(p.handle)}</a>`);
    return;
  }

  if (lower === "lang th" || lower === "lang en") {
    const next = lower.endsWith("th") ? "th" : "en";
    state.lang = next;
    localStorage.setItem("pp_lang", next);
    renderAll();
    appendTermLine(`<span class="term-ok">✓ Language switched to ${next.toUpperCase()}</span>`);
    return;
  }

  if (lower === "theme dark" || lower === "theme light") {
    const next = lower.endsWith("light") ? "light" : "dark";
    applyTheme(next);
    appendTermLine(`<span class="term-ok">✓ Theme switched to ${next}</span>`);
    return;
  }

  appendTermLine(`<span class="term-warn">zsh: command not found: ${esc(cmd)}</span> <span class="term-muted">(try \`help\`)</span>`);
}

/* ==================== EVENTS & INIT ==================== */
function copyEmail() {
  const email = SITE_DATA.profile.email;
  const label = SITE_DATA.i18n[state.lang].hero.copied;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(email).then(() => showToast(`${label} ${email}`)).catch(() => showToast(email));
  } else {
    showToast(email);
  }
}

function focusTerminal() {
  const term = $("#terminal-box");
  if (term) term.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => $("#term-input")?.focus(), 250);
}

function init() {
  applyTheme(state.theme);
  renderAll();
  resetTerminalWelcome();

  // Language toggle
  $("#lang-toggle").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "th" : "en";
    localStorage.setItem("pp_lang", state.lang);
    renderAll();
    resetTerminalWelcome();
  });

  // Theme toggle
  $("#theme-toggle").addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  // Mobile menu
  $("#mobile-menu-btn").addEventListener("click", () => {
    $("#mobile-drawer").classList.toggle("open");
  });
  $("#mobile-drawer").addEventListener("click", (e) => {
    if (e.target.tagName === "A") $("#mobile-drawer").classList.remove("open");
  });

  // Focus CLI
  $("#cli-open-btn").addEventListener("click", focusTerminal);
  $("#cta-terminal-btn").addEventListener("click", focusTerminal);

  // Copy Email & Print
  $("#cta-copy-btn").addEventListener("click", copyEmail);
  $("#cta-print-btn").addEventListener("click", () => window.print());
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-copy-email]")) copyEmail();
  });

  // Pipeline stage clicks
  $("#pipeline-track").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-stage]");
    if (!btn) return;
    state.activeStage = Number(btn.dataset.stage);
    renderPipeline();
  });

  // System filters
  $("#system-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sys-filter]");
    if (!btn) return;
    state.systemFilter = btn.dataset.sysFilter;
    renderSystems();
  });

  // Experience track filters
  $("#exp-tracks").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-exp-track]");
    if (!btn) return;
    state.expTrack = btn.dataset.expTrack;
    renderExperience();
  });

  // Stack live search
  $("#stack-search").addEventListener("input", (e) => {
    state.stackQuery = e.target.value;
    renderStack();
  });

  // Terminal presets & input
  $("#term-presets").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cmd]");
    if (!btn) return;
    runCommand(btn.dataset.cmd);
    $("#term-input").focus();
  });

  const input = $("#term-input");
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      runCommand(input.value);
      input.value = "";
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (state.historyIdx < state.cmdHistory.length - 1) {
        state.historyIdx++;
        input.value = state.cmdHistory[state.historyIdx];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (state.historyIdx > 0) {
        state.historyIdx--;
        input.value = state.cmdHistory[state.historyIdx];
      } else {
        state.historyIdx = -1;
        input.value = "";
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const val = input.value.trim().toLowerCase();
      if (!val) return;
      const match = COMMANDS.find((c) => c.startsWith(val));
      if (match) input.value = match;
    }
  });

  // Keyboard shortcut Cmd/Ctrl + K -> focus terminal
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      focusTerminal();
    }
  });
}

document.addEventListener("DOMContentLoaded", init);
