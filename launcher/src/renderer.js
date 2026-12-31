// ---------- Dictionnaire de langues ----------
const I18N = {
  fr: {
    "login.subtitle": "Un serveur de minage français : améliore ta pioche, enchaîne les renaissances. Connecte ton compte Microsoft pour rejoindre l'aventure.",
    "login.connect": "Connexion",
    "login.help": "Problème de connexion ?",
    "hub.logout": "Se déconnecter",
    "hub.online": "Serveur en ligne",
    "hub.badge": "Serveur officiel",
    "hub.play": "JOUER",
    "hub.subtitle": "Un serveur de minage français : améliore ta pioche, enchaîne les renaissances et grimpe dans le classement des mineurs.",
    "content.title": "Packs & Mods",
    "content.subtitle": "Gère les packs de textures et les mods installés sur ton compte.",
    "content.packsTitle": "Packs de textures",
    "content.modsTitle": "Mods",
    "content.add": "Ajouter",
    "content.openFolder": "Dossier",
    "content.packsEmpty": "Aucun pack de textures pour l'instant.",
    "content.modsEmpty": "Aucun mod installé.",
    "settings.title": "Paramètres",
    "settings.theme": "Thème de couleur",
    "settings.language": "Langue",
    "settings.ram": "RAM allouée : ",
    "settings.resWidth": "Largeur fenêtre",
    "settings.resHeight": "Hauteur fenêtre",
    "settings.fullscreen": "Plein écran au lancement",
    "settings.closeOnLaunch": "Réduire le launcher pendant le jeu",
    "settings.gameDir": "Dossier du jeu",
    "settings.gameDirDefault": "Dossier par défaut",
    "settings.choose": "Choisir",
    "settings.jvmArgs": "Arguments JVM avancés (optionnel)",
  },
  en: {
    "login.subtitle": "A French mining server: upgrade your pickaxe, chain rebirths. Sign in with your Microsoft account to join the adventure.",
    "login.connect": "Log in",
    "login.help": "Trouble logging in?",
    "hub.logout": "Log out",
    "hub.online": "Server online",
    "hub.badge": "Official server",
    "hub.play": "PLAY",
    "hub.subtitle": "A French mining server: upgrade your pickaxe, chain rebirths and climb the miners' leaderboard.",
    "content.title": "Packs & Mods",
    "content.subtitle": "Manage the texture packs and mods installed on your account.",
    "content.packsTitle": "Texture packs",
    "content.modsTitle": "Mods",
    "content.add": "Add",
    "content.openFolder": "Folder",
    "content.packsEmpty": "No texture packs yet.",
    "content.modsEmpty": "No mods installed.",
    "settings.title": "Settings",
    "settings.theme": "Color theme",
    "settings.language": "Language",
    "settings.ram": "Allocated RAM: ",
    "settings.resWidth": "Window width",
    "settings.resHeight": "Window height",
    "settings.fullscreen": "Fullscreen on launch",
    "settings.closeOnLaunch": "Minimize launcher while playing",
    "settings.gameDir": "Game folder",
    "settings.gameDirDefault": "Default folder",
    "settings.choose": "Choose",
    "settings.jvmArgs": "Advanced JVM arguments (optional)",
  },
};

let currentLang = "fr";

function applyLanguage(lang) {
  currentLang = I18N[lang] ? lang : "fr";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const dict = I18N[currentLang];
    if (!dict[key]) return;
    if (key === "settings.ram") {
      el.childNodes[0].textContent = dict[key];
    } else {
      el.textContent = dict[key];
    }
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    const dict = I18N[currentLang];
    if (dict[key]) el.placeholder = dict[key];
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang);
  });
}

function t(key) {
  return I18N[currentLang][key] || key;
}

// ---------- Éléments ----------
const views = {
  splash: document.getElementById("view-splash"),
  login: document.getElementById("view-login"),
  hub: document.getElementById("view-hub"),
};

const pages = {
  home: document.getElementById("page-home"),
  content: document.getElementById("page-content"),
};

