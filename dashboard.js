// ==================== SESSION ====================
function getSession() {
  try { return JSON.parse(sessionStorage.getItem('dc_session') || 'null'); } catch { return null; }
}
(function checkAuth() {
  const session = getSession();
  if (!session || !session.loggedIn) {
    window.location.href = 'login.html';
    return;
  }
  document.getElementById('session-nom').textContent = session.nom || session.username;
  document.getElementById('session-role').textContent = session.role || 'Admin';
})();

function deconnexion() {
  if (confirm('Confirmer la déconnexion ?')) {
    sessionStorage.removeItem('dc_session');
    window.location.href = 'login.html';
  }
}

// ==================== DONNÉES ====================
let diplomes = [
  { id:1, matricule:"DIP-2024-001", nom:"Ngo Julliette",      filiere:"Informatique", mention:"Très Bien",  annee:"2024", universite:"IUT DE DOUALA",  statut:"Actif" },
  { id:2, matricule:"DIP-2024-002", nom:"Jean Abena",     filiere:"Logistique et Transport",      mention:"Bien",        annee:"2024", universite:"IUT DE DOUALA",  statut:"Actif" },
  { id:3, matricule:"DIP-2023-045", nom:"Bello Cedric",  filiere:"Génie civil",        mention:"Assez Bien",  annee:"2023", universite:"IUT DE DOUALA",  statut:"Actif" },
  { id:4, matricule:"DIP-2023-088", nom:"Fopa Roger",    filiere:"Informatique",     mention:"Très Bien",   annee:"2023", universite:"IUT DE DOUALA",        statut:"Suspendu" },
  { id:5, matricule:"DIP-2020-055", nom:"Megne Sara",      filiere:"Réseaux et Télécom",     mention:"Très Bien",   annee:"2020", universite:"IUT DE DOUALA",        statut:"Actif" },
  { id:6,matricule:"DIP-2020-011", nom:"Njike Marie",    filiere:"Informatique", mention:"Bien",        annee:"2020", universite:"IUT DE DOUALA",  statut:"Révoqué" },
];

const universites = [
  { nom:"Université Félix Houphouët-Boigny", ville:"Cocody, Abidjan", emoji:"🏛️", color:"#00D4AA", diplomes:3421, verifs:892 },
  { nom:"Université de Bouaké", ville:"Bouaké", emoji:"📚", color:"#6C63FF", diplomes:2187, verifs:541 },
  { nom:"Université Alassane Ouattara", ville:"Bouaké", emoji:"🎓", color:"#FFB347", diplomes:1654, verifs:389 },
  { nom:"Université Jean Lorougnon Guédé", ville:"Daloa", emoji:"🔬", color:"#FF6B6B", diplomes:987, verifs:201 },
  { nom:"Institut National Polytechnique", ville:"Yamoussoukro", emoji:"⚙️", color:"#00D4AA", diplomes:1243, verifs:312 },
  { nom:"Université Péléforo Gon Coulibaly", ville:"Korhogo", emoji:"🌍", color:"#6C63FF", diplomes:765, verifs:143 },
];

// ==================== LOGS (localStorage) ====================
function getLogs() {
  try { return JSON.parse(localStorage.getItem('diploma_logs') || '[]'); } catch { return []; }
}

function getStats() {
  const logs = getLogs();
  const total = logs.length;
  const valides = logs.filter(l => l.valide).length;
  const invalides = total - valides;
  const taux = total > 0 ? Math.round((valides / total) * 100) : 0;
  // par mois (12 derniers)
  const parMois = Array(12).fill(0);
  logs.forEach(l => {
    const d = new Date(l.ts);
    const mois = d.getMonth();
    parMois[mois]++;
  });
  // top matricules
  const freq = {};
  logs.forEach(l => { freq[l.matricule] = (freq[l.matricule] || 0) + 1; });
  const top = Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0,5);
  return { total, valides, invalides, taux, parMois, top, logs };
}

// ==================== NAVIGATION ====================
function showSection(id, btn) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => { b.classList.remove('active'); b.querySelector('.nav-dot')?.remove(); });
  document.getElementById('section-' + id).classList.add('active');
  btn.classList.add('active');
  const dot = document.createElement('span');
  dot.className = 'nav-dot';
  btn.appendChild(dot);
  // Refresh data si besoin
  if (id === 'dashboard') refreshDashboard();
  if (id === 'statistiques') refreshStats();
  if (id === 'diplomes') renderTable(diplomes);
  if (id === 'universites') renderUnis();
}

