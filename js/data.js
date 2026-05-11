/* ===== NEXUS CRM — DATA LAYER & GOOGLE SHEETS INTEGRATION ===== */

// ========================================
// CONFIGURATION — Edit these values
// ========================================
const CRM_CONFIG = {
  // Google Sheets Web App URL (deploy as web app from Apps Script)
  sheetsWebAppUrl: localStorage.getItem('crm_sheets_url') || '',
  // Google Sheets ID
  sheetsId: localStorage.getItem('crm_sheets_id') || '',
  // Gmail SMTP via EmailJS (get keys at emailjs.com — free tier)
  emailjsServiceId: localStorage.getItem('crm_emailjs_service') || '',
  emailjsTemplateId: localStorage.getItem('crm_emailjs_template') || '',
  emailjsPublicKey: localStorage.getItem('crm_emailjs_key') || '',
  // App settings
  companyName: localStorage.getItem('crm_company') || 'Mi Empresa S.A.',
  senderName: localStorage.getItem('crm_sender_name') || 'CRM System',
};

// ========================================
// IN-MEMORY DATABASE (syncs with Google Sheets)
// ========================================
let DB = {
  contacts: [],
  deals: [],
  tasks: [],
  emails: [],
  activities: [],
};

// ========================================
// SAMPLE DATA (used when Sheets not configured)
// ========================================
const SAMPLE_CONTACTS = [
  { id:'c1', name:'Alejandro Martínez', company:'TechSolutions CA', email:'amartinez@techsolutions.com', phone:'+58 412 555 0101', status:'client', assigned:'Gerente General', notes:'Cliente VIP. Renovación contrato Q2.', createdAt:'2024-11-10', lastContact:'2025-04-28', tags:['vip','tecnología'] },
  { id:'c2', name:'Valentina Torres', company:'Grupo Finanzas Pro', email:'vtorres@finanzaspro.com', phone:'+58 424 555 0202', status:'prospect', assigned:'Ventas Team', notes:'Interesada en módulo contabilidad.', createdAt:'2025-01-15', lastContact:'2025-05-02', tags:['finanzas','b2b'] },
  { id:'c3', name:'Carlos Hernández', company:'Importadora Delta', email:'chernandez@delta.com', phone:'+58 414 555 0303', status:'lead', assigned:'Gerente General', notes:'Conocido en feria de tecnología.', createdAt:'2025-02-20', lastContact:'2025-04-10', tags:['importadora'] },
  { id:'c4', name:'María Rodríguez', company:'Consultores MR', email:'mrodriguez@consultoresmr.com', phone:'+58 416 555 0404', status:'client', assigned:'Ventas Team', notes:'Uso mensual de reportes.', createdAt:'2024-09-05', lastContact:'2025-05-07', tags:['consultoría'] },
  { id:'c5', name:'Roberto Fuentes', company:'Construcciones RFV', email:'rfuentes@rfv.com', phone:'+58 426 555 0505', status:'inactive', assigned:'Soporte', notes:'En pausa desde Q4.', createdAt:'2024-06-12', lastContact:'2024-12-20', tags:['construcción'] },
  { id:'c6', name:'Laura Díaz', company:'Farmacéutica Vida', email:'ldiaz@farmavida.com', phone:'+58 412 555 0606', status:'prospect', assigned:'Gerente General', notes:'Demo agendada para el 15 de mayo.', createdAt:'2025-03-08', lastContact:'2025-05-09', tags:['salud','b2b'] },
  { id:'c7', name:'Andrés Méndez', company:'LogisTrans S.A.', email:'amendez@logistrans.com', phone:'+58 424 555 0707', status:'client', assigned:'Ventas Team', notes:'Requiere integración con ERP.', createdAt:'2024-10-30', lastContact:'2025-05-05', tags:['logística','enterprise'] },
  { id:'c8', name:'Patricia Lima', company:'Educación Digital PL', email:'plima@ediPL.com', phone:'+58 414 555 0808', status:'lead', assigned:'Soporte', notes:'Sector educación. Presupuesto limitado.', createdAt:'2025-04-01', lastContact:'2025-05-01', tags:['educación'] },
];