const els = {
  min: document.getElementById("btn-min"),
  max: document.getElementById("btn-max"),
  splashStatus: document.getElementById("splash-status"),
  close: document.getElementById("btn-close"),
  discord: document.getElementById("link-discord"),

  btnLogin: document.getElementById("btn-login"),
  loginLabel: document.getElementById("login-btn-label"),
  loginError: document.getElementById("login-error"),

  btnAvatar: document.getElementById("btn-avatar"),
  avatar: document.getElementById("avatar"),
  avatarImg: document.getElementById("avatar-img"),
  accountMenu: document.getElementById("account-menu"),
  accountList: document.getElementById("account-list"),
  btnAddAccount: document.getElementById("btn-add-account"),
  btnLogout: document.getElementById("btn-logout"),

  playBtn: document.getElementById("btn-play"),
  playLabel: document.getElementById("play-btn-label"),
  playProgress: document.getElementById("play-progress"),
  consoleEl: document.getElementById("console"),

  launchOverlay: document.getElementById("launch-overlay"),
  launchStep: document.getElementById("launch-step"),
  launchBar: document.getElementById("launch-progress-bar"),
  launchConsole: document.getElementById("launch-console"),

  btnSettings: document.getElementById("btn-settings"),
  btnSettingsClose: document.getElementById("btn-settings-close"),
  settingsOverlay: document.getElementById("settings-overlay"),
  ramSlider: document.getElementById("ram-slider"),
  ramValue: document.getElementById("ram-value"),
  resWidth: document.getElementById("res-width"),
  resHeight: document.getElementById("res-height"),
  switchFullscreen: document.getElementById("switch-fullscreen"),
  switchCloseOnLaunch: document.getElementById("switch-close-on-launch"),
  gameDir: document.getElementById("game-dir"),
  btnPickDir: document.getElementById("btn-pick-dir"),
  btnOpenDir: document.getElementById("btn-open-dir"),
  jvmArgs: document.getElementById("jvm-args"),

  packsList: document.getElementById("packs-list"),
  packsEmpty: document.getElementById("packs-empty"),
  btnPackAdd: document.getElementById("btn-pack-add"),
  btnPackFolder: document.getElementById("btn-pack-folder"),

  modsList: document.getElementById("mods-list"),
  modsEmpty: document.getElementById("mods-empty"),
  btnModAdd: document.getElementById("btn-mod-add"),
  btnModFolder: document.getElementById("btn-mod-folder"),

  statusDot: document.getElementById("status-dot"),
  statusText: document.getElementById("status-text"),

};

// Filet de sécurité global : une erreur dans une page secondaire ne doit jamais
// laisser le launcher bloqué sur l'écran d'initialisation.
setTimeout(() => {
  if (document.body.classList.contains("is-starting")) showView("login");
}, 5000);

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      el.classList.toggle("active", key === name);
    });
    document.body.classList.toggle("is-starting", name === "splash");
    document.body.classList.toggle("is-auth", name === "login");
  }

function showPage(name) {
  Object.entries(pages).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });
  document.querySelectorAll(".sidebar-nav .icon-square").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === name);
  });
  if (name === "content") {
    refreshPacks();
    refreshMods();
  }
}

