const { app, BrowserWindow, ipcMain, shell, dialog } = require("electron");
const path = require("path");
const os = require("os");
const fs = require("fs");
const { execFile } = require("child_process");
const { Auth } = require("msmc");
const { Client } = require("minecraft-launcher-core");
const Store = require("electron-store");

// Version majeure de Java minimale requise par le jeu (Minecraft 26.x -> Java 25)
const REQUIRED_JAVA_MAJOR = 25;

const store = new Store();
const launcherClient = new Client();
const ACCOUNT_BACKUP_PATH = path.join(app.getPath("userData"), "minerite-accounts.json");

function readAccountBackup() {
  try {
    const data = JSON.parse(fs.readFileSync(ACCOUNT_BACKUP_PATH, "utf8"));
    return Array.isArray(data.accounts) ? data : { accounts: [], activeUuid: null };
  } catch {
    return { accounts: [], activeUuid: null };
  }
}

function saveAccounts(accounts, activeAccount) {
  store.set("accounts", accounts);
  if (activeAccount) store.set("account", activeAccount);
  else store.delete("account");
  fs.mkdirSync(path.dirname(ACCOUNT_BACKUP_PATH), { recursive: true });
  fs.writeFileSync(
    ACCOUNT_BACKUP_PATH,
    JSON.stringify({ accounts, activeUuid: activeAccount?.uuid || null })
  );
}

function publicProfile(account) {
  return account ? { name: account.name, uuid: account.uuid } : null;
}

function getAccounts() {
  const accounts = store.get("accounts", []);
  if (Array.isArray(accounts) && accounts.length) return accounts;
  return readAccountBackup().accounts;
}

function getActiveAccount() {
  const current = store.get("account");
  if (current) return current;
  const backup = readAccountBackup();
  return backup.accounts.find((account) => account.uuid === backup.activeUuid) || backup.accounts[0] || null;
}

// ---- Config du serveur ------------------------------------------------
const SERVER_CONFIG = {
  ip: "play.minerite.fr",
  port: 25565,
  // Change ça pour la version que ton serveur utilise réellement
  minecraftVersion: "26.2",
  versionType: "release",

  // Texture pack officiel du serveur, embarqué dans le launcher et
  // installé automatiquement au premier lancement
  resourcePack: {
    enabled: true,
    filename: "minerite-texturepack.zip",
  },
};