const SAMPLE_DEALS = [
  { id:'d1', name:'Implementación ERP TechSolutions', contactId:'c1', value:85000, stage:'negotiation', probability:80, closeDate:'2025-06-30', assigned:'Gerente General', createdAt:'2025-02-15' },
  { id:'d2', name:'Módulo Contabilidad Finanzas Pro', contactId:'c2', value:32000, stage:'proposal', probability:60, closeDate:'2025-07-15', assigned:'Ventas Team', createdAt:'2025-03-10' },
  { id:'d3', name:'Licencias Anuales Delta 2025', contactId:'c3', value:18000, stage:'qualified', probability:45, closeDate:'2025-08-01', assigned:'Gerente General', createdAt:'2025-04-05' },
  { id:'d4', name:'Soporte Premium Consultores MR', contactId:'c4', value:12000, stage:'won', probability:100, closeDate:'2025-05-01', assigned:'Ventas Team', createdAt:'2025-01-20' },
  { id:'d5', name:'Sistema Logística LogisTrans', contactId:'c7', value:67000, stage:'proposal', probability:65, closeDate:'2025-09-30', assigned:'Ventas Team', createdAt:'2025-04-12' },
  { id:'d6', name:'Plataforma Farmavida Suite', contactId:'c6', value:45000, stage:'lead', probability:30, closeDate:'2025-10-15', assigned:'Gerente General', createdAt:'2025-05-02' },
  { id:'d7', name:'CRM Básico Educación PL', contactId:'c8', value:8000, stage:'lead', probability:25, closeDate:'2025-11-01', assigned:'Soporte', createdAt:'2025-04-28' },
  { id:'d8', name:'Proyecto BI Analítico MR', contactId:'c4', value:29000, stage:'negotiation', probability:75, closeDate:'2025-07-20', assigned:'Gerente General', createdAt:'2025-03-22' },
  { id:'d9', name:'Renovación Contrato Delta', contactId:'c3', value:22000, stage:'lost', probability:0, closeDate:'2025-04-30', assigned:'Ventas Team', createdAt:'2025-02-01' },
];

const SAMPLE_TASKS = [
  { id:'t1', title:'Llamar a Valentina Torres para seguimiento propuesta', type:'call', priority:'high', status:'pending', dueDate:'2025-05-12', assigned:'Ventas Team', contactId:'c2', description:'Confirmar si revisaron propuesta enviada el viernes.' },
  { id:'t2', title:'Preparar demo para Laura Díaz - Farmavida', type:'meeting', priority:'critical', status:'pending', dueDate:'2025-05-15', assigned:'Gerente General', contactId:'c6', description:'Demo completa del módulo de inventarios y CRM.' },
  { id:'t3', title:'Enviar contrato renovado a Alejandro Martínez', type:'email', priority:'high', status:'in_progress', dueDate:'2025-05-13', assigned:'Gerente General', contactId:'c1', description:'Contrato 2025-2026 con nuevas condiciones.' },
  { id:'t4', title:'Reunión de revisión de avance ERP LogisTrans', type:'meeting', priority:'medium', status:'pending', dueDate:'2025-05-20', assigned:'Ventas Team', contactId:'c7', description:'Sprint review quincenal con equipo técnico.' },
  { id:'t5', title:'Actualizar perfil de Carlos Hernández', type:'follow_up', priority:'low', status:'pending', dueDate:'2025-05-18', assigned:'Soporte', contactId:'c3', description:'Obtener datos completos de la empresa.' },
  { id:'t6', title:'Informe mensual de ventas - Abril 2025', type:'other', priority:'high', status:'done', dueDate:'2025-05-05', assigned:'Gerente General', contactId:null, description:'Consolidar KPIs y enviar a directiva.' },
  { id:'t7', title:'Negociación precios módulo BI - Consultores MR', type:'call', priority:'critical', status:'overdue', dueDate:'2025-05-08', assigned:'Gerente General', contactId:'c4', description:'Revisar tabla de precios corporativos.' },
];