async function runStartupSequence() {
  const steps = [
    ["Initialisation…", 650],
    ["Vérification des fichiers…", 900],
    ["Préparation de Minerite…", 1050],
    ["Prêt !", 700],
  ];
  for (const [label, duration] of steps) {
    els.splashStatus.textContent = label;
    await wait(duration);
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------- Thème ----------
function applyTheme(theme) {
  document.body.className = `theme-${theme}`;
  document.querySelectorAll(".swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.theme === theme);
  });
}

// ---------- Titlebar ----------
els.min.addEventListener("click", () => window.launcherAPI.minimize());
els.max.addEventListener("click", () => window.launcherAPI.maximize());
els.close.addEventListener("click", () => window.launcherAPI.close());
els.discord.addEventListener("click", () => {
  window.launcherAPI.openExternal("https://discord.gg/FRmyeAzY2V");
});

// ---------- Navigation (sidebar) ----------
document.querySelectorAll(".sidebar-nav .icon-square").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

// ---------- Connexion ----------
els.btnLogin.addEventListener("click", async () => {
  els.btnLogin.disabled = true;
  els.loginLabel.textContent = "…";
  els.loginError.textContent = "";

  const result = await window.launcherAPI.login();
  if (result.success) {
    setAccountUI(result.profile);
    showView("hub");
    showPage("home");
  } else {
    els.loginError.textContent = result.error || "Erreur de connexion.";
  }
  els.btnLogin.disabled = false;
  els.loginLabel.textContent = t("login.connect");
});

  // ---------- Compte (avatar et sélecteur dans le hub) ----------
  function setAccountUI(account) {
    // Affiche la tête associée à l'UUID du compte connecté. Si l'image ne
    // charge pas, le fond neutre reste visible plutôt qu'un faux skin par défaut.
    els.avatarImg.classList.remove("loaded");
    if (account && account.uuid) {
      const uuid = account.uuid.replace(/-/g, "");
      els.avatarImg.src = `https://mc-heads.net/avatar/${uuid}/100`;
    } else {
      els.avatarImg.removeAttribute("src");
    }
  }

  async function renderAccountMenu(activeAccount) {
    const accounts = await window.launcherAPI.getAccounts();
    els.accountList.textContent = "";

    for (const account of accounts) {
      const choice = document.createElement("button");
      choice.className = "account-choice" + (account.uuid === activeAccount.uuid ? " active" : "");
      choice.type = "button";

      const skin = document.createElement("img");
      skin.src = `https://mc-heads.net/avatar/${account.uuid.replace(/-/g, "")}/64`;
      skin.alt = "";
      const name = document.createElement("span");
      name.className = "account-choice-name";
      name.textContent = account.name;
      choice.append(skin, name);

      choice.addEventListener("click", async () => {
        const selected = await window.launcherAPI.selectAccount(account.uuid);
        if (!selected) return;
        setAccountUI(selected);
        await renderAccountMenu(selected);
        els.accountMenu.classList.remove("visible");
      });
      els.accountList.append(choice);
    }
  }
els.avatarImg.addEventListener("load", () => {
  if (els.avatarImg.getAttribute("src")) els.avatarImg.classList.add("loaded");
});
els.avatarImg.addEventListener("error", () => {
  els.avatarImg.classList.remove("loaded");
});

// ---------- Statut serveur et joueurs en ligne ----------
async function refreshServerStatus() {
  const status = await window.launcherAPI.getServerStatus();
  els.statusDot.classList.toggle("online", status.online);
  els.statusDot.classList.toggle("offline", !status.online);
  els.statusText.textContent = status.online
    ? `${status.players} joueur${status.players > 1 ? "s" : ""} en ligne${status.max ? ` / ${status.max}` : ""}`
    : "Serveur indisponible";
}

  els.btnAvatar.addEventListener("click", async () => {
    els.accountMenu.classList.toggle("visible");
    if (els.accountMenu.classList.contains("visible")) {
      const active = await window.launcherAPI.getSavedAccount();
      if (active) await renderAccountMenu(active);
    }
  });
  document.addEventListener("click", (e) => {
    if (!els.accountMenu.contains(e.target) && !els.btnAvatar.contains(e.target)) {
      els.accountMenu.classList.remove("visible");
    }
  });
  els.btnAddAccount.addEventListener("click", async () => {
    els.accountMenu.classList.remove("visible");
    const result = await window.launcherAPI.login();
    if (!result.success) return;
    setAccountUI(result.profile);
    await renderAccountMenu(result.profile);
  });
  els.btnLogout.addEventListener("click", async () => {
    await window.launcherAPI.logout();
    els.accountMenu.classList.remove("visible");
    const accounts = await window.launcherAPI.getAccounts();
    if (accounts.length) {
      const next = await window.launcherAPI.selectAccount(accounts[0].uuid);
      setAccountUI(next);
      showView("hub");
    } else {
      showView("login");
    }
  });

// ---------- Paramètres ----------
els.btnSettings.addEventListener("click", () => {
  els.settingsOverlay.classList.add("visible");
});
els.btnSettingsClose.addEventListener("click", () => {
  els.settingsOverlay.classList.remove("visible");
});
els.settingsOverlay.addEventListener("click", (e) => {
  if (e.target === els.settingsOverlay) els.settingsOverlay.classList.remove("visible");
});

document.querySelectorAll(".swatch").forEach((sw) => {
  sw.addEventListener("click", async () => {
    applyTheme(sw.dataset.theme);
    await window.launcherAPI.setSettings({ theme: sw.dataset.theme });
  });
});

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    applyLanguage(btn.dataset.lang);
    await window.launcherAPI.setSettings({ language: btn.dataset.lang });
  });
});

els.ramSlider.addEventListener("input", () => {
  els.ramValue.textContent = els.ramSlider.value;
});
els.ramSlider.addEventListener("change", async () => {
  const max = parseInt(els.ramSlider.value, 10);
  const min = Math.max(1, Math.min(2, max));
  await window.launcherAPI.setSettings({ ramMax: max, ramMin: min });
});

