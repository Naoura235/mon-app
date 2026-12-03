/* =========================================================
   Mon App — logique front (JavaScript "vanilla", sans framework)
   ========================================================= */

// 👉 Version de l'application (SemVer : MAJEUR.MINEUR.CORRECTIF).
//    À incrémenter à chaque release, en même temps que le CHANGELOG ci-dessous.
const APP_VERSION = "1.1.0";

// 👉 Marqueurs remplacés par scripts/deploy.sh AU MOMENT DU DÉPLOIEMENT.
//    Ne les modifie jamais à la main : en local, ils restent tels quels.
const BUILD_INFO = {
  commit: "__COMMIT_SHA__",
  date: "__DEPLOY_DATE__",
  env: "__ENVIRONMENT__",
};

const CHANGELOG = [
  {version: "1.1.0", date: "2026-12-04", text: "Nouveau panneau Réseau : statut en ligne, type de connexion, latence." },
  { version: "1.0.0", date: "2026-12-03", text: "Première version : accueil, infos de déploiement, thème clair/sombre, mini-jeu." },
];

// ---------- Utilitaires ----------
const $ = (selector) => document.querySelector(selector);
const isPlaceholder = (value) => /^__.+__$/.test(value); // vrai si le marqueur n'a pas été remplacé
const show = (value, fallback) => (isPlaceholder(value) ? fallback : value);

// ---------- 1. Version & infos de déploiement ----------
function renderVersion() {
  const env = show(BUILD_INFO.env, "local");
  $("#version-badge").textContent = `v${APP_VERSION}`;
  $("#footer-version").textContent = `v${APP_VERSION} (${env})`;
  $("#info-version").textContent = APP_VERSION;
  $("#info-env").textContent = env;
  $("#info-commit").textContent = show(BUILD_INFO.commit, "non déployé");
  $("#info-date").textContent = show(BUILD_INFO.date, "—");
  document.title = `Mon App v${APP_VERSION}`;
}

// ---------- 2. Compteur "page ouverte depuis" ----------
function startUptime() {
  const start = Date.now();
  setInterval(() => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    const minutes = Math.floor(seconds / 60);
    $("#info-uptime").textContent = minutes > 0 ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
  }, 1000);
}

// ---------- 3. Thème clair / sombre (mémorisé dans le navigateur) ----------
function initTheme() {
  const button = $("#theme-toggle");
  const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    button.textContent = theme === "dark" ? "☀️ Clair" : "🌙 Sombre";
    localStorage.setItem("theme", theme);
  };
  const saved = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved || (prefersDark ? "dark" : "light"));
  button.addEventListener("click", () => {
    apply(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
}

// ---------- 4. Mini-jeu : devine le nombre ----------
function initGame() {
  const input = $("#game-input");
  const feedback = $("#game-feedback");
  const triesEl = $("#game-tries");
  const bestEl = $("#game-best");
  let secret;
  let tries;

  const getBest = () => Number(localStorage.getItem("bestScore")) || null;
  const renderBest = () => {
    bestEl.textContent = getBest() ? `${getBest()} essai(s)` : "—";
  };

  function newGame() {
    secret = Math.floor(Math.random() * 100) + 1;
    tries = 0;
    triesEl.textContent = "0";
    feedback.textContent = "";
    feedback.className = "feedback";
    input.disabled = false;
    input.value = "";
  }

  $("#game-form").addEventListener("submit", (event) => {
    event.preventDefault(); // empêche le rechargement de la page
    const guess = Number(input.value);
    if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
      feedback.textContent = "Entre un nombre entier entre 1 et 100.";
      return;
    }
    tries++;
    triesEl.textContent = tries;

    if (guess === secret) {
      feedback.textContent = `🎉 Bravo ! C'était ${secret}, trouvé en ${tries} essai(s).`;
      feedback.className = "feedback win";
      input.disabled = true;
      if (!getBest() || tries < getBest()) {
        localStorage.setItem("bestScore", tries);
        renderBest();
      }
    } else {
      feedback.textContent = guess < secret ? "📈 Plus grand !" : "📉 Plus petit !";
      feedback.className = "feedback hint";
      input.select();
    }
  });

  $("#game-reset").addEventListener("click", () => {
    newGame();
    input.focus();
  });
  renderBest();
  newGame();
}

// ---------- 5. Changelog ----------
function renderChangelog() {
  // Données 100 % internes au code : pas de risque XSS ici.
  // ⚠️ Ne jamais injecter avec innerHTML une donnée venant d'un utilisateur.
  $("#changelog").innerHTML = CHANGELOG
    .map((e) => `<li><span class="tag">v${e.version}</span> <span class="muted">${e.date}</span> — ${e.text}</li>`)
    .join("");
}
// ---------- 6. Panneau réseau (branche feature/reseau) ----------
function initNetwork() {
  const statusEl = $("#net-status");
  const renderStatus = () => {
    statusEl.textContent = navigator.onLine ? "🟢 En ligne" : "🔴 Hors ligne";
  };
  window.addEventListener("online", renderStatus);   // réagit en direct
  window.addEventListener("offline", renderStatus);  // (coupe ton wifi pour tester)
  renderStatus();

  // API Network Information : dispo sur Chrome/Edge, pas sur Firefox/Safari
  const conn = navigator.connection;
  $("#net-type").textContent = conn ? `${conn.effectiveType} (~${conn.downlink} Mb/s)` : "non disponible";

  $("#net-ping").addEventListener("click", async () => {
    const out = $("#net-latency");
    if (location.protocol === "file:") {
      out.textContent = "indispo en file://";
      return;
    }
    out.textContent = "mesure…";
    try {
      const samples = [];
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        await fetch(`${location.pathname}?ping=${Date.now()}`, { method: "HEAD", cache: "no-store" });
        samples.push(performance.now() - t0);
      }
      const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
      out.textContent = `${Math.round(avg)} ms (moy. sur 5)`;
    } catch (error) {
      out.textContent = "échec de la mesure";
      console.error(error);
    }
  });
}
// ---------- Démarrage ----------
renderVersion();
startUptime();
initTheme();
initGame();
renderChangelog();
initNetwork();
console.log(`%c Mon App v${APP_VERSION} `, "background:#6366f1;color:#fff;border-radius:4px;padding:2px 6px");