ipcMain.handle("server:status", async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`https://api.mcsrvstat.us/3/${SERVER_CONFIG.ip}`, {
      signal: controller.signal,
    });
    const status = await response.json();
    return {
      online: Boolean(status.online),
      players: Number(status.players?.online || 0),
      max: Number(status.players?.max || 0),
    };
  } catch {
    return { online: false, players: 0, max: 0 };
  } finally {
    clearTimeout(timeout);
  }
});

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 720,
    minWidth: 1020,
    minHeight: 620,
    frame: false, // on dessine notre propre barre de titre, style Paladium
    resizable: true,
    backgroundColor: "#0e0e12",
    // L'icône PNG est incluse dans src/ aussi bien en développement que dans
    // l'application empaquetée ; éviter une dépendance à un build/icon.ico absent.
    icon: path.join(__dirname, "src", "assets", "minerite-icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// ---- Contrôles de fenêtre custom ---------------------------------------
ipcMain.on("window:minimize", () => mainWindow.minimize());
ipcMain.on("window:maximize", () => {
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on("window:close", () => mainWindow.close());

// ---- Authentification Microsoft ----------------------------------------
ipcMain.handle("auth:login", async () => {
  try {
    const authManager = new Auth("select_account");
    // Ouvre une fenêtre popup Electron pour le login Microsoft
    const xboxManager = await authManager.launch("electron");
    const token = await xboxManager.getMinecraft();

    const profile = {
      name: token.profile.name,
      uuid: token.profile.id,
      mclcToken: token.mclc(), // objet d'autorisation prêt pour minecraft-launcher-core
    };

    // Conserve plusieurs comptes, mais ne garde qu'une entrée par UUID.
    const accounts = getAccounts().filter((item) => item.uuid !== profile.uuid);
    accounts.unshift(profile);
    saveAccounts(accounts, profile);
    return { success: true, profile: publicProfile(profile) };
  } catch (err) {
    console.error("Erreur d'authentification :", err);
    return { success: false, error: err.message || String(err) };
  }
});

ipcMain.handle("auth:getSavedAccount", () => {
  const account = getActiveAccount();
  if (account) saveAccounts(getAccounts(), account);
  return publicProfile(account);
});

ipcMain.handle("auth:getAccounts", () => getAccounts().map(publicProfile));

ipcMain.handle("auth:selectAccount", (_event, uuid) => {
  const account = getAccounts().find((item) => item.uuid === uuid);
  if (!account) return null;
  saveAccounts(getAccounts(), account);
  return publicProfile(account);
});

ipcMain.handle("auth:logout", () => {
  const active = getActiveAccount();
  const accounts = active ? getAccounts().filter((item) => item.uuid !== active.uuid) : getAccounts();
  saveAccounts(accounts, accounts[0] || null);
  return true;
});

// ---- Dossier racine du jeu -------------------------------------------
function getRootDir() {
  const settings = { ...DEFAULT_SETTINGS, ...store.get("settings", {}) };
  return settings.gameDir && settings.gameDir.trim()
    ? settings.gameDir.trim()
    : path.join(os.homedir(), ".minerite-launcher");
}

// ---- Texture pack automatique (fichier embarqué dans le launcher) --------
function getBundledResourcePackPath(filename) {
  // En dev (npm start), le fichier est dans le dossier du projet.
  // Une fois empaqueté en .exe, electron-builder le copie à côté de
  // l'exécutable via "extraResources" (voir package.json).
  return app.isPackaged
    ? path.join(process.resourcesPath, "resourcepack", filename)
    : path.join(__dirname, "resourcepack", filename);
}

function readOptionsLines(rootDir) {
  const optionsPath = path.join(rootDir, "options.txt");
  if (!fs.existsSync(optionsPath)) return [];
  return fs.readFileSync(optionsPath, "utf-8").split("\n").filter(Boolean);
}

function writeOptionsLines(rootDir, lines) {
  const optionsPath = path.join(rootDir, "options.txt");
  fs.writeFileSync(optionsPath, lines.join("\n") + "\n");
}

function getEnabledResourcePacks(rootDir) {
  const lines = readOptionsLines(rootDir);
  const line = lines.find((l) => l.startsWith("resourcePacks:"));
  if (!line) return [];
  try {
    return JSON.parse(line.slice(line.indexOf(":") + 1));
  } catch {
    return [];
  }
}

function setEnabledResourcePacks(rootDir, list) {
  let lines = readOptionsLines(rootDir);
  let found = false;
  lines = lines.map((l) => {
    if (l.startsWith("resourcePacks:")) {
      found = true;
      return `resourcePacks:${JSON.stringify(list)}`;
    }
    return l;
  });
  if (!found) lines.push(`resourcePacks:${JSON.stringify(list)}`);
  writeOptionsLines(rootDir, lines);
}

function enableResourcePackInOptions(rootDir, filename) {
  const packEntry = `"file/${filename}"`;
  const list = getEnabledResourcePacks(rootDir);
  if (!list.includes(packEntry)) list.push(packEntry);
  setEnabledResourcePacks(rootDir, list);
}

async function ensureResourcePack(rootDir) {
  const config = SERVER_CONFIG.resourcePack;
  if (!config || !config.enabled) return;

  const bundledPath = getBundledResourcePackPath(config.filename);
  if (!fs.existsSync(bundledPath)) {
    throw new Error(
      `Texture pack introuvable dans le launcher (${bundledPath}). Réinstalle le launcher.`
    );
  }

  const rpDir = path.join(rootDir, "resourcepacks");
  fs.mkdirSync(rpDir, { recursive: true });
  const rpPath = path.join(rpDir, config.filename);

  // On recopie si le fichier n'existe pas encore, ou si sa taille a changé
  // (mise à jour du texture pack dans une nouvelle version du launcher).
  const needsCopy =
    !fs.existsSync(rpPath) ||
    fs.statSync(rpPath).size !== fs.statSync(bundledPath).size;

  if (needsCopy) {
    mainWindow.webContents.send("game:log", "Installation du texture pack…");
    fs.copyFileSync(bundledPath, rpPath);
  }

  enableResourcePackInOptions(rootDir, config.filename);
}

// ---- Mod client Minerite (interface dans le jeu) --------------------------
// Les .jar du dossier mods/ sont copiés dans le dossier du jeu au lancement, puis
// chargés par le Fabric Loader (MCLC, version.custom="fabric").
function getBundledModPath(filename) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "mods", filename)
    : path.join(__dirname, "mods", filename);
}

async function ensureMineriteMod(rootDir) {
  const bundledDir = getBundledModPath("");
  if (!fs.existsSync(bundledDir)) return;
  const modsDir = path.join(rootDir, "mods");
  fs.mkdirSync(modsDir, { recursive: true });
  for (const filename of fs.readdirSync(bundledDir)) {
    if (!/\.jar(?:\.disabled)?$/i.test(filename)) continue;
    const base = filename.replace(/\.disabled$/i, "");
    const destination = path.join(modsDir, filename);
    // Les mods Minerite sont mis à jour à chaque lancement. Les mods ajoutés
    // par le joueur conservent eux leur état d'activation et ne sont jamais touchés.
    if (filename.startsWith("minerite-")) {
      if (!fs.existsSync(destination) ||
          fs.statSync(destination).size !== fs.statSync(path.join(bundledDir, filename)).size) {
        fs.copyFileSync(path.join(bundledDir, filename), destination);
        mainWindow.webContents.send("game:log", `Mod Minerite mis à jour : ${filename}`);
      }
      continue;
    }
    // Respecte le choix d'activation effectué dans Packs & Mods.
    if (fs.existsSync(path.join(modsDir, base)) || fs.existsSync(path.join(modsDir, base + ".disabled"))) continue;
    fs.copyFileSync(path.join(bundledDir, filename), destination, fs.constants.COPYFILE_EXCL);
    mainWindow.webContents.send("game:log", `Mod installé : ${filename}`);
  }
}

// ---- Installation du Fabric Loader -----------------------------------------
// MCLC avec version.custom="fabric" ne télécharge PAS Fabric tout seul : il
// attend un profil déjà installé dans versions/fabric/fabric.json. On installe
// donc le loader nous-mêmes via l'API officielle Fabric avant de lancer.
const FABRIC_META = "https://meta.fabricmc.net/v2/versions/loader";
const MIN_FABRIC_LOADER = "0.19.3";
function supportsBundledMods(version) {
  const parts = String(version).split(".").map(Number);
  const min = MIN_FABRIC_LOADER.split(".").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) return false;
  for (let i = 0; i < 3; i++) {
    if (parts[i] !== min[i]) return parts[i] > min[i];
  }
  return true;
}