els.resWidth.addEventListener("change", async () => {
  await window.launcherAPI.setSettings({ resolutionWidth: parseInt(els.resWidth.value, 10) || 925 });
});
els.resHeight.addEventListener("change", async () => {
  await window.launcherAPI.setSettings({ resolutionHeight: parseInt(els.resHeight.value, 10) || 530 });
});

function wireSwitch(el, settingKey) {
  el.addEventListener("click", async () => {
    const next = !el.classList.contains("on");
    el.classList.toggle("on", next);
    await window.launcherAPI.setSettings({ [settingKey]: next });
  });
}
wireSwitch(els.switchFullscreen, "fullscreen");
wireSwitch(els.switchCloseOnLaunch, "closeOnLaunch");

els.btnPickDir.addEventListener("click", async () => {
  const dir = await window.launcherAPI.pickGameDir();
  if (dir) {
    els.gameDir.value = dir;
    await window.launcherAPI.setSettings({ gameDir: dir });
  }
});
els.btnOpenDir.addEventListener("click", () => window.launcherAPI.openGameDir());

els.jvmArgs.addEventListener("change", async () => {
  await window.launcherAPI.setSettings({ jvmArgs: els.jvmArgs.value });
});

// ---------- Lancement du jeu ----------
function showLaunchOverlay() {
  els.launchOverlay.classList.add("visible");
  els.launchStep.textContent = "Préparation du lancement…";
  els.launchBar.classList.add("indeterminate");
  els.launchBar.style.width = "";
  els.launchConsole.innerHTML = "";
}
function hideLaunchOverlay() {
  els.launchOverlay.classList.remove("visible");
}
function setLaunchProgress(pct) {
  els.launchBar.classList.remove("indeterminate");
  els.launchBar.style.width = Math.min(100, Math.max(0, pct)) + "%";
}
function logLaunch(msg, kind) {
  const line = document.createElement("div");
  if (kind) line.className = `log-${kind}`;
  line.textContent = typeof msg === "string" ? msg : JSON.stringify(msg);
  els.launchConsole.appendChild(line);
  els.launchConsole.scrollTop = els.launchConsole.scrollHeight;
}

els.playBtn.addEventListener("click", async () => {
  els.playBtn.disabled = true;
  els.playLabel.textContent = "…";
  els.consoleEl.classList.add("visible");
  els.consoleEl.innerHTML = "";
  showLaunchOverlay();

  const result = await window.launcherAPI.launchGame();
  if (!result.success) {
    els.playLabel.textContent = t("hub.play");
    els.playBtn.disabled = false;
    logToConsole(`Erreur : ${result.error}`);
    logLaunch(`Erreur : ${result.error}`, "error");
    hideLaunchOverlay();
    alert("Impossible de lancer le jeu : " + result.error);
  }
});

window.launcherAPI.onGameProgress((data) => {
  if (data && data.total) {
    const pct = Math.min(100, Math.round((data.task / data.total) * 100));
    els.playProgress.style.width = pct + "%";
    els.playLabel.textContent = `${pct}%`;
    setLaunchProgress(pct);
    els.launchStep.textContent = "Téléchargement / installation… " + pct + "%";
  }
});
window.launcherAPI.onGameLog((msg) => {
  logToConsole(msg);
  const text = typeof msg === "string" ? msg : JSON.stringify(msg);
  if (/lancement|launching|starting minecraft/i.test(text)) {
    els.launchStep.textContent = "Lancement du jeu…";
    setTimeout(() => {
      hideLaunchOverlay();
      els.consoleEl.classList.remove("visible");
    }, 700);
  }
  logLaunch(text);
});
window.launcherAPI.onGameClosed(() => {
  els.playProgress.style.width = "0%";
  els.playLabel.textContent = t("hub.play");
  els.playBtn.disabled = false;
  hideLaunchOverlay();
});

function logToConsole(msg) {
  const line = document.createElement("div");
  line.textContent = typeof msg === "string" ? msg : JSON.stringify(msg);
  els.consoleEl.appendChild(line);
  els.consoleEl.scrollTop = els.consoleEl.scrollHeight;
}

