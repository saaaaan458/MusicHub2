const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

let db;
let win;

function initDb() {
  const dbPath = path.join(app.getPath('userData'), 'musichub.sqlite');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      playlist_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      file_path TEXT NOT NULL,
      added_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(playlist_id) REFERENCES playlists(id)
    );
    CREATE TABLE IF NOT EXISTS likes (
      user_id INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      PRIMARY KEY(user_id, file_path)
    );
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      file_path TEXT NOT NULL,
      played_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1050, minHeight: 680,
    backgroundColor: '#0b0d12',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => { initDb(); createWindow(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.handle('auth:register', async (_, { email, username, password }) => {
  email = String(email || '').trim().toLowerCase();
  username = String(username || '').trim();
  password = String(password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok:false, error:'Введите корректный email.' };
  if (username.length < 2) return { ok:false, error:'Имя должно содержать минимум 2 символа.' };
  if (password.length < 8) return { ok:false, error:'Пароль должен содержать минимум 8 символов.' };
  try {
    const hash = bcrypt.hashSync(password, 12);
    const result = db.prepare('INSERT INTO users(email, username, password_hash) VALUES(?,?,?)').run(email, username, hash);
    return { ok:true, user:{ id:result.lastInsertRowid, email, username } };
  } catch (e) {
    return { ok:false, error: e.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 'Аккаунт с таким email уже существует.' : 'Не удалось создать аккаунт.' };
  }
});

ipcMain.handle('auth:login', (_, { email, password }) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) return { ok:false, error:'Неверный email или пароль.' };
  return { ok:true, user:{ id:user.id, email:user.email, username:user.username } };
});

ipcMain.handle('media:pick', async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name:'Audio', extensions:['mp3','flac','wav','m4a','aac','ogg'] }]
  });
  if (result.canceled) return [];
  return result.filePaths.map(p => ({ path:p, title:path.basename(p, path.extname(p)), url: require('url').pathToFileURL(p).href }));
});

ipcMain.handle('playlist:list', (_, userId) =>
  db.prepare('SELECT * FROM playlists WHERE user_id = ? ORDER BY id DESC').all(userId)
);
ipcMain.handle('playlist:create', (_, { userId, title }) => {
  const name = String(title || '').trim().slice(0, 80);
  if (!name) return { ok:false, error:'Введите название плейлиста.' };
  const result = db.prepare('INSERT INTO playlists(user_id,title) VALUES(?,?)').run(userId, name);
  return { ok:true, playlist:{ id:result.lastInsertRowid, user_id:userId, title:name } };
});
ipcMain.handle('track:add', (_, { playlistId, title, filePath }) => {
  db.prepare('INSERT INTO tracks(playlist_id,title,file_path) VALUES(?,?,?)').run(playlistId, title, filePath);
  return { ok:true };
});
ipcMain.handle('track:list', (_, playlistId) =>
  db.prepare('SELECT * FROM tracks WHERE playlist_id = ? ORDER BY id DESC').all(playlistId)
);
ipcMain.handle('history:add', (_, { userId, title, filePath }) => {
  db.prepare('INSERT INTO history(user_id,title,file_path) VALUES(?,?,?)').run(userId,title,filePath);
  return { ok:true };
});
ipcMain.handle('history:list', (_, userId) =>
  db.prepare('SELECT * FROM history WHERE user_id = ? ORDER BY id DESC LIMIT 100').all(userId)
);
ipcMain.handle('likes:toggle', (_, { userId, filePath }) => {
  const exists = db.prepare('SELECT 1 FROM likes WHERE user_id=? AND file_path=?').get(userId,filePath);
  if (exists) db.prepare('DELETE FROM likes WHERE user_id=? AND file_path=?').run(userId,filePath);
  else db.prepare('INSERT INTO likes(user_id,file_path) VALUES(?,?)').run(userId,filePath);
  return { liked:!exists };
});
ipcMain.handle('likes:list', (_, userId) =>
  db.prepare('SELECT file_path FROM likes WHERE user_id=?').all(userId).map(x=>x.file_path)
);

ipcMain.handle('shell:open-external', async (_, rawUrl) => { try { const url = new URL(String(rawUrl || '')); if (url.protocol !== 'https:') return {ok:false}; await shell.openExternal(url.toString()); return {ok:true}; } catch { return {ok:false}; } });