async function ensureFabricInstalled(rootDir) {
  const mc = SERVER_CONFIG.minecraftVersion;
  const versionsDir = path.join(rootDir, "versions", "fabric");
  fs.mkdirSync(versionsDir, { recursive: true });
  const fabricJson = path.join(versionsDir, "fabric.json");

  // Déjà installé ? On ne refait pas le réseau à chaque lancement.
  if (fs.existsSync(fabricJson)) {
    try {
      const installed = JSON.parse(fs.readFileSync(fabricJson, "utf8"));
      const loader = installed.libraries.find((lib) => lib.name.startsWith("net.fabricmc:fabric-loader:"));
      if (installed.inheritsFrom === mc && loader && supportsBundledMods(loader.name.split(":")[2])) return;
    } catch { /* Profil incomplet : télécharger un profil valide. */ }
  }

  mainWindow.webContents.send("game:log", "Installation du Fabric Loader…");

  // 1) Dernier loader stable pour la version du serveur
  const loadersResp = await fetch(`${FABRIC_META}/${mc}`);
  if (!loadersResp.ok) {
    throw new Error("Impossible de contacter l'API Fabric (" + loadersResp.status + ").");
  }
  const loaders = await loadersResp.json();
  const stable = loaders.find((l) => l.loader.stable && supportsBundledMods(l.loader.version));
  if (!stable) {
    throw new Error("Aucun Fabric Loader trouvé pour Minecraft " + mc + ".");
  }

  // 2) Profil Fabric complet (version JSON) pour ce loader
  const profileResp = await fetch(
    `${FABRIC_META}/${mc}/${stable.loader.version}/profile/json`
  );
  if (!profileResp.ok) {
    throw new Error("Impossible de récupérer le profil Fabric.");
  }
  const profile = await profileResp.json();

  fs.writeFileSync(fabricJson, JSON.stringify(profile, null, 2));
  mainWindow.webContents.send(
    "game:log",
    `Fabric Loader ${stable.loader.version} installé.`
  );
}

