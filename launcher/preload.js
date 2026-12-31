const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("launcherAPI", {
  // fenêtre
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),

  // auth
  login: () => ipcRenderer.invoke("auth:login"),
  getSavedAccount: () => ipcRenderer.invoke("auth:getSavedAccount"),
  getAccounts: () => ipcRenderer.invoke("auth:getAccounts"),
  selectAccount: (uuid) => ipcRenderer.invoke("auth:selectAccount", uuid),
  logout: () => ipcRenderer.invoke("auth:logout"),

  // jeu
  launchGame: () => ipcRenderer.invoke("game:launch"),
  getServerStatus: () => ipcRenderer.invoke("server:status"),
  onGameLog: (cb) => ipcRenderer.on("game:log", (_e, msg) => cb(msg)),
  onGameProgress: (cb) => ipcRenderer.on("game:progress", (_e, data) => cb(data)),
  onGameClosed: (cb) => ipcRenderer.on("game:closed", (_e, code) => cb(code)),

  // paramètres
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setSettings: (settings) => ipcRenderer.invoke("settings:set", settings),
  pickGameDir: () => ipcRenderer.invoke("settings:pickGameDir"),
  openGameDir: () => ipcRenderer.invoke("settings:openGameDir"),

  // packs de textures
  listPacks: () => ipcRenderer.invoke("packs:list"),
  togglePack: (filename) => ipcRenderer.invoke("packs:toggle", filename),
  addPack: () => ipcRenderer.invoke("packs:add"),
  removePack: (filename) => ipcRenderer.invoke("packs:remove", filename),
  openPacksFolder: () => ipcRenderer.invoke("packs:openFolder"),

  // mods
  listMods: () => ipcRenderer.invoke("mods:list"),
  toggleMod: (rawFilename) => ipcRenderer.invoke("mods:toggle", rawFilename),
  addMod: () => ipcRenderer.invoke("mods:add"),
  removeMod: (rawFilename) => ipcRenderer.invoke("mods:remove", rawFilename),
  openModsFolder: () => ipcRenderer.invoke("mods:openFolder"),

  // liens
  openExternal: (url) => ipcRenderer.send("shell:openExternal", url),
});