// ==================== DASHBOARD ====================
function refreshDashboard() {
  const stats = getStats();
  // Stats cards
  document.getElementById('stat-total').textContent = diplomes.length.toLocaleString();
  document.getElementById('stat-verif').textContent = stats.total.toLocaleString();
  document.getElementById('stat-invalide').textContent = stats.invalides.toLocaleString();
  document.getElementById('stat-valide').textContent = stats.valides.toLocaleString();
  document.getElementById('stat-verif-trend').textContent = stats.total > 0 ? `↗ ${stats.taux}% de succès` : 'Aucune vérification';
  document.getElementById('stat-invalide-trend').textContent = stats.invalides > 0 ? `${Math.round(stats.invalides/Math.max(stats.total,1)*100)}% du total` : 'Aucune fraude détectée';
  document.getElementById('stat-valide-trend').textContent = stats.valides > 0 ? `${stats.taux}% de réussite` : 'Aucune encore';

  // Bar chart
  const bc = document.getElementById('bar-chart');
  bc.innerHTML = '';
  const months = ['J','F','M','A','M','J','J','A','S','O','N','D'];
  const max = Math.max(...stats.parMois, 1);
  const nowMonth = new Date().getMonth();
  stats.parMois.forEach((v,i) => {
    const wrap = document.createElement('div');
    wrap.className = 'bar-wrap';
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = (v/max*100)+'%';
    bar.style.background = i === nowMonth ? '#00D4AA' : 'rgba(0,212,170,0.2)';
    bar.title = `${months[i]}: ${v} vérification(s)`;
    const lbl = document.createElement('div');
    lbl.className = 'bar-label';
    lbl.textContent = months[i];
    wrap.appendChild(bar); wrap.appendChild(lbl);
    bc.appendChild(wrap);
  });

  // Taux chart
  const tc = document.getElementById('taux-chart');
  const p = stats.taux;
  tc.innerHTML = `
    <div style="text-align:center;margin-bottom:20px">
      <div style="font-size:48px;font-weight:700;font-family:var(--font-mono);color:var(--teal)">${p}%</div>
      <div style="color:var(--muted);font-size:13px;margin-top:4px">Taux de succès global</div>
    </div>
    <div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:6px"><span>✅ Valides</span><span style="color:#00D4AA">${stats.valides}</span></div>
      <div style="height:8px;background:var(--bg4);border-radius:4px"><div style="height:100%;width:${p}%;background:#00D4AA;border-radius:4px;transition:width .6s"></div></div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:6px"><span>❌ Invalides</span><span style="color:var(--red)">${stats.invalides}</span></div>
      <div style="height:8px;background:var(--bg4);border-radius:4px"><div style="height:100%;width:${100-p}%;background:var(--red);border-radius:4px;transition:width .6s"></div></div>
    </div>
  `;

  // Recent logs (5 derniers)
  const tbody = document.getElementById('recent-log-table');
  const recent = [...stats.logs].reverse().slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:24px">Aucune vérification encore effectuée</td></tr>';
  } else {
    tbody.innerHTML = recent.map(l => `<tr>
      <td><span class="mono" style="color:${l.valide ? 'var(--teal)' : 'var(--red)'}">${l.matricule}</span></td>
      <td><span class="badge ${l.valide ? 'badge-teal' : 'badge-red'}">${l.valide ? '✅ Valide' : '❌ Invalide'}</span></td>
      <td style="color:var(--muted);font-size:12px">${new Date(l.ts).toLocaleString('fr-FR')}</td>
    </tr>`).join('');
  }
}

