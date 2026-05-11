# NexusCRM — Enterprise Suite

CRM profesional web-responsive con integración a **Google Sheets** y envío de **correos automáticos**.

## 🚀 Despliegue en GitHub Pages (5 minutos)

1. **Crear repositorio** en [github.com](https://github.com) → New → Nombre: `nexus-crm` → Public
2. **Subir archivos**: Arrastra la carpeta `crm-pro` completa al repositorio
3. **Activar Pages**: Settings → Pages → Source: `Deploy from branch` → `main` → `/ (root)` → Save
4. **URL lista**: `https://TU-USUARIO.github.io/nexus-crm`

---

## 📊 Configurar Google Sheets

### Paso 1: Crear la hoja de cálculo

Crea un Google Sheets con estas pestañas:
- `Contactos` — columnas: id, name, company, email, phone, status, assigned, notes, createdAt, lastContact
- `Negocios` — columnas: id, name, contactId, value, stage, probability, closeDate, assigned, createdAt
- `Tareas` — columnas: id, title, type, priority, status, dueDate, assigned, description, contactId
- `Correos` — columnas: id, to, toName, subject, body, sentAt, status

### Paso 2: Crear el Apps Script

1. En tu Google Sheets: **Extensiones → Apps Script**
2. Reemplaza el código con el contenido de `js/data.js` (la sección `APPS_SCRIPT_CODE`)
3. Pon tu ID de hoja en `SPREADSHEET_ID` (la encontrás en la URL de tu hoja)
4. **Implementar → Nueva implementación**:
   - Tipo: App web
   - Ejecutar como: Yo
   - Acceso: Cualquier usuario
5. Copia la **URL de la app web**

### Paso 3: Configurar en el CRM

1. Abre el CRM → **Configuración**
2. Pega la URL en "URL de Google Apps Script"
3. Guarda y sincroniza

---

## 📧 Configurar Correos (EmailJS)

1. Regístrate en [emailjs.com](https://emailjs.com) (plan gratuito: 200 correos/mes)
2. Conecta tu servicio de email (Gmail, Outlook, etc.)
3. Crea una plantilla con las variables: `{{to_email}}`, `{{to_name}}`, `{{subject}}`, `{{message}}`, `{{from_name}}`
4. Copia: Service ID, Template ID y Public Key
5. En el CRM → **Configuración → Correos** → Pega las claves → Guardar

### Correos automáticos incluidos:
- ✅ Cambio de estado de contacto
- ✅ Avance de etapa en pipeline
- ✅ Delegación de tareas
- ✅ Bienvenida a nuevo contacto
- ✅ Seguimiento post-reunión
- ✅ Envío de propuesta comercial

---

## 🏗️ Estructura del Proyecto

```
crm-pro/
├── index.html          # App principal
├── css/
│   └── main.css        # Estilos completos
├── js/
│   ├── data.js         # Base de datos, Google Sheets API, EmailJS
│   └── app.js          # Lógica completa de la aplicación
└── README.md           # Este archivo
```

---

## ✨ Funcionalidades

| Módulo | Características |
|--------|----------------|
| **Dashboard** | KPIs en tiempo real, 4 gráficos interactivos, negocios recientes, feed de actividad |
| **Contactos** | Grid/Lista, filtros por estado, detalle completo, historial de negocios y tareas |
| **Pipeline** | Kanban por etapas, métricas, probabilidad visual, drag conceptual |
| **Tareas** | Filtros, prioridades, tipos, delegación por email, fechas límite |
| **Reportes** | Análisis financiero, por asesor, por etapa, top negocios |
| **Correos** | Plantillas, historial, envío automático por eventos |
| **Configuración** | Google Sheets, EmailJS, datos empresa, import/export |

---

## 🔧 Tecnologías

- **Frontend**: HTML5, CSS3 (Variables CSS, Grid, Flexbox), JavaScript ES6+
- **Gráficos**: Chart.js 4.4
- **Iconos**: Font Awesome 6.5
- **Fuentes**: DM Sans + DM Mono (Google Fonts)
- **Base de datos**: Google Sheets (via Apps Script) + localStorage fallback
- **Email**: EmailJS (o mailto fallback)
- **Hosting**: GitHub Pages (gratuito)

---

## 📱 Responsive

Diseñado para funcionar en:
- 🖥️ Desktop (1280px+) — Vista completa
- 💻 Laptop (900–1280px) — Adaptado
- 📱 Tablet (600–900px) — Optimizado
- 📱 Móvil (< 600px) — Sidebar hamburguesa

---

*NexusCRM — Desarrollado con tecnologías web modernas para equipos de ventas*