// ---- Gestion des packs de textures (onglet Contenus) --------------------
ipcMain.handle("packs:list", () => {
  const rootDir = getRootDir();
  const rpDir = path.join(rootDir, "resourcepacks");
  fs.mkdirSync(rpDir, { recursive: true });
  const enabled = getEnabledResourcePacks(rootDir).map((e) =>
    e.replace(/^"file\//, "").replace(/"$/, "")
  );

  const files = fs
    .readdirSync(rpDir)
    .filter((f) => f.toLowerCase().endsWith(".zip"));

  return files.map((filename) => ({
    filename,
    enabled: enabled.includes(filename),
    isOfficial: filename === SERVER_CONFIG.resourcePack.filename,
  }));
});

ipcMain.handle("packs:toggle", (_event, filename) => {
  const rootDir = getRootDir();
  const entry = `"file/${filename}"`;
  let list = getEnabledResourcePacks(rootDir);
  if (list.includes(entry)) {
    list = list.filter((e) => e !== entry);
  } else {
    list.push(entry);
  }
  setEnabledResourcePacks(rootDir, list);
  return true;
});

ipcMain.handle("packs:add", async () => {
  const rootDir = getRootDir();
  const rpDir = path.join(rootDir, "resourcepacks");
  fs.mkdirSync(rpDir, { recursive: true });

  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Ajouter un pack de textures",
    filters: [{ name: "Resource pack", extensions: ["zip"] }],
    properties: ["openFile", "multiSelections"],
  });
  if (result.canceled) return { added: 0 };

  let added = 0;
  for (const filePath of result.filePaths) {
    const dest = path.join(rpDir, path.basename(filePath));
    fs.copyFileSync(filePath, dest);
    added++;
  }
  return { added };
});

ipcMain.handle("packs:remove", (_event, filename) => {
  const rootDir = getRootDir();
  const rpDir = path.join(rootDir, "resourcepacks");
  const filePath = path.join(rpDir, path.basename(filename));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  const entry = `"file/${filename}"`;
  const list = getEnabledResourcePacks(rootDir).filter((e) => e !== entry);
  setEnabledResourcePacks(rootDir, list);
  return true;
});

ipcMain.handle("packs:openFolder", () => {
  const rootDir = getRootDir();
  const rpDir = path.join(rootDir, "resourcepacks");
  fs.mkdirSync(rpDir, { recursive: true });
  shell.openPath(rpDir);
});

// ---- Gestion des mods (onglet Contenus) ---------------------------------
ipcMain.handle("mods:list", async () => {
  const rootDir = getRootDir();
  await ensureMineriteMod(rootDir);
  const modsDir = path.join(rootDir, "mods");
  fs.mkdirSync(modsDir, { recursive: true });

  return fs
    .readdirSync(modsDir)
    .filter((f) => f.endsWith(".jar") || f.endsWith(".jar.disabled"))
    .map((filename) => ({
      filename: filename.replace(/\.disabled$/, ""),
      enabled: !filename.endsWith(".disabled"),
      raw: filename,
    }));
});

ipcMain.handle("mods:toggle", (_event, rawFilename) => {
  const rootDir = getRootDir();
  const modsDir = path.join(rootDir, "mods");
  const current = path.join(modsDir, path.basename(rawFilename));
  if (!fs.existsSync(current)) return false;

  const isDisabled = rawFilename.endsWith(".disabled");
  const next = isDisabled
    ? current.replace(/\.disabled$/, "")
    : `${current}.disabled`;
  fs.renameSync(current, next);
  return true;
});

ipcMain.handle("mods:add", async () => {
  const rootDir = getRootDir();
  const modsDir = path.join(rootDir, "mods");
  fs.mkdirSync(modsDir, { recursive: true });

  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Ajouter un mod",
    filters: [{ name: "Mod", extensions: ["jar"] }],
    properties: ["openFile", "multiSelections"],
  });
  if (result.canceled) return { added: 0 };

  let added = 0;
  for (const filePath of result.filePaths) {
    const dest = path.join(modsDir, path.basename(filePath));
    fs.copyFileSync(filePath, dest);
    added++;
  }
  return { added };
});

ipcMain.handle("mods:remove", (_event, rawFilename) => {
  const rootDir = getRootDir();
  const modsDir = path.join(rootDir, "mods");
  const filePath = path.join(modsDir, path.basename(rawFilename));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  return true;
});