// ==================== STATISTIQUES ====================
function refreshStats() {
  const stats = getStats();
  document.getElementById('s-total').textContent = stats.total;
  document.getElementById('s-valides').textContent = stats.valides;
  document.getElementById('s-invalides').textContent = stats.invalides;
  document.getElementById('s-taux').textContent = stats.total > 0 ? stats.taux + '%' : '—';

  // Top searches
  const topEl = document.getElementById('top-searches');
  if (stats.top.length === 0) {
    topEl.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:16px 0">Aucune donnée disponible</div>';
  } else {
    const maxF = stats.top[0][1];
    topEl.innerHTML = stats.top.map(([mat, count]) => `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:6px">
          <span style="font-family:var(--font-mono);color:var(--teal)">${mat}</span>
          <span style="color:var(--teal)">${count}x</span>
        </div>
        <div style="height:6px;background:var(--bg4);border-radius:3px">
          <div style="height:100%;width:${Math.round(count/maxF*100)}%;background:var(--teal);border-radius:3px"></div>
        </div>
      </div>`).join('');
  }

  // Log list
  const logEl = document.getElementById('log-list');
  if (stats.logs.length === 0) {
    logEl.innerHTML = '<div class="empty-log">🔍 Aucune vérification enregistrée.<br><span style="font-size:12px;color:var(--dim)">Les vérifications effectuées sur la page publique apparaîtront ici.</span></div>';
  } else {
    logEl.innerHTML = [...stats.logs].reverse().map(l => `
      <div class="log-item ${l.valide ? 'valid' : 'invalid'}">
        <span class="log-mat ${l.valide ? '' : 'inv'}">${l.matricule}</span>
        <div class="log-info">
          <div class="log-nom">${l.valide ? (l.nom || 'Diplôme authentique') : 'Matricule non trouvé'}</div>
          <div class="log-time">${new Date(l.ts).toLocaleString('fr-FR')}</div>
        </div>
        <span class="log-badge ${l.valide ? 'ok' : 'ko'}">${l.valide ? '✅ Valide' : '❌ Invalide'}</span>
      </div>`).join('');
  }
}

function clearLogs() {
  if (confirm('Effacer tout l\'historique des vérifications ? Cette action est irréversible.')) {
    localStorage.removeItem('diploma_logs');
    refreshDashboard();
    refreshStats();
  }
}

function exportLogs() {
  const logs = getLogs();
  if (!logs.length) { alert('Aucun log à exporter.'); return; }
  const csv = 'Matricule,Résultat,Date\n' + logs.map(l => `${l.matricule},${l.valide ? 'Valide' : 'Invalide'},${new Date(l.ts).toLocaleString('fr-FR')}`).join('\n');
  const a = document.createElement('a');
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = 'diploma_logs.csv';
  a.click();
}

// ==================== TABLE DIPLÔMES ====================
let currentPage = 1;
const perPage = 6;

function renderTable(data) {
  const start = (currentPage - 1) * perPage;
  const page = data.slice(start, start + perPage);
  const tbody = document.getElementById('table-body');
  tbody.innerHTML = page.map(d => {
    const mc = d.mention === 'Très Bien' ? 'badge-teal' : d.mention === 'Bien' ? 'badge-purple' : 'badge-orange';
    const sc = d.statut === 'Actif' ? 'badge-teal' : 'badge-red';
    return `<tr>
      <td><span class="mono">${d.matricule}</span></td>
      <td style="font-weight:500">${d.nom}</td>
      <td style="color:var(--muted)">${d.filiere}</td>
      <td><span class="badge ${mc}">${d.mention}</span></td>
      <td style="color:var(--muted)">${d.annee}</td>
      <td style="color:var(--muted)">${d.universite}</td>
      <td><span class="badge ${sc}">${d.statut === 'Actif' ? '● ' : '○ '}${d.statut}</span></td>
      <td><div class="actions">
        <button class="action-btn action-view" onclick="openModal('view',${d.id})" title="Voir">👁</button>
        <button class="action-btn action-edit" onclick="openModal('edit',${d.id})" title="Modifier">✏️</button>
        <button class="action-btn action-del" onclick="deleteDiplome(${d.id})" title="Supprimer">🗑</button>
      </div></td>
    </tr>`;
  }).join('');
  document.getElementById('table-count').textContent = `${data.length} diplôme(s) · page ${currentPage}/${Math.ceil(data.length/perPage)||1}`;
  // pagination
  const pi = document.getElementById('page-indicator');
  const total = Math.ceil(data.length / perPage) || 1;
  pi.innerHTML = Array.from({length: total}, (_,i) => `<button class="page-btn ${i+1===currentPage?'active':''}" onclick="goPage(${i+1})">${i+1}</button>`).join('');
}