const SAMPLE_EMAILS = [
  { id:'em1', to:'amartinez@techsolutions.com', toName:'Alejandro Martínez', subject:'Propuesta Renovación Contrato 2025-2026', body:'Estimado Alejandro, adjunto encontrará la propuesta...', sentAt:'2025-05-09 10:30', status:'sent', template:'proposal' },
  { id:'em2', to:'vtorres@finanzaspro.com', toName:'Valentina Torres', subject:'Seguimiento - Demo Módulo Contabilidad', body:'Estimada Valentina, quería hacer seguimiento...', sentAt:'2025-05-07 15:45', status:'sent', template:'followup' },
  { id:'em3', to:'ldiaz@farmavida.com', toName:'Laura Díaz', subject:'Bienvenida a NexusCRM - Próxima Demo', body:'Estimada Laura, es un placer tenerla como prospecto...', sentAt:'2025-05-05 09:00', status:'sent', template:'welcome' },
];

const SAMPLE_ACTIVITIES = [
  { id:'ac1', type:'deal_created', text:'Nuevo negocio creado: <strong>Plataforma Farmavida Suite</strong>', time:'Hace 2 horas', color:'blue' },
  { id:'ac2', type:'contact_updated', text:'Contacto actualizado: <strong>Laura Díaz</strong> cambió a Prospecto', time:'Hace 4 horas', color:'violet' },
  { id:'ac3', type:'email_sent', text:'Email enviado a <strong>Alejandro Martínez</strong> — Propuesta Renovación', time:'Hace 5 horas', color:'green' },
  { id:'ac4', type:'deal_won', text:'¡Negocio ganado! <strong>Soporte Premium Consultores MR</strong> — $12,000', time:'Hace 1 día', color:'amber' },
  { id:'ac5', type:'task_done', text:'Tarea completada: <strong>Informe mensual Abril 2025</strong>', time:'Hace 2 días', color:'green' },
  { id:'ac6', type:'contact_created', text:'Nuevo contacto: <strong>Patricia Lima</strong> — Educación Digital', time:'Hace 3 días', color:'blue' },
];

// ========================================
// GOOGLE SHEETS INTEGRATION
// ========================================
// Apps Script URL must be deployed as a web app with "Anyone" access
// The script handles GET/POST requests to read/write sheet data

async function fetchFromSheets(sheetName) {
  if (!CRM_CONFIG.sheetsWebAppUrl) return null;
  try {
    const url = `${CRM_CONFIG.sheetsWebAppUrl}?sheet=${sheetName}&action=get`;
    const resp = await fetch(url);
    const data = await resp.json();
    return data.rows || null;
  } catch(e) {
    console.warn('Sheets fetch error:', e);
    return null;
  }
}

async function writeToSheets(sheetName, rowData, action='append') {
  if (!CRM_CONFIG.sheetsWebAppUrl) return false;
  try {
    const resp = await fetch(CRM_CONFIG.sheetsWebAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheet: sheetName, action, data: rowData })
    });
    const result = await resp.json();
    return result.success;
  } catch(e) {
    console.warn('Sheets write error:', e);
    return false;
  }
}

