/* ===== NEXUS CRM — APPLICATION LOGIC ===== */

// ========================================
// INIT
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  initData();
  setCurrentDate();
  renderDashboard();
  renderKPIs();
  initCharts();
  renderNotifications();
  populateContactSelects();
  renderSettings();
  renderEmailPage();
  document.addEventListener('click', handleOutsideClick);
});

// ========================================
// NAVIGATION
// ========================================
let currentPage = 'dashboard';

function showPage(pageId, linkEl) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Show target
  const target = document.getElementById('page-' + pageId);
  if (target) target.classList.add('active');

  // Update nav
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  if (linkEl) linkEl.classList.add('active');
  else {
    document.querySelectorAll('.nav-item').forEach(i => {
      if (i.getAttribute('onclick') && i.getAttribute('onclick').includes(`'${pageId}'`)) {
        i.classList.add('active');
      }
    });
  }

  currentPage = pageId;
  document.getElementById('breadcrumb').textContent = {
    dashboard: 'Dashboard', contacts: 'Contactos', pipeline: 'Pipeline de Ventas',
    tasks: 'Gestión de Tareas', reports: 'Reportes Gerenciales',
    emails: 'Centro de Correos', settings: 'Configuración'
  }[pageId] || pageId;

  // Render page-specific content
  if (pageId === 'contacts') renderContacts();
  if (pageId === 'pipeline') renderPipeline();
  if (pageId === 'tasks') renderTasks();
  if (pageId === 'reports') renderReports();
  if (pageId === 'emails') renderEmailPage();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const isMobile = window.innerWidth <= 768;
  if (isMobile) {
    sidebar.classList.toggle('mobile-open');
  } else {
    sidebar.classList.toggle('collapsed');
    document.body.classList.toggle('sidebar-collapsed');
  }
}

function handleOutsideClick(e) {
  // Close search
  if (!e.target.closest('.search-wrapper')) {
    document.getElementById('searchResults').classList.remove('visible');
  }
  // Close notif panel
  if (!e.target.closest('.notif-panel') && !e.target.closest('[onclick*="toggleNotifications"]')) {
    document.getElementById('notifPanel').classList.remove('open');
  }
  // Close mobile sidebar
  if (window.innerWidth <= 768 && !e.target.closest('.sidebar') && !e.target.closest('.mobile-menu-btn')) {
    document.getElementById('sidebar').classList.remove('mobile-open');
  }
}