// ---------- Contenus : packs de textures ----------
function buildItemRow({ label, tag, enabled, onToggle, onRemove, removable }) {
  const row = document.createElement("div");
  row.className = "item-row";

  const sw = document.createElement("button");
  sw.className = "switch" + (enabled ? " on" : "");
  sw.innerHTML = '<span class="switch-knob"></span>';
  sw.addEventListener("click", onToggle);
  row.appendChild(sw);

  const name = document.createElement("span");
  name.className = "item-row-name";
  name.textContent = label;
  row.appendChild(name);

  if (tag) {
    const tagEl = document.createElement("span");
    tagEl.className = "item-row-tag";
    tagEl.textContent = tag;
    row.appendChild(tagEl);
  }

  if (removable) {
    const remove = document.createElement("button");
    remove.className = "item-row-remove";
    remove.textContent = "×";
    remove.title = "Supprimer";
    remove.addEventListener("click", onRemove);
    row.appendChild(remove);
  }

  return row;
}

async function refreshPacks() {
  const list = await window.launcherAPI.listPacks();
  els.packsList.innerHTML = "";
  els.packsEmpty.classList.toggle("visible", list.length === 0);

  list.forEach((pack) => {
    const row = buildItemRow({
      label: pack.filename,
      tag: pack.isOfficial ? "OFFICIEL" : null,
      enabled: pack.enabled,
      onToggle: async () => {
        await window.launcherAPI.togglePack(pack.filename);
        refreshPacks();
      },
      onRemove: async () => {
        await window.launcherAPI.removePack(pack.filename);
        refreshPacks();
      },
      removable: !pack.isOfficial,
    });
    els.packsList.appendChild(row);
  });
}

els.btnPackAdd.addEventListener("click", async () => {
  await window.launcherAPI.addPack();
  refreshPacks();
});
els.btnPackFolder.addEventListener("click", () => window.launcherAPI.openPacksFolder());

// ---------- Contenus : mods ----------
async function refreshMods() {
  const list = await window.launcherAPI.listMods();
  els.modsList.innerHTML = "";
  els.modsEmpty.classList.toggle("visible", list.length === 0);

  list.forEach((mod) => {
    const row = buildItemRow({
      label: mod.filename,
      tag: null,
      enabled: mod.enabled,
      onToggle: async () => {
        await window.launcherAPI.toggleMod(mod.raw);
        refreshMods();
      },
      onRemove: async () => {
        await window.launcherAPI.removeMod(mod.raw);
        refreshMods();
      },
      removable: true,
    });
    els.modsList.appendChild(row);
  });
}

els.btnModAdd.addEventListener("click", async () => {
  await window.launcherAPI.addMod();
  refreshMods();
});
els.btnModFolder.addEventListener("click", () => window.launcherAPI.openModsFolder());

// ---------- Démarrage ----------
  async function init() {
    showView("splash");

    // Sécurité absolue : même si une ancienne configuration locale est
    // endommagée, le launcher affiche l'écran de connexion après 3,8 s.
    setTimeout(() => {
      if (document.body.classList.contains("is-starting")) showView("login");
    }, 3800);

    // Le démarrage garde une vraie séquence visuelle, même quand les réglages
    // locaux se lisent instantanément, pour une transition propre vers l'accueil.
    const startupSequence = runStartupSequence();

    // L'écran de démarrage ne doit jamais rester bloqué si la lecture locale
    // d'un ancien réglage échoue ou ne répond pas.
    const withFallback = (promise, fallback) => Promise.race([
      promise.catch(() => fallback),
      wait(1500).then(() => fallback),
    ]);
    const [account, settings] = await Promise.all([
      withFallback(window.launcherAPI.getSavedAccount(), null),
      withFallback(window.launcherAPI.getSettings(), {}),
    ]);

    await startupSequence;

  applyTheme(settings.theme || "sunset");
  applyLanguage(settings.language || "fr");
  refreshServerStatus();
  setInterval(refreshServerStatus, 60000);

  els.ramSlider.value = settings.ramMax || 4;
  els.ramValue.textContent = els.ramSlider.value;
  els.resWidth.value = settings.resolutionWidth || 925;
  els.resHeight.value = settings.resolutionHeight || 530;
  els.switchFullscreen.classList.toggle("on", !!settings.fullscreen);
  els.switchCloseOnLaunch.classList.toggle("on", !!settings.closeOnLaunch);
  els.gameDir.value = settings.gameDir || "";
  els.jvmArgs.value = settings.jvmArgs || "";

  // petite pause pour que l'écran de chargement soit visible
  await wait(1100);

  if (account) {
    setAccountUI(account);
    showView("hub");
    showPage("home");
  } else {
    showView("login");
  }
}

init();