function filterTable() {
  currentPage = 1;
  const q = document.getElementById('search').value.toLowerCase();
  const filtered = diplomes.filter(d => d.nom.toLowerCase().includes(q) || d.matricule.toLowerCase().includes(q) || d.filiere.toLowerCase().includes(q));
  renderTable(filtered);
}

function goPage(p) { currentPage = p; filterTable(); }
function changePage(dir) {
  const q = document.getElementById('search')?.value?.toLowerCase() || '';
  const filtered = diplomes.filter(d => d.nom.toLowerCase().includes(q) || d.matricule.toLowerCase().includes(q) || d.filiere.toLowerCase().includes(q));
  const total = Math.ceil(filtered.length / perPage) || 1;
  currentPage = Math.max(1, Math.min(total, currentPage + dir));
  renderTable(filtered);
}

function deleteDiplome(id) {
  if (confirm('Confirmer la suppression ?')) {
    diplomes = diplomes.filter(d => d.id !== id);
    document.getElementById('stat-total').textContent = diplomes.length;
    filterTable();
  }
}

function exportCSV() {
  const csv = 'Matricule,Nom,Filière,Mention,Année,Université,Statut\n' + diplomes.map(d => `${d.matricule},${d.nom},${d.filiere},${d.mention},${d.annee},${d.universite},${d.statut}`).join('\n');
  const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv); a.download = 'diplomes.csv'; a.click();
}

// ==================== UNIVERSITÉS ====================
function renderUnis() {
  document.getElementById('uni-grid').innerHTML = universites.map(u => `
    <div class="uni-card">
      <div class="uni-logo" style="background:${u.color}20;color:${u.color}">${u.emoji}</div>
      <div class="uni-name">${u.nom}</div>
      <div class="uni-ville">📍 ${u.ville}</div>
      <div class="uni-stats">
        <div class="uni-stat"><strong style="color:${u.color}">${u.diplomes.toLocaleString()}</strong>Diplômes</div>
        <div class="uni-stat"><strong style="color:${u.color}">${u.verifs.toLocaleString()}</strong>Vérifications</div>
      </div>
    </div>`).join('');
}

// ==================== MODAL ====================
let editId = null, modalMode = 'add';
function openModal(mode, id=null) {
  modalMode = mode; editId = id;
  const titles = { add:'➕ Nouveau Diplôme', edit:'✏️ Modifier Diplôme', view:'👁 Détails Diplôme' };
  document.getElementById('modal-title').textContent = titles[mode];
  document.getElementById('modal-save-btn').style.display = mode === 'view' ? 'none' : '';
  document.getElementById('modal-save-btn').textContent = mode === 'add' ? 'Enregistrer' : 'Mettre à jour';
  const fields = ['nom','matricule','filiere','mention','annee','universite','statut'];
  if (id) {
    const d = diplomes.find(x => x.id === id);
    fields.forEach(f => { const el = document.getElementById('f-'+f); el.value = d[f]; el.disabled = mode==='view'; });
  } else {
    fields.forEach(f => { const el = document.getElementById('f-'+f); el.value=''; el.disabled=false; });
    document.getElementById('f-statut').value = 'Actif';
  }
  document.getElementById('modal').classList.add('open');
}
function closeModal() { document.getElementById('modal').classList.remove('open'); }
function closeModalOutside(e) { if (e.target.id === 'modal') closeModal(); }
function saveModal() {
  const get = k => document.getElementById('f-'+k).value.trim();
  if (!get('nom') || !get('matricule')) { alert('Nom et matricule sont requis.'); return; }
  if (modalMode === 'add') {
    diplomes.push({ id:Date.now(), nom:get('nom'), matricule:get('matricule'), filiere:get('filiere'), mention:get('mention'), annee:get('annee'), universite:get('universite'), statut:get('statut')||'Actif' });
  } else {
    const d = diplomes.find(x => x.id === editId);
    ['nom','matricule','filiere','mention','annee','universite','statut'].forEach(f => d[f]=get(f));
  }
  closeModal(); filterTable();
  document.getElementById('stat-total').textContent = diplomes.length;
}

// ==================== INIT ====================
document.getElementById('today-date').textContent = new Date().toLocaleDateString('fr-FR', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
refreshDashboard();
renderTable(diplomes);