// ========================================
// DASHBOARD
// ========================================
function setCurrentDate() {
  const el = document.getElementById('currentDate');
  if (el) {
    el.textContent = new Date().toLocaleDateString('es-ES', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  }
}

function renderKPIs() {
  const totalRevenue = DB.deals.filter(d => d.stage === 'won').reduce((s,d) => s + Number(d.value), 0);
  const wonDeals = DB.deals.filter(d => d.stage === 'won').length;
  const activeContacts = DB.contacts.filter(c => c.status !== 'inactive').length;
  const totalDeals = DB.deals.filter(d => !['won','lost'].includes(d.stage));
  const conversion = DB.deals.length ? Math.round((wonDeals / DB.deals.length) * 100) : 0;

  document.getElementById('kpi-revenue').textContent = formatCurrency(totalRevenue);
  document.getElementById('kpi-deals').textContent = wonDeals;
  document.getElementById('kpi-contacts').textContent = activeContacts;
  document.getElementById('kpi-conversion').textContent = conversion + '%';
}

function renderDashboard() {
  // Recent deals table
  const tbody = document.getElementById('recentDealsTbody');
  if (tbody) {
    const recent = [...DB.deals].sort((a,b) => b.id.localeCompare(a.id)).slice(0,6);
    tbody.innerHTML = recent.map(d => {
      const contact = getContact(d.contactId);
      return `<tr onclick="openContactDetail('${d.contactId}')">
        <td><span style="font-weight:500;color:var(--text-primary)">${d.name}</span></td>
        <td>${contact ? contact.name : '—'}</td>
        <td style="font-family:var(--mono);font-weight:600">${formatCurrency(d.value)}</td>
        <td><span class="badge badge-${d.stage}">${STAGE_LABELS[d.stage]||d.stage}</span></td>
        <td style="color:var(--text-muted)">${d.assigned}</td>
      </tr>`;
    }).join('');
  }

  // Activity feed
  const feed = document.getElementById('activityFeed');
  if (feed) {
    feed.innerHTML = DB.activities.slice(0,6).map(a => `
      <li class="activity-item">
        <div class="activity-dot ${a.color}"></div>
        <div>
          <div class="activity-text">${a.text}</div>
          <div class="activity-time">${a.time}</div>
        </div>
      </li>`).join('');
  }
}

// ========================================
// CHARTS
// ========================================
let charts = {};

function initCharts() {
  Chart.defaults.color = '#8892a4';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
  Chart.defaults.font.family = "'DM Sans', sans-serif";

  initRevenueChart();
  initPipelineChart();
  initLeadSourceChart();
  initActivityChart();
}

function initRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  if (charts.revenue) charts.revenue.destroy();

  const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const data2024 = [32000,28000,41000,38000,55000,47000,62000,58000,72000,65000,81000,90000];
  const data2025 = [48000,52000,45000,67000,75000,0,0,0,0,0,0,0];

  charts.revenue = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: '2025',
          data: data2025,
          borderColor: '#4a9eff',
          backgroundColor: 'rgba(74,158,255,0.08)',
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#4a9eff',
        },
        {
          label: '2024',
          data: data2024,
          borderColor: '#545f70',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.4,
          borderWidth: 1.5,
          borderDash: [4,4],
          pointRadius: 2,
          pointBackgroundColor: '#545f70',
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', align: 'end', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true } },
        tooltip: {
          backgroundColor: '#22262f',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { callback: v => formatCurrency(v) }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function switchRevenueChart(type, btn) {
  document.querySelectorAll('.chart-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  initRevenueChart();
}

function initPipelineChart() {
  const ctx = document.getElementById('pipelineChart');
  if (!ctx) return;
  if (charts.pipeline) charts.pipeline.destroy();

  const stages = ['lead','qualified','proposal','negotiation','won'];
  const values = stages.map(s => DB.deals.filter(d => d.stage === s).reduce((sum,d) => sum + Number(d.value), 0));

  charts.pipeline = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: stages.map(s => STAGE_LABELS[s]),
      datasets: [{
        data: values,
        backgroundColor: ['#4a9eff44','#a78bfa44','#fbbf2444','#fb923c44','#34d39944'],
        borderColor: ['#4a9eff','#a78bfa','#fbbf24','#fb923c','#34d399'],
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, padding: 12 } },
        tooltip: {
          backgroundColor: '#22262f',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          callbacks: { label: ctx => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}` }
        }
      }
    }
  });
}

function initLeadSourceChart() {
  const ctx = document.getElementById('leadSourceChart');
  if (!ctx) return;
  if (charts.leadSource) charts.leadSource.destroy();

  charts.leadSource = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Referidos','Web','LinkedIn','Eventos','Cold Call','Email'],
      datasets: [{
        label: 'Leads',
        data: [14,9,11,7,5,8],
        backgroundColor: ['#4a9eff66','#a78bfa66','#34d39966','#fbbf2466','#fb923c66','#f8717166'],
        borderColor: ['#4a9eff','#a78bfa','#34d399','#fbbf24','#fb923c','#f87171'],
        borderWidth: 1.5,
        borderRadius: 5,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { precision: 0 } },
        x: { grid: { display: false } }
      }
    }
  });
}

function initActivityChart() {
  const ctx = document.getElementById('activityChart');
  if (!ctx) return;
  if (charts.activity) charts.activity.destroy();

  const days = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

  charts.activity = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [
        { label:'Llamadas', data:[8,12,6,14,10,3,1], backgroundColor:'#4a9eff66', borderColor:'#4a9eff', borderWidth:1.5, borderRadius:4 },
        { label:'Emails', data:[15,18,12,20,16,5,2], backgroundColor:'#34d39966', borderColor:'#34d399', borderWidth:1.5, borderRadius:4 },
        { label:'Reuniones', data:[3,5,4,6,4,1,0], backgroundColor:'#a78bfa66', borderColor:'#a78bfa', borderWidth:1.5, borderRadius:4 },
      ]
    },
    options: {
      responsive: true,
      interaction: { mode:'index', intersect: false },
      plugins: { legend: { position:'top', align:'end', labels:{ boxWidth:10, boxHeight:10, usePointStyle:true } } },
      scales: {
        y: { stacked: false, grid:{ color:'rgba(255,255,255,0.04)' } },
        x: { grid:{ display:false } }
      }
    }
  });
}

// ========================================
// CONTACTS
// ========================================
let contactView = 'grid';
let contactFilter = 'all';
let currentContactId = null;

function renderContacts(filter) {
  if (filter !== undefined) contactFilter = filter;
  const grid = document.getElementById('contactsGrid');
  if (!grid) return;

  let list = DB.contacts;
  if (contactFilter !== 'all') list = list.filter(c => c.status === contactFilter);

  const subtitle = document.getElementById('contactsSubtitle');
  if (subtitle) subtitle.textContent = `${list.length} contactos · Total: ${DB.contacts.length}`;

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <i class="fa-solid fa-address-book"></i>
      <p>No se encontraron contactos con ese filtro</p>
      <button class="btn-primary" onclick="openModal('contactModal')"><i class="fa-solid fa-user-plus"></i> Agregar Contacto</button>
    </div>`;
    return;
  }

  grid.innerHTML = list.map(c => renderContactCard(c)).join('');
}

function renderContactCard(c) {
  const deals = getContactDeals(c.id);
  const totalValue = deals.reduce((s,d) => s + Number(d.value), 0);
  const initials = getInitials(c.name);
  const avatarColor = getAvatarColor(c.name);

  return `<div class="contact-card" onclick="openContactDetail('${c.id}')">
    <div class="contact-card-menu">
      <button class="contact-menu-btn" onclick="event.stopPropagation();openEditContact('${c.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button>
      <button class="contact-menu-btn" onclick="event.stopPropagation();quickEmail('${c.id}')" title="Enviar email"><i class="fa-solid fa-envelope"></i></button>
      <button class="contact-menu-btn" onclick="event.stopPropagation();deleteContact('${c.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
    </div>
    <div class="contact-card-top">
      <div class="contact-avatar" style="background:${avatarColor}">${initials}</div>
      <div class="contact-info-main">
        <div class="contact-name">${c.name}</div>
        <div class="contact-company">${c.company||'Sin empresa'}</div>
      </div>
    </div>
    <div class="contact-details">
      <div class="contact-detail-row"><i class="fa-solid fa-envelope"></i><span>${c.email}</span></div>
      ${c.phone ? `<div class="contact-detail-row"><i class="fa-solid fa-phone"></i><span>${c.phone}</span></div>` : ''}
      <div class="contact-detail-row"><i class="fa-solid fa-user-tie"></i><span>${c.assigned}</span></div>
    </div>
    <div class="contact-card-footer">
      <span class="badge badge-${c.status}">${STATUS_LABELS[c.status]}</span>
      <span style="font-size:12px;color:var(--text-muted)">${deals.length} neg · ${formatCurrency(totalValue)}</span>
    </div>
  </div>`;
}

function filterContacts(val) {
  contactFilter = val;
  renderContacts();
}

function setContactView(view, btn) {
  contactView = view;
  document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const grid = document.getElementById('contactsGrid');
  if (grid) {
    grid.className = 'contacts-grid' + (view === 'list' ? ' list-view' : '');
  }
}

function openContactDetail(contactId) {
  const c = getContact(contactId);
  if (!c) return;
  currentContactId = contactId;

  document.getElementById('detailContactName').textContent = c.name;

  const deals = getContactDeals(contactId);
  const tasks = DB.tasks.filter(t => t.contactId === contactId);
  const emails = DB.emails.filter(e => e.to === c.email);
  const totalValue = deals.reduce((s,d) => s + Number(d.value), 0);

  document.getElementById('contactDetailBody').innerHTML = `
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid var(--border)">
      <div class="contact-detail-avatar" style="background:${getAvatarColor(c.name)}">${getInitials(c.name)}</div>
      <div>
        <div style="font-size:20px;font-weight:600">${c.name}</div>
        <div style="font-size:13px;color:var(--text-muted)">${c.company||''} · ${c.email}</div>
        <div style="margin-top:8px"><span class="badge badge-${c.status}">${STATUS_LABELS[c.status]}</span></div>
      </div>
      <div style="margin-left:auto;text-align:right">
        <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Valor total</div>
        <div style="font-size:24px;font-weight:700;font-family:var(--mono);color:var(--blue)">${formatCurrency(totalValue)}</div>
      </div>
    </div>
    <div class="contact-detail-grid">
      <div>
        <div class="detail-section">
          <div class="detail-section-title">Información de contacto</div>
          <div class="detail-field"><span class="detail-field-label">Email</span><span class="detail-field-value">${c.email}</span></div>
          <div class="detail-field"><span class="detail-field-label">Teléfono</span><span class="detail-field-value">${c.phone||'—'}</span></div>
          <div class="detail-field"><span class="detail-field-label">Empresa</span><span class="detail-field-value">${c.company||'—'}</span></div>
          <div class="detail-field"><span class="detail-field-label">Asignado a</span><span class="detail-field-value">${c.assigned}</span></div>
          <div class="detail-field"><span class="detail-field-label">Creado</span><span class="detail-field-value">${formatDate(c.createdAt)}</span></div>
          <div class="detail-field"><span class="detail-field-label">Último contacto</span><span class="detail-field-value">${formatDate(c.lastContact)}</span></div>
        </div>
        ${c.notes ? `<div class="detail-section">
          <div class="detail-section-title">Notas</div>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.6;background:var(--surface);padding:12px;border-radius:8px">${c.notes}</div>
        </div>` : ''}
      </div>
      <div>
        <div class="detail-section">
          <div class="detail-section-title">Negocios (${deals.length})</div>
          ${deals.length ? deals.map(d => `
            <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:8px">
              <div style="font-size:13px;font-weight:500;margin-bottom:4px">${d.name}</div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="badge badge-${d.stage}">${STAGE_LABELS[d.stage]}</span>
                <span style="font-family:var(--mono);font-weight:600;font-size:13px">${formatCurrency(d.value)}</span>
              </div>
            </div>`).join('') : `<p style="color:var(--text-muted);font-size:13px">Sin negocios registrados</p>`}
          <button class="btn-secondary" style="width:100%;margin-top:8px;justify-content:center" onclick="openDealForContact('${contactId}')">
            <i class="fa-solid fa-plus"></i> Agregar negocio
          </button>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Tareas (${tasks.length})</div>
          ${tasks.slice(0,3).map(t => `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
              <i class="fa-solid ${TYPE_ICONS[t.type]||'fa-circle-dot'}" style="color:var(--text-muted);font-size:12px;width:14px"></i>
              <span style="font-size:12.5px;flex:1">${t.title}</span>
              <span class="badge badge-${t.priority}">${PRIORITY_LABELS[t.priority]}</span>
            </div>`).join('') || `<p style="color:var(--text-muted);font-size:13px">Sin tareas</p>`}
        </div>
      </div>
    </div>`;

  openModal('contactDetailModal');
}

function editContact() {
  if (!currentContactId) return;
  closeModal('contactDetailModal');
  openEditContact(currentContactId);
}

function openEditContact(id) {
  const c = getContact(id);
  if (!c) return;
  document.getElementById('contactModalTitle').textContent = 'Editar Contacto';
  document.getElementById('cf-id').value = c.id;
  document.getElementById('cf-name').value = c.name;
  document.getElementById('cf-company').value = c.company||'';
  document.getElementById('cf-email').value = c.email;
  document.getElementById('cf-phone').value = c.phone||'';
  document.getElementById('cf-status').value = c.status;
  document.getElementById('cf-assigned').value = c.assigned;
  document.getElementById('cf-notes').value = c.notes||'';
  openModal('contactModal');
}

function openEmailFromDetail() {
  if (!currentContactId) return;
  const c = getContact(currentContactId);
  closeModal('contactDetailModal');
  setTimeout(() => {
    openModal('emailModal');
    document.getElementById('em-to').value = c.email;
  }, 150);
}

function saveContact(e) {
  e.preventDefault();
  const id = document.getElementById('cf-id').value;
  const oldStatus = id ? getContact(id)?.status : null;

  const contactData = {
    id: id || generateId('c'),
    name: document.getElementById('cf-name').value,
    company: document.getElementById('cf-company').value,
    email: document.getElementById('cf-email').value,
    phone: document.getElementById('cf-phone').value,
    status: document.getElementById('cf-status').value,
    assigned: document.getElementById('cf-assigned').value,
    notes: document.getElementById('cf-notes').value,
    createdAt: id ? getContact(id)?.createdAt : new Date().toISOString().split('T')[0],
    lastContact: new Date().toISOString().split('T')[0],
  };

  if (id) {
    const idx = DB.contacts.findIndex(c => c.id === id);
    if (idx > -1) {
      // Check status change for email notification
      if (oldStatus && oldStatus !== contactData.status) {
        triggerStatusChangeEmail(contactData, oldStatus, contactData.status);
      }
      DB.contacts[idx] = contactData;
      addActivity('contact_updated', `Contacto actualizado: <strong>${contactData.name}</strong>`, 'violet');
    }
  } else {
    DB.contacts.unshift(contactData);
    addActivity('contact_created', `Nuevo contacto: <strong>${contactData.name}</strong>`, 'blue');
    writeToSheets('Contactos', contactData);
  }

  saveDB();
  closeModal('contactModal');
  document.getElementById('contactModalTitle').textContent = 'Nuevo Contacto';
  document.getElementById('cf-id').value = '';
  document.getElementById('contactForm').reset();
  renderContacts();
  renderKPIs();
  showToast('Contacto guardado exitosamente', 'success');
  populateContactSelects();
}

function deleteContact(id) {
  if (!confirm('¿Está seguro de eliminar este contacto?')) return;
  DB.contacts = DB.contacts.filter(c => c.id !== id);
  saveDB();
  renderContacts();
  renderKPIs();
  showToast('Contacto eliminado', 'info');
}

function quickEmail(contactId) {
  const c = getContact(contactId);
  if (!c) return;
  openModal('emailModal');
  populateEmailSelects();
  setTimeout(() => {
    document.getElementById('em-to').value = c.email;
  }, 100);
}

// ========================================
// PIPELINE / DEALS
// ========================================
function renderPipeline() {
  const stages = ['lead','qualified','proposal','negotiation','won','lost'];
  const colors = {
    lead:'#4a9eff', qualified:'#a78bfa', proposal:'#fbbf24',
    negotiation:'#fb923c', won:'#34d399', lost:'#f87171'
  };

  // Stats
  const statsEl = document.getElementById('pipelineStats');
  if (statsEl) {
    const totalPipeline = DB.deals.filter(d => !['won','lost'].includes(d.stage))
      .reduce((s,d) => s + Number(d.value), 0);
    const wonTotal = DB.deals.filter(d => d.stage === 'won').reduce((s,d) => s + Number(d.value), 0);
    const avgDeal = DB.deals.length ? Math.round(DB.deals.reduce((s,d) => s+Number(d.value),0)/DB.deals.length) : 0;
    const activeDeals = DB.deals.filter(d => !['won','lost'].includes(d.stage)).length;

    statsEl.innerHTML = `
      <div class="pipeline-stat"><div class="pipeline-stat-label">Pipeline Total</div><div class="pipeline-stat-value">${formatCurrency(totalPipeline)}</div><div class="pipeline-stat-count">${activeDeals} activos</div></div>
      <div class="pipeline-stat"><div class="pipeline-stat-label">Ganados</div><div class="pipeline-stat-value" style="color:var(--emerald)">${formatCurrency(wonTotal)}</div><div class="pipeline-stat-count">${DB.deals.filter(d=>d.stage==='won').length} negocios</div></div>
      <div class="pipeline-stat"><div class="pipeline-stat-label">Ticket Promedio</div><div class="pipeline-stat-value">${formatCurrency(avgDeal)}</div><div class="pipeline-stat-count">por negocio</div></div>
      <div class="pipeline-stat"><div class="pipeline-stat-label">Perdidos</div><div class="pipeline-stat-value" style="color:var(--red)">${formatCurrency(DB.deals.filter(d=>d.stage==='lost').reduce((s,d)=>s+Number(d.value),0))}</div><div class="pipeline-stat-count">${DB.deals.filter(d=>d.stage==='lost').length} negocios</div></div>
      <div class="pipeline-stat"><div class="pipeline-stat-label">Tasa de Cierre</div><div class="pipeline-stat-value">${DB.deals.length ? Math.round(DB.deals.filter(d=>d.stage==='won').length/DB.deals.length*100) : 0}%</div><div class="pipeline-stat-count">win rate</div></div>
      <div class="pipeline-stat"><div class="pipeline-stat-label">Valor Ponderado</div><div class="pipeline-stat-value">${formatCurrency(DB.deals.reduce((s,d)=>s+Number(d.value)*(Number(d.probability)/100),0))}</div><div class="pipeline-stat-count">esperado</div></div>
    `;
  }

  // Kanban
  const board = document.getElementById('kanbanBoard');
  if (!board) return;

  board.innerHTML = stages.map(stage => {
    const stageDeals = DB.deals.filter(d => d.stage === stage);
    const stageTotal = stageDeals.reduce((s,d) => s + Number(d.value), 0);

    return `<div class="kanban-col">
      <div class="kanban-col-header">
        <div>
          <div class="kanban-col-title" style="color:${colors[stage]}">${STAGE_LABELS[stage]}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${formatCurrency(stageTotal)}</div>
        </div>
        <span class="kanban-col-count">${stageDeals.length}</span>
      </div>
      <div class="kanban-cards" id="kanban-${stage}">
        ${stageDeals.map(d => renderKanbanCard(d, colors[stage])).join('')}
        ${!stageDeals.length ? `<div style="text-align:center;padding:20px;color:var(--text-muted);font-size:12px">Sin negocios</div>` : ''}
        <button onclick="openDealInStage('${stage}')" style="width:100%;background:none;border:1px dashed var(--border);border-radius:7px;padding:8px;color:var(--text-muted);font-size:12px;cursor:pointer;margin-top:4px;transition:all 0.18s" onmouseover="this.style.borderColor=colors?'':'var(--border-2)'" >+ Agregar</button>
      </div>
    </div>`;
  }).join('');
}

function renderKanbanCard(d, color) {
  const contact = getContact(d.contactId);
  const prob = Number(d.probability) || 0;
  const circumference = 2 * Math.PI * 15;
  const strokeDash = (prob / 100) * circumference;

  return `<div class="kanban-card" onclick="openEditDeal('${d.id}')">
    <div class="kanban-card-title">${d.name}</div>
    <div class="kanban-card-contact"><i class="fa-solid fa-user" style="margin-right:4px;font-size:10px"></i>${contact ? contact.name : '—'}</div>
    ${d.closeDate ? `<div style="font-size:11px;color:${isOverdue(d.closeDate)?'var(--red)':'var(--text-muted)'};margin-bottom:8px"><i class="fa-regular fa-calendar"></i> ${formatDate(d.closeDate)}</div>` : ''}
    <div class="kanban-card-footer">
      <div>
        <div class="kanban-value">${formatCurrency(d.value)}</div>
        <div style="font-size:10px;color:var(--text-muted)">${d.assigned}</div>
      </div>
      <div style="position:relative;width:36px;height:36px">
        <svg width="36" height="36" style="transform:rotate(-90deg)">
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--surface-2)" stroke-width="3"/>
          <circle cx="18" cy="18" r="15" fill="none" stroke="${color}" stroke-width="3"
            stroke-dasharray="${strokeDash} ${circumference}" stroke-linecap="round"/>
        </svg>
        <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:600;color:${color}">${prob}%</span>
      </div>
    </div>
  </div>`;
}

function openDealInStage(stage) {
  document.getElementById('df-stage').value = stage;
  openModal('dealModal');
  populateDealContactSelect();
}

function openEditDeal(id) {
  const d = getDeal(id);
  if (!d) return;
  document.getElementById('dealModalTitle').textContent = 'Editar Negocio';
  document.getElementById('df-id').value = d.id;
  document.getElementById('df-name').value = d.name;
  document.getElementById('df-value').value = d.value;
  document.getElementById('df-stage').value = d.stage;
  document.getElementById('df-closedate').value = d.closeDate||'';
  document.getElementById('df-probability').value = d.probability||'';
  document.getElementById('df-assigned').value = d.assigned;
  populateDealContactSelect();
  setTimeout(() => { document.getElementById('df-contact').value = d.contactId; }, 50);
  openModal('dealModal');
}

function openDealForContact(contactId) {
  closeModal('contactDetailModal');
  setTimeout(() => {
    openModal('dealModal');
    populateDealContactSelect();
    setTimeout(() => { document.getElementById('df-contact').value = contactId; }, 50);
  }, 150);
}

function saveDeal(e) {
  e.preventDefault();
  const id = document.getElementById('df-id').value;
  const oldStage = id ? getDeal(id)?.stage : null;

  const dealData = {
    id: id || generateId('d'),
    name: document.getElementById('df-name').value,
    value: Number(document.getElementById('df-value').value),
    contactId: document.getElementById('df-contact').value,
    stage: document.getElementById('df-stage').value,
    closeDate: document.getElementById('df-closedate').value,
    probability: Number(document.getElementById('df-probability').value) || 0,
    assigned: document.getElementById('df-assigned').value,
    createdAt: id ? getDeal(id)?.createdAt : new Date().toISOString().split('T')[0],
  };

  if (id) {
    const idx = DB.deals.findIndex(d => d.id === id);
    if (idx > -1) {
      if (oldStage && oldStage !== dealData.stage) {
        triggerDealStageEmail(dealData, oldStage, dealData.stage);
      }
      DB.deals[idx] = dealData;
    }
  } else {
    DB.deals.unshift(dealData);
    addActivity('deal_created', `Nuevo negocio: <strong>${dealData.name}</strong>`, 'blue');
    writeToSheets('Negocios', dealData);
  }

  if (dealData.stage === 'won') {
    addActivity('deal_won', `¡Negocio ganado! <strong>${dealData.name}</strong> — ${formatCurrency(dealData.value)}`, 'amber');
  }

  saveDB();
  closeModal('dealModal');
  document.getElementById('dealModalTitle').textContent = 'Nuevo Negocio';
  document.getElementById('df-id').value = '';
  document.getElementById('dealForm').reset();
  renderPipeline();
  renderKPIs();
  renderDashboard();
  initPipelineChart();
  showToast('Negocio guardado exitosamente', 'success');
}

// ========================================
// TASKS
// ========================================
let taskFilter = 'all';

function renderTasks(filter) {
  if (filter !== undefined) taskFilter = filter;
  const container = document.getElementById('tasksList');
  if (!container) return;

  let list = DB.tasks;
  const today = new Date().toISOString().split('T')[0];

  if (taskFilter === 'pending') list = list.filter(t => t.status === 'pending');
  else if (taskFilter === 'in_progress') list = list.filter(t => t.status === 'in_progress');
  else if (taskFilter === 'done') list = list.filter(t => t.status === 'done');
  else if (taskFilter === 'overdue') list = list.filter(t => t.dueDate < today && t.status !== 'done');

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-list-check"></i><p>No hay tareas en esta categoría</p><button class="btn-primary" onclick="openModal('taskModal')"><i class="fa-solid fa-plus"></i> Nueva Tarea</button></div>`;
    return;
  }

  container.innerHTML = list.map(t => {
    const contact = t.contactId ? getContact(t.contactId) : null;
    const overdue = t.dueDate < today && t.status !== 'done';
    const isDone = t.status === 'done';

    return `<div class="task-item${isDone?' done':''}">
      <div class="task-check${isDone?' checked':''}" onclick="toggleTask('${t.id}')"></div>
      <div class="task-content">
        <div class="task-title">${t.title}</div>
        <div class="task-meta">
          <span><i class="fa-solid ${TYPE_ICONS[t.type]||'fa-circle-dot'}" style="font-size:11px"></i> ${t.type}</span>
          <span class="badge badge-${t.priority}" style="padding:2px 6px;font-size:10px">${PRIORITY_LABELS[t.priority]}</span>
          ${t.dueDate ? `<span class="task-due${overdue?' overdue':''}"><i class="fa-regular fa-calendar"></i> ${formatDate(t.dueDate)}</span>` : ''}
          ${contact ? `<span><i class="fa-solid fa-user" style="font-size:10px"></i> ${contact.name}</span>` : ''}
          <span style="margin-left:auto">${t.assigned}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="task-action-btn" onclick="openEditTask('${t.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button>
        <button class="task-action-btn" onclick="sendTaskDelegationEmail('${t.id}')" title="Delegar por email"><i class="fa-solid fa-envelope"></i></button>
        <button class="task-action-btn" onclick="deleteTask('${t.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}

function filterTasks(filter, btn) {
  taskFilter = filter;
  document.querySelectorAll('.task-filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}

function toggleTask(id) {
  const t = DB.tasks.find(t => t.id === id);
  if (!t) return;
  t.status = t.status === 'done' ? 'pending' : 'done';
  if (t.status === 'done') addActivity('task_done', `Tarea completada: <strong>${t.title}</strong>`, 'green');
  saveDB();
  renderTasks();
}

function saveTask(e) {
  e.preventDefault();
  const id = document.getElementById('tf-id').value;
  const taskData = {
    id: id || generateId('t'),
    title: document.getElementById('tf-title').value,
    type: document.getElementById('tf-type').value,
    priority: document.getElementById('tf-priority').value,
    status: id ? (DB.tasks.find(t=>t.id===id)?.status || 'pending') : 'pending',
    dueDate: document.getElementById('tf-due').value,
    assigned: document.getElementById('tf-assigned').value,
    description: document.getElementById('tf-desc').value,
    contactId: document.getElementById('tf-contact').value || null,
  };

  if (id) {
    const idx = DB.tasks.findIndex(t => t.id === id);
    if (idx > -1) DB.tasks[idx] = taskData;
  } else {
    DB.tasks.unshift(taskData);
    addActivity('task_created', `Nueva tarea: <strong>${taskData.title}</strong>`, 'violet');
    writeToSheets('Tareas', taskData);
  }

  saveDB();
  closeModal('taskModal');
  document.getElementById('tf-id').value = '';
  document.getElementById('taskForm').reset();
  renderTasks();
  showToast('Tarea guardada', 'success');
}

function openEditTask(id) {
  const t = DB.tasks.find(t => t.id === id);
  if (!t) return;
  document.getElementById('tf-id').value = t.id;
  document.getElementById('tf-title').value = t.title;
  document.getElementById('tf-type').value = t.type;
  document.getElementById('tf-priority').value = t.priority;
  document.getElementById('tf-due').value = t.dueDate||'';
  document.getElementById('tf-assigned').value = t.assigned;
  document.getElementById('tf-desc').value = t.description||'';
  populateTaskContactSelect();
  setTimeout(() => { document.getElementById('tf-contact').value = t.contactId||''; }, 50);
  openModal('taskModal');
}

function deleteTask(id) {
  if (!confirm('¿Eliminar esta tarea?')) return;
  DB.tasks = DB.tasks.filter(t => t.id !== id);
  saveDB();
  renderTasks();
  showToast('Tarea eliminada', 'info');
}

function sendTaskDelegationEmail(taskId) {
  const t = DB.tasks.find(t => t.id === taskId);
  if (!t) return;
  const contact = t.contactId ? getContact(t.contactId) : null;

  const subject = `[Delegación de Tarea] ${t.title}`;
  const body = `Estimado/a ${t.assigned},

Se le ha delegado la siguiente tarea:

📋 Tarea: ${t.title}
🏷️ Tipo: ${t.type}
⚡ Prioridad: ${PRIORITY_LABELS[t.priority]}
📅 Fecha límite: ${formatDate(t.dueDate)}
${contact ? `👤 Contacto: ${contact.name} — ${contact.email}` : ''}
${t.description ? `\n📝 Descripción:\n${t.description}` : ''}

Por favor confirme recepción y avance a la brevedad.

Sistema NexusCRM`;

  sendEmailNotification(t.assigned.toLowerCase().replace(' ','.')+'@empresa.com', subject, body, t.assigned).then(result => {
    if (result.success) showToast(`Delegación enviada a ${t.assigned}`, 'success');
    else showToast('Error al enviar delegación', 'error');
  });
}

// ========================================
// REPORTS
// ========================================
function renderReports() {
  const grid = document.getElementById('reportGrid');
  if (!grid) return;

  const wonDeals = DB.deals.filter(d => d.stage === 'won');
  const totalRevenue = wonDeals.reduce((s,d) => s + Number(d.value), 0);
  const byStage = ['lead','qualified','proposal','negotiation','won','lost'].map(s => ({
    stage: STAGE_LABELS[s],
    count: DB.deals.filter(d => d.stage === s).length,
    value: DB.deals.filter(d => d.stage === s).reduce((sum,d) => sum+Number(d.value),0)
  }));
  const byAssigned = {};
  DB.deals.forEach(d => {
    if (!byAssigned[d.assigned]) byAssigned[d.assigned] = { count:0, value:0 };
    byAssigned[d.assigned].count++;
    byAssigned[d.assigned].value += Number(d.value);
  });
  const byStatus = ['lead','prospect','client','inactive'].map(s => ({
    status: STATUS_LABELS[s],
    count: DB.contacts.filter(c => c.status === s).length,
    pct: Math.round(DB.contacts.filter(c => c.status === s).length / DB.contacts.length * 100) || 0
  }));
  const maxCount = Math.max(...byStage.map(r => r.count), 1);
  const maxValue = Math.max(...Object.values(byAssigned).map(v => v.value), 1);

  grid.innerHTML = `
    <!-- Revenue Summary -->
    <div class="report-card">
      <h3>Resumen Financiero</h3>
      <p class="report-subtitle">Período seleccionado</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div style="background:var(--surface);border-radius:8px;padding:14px;text-align:center">
          <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px">Ingresos Totales</div>
          <div style="font-size:22px;font-weight:700;font-family:var(--mono);color:var(--emerald)">${formatCurrency(totalRevenue)}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:14px;text-align:center">
          <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px">Pipeline Activo</div>
          <div style="font-size:22px;font-weight:700;font-family:var(--mono);color:var(--blue)">${formatCurrency(DB.deals.filter(d=>!['won','lost'].includes(d.stage)).reduce((s,d)=>s+Number(d.value),0))}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:14px;text-align:center">
          <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px">Ticket Promedio</div>
          <div style="font-size:22px;font-weight:700;font-family:var(--mono)">${DB.deals.length ? formatCurrency(Math.round(DB.deals.reduce((s,d)=>s+Number(d.value),0)/DB.deals.length)) : '$0'}</div>
        </div>
        <div style="background:var(--surface);border-radius:8px;padding:14px;text-align:center">
          <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:6px">Win Rate</div>
          <div style="font-size:22px;font-weight:700;font-family:var(--mono);color:var(--amber)">${DB.deals.length ? Math.round(wonDeals.length/DB.deals.length*100) : 0}%</div>
        </div>
      </div>
    </div>

    <!-- Contacts Summary -->
    <div class="report-card">
      <h3>Análisis de Contactos</h3>
      <p class="report-subtitle">Distribución por estado</p>
      <table class="report-table">
        <thead><tr><th>Estado</th><th>Contactos</th><th>% Total</th><th>Distribución</th></tr></thead>
        <tbody>${byStatus.map(r => `<tr>
          <td>${r.status}</td>
          <td style="font-family:var(--mono)">${r.count}</td>
          <td style="font-family:var(--mono)">${r.pct}%</td>
          <td><div class="progress-bar-wrap"><div class="progress-bar"><div class="progress-bar-fill" style="width:${r.pct}%"></div></div><span style="font-size:11px;color:var(--text-muted);min-width:28px">${r.pct}%</span></div></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>

    <!-- Pipeline by Stage -->
    <div class="report-card">
      <h3>Pipeline por Etapa</h3>
      <p class="report-subtitle">Cantidad y valor de negocios</p>
      <table class="report-table">
        <thead><tr><th>Etapa</th><th>Negocios</th><th>Valor Total</th><th>Distribución</th></tr></thead>
        <tbody>${byStage.map(r => `<tr>
          <td>${r.stage}</td>
          <td style="font-family:var(--mono)">${r.count}</td>
          <td style="font-family:var(--mono)">${formatCurrency(r.value)}</td>
          <td><div class="progress-bar-wrap"><div class="progress-bar"><div class="progress-bar-fill" style="width:${Math.round(r.count/maxCount*100)}%"></div></div></div></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>

    <!-- By Team Member -->
    <div class="report-card">
      <h3>Rendimiento por Asesor</h3>
      <p class="report-subtitle">Negocios y valor asignado</p>
      <table class="report-table">
        <thead><tr><th>Asesor</th><th>Negocios</th><th>Valor Total</th><th>%</th></tr></thead>
        <tbody>${Object.entries(byAssigned).map(([a,v]) => `<tr>
          <td><div style="display:flex;align-items:center;gap:8px"><div style="width:28px;height:28px;border-radius:6px;background:var(--blue-dim);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:var(--blue)">${getInitials(a)}</div>${a}</div></td>
          <td style="font-family:var(--mono)">${v.count}</td>
          <td style="font-family:var(--mono)">${formatCurrency(v.value)}</td>
          <td><div class="progress-bar-wrap"><div class="progress-bar"><div class="progress-bar-fill" style="width:${Math.round(v.value/maxValue*100)}%"></div></div><span style="font-size:11px;min-width:32px">${Math.round(v.value/maxValue*100)}%</span></div></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>

    <!-- Top Deals Full Width -->
    <div class="report-card full-width">
      <h3>Top Negocios por Valor</h3>
      <p class="report-subtitle">Mayores oportunidades ordenadas por valor</p>
      <table class="report-table">
        <thead><tr><th>Negocio</th><th>Contacto</th><th>Valor</th><th>Etapa</th><th>Probabilidad</th><th>Cierre Esperado</th><th>Asesor</th></tr></thead>
        <tbody>${[...DB.deals].sort((a,b)=>Number(b.value)-Number(a.value)).slice(0,10).map(d => {
          const c = getContact(d.contactId);
          return `<tr>
            <td style="font-weight:500;color:var(--text-primary)">${d.name}</td>
            <td>${c?c.name:'—'}</td>
            <td style="font-family:var(--mono);font-weight:600;color:var(--text-primary)">${formatCurrency(d.value)}</td>
            <td><span class="badge badge-${d.stage}">${STAGE_LABELS[d.stage]}</span></td>
            <td><div class="progress-bar-wrap"><div class="progress-bar"><div class="progress-bar-fill" style="width:${d.probability}%;background:var(--emerald)"></div></div><span style="font-size:11px;min-width:32px">${d.probability}%</span></div></td>
            <td style="color:${isOverdue(d.closeDate)?'var(--red)':'var(--text-secondary)'}">${formatDate(d.closeDate)}</td>
            <td style="color:var(--text-muted)">${d.assigned}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>
  `;
}

function generateReport() { renderReports(); }

function exportReport(type) {
  showToast('Generando reporte... (Integre con jsPDF para exportación real)', 'info');
}

// ========================================
// EMAILS
// ========================================
function renderEmailPage() {
  // Templates list
  const templateList = document.getElementById('templateList');
  if (templateList) {
    templateList.innerHTML = Object.entries(EMAIL_TEMPLATES).map(([key, t]) => `
      <div class="template-item" onclick="openEmailWithTemplate('${key}')">
        <div class="template-name">${t.name}</div>
        <div class="template-desc">${t.desc}</div>
      </div>`).join('');
  }

  // Email history
  const history = document.getElementById('emailHistory');
  if (history) {
    if (!DB.emails.length) {
      history.innerHTML = `<div class="empty-state"><i class="fa-solid fa-envelope-open"></i><p>No hay correos enviados</p></div>`;
      return;
    }
    history.innerHTML = DB.emails.slice(0,10).map(em => `
      <div class="email-history-item">
        <div class="email-history-header">
          <span class="email-history-to"><i class="fa-solid fa-paper-plane" style="font-size:11px;margin-right:5px;color:var(--blue)"></i>${em.toName} &lt;${em.to}&gt;</span>
          <span class="email-history-date">${em.sentAt}</span>
        </div>
        <div class="email-history-subject">${em.subject}</div>
        <div class="email-history-preview">${em.body.slice(0,120)}...</div>
      </div>`).join('');
  }

  populateEmailSelects();
}

function openEmailWithTemplate(templateKey) {
  const t = EMAIL_TEMPLATES[templateKey];
  if (!t) return;
  openModal('emailModal');
  document.getElementById('em-subject').value = t.subject.replace('{{company}}', CRM_CONFIG.companyName);
  document.getElementById('em-body').value = fillTemplate(t.body, {
    company: CRM_CONFIG.companyName,
    sender_name: CRM_CONFIG.senderName,
    date: new Date().toLocaleDateString('es-ES'),
  });
}

function loadEmailTemplate(key) {
  if (!key) return;
  openEmailWithTemplate(key);
}

async function sendEmail(e) {
  e.preventDefault();
  const toEmail = document.getElementById('em-to').value;
  const subject = document.getElementById('em-subject').value;
  const body = document.getElementById('em-body').value;

  if (!toEmail || !subject || !body) return;

  const contact = DB.contacts.find(c => c.email === toEmail);

  const result = await sendEmailNotification(toEmail, subject, body, contact?.name || toEmail);

  const emailRecord = {
    id: generateId('em'),
    to: toEmail,
    toName: contact?.name || toEmail,
    subject,
    body,
    sentAt: new Date().toLocaleString('es-ES'),
    status: 'sent',
  };

  DB.emails.unshift(emailRecord);
  addActivity('email_sent', `Email enviado a <strong>${contact?.name || toEmail}</strong> — ${subject}`, 'green');
  saveDB();
  writeToSheets('Correos', emailRecord);

  closeModal('emailModal');
  document.getElementById('emailForm').reset();
  renderEmailPage();

  if (result.success) showToast(`Correo enviado a ${toEmail}`, 'success');
  else showToast('Error al enviar correo: ' + (result.error || ''), 'error');
}

// Auto email triggers
async function triggerStatusChangeEmail(contact, oldStatus, newStatus) {
  const t = EMAIL_TEMPLATES.status_change;
  const subject = fillTemplate(t.subject, { contact_name: contact.name, new_status: STATUS_LABELS[newStatus] });
  const body = fillTemplate(t.body, {
    assigned_to: contact.assigned,
    contact_name: contact.name,
    old_status: STATUS_LABELS[oldStatus],
    new_status: STATUS_LABELS[newStatus],
    date: new Date().toLocaleDateString('es-ES'),
  });
  await sendEmailNotification(contact.email, subject, body, contact.name);
  showToast(`Notificación de cambio enviada a ${contact.email}`, 'info');
}

async function triggerDealStageEmail(deal, oldStage, newStage) {
  const contact = getContact(deal.contactId);
  const t = EMAIL_TEMPLATES.deal_update;
  const subject = fillTemplate(t.subject, { deal_name: deal.name, new_stage: STAGE_LABELS[newStage] });
  const body = fillTemplate(t.body, {
    assigned_to: deal.assigned,
    deal_name: deal.name,
    old_stage: STAGE_LABELS[oldStage],
    new_stage: STAGE_LABELS[newStage],
    value: deal.value.toLocaleString(),
    probability: deal.probability,
  });
  await sendEmailNotification(deal.assigned.toLowerCase().replace(' ','.')+'@empresa.com', subject, body, deal.assigned);
}

// ========================================
// SETTINGS
// ========================================
function renderSettings() {
  const grid = document.getElementById('settingsGrid');
  if (!grid) return;

  grid.innerHTML = `
    <!-- Google Sheets Config -->
    <div class="settings-card">
      <h3><i class="fa-brands fa-google-drive"></i> Google Sheets</h3>
      <p>Configure la URL de su Google Apps Script para sincronización bidireccional.</p>
      <div class="settings-field">
        <label>URL de Google Apps Script (Web App)</label>
        <input class="settings-input" id="set-sheets-url" type="url" placeholder="https://script.google.com/macros/s/..." value="${CRM_CONFIG.sheetsWebAppUrl}">
      </div>
      <div class="settings-field">
        <label>ID de Google Sheets</label>
        <input class="settings-input" id="set-sheets-id" type="text" placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms" value="${CRM_CONFIG.sheetsId}">
      </div>
      <div class="settings-actions">
        <button class="btn-primary" onclick="saveSheetSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
        <button class="btn-secondary" onclick="syncGoogleSheets()"><i class="fa-solid fa-rotate"></i> Sincronizar ahora</button>
      </div>
      <div style="margin-top:16px;padding:12px;background:var(--blue-dim);border-radius:8px;font-size:12px;color:var(--blue)">
        <i class="fa-solid fa-circle-info"></i> Para obtener la URL, vea el código de Google Apps Script incluido en js/data.js y despliéguelo como Web App.
      </div>
    </div>

    <!-- Email Config -->
    <div class="settings-card">
      <h3><i class="fa-solid fa-envelope"></i> Configuración de Correos</h3>
      <p>Integración con EmailJS para envío de correos desde el navegador sin servidor.</p>
      <div class="settings-field">
        <label>EmailJS Service ID</label>
        <input class="settings-input" id="set-ejs-service" type="text" placeholder="service_xxxxxxx" value="${CRM_CONFIG.emailjsServiceId}">
      </div>
      <div class="settings-field">
        <label>EmailJS Template ID</label>
        <input class="settings-input" id="set-ejs-template" type="text" placeholder="template_xxxxxxx" value="${CRM_CONFIG.emailjsTemplateId}">
      </div>
      <div class="settings-field">
        <label>EmailJS Public Key</label>
        <input class="settings-input" id="set-ejs-key" type="text" placeholder="xxxxxxxxxxxxxxxxx" value="${CRM_CONFIG.emailjsPublicKey}">
      </div>
      <div class="settings-actions">
        <button class="btn-primary" onclick="saveEmailSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
        <button class="btn-secondary" onclick="window.open('https://emailjs.com','_blank')"><i class="fa-solid fa-external-link"></i> EmailJS.com</button>
      </div>
    </div>

    <!-- Company Info -->
    <div class="settings-card">
      <h3><i class="fa-solid fa-building"></i> Información de la Empresa</h3>
      <p>Datos que aparecen en plantillas de correo y reportes.</p>
      <div class="settings-field">
        <label>Nombre de la empresa</label>
        <input class="settings-input" id="set-company" type="text" value="${CRM_CONFIG.companyName}">
      </div>
      <div class="settings-field">
        <label>Nombre del remitente de correos</label>
        <input class="settings-input" id="set-sender" type="text" value="${CRM_CONFIG.senderName}">
      </div>
      <div class="settings-actions">
        <button class="btn-primary" onclick="saveCompanySettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
      </div>
    </div>

    <!-- Data Management -->
    <div class="settings-card">
      <h3><i class="fa-solid fa-database"></i> Gestión de Datos</h3>
      <p>Exportar, importar y administrar los datos del CRM.</p>
      <div class="settings-actions" style="flex-direction:column;align-items:flex-start;gap:10px">
        <button class="btn-secondary" onclick="exportAllData()"><i class="fa-solid fa-file-export"></i> Exportar todo (JSON)</button>
        <button class="btn-secondary" onclick="importData()"><i class="fa-solid fa-file-import"></i> Importar datos (JSON)</button>
        <button class="btn-secondary" onclick="resetToSampleData()"><i class="fa-solid fa-rotate-left"></i> Restaurar datos de ejemplo</button>
        <button class="btn-danger" onclick="clearAllData()"><i class="fa-solid fa-trash"></i> Borrar todos los datos</button>
      </div>
    </div>

    <!-- Deploy Info Full Width -->
    <div class="settings-card" style="grid-column:1/-1">
      <h3><i class="fa-brands fa-github"></i> Despliegue en GitHub Pages</h3>
      <p>Pasos para publicar NexusCRM en GitHub Pages (gratis, sin servidor).</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:8px">
        ${[
          ['1. Crear repositorio','github.com → New repository → Nombrar "nexus-crm" → Public'],
          ['2. Subir archivos','Subir toda la carpeta crm-pro al repositorio (drag & drop)'],
          ['3. Activar Pages','Settings → Pages → Source: Deploy from branch → main → / (root) → Save'],
          ['4. ¡Listo!','Su URL será: username.github.io/nexus-crm — Comparta con su equipo']
        ].map(([title, desc]) => `<div style="background:var(--surface);border-radius:8px;padding:14px">
          <div style="font-size:12px;font-weight:600;color:var(--blue);margin-bottom:6px">${title}</div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.5">${desc}</div>
        </div>`).join('')}
      </div>
    </div>
  `;
}

function saveSheetSettings() {
  CRM_CONFIG.sheetsWebAppUrl = document.getElementById('set-sheets-url').value;
  CRM_CONFIG.sheetsId = document.getElementById('set-sheets-id').value;
  localStorage.setItem('crm_sheets_url', CRM_CONFIG.sheetsWebAppUrl);
  localStorage.setItem('crm_sheets_id', CRM_CONFIG.sheetsId);
  showToast('Configuración de Google Sheets guardada', 'success');
}

function saveEmailSettings() {
  CRM_CONFIG.emailjsServiceId = document.getElementById('set-ejs-service').value;
  CRM_CONFIG.emailjsTemplateId = document.getElementById('set-ejs-template').value;
  CRM_CONFIG.emailjsPublicKey = document.getElementById('set-ejs-key').value;
  localStorage.setItem('crm_emailjs_service', CRM_CONFIG.emailjsServiceId);
  localStorage.setItem('crm_emailjs_template', CRM_CONFIG.emailjsTemplateId);
  localStorage.setItem('crm_emailjs_key', CRM_CONFIG.emailjsPublicKey);
  showToast('Configuración de correo guardada', 'success');
}

function saveCompanySettings() {
  CRM_CONFIG.companyName = document.getElementById('set-company').value;
  CRM_CONFIG.senderName = document.getElementById('set-sender').value;
  localStorage.setItem('crm_company', CRM_CONFIG.companyName);
  localStorage.setItem('crm_sender_name', CRM_CONFIG.senderName);
  showToast('Información de empresa guardada', 'success');
}

function exportAllData() {
  const json = JSON.stringify(DB, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nexuscrm_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Datos exportados', 'success');
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        DB = { ...DB, ...data };
        saveDB();
        showToast('Datos importados exitosamente', 'success');
        renderContacts();
        renderPipeline();
        renderTasks();
        renderDashboard();
        renderKPIs();
      } catch(e) {
        showToast('Error al leer el archivo JSON', 'error');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function resetToSampleData() {
  if (!confirm('¿Restaurar datos de ejemplo? Esto reemplazará los datos actuales.')) return;
  DB.contacts = [...SAMPLE_CONTACTS];
  DB.deals = [...SAMPLE_DEALS];
  DB.tasks = [...SAMPLE_TASKS];
  DB.emails = [...SAMPLE_EMAILS];
  DB.activities = [...SAMPLE_ACTIVITIES];
  saveDB();
  renderDashboard();
  renderKPIs();
  showToast('Datos restaurados', 'success');
}

function clearAllData() {
  if (!confirm('⚠️ ¿Borrar TODOS los datos? Esta acción no se puede deshacer.')) return;
  DB = { contacts:[], deals:[], tasks:[], emails:[], activities:[] };
  saveDB();
  showToast('Todos los datos han sido borrados', 'warning');
}

// ========================================
// GOOGLE SHEETS SYNC
// ========================================
async function syncGoogleSheets() {
  const btn = document.getElementById('syncBtn');
  const status = document.getElementById('syncStatus');
  if (btn) btn.innerHTML = '<i class="fa-solid fa-rotate fa-spin"></i>';

  if (!CRM_CONFIG.sheetsWebAppUrl) {
    showToast('Configure la URL de Google Sheets en Configuración', 'warning');
    if (btn) btn.innerHTML = '<i class="fa-brands fa-google-drive"></i>';
    return;
  }

  try {
    const [contacts, deals, tasks] = await Promise.all([
      fetchFromSheets('Contactos'),
      fetchFromSheets('Negocios'),
      fetchFromSheets('Tareas'),
    ]);

    if (contacts && contacts.length) {
      DB.contacts = contacts.map(r => ({ ...r, id: r.id || generateId('c') }));
    }
    if (deals && deals.length) {
      DB.deals = deals.map(r => ({ ...r, id: r.id || generateId('d'), value: Number(r.value) }));
    }
    if (tasks && tasks.length) {
      DB.tasks = tasks.map(r => ({ ...r, id: r.id || generateId('t') }));
    }

    saveDB();
    renderDashboard();
    renderKPIs();
    if (currentPage === 'contacts') renderContacts();
    if (currentPage === 'pipeline') renderPipeline();
    if (currentPage === 'tasks') renderTasks();

    const now = new Date().toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' });
    if (status) status.textContent = `Sincronizado ${now}`;
    showToast('Sincronización exitosa con Google Sheets', 'success');
  } catch(e) {
    showToast('Error al sincronizar con Google Sheets', 'error');
  }

  if (btn) btn.innerHTML = '<i class="fa-brands fa-google-drive"></i>';
}

// Auto-sync every 5 minutes if configured
setInterval(() => {
  if (CRM_CONFIG.sheetsWebAppUrl) syncGoogleSheets();
}, 5 * 60 * 1000);

// ========================================
// SEARCH
// ========================================
function handleSearch(query) {
  const results = document.getElementById('searchResults');
  if (!query || query.length < 2) {
    results.classList.remove('visible');
    return;
  }

  const q = query.toLowerCase();
  const matchedContacts = DB.contacts.filter(c =>
    c.name.toLowerCase().includes(q) ||
    (c.company||'').toLowerCase().includes(q) ||
    c.email.toLowerCase().includes(q)
  ).slice(0,3);

  const matchedDeals = DB.deals.filter(d =>
    d.name.toLowerCase().includes(q)
  ).slice(0,2);

  if (!matchedContacts.length && !matchedDeals.length) {
    results.classList.remove('visible');
    return;
  }

  results.innerHTML = [
    ...matchedContacts.map(c => `
      <div class="search-result-item" onclick="openContactDetail('${c.id}')">
        <div style="width:28px;height:28px;border-radius:6px;background:${getAvatarColor(c.name)};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;color:white">${getInitials(c.name)}</div>
        <div><div style="font-weight:500">${c.name}</div><div style="font-size:11px;color:var(--text-muted)">${c.company||c.email}</div></div>
        <span class="result-type">Contacto</span>
      </div>`),
    ...matchedDeals.map(d => `
      <div class="search-result-item" onclick="openEditDeal('${d.id}')">
        <i class="fa-solid fa-filter-circle-dollar" style="font-size:14px;color:var(--blue)"></i>
        <div><div style="font-weight:500">${d.name}</div><div style="font-size:11px;color:var(--text-muted)">${formatCurrency(d.value)} · ${STAGE_LABELS[d.stage]}</div></div>
        <span class="result-type">Negocio</span>
      </div>`)
  ].join('');

  results.classList.add('visible');
}

// ========================================
// NOTIFICATIONS
// ========================================
function renderNotifications() {
  const list = document.getElementById('notifList');
  if (!list) return;

  const overdueTasksCount = DB.tasks.filter(t => {
    const today = new Date().toISOString().split('T')[0];
    return t.dueDate < today && t.status !== 'done';
  }).length;

  const notifs = [
    { title:'Tareas vencidas', body:`Tiene ${overdueTasksCount} tarea(s) vencida(s) pendientes`, time:'Ahora', unread:overdueTasksCount>0 },
    { title:'Sincronización', body:'Configure Google Sheets para sincronización automática', time:'Sistema', unread:!CRM_CONFIG.sheetsWebAppUrl },
    { title:'Pipeline activo', body:`${DB.deals.filter(d=>!['won','lost'].includes(d.stage)).length} negocios activos en el pipeline`, time:'Hoy', unread:false },
  ].filter(n => n.body);

  list.innerHTML = notifs.map(n => `
    <div class="notif-item${n.unread?' unread':''}">
      <div class="notif-item-title">${n.title}</div>
      <div class="notif-item-body">${n.body}</div>
      <div class="notif-item-time">${n.time}</div>
    </div>`).join('');
}

function toggleNotifications() {
  document.getElementById('notifPanel').classList.toggle('open');
}

function markAllRead() {
  document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
  document.querySelector('.notif-dot')?.remove();
}

// ========================================
// MODAL HELPERS
// ========================================
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    document.getElementById('searchResults').classList.remove('visible');
  }
});

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ========================================
// POPULATE SELECTS
// ========================================
function populateContactSelects() {
  populateDealContactSelect();
  populateTaskContactSelect();
  populateEmailSelects();
}

function populateDealContactSelect() {
  const sel = document.getElementById('df-contact');
  if (!sel) return;
  sel.innerHTML = DB.contacts.map(c => `<option value="${c.id}">${c.name} — ${c.company||c.email}</option>`).join('');
}

function populateTaskContactSelect() {
  const sel = document.getElementById('tf-contact');
  if (!sel) return;
  sel.innerHTML = `<option value="">— Ninguno —</option>` +
    DB.contacts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

function populateEmailSelects() {
  const sel = document.getElementById('em-to');
  if (!sel) return;
  sel.innerHTML = `<option value="">Seleccionar contacto</option>` +
    DB.contacts.map(c => `<option value="${c.email}">${c.name} &lt;${c.email}&gt;</option>`).join('');
}

// ========================================
// TOAST NOTIFICATIONS
// ========================================
function showToast(message, type = 'info') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type]}"></i><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transform='translateX(100%)'; toast.style.transition='all 0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}
