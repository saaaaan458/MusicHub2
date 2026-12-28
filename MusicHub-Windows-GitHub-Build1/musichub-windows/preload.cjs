const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('musicHub', {
  register: data => ipcRenderer.invoke('auth:register', data),
  login: data => ipcRenderer.invoke('auth:login', data),
  pickAudio: () => ipcRenderer.invoke('media:pick'),
  listPlaylists: userId => ipcRenderer.invoke('playlist:list', userId),
  createPlaylist: data => ipcRenderer.invoke('playlist:create', data),
  addTrack: data => ipcRenderer.invoke('track:add', data),
  listTracks: playlistId => ipcRenderer.invoke('track:list', playlistId),
  addHistory: data => ipcRenderer.invoke('history:add', data),
  listHistory: userId => ipcRenderer.invoke('history:list', userId),
  toggleLike: data => ipcRenderer.invoke('likes:toggle', data),
  listLikes: userId => ipcRenderer.invoke('likes:list', userId),
  openExternal: url => ipcRenderer.invoke('shell:open-external', url)
});