ipcMain.handle("mods:openFolder", () => {
  const rootDir = getRootDir();
  const modsDir = path.join(rootDir, "mods");
  fs.mkdirSync(modsDir, { recursive: true });
  shell.openPath(modsDir);
});

// ---- Détection du Java à utiliser ----------------------------------------

// Chemin vers le JRE portable embarqué dans le launcher.
// Place les binaires du JRE 25 (Microsoft Build of OpenJDK) dans le dossier
// java/win-x64 à la racine du projet (voir README.md).
function getBundledJavaPath() {
  const javaExe = process.platform === "win32" ? "java.exe" : "java";
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "java", "win-x64", "bin", javaExe)
    : path.join(__dirname, "java", "win-x64", "bin", javaExe);
  return fs.existsSync(base) ? base : null;
}

// Exécute `java -version` et retourne le numéro de version majeure (ex: 8, 17, 21, 25).
// java -version écrit sur stderr, pas stdout, d'où le parsing de err/stdout combinés.
function getJavaMajorVersion(javaPath) {
  return new Promise((resolve) => {
    execFile(javaPath, ["-version"], (error, stdout, stderr) => {
      if (error && !stderr) {
        resolve(null); // java introuvable / pas exécutable
        return;
      }
      const output = `${stdout}\n${stderr}`;
      // Formats possibles : "1.8.0_481" (ancien) ou "21.0.3" / "25" (nouveau schéma depuis Java 9+)
      const match = output.match(/version "(\d+)(?:\.(\d+))?/);
      if (!match) {
        resolve(null);
        return;
      }
      const first = parseInt(match[1], 10);
      // Java 8 et avant s'annoncent "1.8" -> la vraie version majeure est le 2e nombre
      const major = first === 1 ? parseInt(match[2], 10) : first;
      resolve(Number.isNaN(major) ? null : major);
    });
  });
}

// Détermine quel exécutable Java utiliser pour lancer le jeu, en préférant
// toujours le JRE embarqué (fiable, même version pour tout le monde) et en
// ne retombant sur le Java système qu'en dépannage, avec avertissement.
async function resolveJavaForLaunch() {
  const bundled = getBundledJavaPath();

  if (bundled) {
    const bundledMajor = await getJavaMajorVersion(bundled);
    if (bundledMajor && bundledMajor >= REQUIRED_JAVA_MAJOR) {
      return { javaPath: bundled, source: "embarqué", major: bundledMajor };
    }
    mainWindow.webContents.send(
      "game:log",
      `[ATTENTION] Le Java embarqué (${bundled}) est introuvable ou trop ancien (détecté: ${bundledMajor ?? "inconnu"}). Le launcher doit être réinstallé.`
    );
  }

  // Repli : Java du système (PATH), utile en dev mais pas fiable en prod
  const systemMajor = await getJavaMajorVersion("java");
  if (systemMajor) {
    mainWindow.webContents.send(
      "game:log",
      `[INFO] Aucun JRE embarqué trouvé, utilisation du Java système détecté (version ${systemMajor}).`
    );
    return { javaPath: "java", source: "système", major: systemMajor };
  }

  return { javaPath: null, source: null, major: null };
}

// ---- Lancement du jeu ----------------------------------------------------
ipcMain.handle("game:launch", async () => {
  const account = store.get("account");
  if (!account) {
    return { success: false, error: "Aucun compte connecté." };
  }

  const settings = { ...DEFAULT_SETTINGS, ...store.get("settings", {}) };
  const rootDir = getRootDir();

  // Vérifie AVANT de lancer que Java est disponible et assez récent.
  // Minecraft 26.x plante silencieusement (rien à l'écran) si Java est trop
  // vieux, donc on préfère bloquer ici avec un message clair pour le joueur.
  const { javaPath, source, major } = await resolveJavaForLaunch();

  if (!javaPath) {
    return {
      success: false,
      error:
        "Aucune installation Java compatible n'a été trouvée sur ce PC. Réinstalle le launcher, ou installe Java 25 (Microsoft Build of OpenJDK) manuellement.",
    };
  }

  if (major < REQUIRED_JAVA_MAJOR) {
    return {
      success: false,
      error: `Ta version de Java (${major}, ${source}) est trop ancienne pour cette version du jeu (${SERVER_CONFIG.minecraftVersion}), qui nécessite Java ${REQUIRED_JAVA_MAJOR} ou plus récent. Réinstalle le launcher pour obtenir le bon Java automatiquement.`,
    };
  }

  const opts = {
    authorization: account.mclcToken,
    root: rootDir,
    javaPath,
    version: {
      number: SERVER_CONFIG.minecraftVersion,
      type: SERVER_CONFIG.versionType,
      // Installe automatiquement le Fabric Loader pour charger nos mods
      // client embarqués. Sans ça, le jeu tourne
      // en vanilla pur et le mod n'est pas chargé.
      custom: "fabric",
    },
    memory: {
      max: `${settings.ramMax}G`,
      min: `${settings.ramMin}G`,
    },
    window: {
      width: settings.resolutionWidth || 925,
      height: settings.resolutionHeight || 530,
      fullscreen: !!settings.fullscreen,
    },
    // Connecte automatiquement le joueur au serveur au démarrage.
    // NOTE : l'ancienne option `server: { host, port }` est dépréciée dans
    // minecraft-launcher-core 3.18+ (elle est ignorée silencieusement, donc
    // le jeu se lance mais n'atterrit jamais sur le serveur). Il faut passer
    // par `quickPlay` à la place.
    quickPlay: {
      type: "multiplayer",
      identifier: `${SERVER_CONFIG.ip}:${SERVER_CONFIG.port}`,
    },
  };

  if (settings.jvmArgs && settings.jvmArgs.trim()) {
    opts.customArgs = settings.jvmArgs.trim().split(/\s+/);
  }

  try {
    await ensureResourcePack(rootDir);
    await ensureMineriteMod(rootDir);
    await ensureFabricInstalled(rootDir);

    // Les listeners doivent être attachés AVANT `launch()`, sinon on peut
    // rater les tout premiers événements (dont une éventuelle erreur immédiate).
    launcherClient.removeAllListeners();
    launcherClient.on("debug", (e) => mainWindow.webContents.send("game:log", e));
    launcherClient.on("data", (e) => mainWindow.webContents.send("game:log", e));
    launcherClient.on("progress", (e) => mainWindow.webContents.send("game:progress", e));
    launcherClient.on("close", (code) => {
      if (code !== 0) {
        mainWindow.webContents.send(
          "game:log",
          `[ATTENTION] Minecraft s'est fermé avec un code d'erreur (${code}). Si ça ferme tout de suite, regarde les lignes juste au-dessus pour l'erreur Java exacte.`
        );
      }
      mainWindow.webContents.send("game:closed", code);
      // Le launcher reste ouvert afin de pouvoir y revenir après le jeu.
    });
    // Sans cet écouteur, une erreur de lancement (ex: JNI, classpath invalide)
    // pouvait partir sur stderr sans jamais remonter jusqu'à l'interface.
    launcherClient.on("error", (e) => {
      console.error("Erreur MCLC :", e);
      mainWindow.webContents.send("game:log", `[ERREUR] ${e}`);
    });

    await launcherClient.launch(opts);

    if (settings.closeOnLaunch) {
      mainWindow.minimize();
    }

    return { success: true };
  } catch (err) {
    console.error("Erreur au lancement :", err);
    return { success: false, error: err.message || String(err) };
  }
});

// ---- Paramètres (RAM, thème, langue, etc.) --------------------------------
const DEFAULT_SETTINGS = {
  ramMin: 2,
  ramMax: 4,
  theme: "glass",
  language: "fr",
  gameDir: "",
  resolutionWidth: 925,
  resolutionHeight: 530,
  fullscreen: false,
  closeOnLaunch: false,
  jvmArgs: "",
};

ipcMain.handle("settings:get", () => {
  return { ...DEFAULT_SETTINGS, ...store.get("settings", {}) };
});

ipcMain.handle("settings:set", (_event, partialSettings) => {
  const current = { ...DEFAULT_SETTINGS, ...store.get("settings", {}) };
  const updated = { ...current, ...partialSettings };
  store.set("settings", updated);
  return updated;
});

ipcMain.handle("settings:pickGameDir", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choisir le dossier du jeu",
    properties: ["openDirectory", "createDirectory"],
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle("settings:openGameDir", () => {
  const rootDir = getRootDir();
  fs.mkdirSync(rootDir, { recursive: true });
  shell.openPath(rootDir);
});

// ---- Liens externes (Discord, site, etc.) --------------------------------
ipcMain.on("shell:openExternal", (_event, url) => {
  if (String(url).startsWith("https://")) shell.openExternal(url);
});
