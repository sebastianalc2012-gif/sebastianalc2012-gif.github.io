// Pantallas de retos, amigos, cámara, aventura, rangos, transformaciones y fotos.
let cam = null;          // { tipo, modo: 'duelo' | 'serie' | 'libre', reps, fin, terminado }
let retoRecibido = null; // reto llegado por enlace
let fotos = [];

/* ---------- Fotos (solo en este aparato) ---------- */
function baseFotos() {
  return new Promise((ok, mal) => {
    const p = indexedDB.open('ascenso-fotos', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true });
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mal(p.error);
  });
}
async function opFotos(modo, fn) {
  const db = await baseFotos();
  return new Promise((ok, mal) => {
    const t = db.transaction('fotos', modo);
    const r = fn(t.objectStore('fotos'));
    t.oncomplete = () => ok(r.result);
    t.onerror = () => mal(t.error);
  });
}
async function cargarFotos() {
  try { fotos = await opFotos('readonly', (s) => s.getAll()); } catch { fotos = []; }
  if (vista === 'progreso') pintar();
}
async function reducir(archivo) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82);
}

function seccionFotos() {
  const figura = (f, t) => `<figure><img src="${f.img}" alt="Foto del ${f.fecha}"><figcaption>${t} · ${deISO(f.fecha).toLocaleDateString('es-CL')}</figcaption></figure>`;
  const toca = !fotos.length || fechaISO() >= sumarDias(fotos.at(-1).fecha, 28);
  return `<section class="tarjeta"><h2>Antes y después</h2>
    <p>${toca ? 'Toca foto: misma luz, mismo lugar y con polera.' : 'La próxima conviene el ' + deISO(sumarDias(fotos.at(-1).fecha, 28)).toLocaleDateString('es-CL') + '.'} Se guardan solo en este teléfono.</p>
    ${fotos.length ? `<div class="antes-despues">${figura(fotos[0], 'Antes')}${fotos.length > 1 ? figura(fotos.at(-1), 'Ahora') : ''}</div>` : ''}
    <label class="boton">Tomar o subir foto<input type="file" id="foto" accept="image/*" hidden></label>
    ${fotos.length ? `<details><summary>Mi registro (${fotos.length})</summary><ul class="records">${fotos.map((f) => `<li><span>${deISO(f.fecha).toLocaleDateString('es-CL')}</span><img class="mini" src="${f.img}" alt=""><button class="enlace" data-accion="borrarFoto" data-v="${f.id}">Borrar</button></li>`).join('')}</ul></details>` : ''}</section>`;
}

/* ---------- Rangos y transformaciones ---------- */
function seccionRangos() {
  const { pts, r } = rangos(estado);
  return `<section class="tarjeta"><h2>Rankings musculares</h2>${svgRangos(r)}
    <ul class="records">${Object.keys(MUSCULOS).map((m) => {
      const sig = RANGOS[r[m] + 1];
      return `<li><span>${MUSCULOS[m]}<small>${r[m] < 0 ? 'Sin rango' : RANGOS[r[m]].nombre}${sig && sig.pts !== Infinity ? ` · faltan ${sig.pts - pts[m]} series para ${sig.nombre}` : ''}</small></span>${r[m] >= 0 ? insignia(r[m]) : ''}</li>`;
    }).join('')}</ul>
    <div class="leyenda-rangos">${RANGOS.map((x, i) => `<span>${insignia(i)}<small style="color:${x.color}">${x.nombre}</small></span>`).join('')}</div></section>`;
}

function seccionTransformaciones() {
  const t = transformacion(estado);
  return `<section class="tarjeta destacada"><h2>Transformaciones</h2>
    <div class="fila-avatar">${svgAvatar(t.actual)}<p><b class="meta-grande">${t.actual ? 'V' + t.actual : 'V0'}</b><br>${t.actual ? TRANSFORMACIONES[t.actual - 1].nombre : 'Tu punto de partida'}</p></div>
    ${t.lista.map((x) => `<details ${x.v === t.actual + 1 ? 'open' : ''}><summary><b style="color:${x.color}">V${x.v} · ${x.nombre}</b> ${x.ok ? '✅' : '🔒'}</summary>
      <ul class="puntos">${x.req.map((q) => `<li>${q.hay >= q.meta ? '✅' : '⬜'} ${q.texto} <small>(${Math.min(q.hay, q.meta)}/${q.meta})</small></li>`).join('')}</ul></details>`).join('')}
    <p class="nota">Para V2 en adelante anota tus pruebas mensuales: se comparan solo contigo.</p></section>`;
}

