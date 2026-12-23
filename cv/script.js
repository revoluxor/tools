'use strict';
/* =====================================================================
   Generador de CV — JavaScript vanilla, sin dependencias salvo html2pdf.
   Bloques: 1) utilidades  2) i18n  3) estado  4) formulario
            5) validación  6) vista previa  7) exportación  8) eventos
   ===================================================================== */

/* ---------- 1) Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const href = u => /^https?:/i.test(u) ? u : 'https://' + u;
const slug = () => (D.name || 'cv').trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '');

/* ---------- 2) MULTI-IDIOMA ----------
   Todas las cadenas viven aquí. Para añadir un idioma: copia un bloque,
   tradúcelo y añade un botón en el selector (index.html).
   Las claves "s_*" son los títulos de sección (también los usa el CV),
   "ph_*" los placeholders y "e_*" los errores de validación. */
const I18N = {
  es: {
    title:'Creador de CV', back:'Volver', backTitle:'Volver a herramientas', intro:'Armá tu currículum completando el formulario: la vista previa se actualiza en vivo. Elegí idioma y color, y exportalo en PDF, imprimilo o descargalo en HTML. Tus datos se guardan solo en este navegador.', busy:'Generando…', e_pdf:'No se pudo generar el PDF. Usa Imprimir → Guardar como PDF', imgFull:'Almacenamiento lleno: usa imágenes más pequeñas', img_exp:'Logo de la empresa', img_edu:'Logo de la institución', img_certs:'Imagen del diploma o certificado', img_proj:'Imagen del proyecto', example:'Cargar ejemplo', clear:'Limpiar todo', addSection:'+ Añadir sección',
    pdf:'Exportar PDF', print:'Imprimir', html:'Descargar HTML', addEntry:'Añadir', remove:'Eliminar', hide:'Ocultar sección',
    s_personal:'Datos personales', s_summary:'Resumen profesional', s_exp:'Experiencia Laboral', s_edu:'Educación',
    s_skills:'Habilidades', s_proj:'Proyectos Destacados', s_langs:'Idiomas', s_certs:'Certificaciones',
    name:'Nombre completo', jobTitle:'Título profesional', email:'Email', phone:'Teléfono', location:'Ubicación',
    linkedin:'LinkedIn', github:'GitHub', web:'Portfolio', photo:'Foto de perfil', summary:'Resumen',
    role:'Puesto', company:'Empresa', period:'Periodo', desc:'Descripción', degree:'Titulación', school:'Institución',
    skill:'Habilidad', level:'Nivel (1-5)', project:'Proyecto', url:'URL', language:'Idioma', langLevel:'Nivel',
    certName:'Certificación', issuer:'Emisor', year:'Año',
    ph_name:'Ana García', ph_jobTitle:'Desarrolladora Front-end', ph_email:'ana@correo.com', ph_phone:'+34 600 000 000',
    ph_location:'Madrid, España', ph_summary:'Describe tu perfil en 2-3 frases…', ph_period:'2021 – Actual',
    e_required:'Campo obligatorio', e_email:'Email no válido', e_url:'URL no válida', e_phone:'Teléfono no válido',
    e_blocked:'Corrige los errores antes de exportar', confirmClear:'¿Borrar todos los datos?',
    view:'Ver CV', edit:'Editar', hideForm:'Ocultar formulario', showForm:'Mostrar formulario'
  },
  en: {
    title:'CV Creator', back:'Back', backTitle:'Back to tools', intro:'Build your résumé by filling in the form: the preview updates live. Pick a language and color, then export it as PDF, print it or download it as HTML. Your data stays only in this browser.', busy:'Generating…', e_pdf:'Could not generate the PDF. Use Print → Save as PDF', imgFull:'Storage full: use smaller images', img_exp:'Company logo', img_edu:'Institution logo', img_certs:'Diploma or certificate image', img_proj:'Project image', example:'Load example', clear:'Clear all', addSection:'+ Add section',
    pdf:'Export PDF', print:'Print', html:'Download HTML', addEntry:'Add', remove:'Remove', hide:'Hide section',
    s_personal:'Personal details', s_summary:'Professional Summary', s_exp:'Work Experience', s_edu:'Education',
    s_skills:'Skills', s_proj:'Featured Projects', s_langs:'Languages', s_certs:'Certifications',
    name:'Full name', jobTitle:'Job title', email:'Email', phone:'Phone', location:'Location',
    linkedin:'LinkedIn', github:'GitHub', web:'Portfolio', photo:'Profile photo', summary:'Summary',
    role:'Role', company:'Company', period:'Period', desc:'Description', degree:'Degree', school:'Institution',
    skill:'Skill', level:'Level (1-5)', project:'Project', url:'URL', language:'Language', langLevel:'Level',
    certName:'Certification', issuer:'Issuer', year:'Year',
    ph_name:'Jane Smith', ph_jobTitle:'Front-end Developer', ph_email:'jane@mail.com', ph_phone:'+1 555 000 0000',
    ph_location:'London, UK', ph_summary:'Describe your profile in 2-3 sentences…', ph_period:'2021 – Present',
    e_required:'Required field', e_email:'Invalid email', e_url:'Invalid URL', e_phone:'Invalid phone number',
    e_blocked:'Fix the errors before exporting', confirmClear:'Delete all data?',
    view:'View CV', edit:'Edit', hideForm:'Hide form', showForm:'Show form'
  }
};
const t = k => (I18N[S.lang] || I18N.es)[k] || '';

