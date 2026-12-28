const $ = id => document.getElementById(id);
let user = null, registering = false, playlists = [], currentPlaylist = null, tracks = [], queue = [], currentIndex = -1, liked = new Set();

function showAuth(show) { $('authView').classList.toggle('hidden', !show); }
function setAuthMode(reg) {
  registering = reg;
  $('authTitle').textContent = reg ? 'Создать аккаунт' : 'Добро пожаловать';
  $('authSubtitle').textContent = reg ? 'Зарегистрируйтесь, чтобы сохранить свою библиотеку' : 'Войдите, чтобы открыть свою библиотеку';
  $('nameLabel').classList.toggle('hidden', !reg);
  $('authSubmit').textContent = reg ? 'Зарегистрироваться' : 'Войти';
  $('authSwitch').textContent = reg ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться';
  $('password').autocomplete = reg ? 'new-password' : 'current-password';
  $('authError').textContent = '';
}
$('authSwitch').onclick = () => setAuthMode(!registering);
$('authForm').onsubmit = async e => {
  e.preventDefault();
  const data = { email:$('email').value, password:$('password').value, username:$('username').value };
  const result = registering ? await window.musicHub.register(data) : await window.musicHub.login(data);
  if (!result.ok) { $('authError').textContent = result.error; return; }
  enter(result.user);
};
async function enter(u) {
  user = u; showAuth(false);
  $('sideName').textContent = u.username; $('sideEmail').textContent = u.email;
  $('avatar').textContent = u.username.slice(0,1).toUpperCase();
  $('accountStatus').textContent = 'Аккаунт активен';
  playlists = await window.musicHub.listPlaylists(user.id);
  liked = new Set(await window.musicHub.listLikes(user.id));
  renderPlaylists(); updateStats();
  if (playlists.length) await selectPlaylist(playlists[0].id);
}
$('logout').onclick = () => { user = null; $('sideName').textContent='Гость'; $('sideEmail').textContent='Войдите в аккаунт'; showAuth(true); };
function updateStats() { $('playlistCount').textContent=playlists.length; $('queueCount').textContent=queue.length; $('likeCount').textContent=liked.size; }
function renderPlaylists() {
  $('playlistGrid').innerHTML = '';
  playlists.forEach((p,i) => {
    const el=document.createElement('button'); el.className='playlist-card'+(currentPlaylist===p.id?' selected':'');
    el.innerHTML=`<div class="playlist-art">${['♫','◈','✦','♬'][i%4]}</div><b></b><small>Открыть плейлист</small>`;
    el.querySelector('b').textContent=p.title; el.onclick=()=>selectPlaylist(p.id); $('playlistGrid').append(el);
  });
}
async function selectPlaylist(id) {
  currentPlaylist=id; const p=playlists.find(x=>x.id===id);
  $('trackSubtitle').textContent=p ? p.title : 'Все треки';
  tracks=await window.musicHub.listTracks(id); renderTracks(); renderPlaylists();
}
function renderTracks() {
  const root=$('trackList'); root.innerHTML='';
  if (!tracks.length) { root.innerHTML='<div class="empty">В этом плейлисте пока нет треков. Нажмите «Добавить музыку».</div>'; return; }
  tracks.forEach((t,i)=>{
    const row=document.createElement('div'); row.className='track-row';
    row.innerHTML=`<span class="track-num">${i+1}</span><span class="track-icon">♫</span><div class="track-info"><b></b><small>Локальный файл</small></div><button class="heart">${liked.has(t.file_path)?'♥':'♡'}</button><button class="play">▶</button>`;
    row.querySelector('.track-info b').textContent=t.title;
    row.querySelector('.play').onclick=()=>playTrack(t);
    row.querySelector('.heart').onclick=async()=>{const r=await window.musicHub.toggleLike({userId:user.id,filePath:t.file_path});r.liked?liked.add(t.file_path):liked.delete(t.file_path);row.querySelector('.heart').textContent=r.liked?'♥':'♡';updateStats();};
    root.append(row);
  });
}
$('newPlaylist').onclick=async()=>{
  const title=prompt('Название нового плейлиста:'); if(!title)return;
  const r=await window.musicHub.createPlaylist({userId:user.id,title});
  if(!r.ok){alert(r.error);return;} playlists.unshift(r.playlist); renderPlaylists(); updateStats(); await selectPlaylist(r.playlist.id);
};
$('addMusic').onclick=async()=>{
  if(!user){showAuth(true);return;}
  if(!playlists.length){alert('Сначала создайте плейлист.');return;}
  const files=await window.musicHub.pickAudio();
  for(const f of files){await window.musicHub.addTrack({playlistId:currentPlaylist||playlists[0].id,title:f.title,filePath:f.path});}
  if(currentPlaylist) await selectPlaylist(currentPlaylist); updateStats();
};
function fmt(s){if(!Number.isFinite(s))return '0:00';return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}
async function playTrack(t) {
  const a=$('audio'); a.src=requireFileUrl(t.file_path); a.play().catch(()=>{});
  $('nowTitle').textContent=t.title; $('nowArtist').textContent='Локальная библиотека'; $('playBtn').textContent='Ⅱ';
  await window.musicHub.addHistory({userId:user.id,title:t.title,filePath:t.file_path});
  queue=tracks; currentIndex=tracks.findIndex(x=>x.id===t.id); updateStats();
  $('nowLike').textContent=liked.has(t.file_path)?'♥':'♡'; $('nowLike').onclick=async()=>{const r=await window.musicHub.toggleLike({userId:user.id,filePath:t.file_path});r.liked?liked.add(t.file_path):liked.delete(t.file_path);$('nowLike').textContent=r.liked?'♥':'♡';updateStats();};
}
function requireFileUrl(p){return 'file:///'+p.replace(/\\/g,'/').replace(/^\/+/,'').split('/').map((x,i)=>i===0?x:encodeURIComponent(x)).join('/').replace(/#/g,'%23');}
$('playBtn').onclick=()=>{const a=$('audio');if(!a.src){if(tracks[0])playTrack(tracks[0]);return;}if(a.paused){a.play();$('playBtn').textContent='Ⅱ';}else{a.pause();$('playBtn').textContent='▶';}};
$('nextBtn').onclick=()=>{if(queue.length)playTrack(queue[(currentIndex+1)%queue.length]);};
$('prevBtn').onclick=()=>{if(queue.length)playTrack(queue[(currentIndex-1+queue.length)%queue.length]);};
$('audio').ontimeupdate=()=>{const a=$('audio');$('progress').value=a.duration?a.currentTime/a.duration*100:0;$('currentTime').textContent=fmt(a.currentTime);$('duration').textContent=fmt(a.duration);};
$('progress').oninput=()=>{const a=$('audio');if(a.duration)a.currentTime=a.duration*$('progress').value/100;};
$('volume').oninput=()=>{$('audio').volume=Number($('volume').value);}; $('audio').volume=.8;
$('audio').onended=()=>{if(queue.length)$('nextBtn').click();};
$('loadVideo').onclick=()=>{
  const raw=$('videoSearch').value.trim();let id=raw;
  const match=raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);if(match)id=match[1];
  if(!/^[\w-]{11}$/.test(id)){alert('Введите корректную ссылку YouTube или 11-символьный ID видео.');return;}
  $('videoFrame').innerHTML='';const iframe=document.createElement('iframe');iframe.src='https://www.youtube-nocookie.com/embed/'+id;iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';iframe.allowFullscreen=true;$('videoFrame').append(iframe);
};
function switchTab(tab){
  ['player','youtube','library'].forEach(t=>$(t+'View').classList.toggle('hidden',t!==tab));
  document.querySelectorAll('.nav[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  $('pageTitle').textContent=tab==='player'?'Плеер':tab==='youtube'?'YouTube':'Библиотека';
  if(tab==='library'&&user)loadHistory();
}
document.querySelectorAll('.nav[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
$('profileBtn').onclick=()=>{if(user)alert('Аккаунт: '+user.username+'\\nEmail: '+user.email+'\\n\\nДанные хранятся в локальной базе MusicHub.');else showAuth(true);};
async function loadHistory(){
  const rows=await window.musicHub.listHistory(user.id),root=$('historyList');root.innerHTML='';
  if(!rows.length){root.innerHTML='<div class="empty">История пока пуста.</div>';return;}
  rows.forEach((t,i)=>{const row=document.createElement('div');row.className='track-row';row.innerHTML=`<span class="track-num">${i+1}</span><span class="track-icon">♫</span><div class="track-info"><b></b><small>Прослушано ${new Date(t.played_at.replace(' ','T')+'Z').toLocaleString()}</small></div><button>▶</button>`;row.querySelector('b').textContent=t.title;row.querySelector('button').onclick=()=>playTrack(t);root.append(row);});
}
setAuthMode(false);