// The Google Apps Script code (paste in script.google.com):
const APPS_SCRIPT_CODE = `
/* ====== PASTE THIS IN Google Apps Script ======
 * 1. Go to script.google.com → New Project
 * 2. Replace Code.gs content with this
 * 3. Deploy → New Deployment → Web App
 *    - Execute as: Me
 *    - Access: Anyone
 * 4. Copy the Web App URL to NexusCRM Settings
 */

const SPREADSHEET_ID = 'YOUR_SHEET_ID_HERE';

function doGet(e) {
  const sheet = e.parameter.sheet;
  const action = e.parameter.action;
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const ws = ss.getSheetByName(sheet);
  if (!ws) return ContentService.createTextOutput(JSON.stringify({rows:[]})).setMimeType(ContentService.MimeType.JSON);
  const data = ws.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
  return ContentService.createTextOutput(JSON.stringify({rows})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let ws = ss.getSheetByName(payload.sheet);
  if (!ws) ws = ss.insertSheet(payload.sheet);
  if (payload.action === 'append') {
    if (ws.getLastRow() === 0) ws.appendRow(Object.keys(payload.data));
    ws.appendRow(Object.values(payload.data));
  } else if (payload.action === 'update') {
    const data = ws.getDataRange().getValues();
    const headers = data[0];
    const idIdx = headers.indexOf('id');
    for (let i = 1; i < data.length; i++) {
      if (data[i][idIdx] === payload.data.id) {
        headers.forEach((h, j) => ws.getRange(i+1, j+1).setValue(payload.data[h] || ''));
        break;
      }
    }
  }
  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}
/* ====== END APPS SCRIPT ====== */
`;

// ========================================
// EMAIL INTEGRATION (EmailJS)
// ========================================
const EMAIL_TEMPLATES = {
  welcome: {
    name: 'Bienvenida',
    desc: 'Para nuevos contactos / prospectos',
    subject: 'Bienvenido/a a {{company}} — Estamos para servirle',
    body: `Estimado/a {{contact_name}},

Es un placer darle la bienvenida como nuevo/a contacto de {{company}}.

Quedamos a su disposición para acompañarle en todo lo que necesite.

Atentamente,
{{sender_name}}
{{company}}`
  },
  followup: {
    name: 'Seguimiento',
    desc: 'Post-reunión o post-propuesta',
    subject: 'Seguimiento — {{deal_name}}',
    body: `Estimado/a {{contact_name}},

Le escribo para dar seguimiento a nuestra comunicación reciente sobre {{deal_name}}.

¿Ha tenido oportunidad de revisar la información que le enviamos? Con gusto resolvemos cualquier duda.

Atentamente,
{{sender_name}}`
  },
  proposal: {
    name: 'Propuesta Comercial',
    desc: 'Envío de propuesta formal',
    subject: 'Propuesta Comercial — {{deal_name}}',
    body: `Estimado/a {{contact_name}},

Adjunto encontrará la propuesta comercial para {{deal_name}}, la cual incluye:

• Alcance del proyecto
• Cronograma de implementación
• Condiciones comerciales
• Soporte y garantías

Quedo atento/a a sus comentarios.

Atentamente,
{{sender_name}}
{{company}}`
  },
  status_change: {
    name: 'Cambio de Estado',
    desc: 'Notificación automática de actualización',
    subject: 'Actualización: {{contact_name}} — {{new_status}}',
    body: `Estimado/a {{assigned_to}},

Le informamos que el contacto {{contact_name}} ha cambiado su estado:

• Estado anterior: {{old_status}}
• Nuevo estado: {{new_status}}
• Fecha: {{date}}

Por favor realice el seguimiento correspondiente.

Sistema NexusCRM`
  },
  deal_update: {
    name: 'Actualización de Negocio',
    desc: 'Cambio de etapa en pipeline',
    subject: 'Pipeline Update: {{deal_name}} → {{new_stage}}',
    body: `Estimado/a {{assigned_to}},

El negocio {{deal_name}} ha avanzado en el pipeline:

• Etapa anterior: {{old_stage}}
• Nueva etapa: {{new_stage}}
• Valor: ${{value}}
• Probabilidad: {{probability}}%

Revise las acciones pendientes en el sistema.

NexusCRM`
  }
};