/* ---------- 3) Estado ---------- */
const ORDER = ['summary','exp','edu','skills','proj','langs','certs'];
/* Colores del CV. "rvx" es el azul de marca Revoluxor (predeterminado); las claves antiguas siguen funcionando con datos ya guardados. */
const THEMES = {rvx:'#0e7ba3', blue:'#2563eb', green:'#059669', violet:'#7c3aed', slate:'#334155', rose:'#e11d48'};
const soft = h => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},.12)`; }; // fondo suave (html2canvas no soporta color-mix)
/* Esquema de las secciones repetibles: [clave, tipo]. La clave sirve de dato y de etiqueta i18n. */
const SCHEMA = {
  exp:[['role'],['company'],['period'],['desc','ta'],['img','img']],
  edu:[['degree'],['school'],['period'],['img','img']],
  skills:[['skill'],['level','range']],
  proj:[['project'],['url','url'],['desc','ta'],['img','img']],
  langs:[['language'],['langLevel']],
  certs:[['certName'],['issuer'],['year'],['img','img']]
};
const PERSONAL = [['name','text',1],['jobTitle','text',1],['email','email',1],['phone','tel'],['location','text'],['linkedin','url'],['github','url'],['web','url']];
const REQUIRED = ['name','jobTitle','email'];
const EMPTY = () => ({name:'',jobTitle:'',email:'',phone:'',location:'',linkedin:'',github:'',web:'',photo:'',summary:'',exp:[],edu:[],skills:[],proj:[],langs:[],certs:[]});
const sample = () => ({
  name:'Ana García López', jobTitle:'Desarrolladora Front-end Senior', email:'ana.garcia@correo.com', phone:'+34 600 123 456',
  location:'Madrid, España', linkedin:'linkedin.com/in/anagarcia', github:'github.com/anagarcia', web:'anagarcia.dev', photo:'',
  summary:'Desarrolladora con más de 8 años creando productos web accesibles y rápidos. Lidero equipos pequeños y me apasiona el diseño de sistemas de UI.',
  exp:[{role:'Front-end Lead',company:'Nimbus Labs',period:'2021 – Actual',desc:'Lideré la migración a una arquitectura de componentes.\nReduje el tiempo de carga un 40 %.'},
       {role:'Desarrolladora Web',company:'Estudio Norte',period:'2016 – 2021',desc:'Sitios y apps a medida para más de 30 clientes.'}],
  edu:[{degree:'Grado en Ingeniería Informática',school:'Universidad Politécnica de Madrid',period:'2012 – 2016'}],
  skills:[{skill:'JavaScript',level:5},{skill:'CSS / Sass',level:5},{skill:'React',level:4},{skill:'Node.js',level:3}],
  proj:[{project:'Open UI Kit',url:'github.com/anagarcia/openui',desc:'Librería de componentes accesibles con 2k estrellas.'}],
  langs:[{language:'Español',langLevel:'Nativo'},{language:'English',langLevel:'C1'}],
  certs:[{certName:'Google UX Design',issuer:'Coursera',year:'2022'}]
});

let S = {lang:(localStorage.getItem('cv_lang') || ((navigator.language || '').startsWith('en') ? 'en' : 'es')),
         theme:'rvx', mode:'dark', order:[...ORDER], hidden:[]};
let D = sample();
try { // Restaurar guardado automático
  const sv = JSON.parse(localStorage.getItem('cv_state'));
  if (sv) { Object.assign(S, sv.S); D = Object.assign(EMPTY(), sv.D); }
} catch {}
const save = () => { try { localStorage.setItem('cv_state', JSON.stringify({S:{theme:S.theme, mode:S.mode, order:S.order, hidden:S.hidden}, D})); } catch { if (!save.w) { save.w = 1; toast(t('imgFull')); } } };

/* ---------- 4) Formulario ---------- */
function inp(k, type, val, req, l, i) {
  if (type === 'img') return imgField(l, i, val);
  const a = `data-k="${k}"` + (l ? ` data-l="${l}" data-i="${i}"` : '');
  const ph = esc(t('ph_' + k) || (type === 'url' ? 'https://…' : ''));
  const el = type === 'ta' ? `<textarea ${a} rows="3" placeholder="${ph}">${esc(val)}</textarea>`
    : type === 'range' ? `<input type="range" min="1" max="5" ${a} value="${val || 3}">`
    : `<input type="${type}" ${a} value="${esc(val)}" placeholder="${ph}">`;
  return `<label class="fld"><span>${t(k)}${req ? ' *' : ''}</span>${el}<small class="msg"></small></label>`;
}
/* Imágenes por entrada: logos (empresa/institución) y diplomas/capturas, reducidas y guardadas en base64 */
const IMGMAX = {exp:200, edu:200, certs:800, proj:600};
function imgField(l, i, val) {
  return `<div class="fld imgf"><span>${t('img_' + l)}</span>${val ? `<img class="thumb" src="${val}" alt=""><button type="button" class="ic" data-imgdel="${l}" data-i="${i}">✕ ${t('remove')}</button>` : ''}<input type="file" accept="image/*" data-img="${l}" data-i="${i}"></div>`;
}
function listHtml(id) {
  const items = D[id].map((it, i) => `<div class="entry" data-e="${i}">${SCHEMA[id].map(([k, ty]) => inp(k, ty || 'text', it[k], 0, id, i)).join('')}
    <button type="button" class="ic" data-del="${id}" data-i="${i}">✕ ${t('remove')}</button></div>`).join('');
  return `${items}<button type="button" class="btn ghost" data-add="${id}">+ ${t('addEntry')}</button>`;
}
function sec(id) {
  const body = id === 'summary' ? inp('summary', 'ta', D.summary) : listHtml(id);
  return `<div class="card" data-sec="${id}"><div class="h"><h3>${t('s_' + id)}</h3><span>
    <button type="button" class="ic" data-mv="-1" data-id="${id}" aria-label="↑">↑</button>
    <button type="button" class="ic" data-mv="1" data-id="${id}" aria-label="↓">↓</button>
    <button type="button" class="ic" data-hide="${id}" title="${t('hide')}">✕</button></span></div>${body}</div>`;
}
function form(added) {
  const hid = S.order.filter(id => S.hidden.includes(id));
  $('#form').innerHTML = `<div class="row"><button type="button" class="btn ghost" data-act="example">${t('example')}</button>
    <button type="button" class="btn ghost" data-act="clear">${t('clear')}</button>
    ${hid.length ? `<select id="addSec"><option value="">${t('addSection')}</option>${hid.map(id => `<option value="${id}">${t('s_' + id)}</option>`).join('')}</select>` : ''}</div>
    <div class="card"><h3>${t('s_personal')}</h3>${PERSONAL.map(([k, ty, r]) => inp(k, ty, D[k], r)).join('')}
    <label class="fld"><span>${t('photo')}</span><input type="file" id="photo" accept="image/*"></label></div>`
    + S.order.filter(id => !S.hidden.includes(id)).map(sec).join('');
  if (added) { const e = $$(`[data-sec="${added}"] .entry`).pop(); if (e) { e.classList.add('enter'); $('input,textarea', e)?.focus(); } }
}

/* ---------- 5) Validación ---------- */
const RX = {email:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, tel:/^\+?[\d\s().-]{7,20}$/, url:/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i};
function check(el) { // devuelve la clave i18n del error, o '' si es válido
  const v = el.value.trim(), ty = el.type;
  if (!v) return (!el.dataset.l && REQUIRED.includes(el.dataset.k)) ? 'e_required' : '';
  if (ty === 'email' && !RX.email.test(v)) return 'e_email';
  if (ty === 'tel' && !RX.tel.test(v)) return 'e_phone';
  if (ty === 'url' && !RX.url.test(v)) return 'e_url';
  return '';
}
function mark(el) { // feedback visual: borde rojo/verde + mensaje traducido
  const e = check(el), box = el.closest('.fld');
  box.classList.toggle('err', !!e);
  box.classList.toggle('ok', !e && !!el.value.trim());
  box.querySelector('.msg').textContent = e ? t(e) : '';
  return !e;
}
function validateAll(show = true) {
  let ok = true;
  $$('#form [data-k]').forEach(el => { if (el.type === 'range') return; if (check(el)) ok = false; if (show) mark(el); });
  return ok;
}
const updateExport = () => { const ok = validateAll(false); $$('.exp').forEach(b => b.classList.toggle('blocked', !ok)); };
function gate() { // bloquea exportar/imprimir si hay errores
  if (validateAll(true)) return true;
  toast(t('e_blocked'));
  $('#formWrap').classList.remove('closed');
  $('#form .err')?.scrollIntoView({block:'center'});
  return false;
}
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 4000); }

/* ---------- 6) Vista previa ---------- */
const it = (img, kind, inner) => `<div class="it">${img && kind === 'logo' ? `<img class="logo" src="${img}" alt="">` : ''}<div class="b">${inner}${img && kind === 'pic' ? `<img class="pic" src="${img}" alt="">` : ''}</div></div>`;
const R = {
  summary: () => D.summary.trim() ? `<p>${nl(D.summary)}</p>` : '',
  exp: () => D.exp.filter(x => x.role || x.company).map(x => it(x.img, 'logo', `<div class="r"><b>${esc(x.role)}</b><span>${esc(x.period)}</span></div><div class="s">${esc(x.company)}</div>${x.desc ? `<p>${nl(x.desc)}</p>` : ''}`)).join(''),
  edu: () => D.edu.filter(x => x.degree || x.school).map(x => it(x.img, 'logo', `<div class="r"><b>${esc(x.degree)}</b><span>${esc(x.period)}</span></div><div class="s">${esc(x.school)}</div>`)).join(''),
  skills: () => { const s = D.skills.filter(x => x.skill); return s.length ? `<div class="chips">${s.map(x => `<span class="chip">${esc(x.skill)} ${[1,2,3,4,5].map(n => `<i class="${n <= (x.level || 3) ? 'f' : ''}"></i>`).join('')}</span>`).join('')}</div>` : ''; },
  proj: () => D.proj.filter(x => x.project).map(x => it(x.img, 'pic', `<div class="r"><b>${esc(x.project)}</b>${x.url ? `<span><a href="${esc(href(x.url))}">${esc(x.url.replace(/^https?:\/\//, ''))}</a></span>` : ''}</div>${x.desc ? `<p>${nl(x.desc)}</p>` : ''}`)).join(''),
  langs: () => { const l = D.langs.filter(x => x.language); return l.length ? `<div class="chips">${l.map(x => `<span class="chip"><b>${esc(x.language)}</b> ${esc(x.langLevel)}</span>`).join('')}</div>` : ''; },
  certs: () => D.certs.filter(x => x.certName).map(x => it(x.img, 'pic', `<div class="r"><b>${esc(x.certName)}</b><span>${esc(x.year)}</span></div><div class="s">${esc(x.issuer)}</div>`)).join('')
};
function cv() {
  const c = $('#cv');
  const links = ['linkedin','github','web'].filter(k => D[k]).map(k => `<a href="${esc(href(D[k]))}">${esc(D[k].replace(/^https?:\/\/(www\.)?/, ''))}</a>`);
  const info = [D.email, D.phone, D.location].filter(Boolean).map(esc).concat(links);
  c.innerHTML = `<header>${D.photo ? `<img src="${D.photo}" alt="">` : ''}<div><h1>${esc(D.name) || '…'}</h1><div class="t">${esc(D.jobTitle)}</div>
    <div class="c">${info.map(i => `<span>${i}</span>`).join('')}</div></div></header>`
    + S.order.filter(id => !S.hidden.includes(id)).map(id => { const b = R[id](); return b ? `<section><h2>${t('s_' + id)}</h2>${b}</section>` : ''; }).join('');
  c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); // reinicia la animación de actualización
  updateExport();
}
let tm; const cvSoon = () => { clearTimeout(tm); tm = setTimeout(cv, 60); };

/* ---------- Interfaz general ---------- */
function applyTheme() {
  document.documentElement.style.setProperty('--accent', THEMES[S.theme]);
  document.documentElement.style.setProperty('--soft', soft(THEMES[S.theme]));
  document.documentElement.dataset.mode = S.mode;
}
function chrome() {
  document.documentElement.lang = S.lang; document.title = t('title') + ' · Revoluxor';
  $('#appTitle').textContent = t('title');
  $('#backLbl').textContent = t('back'); $('#backLink').setAttribute('aria-label', t('backTitle')); $('#backLink').title = t('backTitle');
  $('#intro').textContent = t('intro');
  $$('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang));
  $('#actions').innerHTML = [['pdf','pdf'],['print','print'],['html','html']].map(([a, k]) => `<button class="btn exp" data-act="${a}">${t(k)}</button>`).join('');
  $('#themes').innerHTML = Object.entries(THEMES).map(([k, c]) => `<button data-th="${k}" style="background:${c}" class="${k === S.theme ? 'on' : ''}" aria-label="${k}"></button>`).join('');
  toggleLabel(); fabLabel(); updateExport();
}
const toggleLabel = () => $('#formToggle').textContent = t($('#formWrap').classList.contains('closed') ? 'showForm' : 'hideForm');
const fab = $('#fab');
function fabLabel() { // botón flotante: alterna entre "Ver CV" y "Editar" según el scroll
  const down = scrollY < $('#cv').getBoundingClientRect().top + scrollY - 300;
  fab.dataset.dir = down ? 'down' : 'up'; fab.textContent = (down ? '👁 ' + t('view') : '✎ ' + t('edit'));
}

/* ---------- 7) Exportación ---------- */
async function pdf() {
  if (!gate()) return;
  if (!window.html2pdf) return window.print(); // sin CDN: usar impresión
  const btn = $('[data-act=pdf]'); btn.disabled = true; btn.textContent = t('busy');
  const clone = $('#cv').cloneNode(true); clone.classList.add('pdf'); clone.classList.remove('pulse');
  const box = document.createElement('div'); // contenedor A4 fuera de pantalla para un render consistente
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px'; box.append(clone); document.body.append(box);
  try { // timeout: si html2canvas se atasca, avisamos en vez de dejar la página colgada
    await Promise.race([
      html2pdf().set({margin:[14,0,14,0], filename:`CV-${slug()}.pdf`, image:{type:'jpeg', quality:.98},
        html2canvas:{scale:2, useCORS:true, scrollX:0, scrollY:0}, jsPDF:{unit:'mm', format:'a4'}, pagebreak:{mode:['css'], avoid:'.it'}}).from(clone).save(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 30000))]);
  } catch (err) { console.error(err); toast(t('e_pdf')); }
  finally { box.remove(); btn.disabled = false; btn.textContent = t('pdf'); }
}
function dlHtml() { // HTML independiente: incrusta el <style id="cvcss"> (funciona también abriendo index.html con file://)
  if (!gate()) return;
  const c = $('#cv').cloneNode(true); c.classList.remove('pulse');
  const base = '*{box-sizing:border-box}body{margin:0;padding:24px;background:#f4f5f7}@media print{body{padding:0;background:#fff}}';
  const doc = `<!DOCTYPE html><html lang="${S.lang}" style="--accent:${THEMES[S.theme]};--soft:${soft(THEMES[S.theme])}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(D.name)} – CV</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${base}\n${$('#cvcss').textContent}</style></head><body>${c.outerHTML}</body></html>`;
  const a = Object.assign(document.createElement('a'), {href:URL.createObjectURL(new Blob([doc], {type:'text/html'})), download:`CV-${slug()}.html`});
  a.click(); URL.revokeObjectURL(a.href);
}
function act(a) {
  if (a === 'pdf') pdf();
  else if (a === 'print') gate() && window.print();
  else if (a === 'html') dlHtml();
  else if (a === 'example') { D = sample(); S.hidden = []; form(); cv(); save(); }
  else if (a === 'clear' && confirm(t('confirmClear'))) { D = EMPTY(); form(); cv(); save(); }
}
function shrink(file, max, png, cb) { // reduce la imagen y la devuelve en base64 (PNG para logos, JPEG para el resto)
  if (!file) return;
  const r = new FileReader();
  r.onload = () => { const img = new Image(); img.onload = () => {
    const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s;
    const x = c.getContext('2d'); if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(img, 0, 0, c.width, c.height);
    cb(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .82)); }; img.src = r.result; };
  r.readAsDataURL(file);
}
const photo = f => shrink(f, 360, false, d => { D.photo = d; cv(); save(); });