/* ---------- Retos, amigos y aventura ---------- */
function refrescarRetos() {
  if (vista !== 'retos' || ['INPUT', 'SELECT'].includes(document.activeElement?.tagName)) return;
  pintar();
}
let publicado = '';
function publicar() {
  if (!Social.disponible() || !estado.grupo || !estado.perfil) return;
  const ficha = fichaPublica(estado);
  const firma = estado.grupo + JSON.stringify(ficha);
  if (firma === publicado) return;
  publicado = firma;
  Social.publicar(estado.grupo, ficha).catch(() => { publicado = ''; });
}
function conectarGrupo() {
  if (!Social.disponible() || !estado.grupo) return;
  Social.escuchar(estado.grupo, refrescarRetos);
  publicar();
}

const enlaceApp = (params) => `${location.origin}${location.pathname}?${new URLSearchParams(params)}`;
async function compartir(texto, url) {
  if (navigator.share) return navigator.share({ text: texto, url }).catch(() => {});
  open(`https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}`, '_blank', 'noopener');
}

function seccionAmigos() {
  if (!Social.disponible()) return `<section class="tarjeta"><h2>Ranking de amigos</h2><p>Falta conectar la base de datos. Mientras tanto, los retos por WhatsApp ya funcionan.</p></section>`;
  if (!estado.grupo) return `<section class="tarjeta"><h2>Ranking de amigos</h2><p>Crea tu grupo o entra al de un amigo. Verán tu apodo y tus marcas, nunca tus fotos ni tu peso.</p>
    <button class="boton principal" data-accion="crearGrupo">Crear mi grupo</button>
    <form id="unirse" class="fila"><input name="codigo" required minlength="8" maxlength="8" placeholder="Código de 8 letras" aria-label="Código del grupo"><button class="boton">Entrar</button></form></section>`;
  // Solo se muestran marcas contadas por la cámara.
  const marca = (a, k) => (a.camara ? +a[k] || 0 : 0);
  const total = (a) => marca(a, 'flex') + marca(a, 'sent') + marca(a, 'dom');
  const orden = [...Social.lista].sort((a, b) => total(b) - total(a));
  return `<section class="tarjeta"><h2>Ranking de amigos</h2><p>Código del grupo: <b class="codigo">${esc(estado.grupo)}</b></p>
    <button class="boton" data-accion="invitar">Invitar a un amigo</button>${Social.error ? `<p class="pista">${Social.error}</p>` : ''}
    <ol class="tabla">${orden.map((a, i) => `<li class="${a.yo ? 'yo' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} <b>${esc(a.apodo)}</b>${a.v ? ` <em>V${+a.v}</em>` : ''}<small>📷 flexiones ${marca(a, 'flex')} · sentadillas ${marca(a, 'sent')} · dominadas ${marca(a, 'dom')}</small></span></li>`).join('') || '<li>Cargando…</li>'}</ol>
    ${['flex', 'sent', 'dom'].map((k) => { const m = [...orden].sort((a, b) => marca(b, k) - marca(a, k))[0]; return m && marca(m, k) > 0 ? `<p class="record">🏆 ${{ flex: 'Más flexiones', sent: 'Más sentadillas', dom: 'Más dominadas' }[k]} en 60 s: <b>${esc(m.apodo)}</b> (${marca(m, k)})</p>` : ''; }).join('')}
    <p class="pista">📷 El ranking solo cuenta lo que la cámara vio en un duelo de 60 segundos.</p>
    <h2>Mensajes</h2><div class="saludos">${SALUDOS.map((s, i) => `<button data-accion="saludar" data-v="${i}">${s}</button>`).join('')}</div>
    <ul class="records">${Social.mensajes.map((m) => `<li><span><b>${esc(m.apodo)}</b>: ${SALUDOS[m.saludo] || ''}</span></li>`).join('')}</ul>
    <button class="enlace" data-accion="salirGrupo">Salir del grupo</button></section>`;
}

function seccionAventura() {
  const a = aventura(estado);
  const m = MONSTRUOS[a.i];
  return `<section class="tarjeta"><h2>Aventura</h2><div class="monstruo">${m.ico}</div><p><b>${m.nombre}</b> · vida ${a.vida}/${m.vida}</p>
    <div class="barra"><i style="width:${100 * a.vida / m.vida}%"></i></div>
    <p>Cada repetición que hagas le quita 1 de vida. Monstruos vencidos: ${a.vencidos} de ${MONSTRUOS.length}.</p></section>`;
}

function vistaRetos() {
  const mejores = Object.fromEntries(['flex', 'sent', 'dom'].map((t) => [t, marcaCamara(estado, t)]));
  const rivales = estado.duelos.filter((d) => d.rival && d.camara);
  return `<header><h1>Retos</h1></header>
  ${retoRecibido ? `<section class="tarjeta destacada"><p class="sobre">⚔️ Te retaron</p><h2>${esc(retoRecibido.de)} hizo ${retoRecibido.reps} ${MOVIMIENTOS[retoRecibido.tipo].nombre.toLowerCase()} en 60 s</h2>
    <button class="boton principal" data-accion="duelo" data-v="${retoRecibido.tipo}">Aceptar y superarlo</button><button class="enlace" data-accion="rechazar">Ahora no</button></section>` : ''}
  <div class="columnas"><div><section class="tarjeta"><h2>Duelo de 60 segundos</h2><p>La cámara cuenta tus repeticiones. Después mandas el reto a un amigo.</p>
    ${Object.entries(MOVIMIENTOS).map(([k, m]) => `<button class="boton" data-accion="duelo" data-v="${k}">⚔️ ${m.nombre}${mejores[k] ? ` · tu récord ${mejores[k]}` : ''}</button>`).join('')}
    <form id="pegar" class="fila"><input name="enlace" required placeholder="Pega aquí el reto que te llegó" aria-label="Enlace del reto o grupo"><button class="boton">Abrir</button></form>
    ${rivales.length ? `<h2>Marcador</h2><p>Ganados ${rivales.filter((d) => d.reps > d.rival.reps).length} · perdidos ${rivales.filter((d) => d.reps < d.rival.reps).length} · empates ${rivales.filter((d) => d.reps === d.rival.reps).length}</p>` : ''}
  </section>${seccionAventura()}</div><div>${seccionAmigos()}</div></div>`;
}

/* ---------- Cámara ---------- */
function vistaCamara() {
  const m = MOVIMIENTOS[cam.tipo];
  if (cam.terminado) {
    const rival = cam.rival;
    return `<header><h1>${rival ? (cam.reps > rival.reps ? '¡Ganaste! 🏆' : cam.reps < rival.reps ? 'Esta vez no 💪' : 'Empate 🤝') : 'Tiempo'}</h1></header>
    <section class="tarjeta destacada"><p class="meta-grande">${cam.reps} ${m.nombre.toLowerCase()}</p>${rival ? `<p>${esc(rival.de)}: ${rival.reps}</p>` : ''}
      <button class="boton principal" data-accion="retar">${rival ? 'Devolver el reto' : 'Retar a un amigo'}</button><button class="boton" data-accion="salirCamara">Listo</button></section>`;
  }
  return `<header class="saludo"><div><p class="sobre">${cam.modo === 'duelo' ? 'Duelo de 60 segundos' : 'Contador'}</p><h1>${m.nombre}</h1></div><button class="enlace" data-accion="salirCamara">Salir</button></header>
    <p class="nota">${m.consejo}</p>
    <div class="visor"><video id="video" playsinline muted></video><canvas id="lienzo"></canvas><div class="marcador"><b id="cuenta">${cam.reps}</b><span id="tiempo"></span></div></div>
    <p id="estado-camara" class="pista" role="status">Preparando…</p>
    ${cam.modo === 'duelo' ? '<p class="pista">En los duelos solo cuenta la cámara.</p>' : '<div class="fila"><button class="boton" data-accion="ajustar" data-v="-1">−1</button><button class="boton" data-accion="ajustar" data-v="1">+1 a mano</button></div>'}
    <button class="boton principal" data-accion="${cam.modo === 'duelo' && !cam.fin ? 'comenzar' : 'terminarCamara'}">${cam.modo === 'duelo' && !cam.fin ? 'Comenzar los 60 s' : 'Terminar'}</button>`;
}
function ponerCuenta(n) {
  cam.reps = Math.max(0, n);
  const el = $('#cuenta');
  if (el) el.textContent = cam.reps;
}
function abrirCamara(tipo, modo) {
  cam = { tipo, modo, reps: 0, base: 0, leidas: 0, fin: 0, terminado: false, manual: false, rival: modo === 'duelo' && retoRecibido?.tipo === tipo ? retoRecibido : null };
  if (cam.rival) retoRecibido = null;
  ir('camara');
  Camara.iniciar($('#video'), $('#lienzo'), tipo, (leidas) => {
    // Antes de partir el duelo no se cuenta
    if (cam.modo !== 'duelo' || cam.fin) ponerCuenta(cam.reps + leidas - cam.leidas);
    cam.leidas = leidas;
  }, (texto) => { const el = $('#estado-camara'); if (el) el.textContent = texto; });
}
function terminarCamara() {
  if (!cam || cam.terminado) return;
  Camara.parar();
  if (cam.modo === 'serie') { const n = cam.reps; cam = null; ir('sesion'); if (n && $('#reps')) $('#reps').value = n; return; }
  cam.terminado = true;
  if (cam.reps > 0) {
    estado.duelos.push({ fecha: fechaISO(), tipo: cam.tipo, reps: cam.reps, camara: !cam.manual, ...(cam.rival ? { rival: { de: cam.rival.de, reps: cam.rival.reps } } : {}) });
    guardar(); publicar();
  }
  pitar(); pintar();
}
setInterval(() => {
  if (vista !== 'camara' || !cam?.fin || cam.terminado) return;
  const quedan = Math.ceil((cam.fin - Date.now()) / 1000);
  if (quedan <= 0) return terminarCamara();
  const el = $('#tiempo');
  if (el) el.textContent = quedan + ' s';
}, 250);

const ACC_EXTRA = {
  duelo: (b) => abrirCamara(b.dataset.v, 'duelo'),
  camaraSerie: (b) => abrirCamara(b.dataset.v, 'serie'),
  comenzar(b) {
    try { audio ||= new AudioContext(); } catch { audio = null; }
    ponerCuenta(0); cam.fin = Date.now() + 60000;
    b.dataset.accion = 'terminarCamara'; b.textContent = 'Terminar';
  },
  ajustar(b) { if (cam.modo === 'duelo') return; cam.manual = true; ponerCuenta(cam.reps + +b.dataset.v); },
  terminarCamara,
  salirCamara() { const serie = cam?.modo === 'serie'; Camara.parar(); cam = null; ir(serie ? 'sesion' : 'retos'); },
  rechazar() { retoRecibido = null; pintar(); },
  retar() {
    const apodo = estado.apodo || estado.perfil.nombre;
    compartir(`${apodo} te reta: ${cam.reps} ${MOVIMIENTOS[cam.tipo].nombre.toLowerCase()} en 60 s. ¿Puedes más?`, enlaceApp({ reto: cam.tipo, reps: cam.reps, de: apodo }));
  },
  crearGrupo() { estado.grupo = Social.codigoNuevo(); guardar(); conectarGrupo(); pintar(); },
  invitar() { compartir('Entrena conmigo en Ascenso. Entra a mi grupo:', enlaceApp({ grupo: estado.grupo })); },
  saludar(b) {
    if (Date.now() - (ACC_EXTRA.ultimo || 0) < 5000) return aviso('Espera un poco antes de otro mensaje.');
    ACC_EXTRA.ultimo = Date.now();
    Social.saludar(estado.grupo, (estado.apodo || estado.perfil.nombre).slice(0, 16), +b.dataset.v).catch(() => aviso('No se pudo enviar.'));
  },
  salirGrupo() {
    if (!confirm('¿Salir del grupo?')) return;
    Social.salir(estado.grupo).catch(() => {});
    estado.grupo = ''; guardar(); pintar();
  },
  async borrarFoto(b) { if (confirm('¿Borrar esta foto?')) { await opFotos('readwrite', (s) => s.delete(+b.dataset.v)); cargarFotos(); } }
};

// Enlaces: ?reto=flex&reps=12&de=Apodo  o  ?grupo=CODIGO
function leerEnlace(consulta = location.search) {
  const q = new URLSearchParams(consulta);
  const tipo = q.get('reto'), reps = Math.round(+q.get('reps'));
  if (MOVIMIENTOS[tipo] && reps > 0 && reps < 1000) retoRecibido = { tipo, reps, de: (q.get('de') || 'Un amigo').slice(0, 16) };
  const g = (q.get('grupo') || '').toUpperCase();
  const invitado = /^[A-Z0-9]{8}$/.test(g) ? g : '';
  if (consulta === location.search && location.search) history.replaceState(null, '', location.pathname);
  return invitado;
}