async function sendEmailNotification(to, subject, body, toName='') {
  // Prefer EmailJS if configured
  if (CRM_CONFIG.emailjsPublicKey && window.emailjs) {
    try {
      await emailjs.send(CRM_CONFIG.emailjsServiceId, CRM_CONFIG.emailjsTemplateId, {
        to_email: to,
        to_name: toName,
        subject: subject,
        message: body,
        from_name: CRM_CONFIG.senderName,
        company: CRM_CONFIG.companyName,
      }, CRM_CONFIG.emailjsPublicKey);
      return { success: true };
    } catch(e) {
      console.error('EmailJS error:', e);
      return { success: false, error: e.message };
    }
  }
  // Fallback: mailto (opens client)
  const mailtoUrl = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(mailtoUrl);
  return { success: true, method: 'mailto' };
}

function fillTemplate(template, vars) {
  let text = template;
  Object.entries(vars).forEach(([k,v]) => {
    text = text.replaceAll(`{{${k}}}`, v || '');
  });
  return text;
}

// ========================================
// DATA HELPERS
// ========================================
function generateId(prefix='id') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}

function getContact(id) {
  return DB.contacts.find(c => c.id === id);
}

function getDeal(id) {
  return DB.deals.find(d => d.id === id);
}

function getContactDeals(contactId) {
  return DB.deals.filter(d => d.contactId === contactId);
}

function formatCurrency(n) {
  if (!n) return '$0';
  if (n >= 1000000) return '$' + (n/1000000).toFixed(1) + 'M';
  if (n >= 1000) return '$' + (n/1000).toFixed(0) + 'K';
  return '$' + Number(n).toLocaleString();
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-ES', { day:'2-digit', month:'short', year:'numeric' });
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date() && dateStr < new Date().toISOString().split('T')[0];
}

function getAvatarColor(name) {
  const colors = [
    'linear-gradient(135deg,#4a9eff,#6c8fff)',
    'linear-gradient(135deg,#34d399,#059669)',
    'linear-gradient(135deg,#a78bfa,#7c3aed)',
    'linear-gradient(135deg,#fbbf24,#d97706)',
    'linear-gradient(135deg,#f87171,#dc2626)',
    'linear-gradient(135deg,#fb923c,#ea580c)',
    'linear-gradient(135deg,#38bdf8,#0284c7)',
  ];
  const sum = (name||'').split('').reduce((a,c) => a+c.charCodeAt(0), 0);
  return colors[sum % colors.length];
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
}

const STAGE_LABELS = {
  lead: 'Identificación', qualified: 'Calificación',
  proposal: 'Propuesta', negotiation: 'Negociación',
  won: 'Ganado', lost: 'Perdido'
};

const STATUS_LABELS = {
  lead: 'Lead', prospect: 'Prospecto',
  client: 'Cliente', inactive: 'Inactivo'
};

const PRIORITY_LABELS = {
  low: 'Baja', medium: 'Media',
  high: 'Alta', critical: 'Crítica'
};

const TYPE_ICONS = {
  call: 'fa-phone', meeting: 'fa-calendar-check',
  email: 'fa-envelope', follow_up: 'fa-rotate-right', other: 'fa-circle-dot'
};

// ========================================
// INIT DATA
// ========================================
function initData() {
  // Load from localStorage first
  const saved = localStorage.getItem('crm_db');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      DB = { ...DB, ...parsed };
    } catch(e) {}
  }

  // If no contacts, load sample data
  if (!DB.contacts.length) DB.contacts = [...SAMPLE_CONTACTS];
  if (!DB.deals.length) DB.deals = [...SAMPLE_DEALS];
  if (!DB.tasks.length) DB.tasks = [...SAMPLE_TASKS];
  if (!DB.emails.length) DB.emails = [...SAMPLE_EMAILS];
  if (!DB.activities.length) DB.activities = [...SAMPLE_ACTIVITIES];
}

function saveDB() {
  try {
    localStorage.setItem('crm_db', JSON.stringify(DB));
  } catch(e) {}
}

function addActivity(type, text, color='blue') {
  DB.activities.unshift({
    id: generateId('ac'),
    type, text, color,
    time: 'Ahora mismo'
  });
  if (DB.activities.length > 50) DB.activities.pop();
  saveDB();
}