/* ---------- 8) Eventos (delegación) ---------- */
const F = $('#form');
F.addEventListener('input', e => {
  const el = e.target, {k, l, i} = el.dataset; if (!k) return;
  const v = el.type === 'range' ? +el.value : el.value;
  l ? D[l][+i][k] = v : D[k] = v;
  if (el.type !== 'range') mark(el); // validación en tiempo real
  cvSoon(); save();
});
F.addEventListener('focusout', e => { if (e.target.dataset?.k && e.target.type !== 'range') mark(e.target); }); // validación al perder el foco
F.addEventListener('change', e => {
  if (e.target.id === 'photo') photo(e.target.files[0]);
  const im = e.target.dataset.img;
  if (im) { const i = +e.target.dataset.i, box = e.target.closest('.imgf');
    shrink(e.target.files[0], IMGMAX[im], im === 'exp' || im === 'edu', d => { D[im][i].img = d; box.outerHTML = imgField(im, i, d); cv(); save(); }); }
  if (e.target.id === 'addSec' && e.target.value) { S.hidden = S.hidden.filter(x => x !== e.target.value); form(); cv(); save(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-add],[data-del],[data-mv],[data-hide],[data-th],[data-lang],[data-imgdel]'); if (!b) return;
  const d = b.dataset;
  if (d.lang) { S.lang = d.lang; localStorage.setItem('cv_lang', d.lang); chrome(); form(); cv(); } // cambio de idioma: reconstruye UI + CV
  else if (d.th) { S.theme = d.th; applyTheme(); chrome(); save(); }
  else if (d.add) { D[d.add].push(d.add === 'skills' ? {level:3} : {}); form(d.add); cv(); save(); }
  else if (d.del) { b.closest('.entry').classList.add('leaving'); setTimeout(() => { D[d.del].splice(+d.i, 1); form(); cv(); save(); }, 200); }
  else if (d.mv) { const i = S.order.indexOf(d.id), j = i + +d.mv; if (j < 0 || j >= S.order.length) return;
    [S.order[i], S.order[j]] = [S.order[j], S.order[i]]; form(); cv(); save(); } // reordenar secciones
  else if (d.hide) { S.hidden.push(d.hide); form(); cv(); save(); }
  else if (d.imgdel) { D[d.imgdel][+d.i].img = ''; b.closest('.imgf').outerHTML = imgField(d.imgdel, +d.i, ''); cv(); save(); }
  else if (d.act) act(d.act);
});
$('#darkBtn').onclick = () => { S.mode = S.mode === 'dark' ? 'light' : 'dark'; applyTheme(); save(); };
$('#formToggle').onclick = () => { $('#formWrap').classList.toggle('closed'); toggleLabel(); };
fab.onclick = () => fab.dataset.dir === 'down' ? $('#cv').scrollIntoView({behavior:'smooth'}) : scrollTo({top:0, behavior:'smooth'});
addEventListener('scroll', () => requestAnimationFrame(fabLabel), {passive:true});

/* ---------- Arranque ---------- */
applyTheme(); chrome(); form(); cv();
