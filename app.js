// Pantallas y eventos de Ascenso.
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const fechaLarga = (f) => deISO(f).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

function leer(clave) { try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; } }
let estado = { ...estadoVacio(), ...(leer(CLAVE) || {}) };
let activa = leer(CLAVE + '-activa'); // entrenamiento en curso
let vista = 'hoy';
let reloj = null; // { fin, total, tipo }
let audio = null;

const guardar = () => { localStorage.setItem(CLAVE, JSON.stringify(estado)); publicar(); };
const guardarActiva = () => activa ? localStorage.setItem(CLAVE + '-activa', JSON.stringify(activa)) : localStorage.removeItem(CLAVE + '-activa');
const dia = (f = fechaISO()) => (estado.dias[f] ||= { agua: 0, sueno: 0, comidas: {} });
const textoMeta = (item) => `${item.series} × ${EJ[item.id].tipo === 'seg' ? (item.meta >= 120 ? Math.round(item.meta / 60) + ' min' : item.meta + ' s') : item.meta + ' reps'}`;

function aviso(texto) {
  const t = $('#aviso');
  t.textContent = texto;
  t.classList.add('ver');
  clearTimeout(aviso.id);
  aviso.id = setTimeout(() => t.classList.remove('ver'), 3200);
}

/* ---------- Pantallas ---------- */

const opciones = (nombre, valor, lista) => `<div class="opciones">${lista.map(([v, t]) => `<label><input type="radio" name="${nombre}" value="${v}" ${String(v) === String(valor) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;

function formPerfil(p = {}) {
  return `<form id="perfil">
    <label class="campo">Nombre<input name="nombre" required maxlength="20" placeholder="Tu nombre" value="${esc(p.nombre)}"></label>
    <label class="campo">Apodo para tus amigos<input name="apodo" maxlength="16" value="${esc(estado.apodo)}" placeholder="opcional"></label>
    <div class="trio">
      <label class="campo">Edad<input name="edad" type="number" min="13" max="19" required value="${p.edad || ''}"></label>
      <label class="campo">Peso (kg)<input name="peso" type="number" min="30" max="150" step="0.5" value="${p.peso || ''}" placeholder="opcional"></label>
      <label class="campo">Estatura (cm)<input name="estatura" type="number" min="130" max="210" value="${p.estatura || ''}" placeholder="opcional"></label>
    </div>
    <fieldset><legend>¿Dónde vas a entrenar?</legend>${opciones('equipo', p.equipo || 'casa', [['casa', 'En casa sin equipos'], ['mancuernas', 'Casa con mancuernas'], ['gimnasio', 'Gimnasio']])}</fieldset>
    <fieldset><legend>Días por semana</legend>${opciones('dias', p.dias || 3, [[3, '3 días'], [4, '4 días'], [5, '5 días']])}</fieldset>
    <fieldset><legend>Experiencia</legend>${opciones('nivel', p.nivel || 'principiante', [['principiante', 'Estoy empezando'], ['intermedio', 'Entreno hace más de 6 meses']])}</fieldset>
    <button class="boton principal">${p.nombre ? 'Guardar cambios' : 'Armar mi plan'}</button>
  </form>`;
}

function vistaBienvenida() {
  return `<header class="portada"><p class="sobre">Ascenso</p><h1>Cada semana un poco más arriba.</h1><p>Responde esto y queda armado tu plan de entrenamiento y comidas.</p></header>
  <section class="tarjeta">${formPerfil()}</section>
  <p class="nota">Antes de partir: si tienes alguna lesión o condición de salud, que tu papá o mamá lo consulte con un médico.</p>`;
}

function chipsMusculos(ids) {
  const ms = [...new Set(ids.flatMap((id) => EJ[id].m))];
  return { ms, html: `<ul class="chips">${ms.map((m) => `<li>${MUSCULOS[m]}</li>`).join('')}</ul>` };
}

function filaEjercicio(item) {
  const ej = EJ[item.id];
  return `<li><details><summary><span class="ej-nombre">${ej.nombre}</span><span class="ej-meta">${textoMeta(item)}${item.peso ? ` · ${item.peso} kg` : ''}</span></summary>
    <div class="detalle">${svgFigura(ej.fig)}<div><ol>${ej.pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
    <a class="enlace" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('técnica correcta ' + ej.nombre)}">Buscar video de la técnica</a>
    ${item.nota ? `<p class="pista">${item.nota}</p>` : ''}</div></div></details></li>`;
}

function contadores(f) {
  const d = dia(f);
  const meta = metaAgua(estado);
  return `<section class="tarjeta"><h2>Agua y sueño</h2>
    <p class="pista">Anótalo con − y +. Se guarda solo. Meta: ${meta} vasos y 8 horas o más; cumplirla te acerca a medallas.</p>
    <div class="contador"><span>💧 Agua <b>${d.agua}</b> / ${meta} vasos ${d.agua >= meta ? '✅' : ''}</span><span class="botones"><button data-accion="agua" data-v="-1" aria-label="Quitar un vaso">−</button><button data-accion="agua" data-v="1" aria-label="Sumar un vaso">+</button></span></div>
    <div class="contador"><span>😴 Sueño <b>${d.sueno}</b> h ${d.sueno >= 8 ? '✅' : ''}</span><span class="botones"><button data-accion="sueno" data-v="-0.5" aria-label="Media hora menos">−</button><button data-accion="sueno" data-v="0.5" aria-label="Media hora más">+</button></span></div>
  </section>`;
}

function vistaHoy() {
  const hoy = fechaISO();
  const r = resumen(estado);
  const plan = planDe(estado, hoy);
  const hecho = entrenoEn(estado, hoy);
  const consejo = CONSEJOS[deISO(hoy).getDate() % CONSEJOS.length];
  let cuerpo;
  if (activa) {
    cuerpo = `<section class="tarjeta destacada"><h2>Tienes un entrenamiento a medias</h2><p>${activa.plan.nombre}</p><button class="boton principal" data-accion="seguir">Continuar</button><button class="boton" data-accion="descartar">Descartar</button></section>`;
  } else if (hecho) {
    cuerpo = `<section class="tarjeta destacada"><h2>Listo por hoy 💪</h2><p>Ahora toca comer bien y dormir. Ahí es donde creces.</p></section>`;
  } else if (plan) {
    const { ms, html } = chipsMusculos(plan.ejercicios.map((x) => x.id));
    cuerpo = `<section class="tarjeta destacada"><p class="sobre">Hoy toca</p><h2>${plan.nombre}</h2><p>${plan.foco}</p>
      ${svgCuerpo(Object.fromEntries(ms.map((m) => [m, 1])))}${html}
      ${plan.descarga ? '<p class="pista">Semana suave: menos series para recuperar y volver más fuerte.</p>' : ''}
      <button class="boton principal" data-accion="empezar">Empezar entrenamiento</button></section>
      <section class="tarjeta"><h2>Ejercicios de hoy</h2><ul class="lista">${plan.ejercicios.map(filaEjercicio).join('')}</ul></section>`;
  } else {
    // Próximo día con entrenamiento, para que un descanso no parezca una app vacía.
    const i = [1, 2, 3, 4, 5, 6, 7].find((n) => rutinaDe(estado, sumarDias(hoy, n)));
    const proximo = planDe(estado, sumarDias(hoy, i));
    const cuando = i === 1 ? 'mañana' : `el ${fechaLarga(sumarDias(hoy, i)).split(',')[0]}`;
    const sigue = `<section class="tarjeta"><h2>Lo que viene ${cuando}: ${proximo.nombre}</h2><p>${proximo.foco}</p><ul class="lista">${proximo.ejercicios.map(filaEjercicio).join('')}</ul></section>`;
    cuerpo = (estado.sesiones.length
      ? `<section class="tarjeta destacada"><p class="sobre">Hoy toca</p><h2>Descanso</h2><p>Camina, juega o anda en bici si quieres. Los músculos se arman descansando.</p>
        <button class="boton" data-accion="empezar" data-clave="cardio">Quiero hacer cardio suave igual</button></section>`
      : `<section class="tarjeta destacada"><p class="sobre">Tu plan está listo</p><h2>Empieza ${cuando}</h2><p>Según tu semana, hoy es descanso. Si quieres partir ya, haz tu primer entrenamiento hoy y ${cuando} ve con calma.</p>
        <button class="boton principal" data-accion="empezar" data-clave="${SEMANAS[estado.perfil.dias].find(Boolean)}">Hacer mi primer entrenamiento hoy</button></section>`) + sigue;
  }
  return `<header class="saludo"><div><p class="sobre">${fechaLarga(hoy)}</p><h1>Hola, ${esc(estado.perfil.nombre)}</h1></div>
    <div class="marcas"><span title="Racha">🔥 <b>${r.racha}</b></span><span title="Nivel">Nivel <b>${r.nivel}</b></span></div></header>
    <div class="barra" role="progressbar" aria-label="Puntos para el siguiente nivel"><i style="width:${Math.round(100 * (r.xp - r.xpBase) / (r.xpSiguiente - r.xpBase))}%"></i></div>
    <div class="columnas"><div>${cuerpo}</div><div>${contadores(hoy)}<p class="consejo">${consejo}</p></div></div>`;
}

function vistaPlan() {
  const hoy = fechaISO();
  const lunes = lunesDe(hoy);
  return `<header><h1>Tu semana</h1><p>Semana ${semanaDelPlan(estado, hoy)} del plan${esDescarga(estado, hoy) ? ' · semana suave' : ''}</p></header>
  <div class="rejilla">${DIAS_CORTOS.map((n, i) => {
    const f = sumarDias(lunes, i);
    const plan = planDe(estado, f);
    const ok = entrenoEn(estado, f);
    return `<section class="tarjeta ${f === hoy ? 'destacada' : ''}"><p class="sobre">${n} ${deISO(f).getDate()} ${ok ? '· ✅ hecho' : ''}</p>
      <h2>${plan ? plan.nombre : 'Descanso'}</h2><p>${plan ? plan.foco : 'Recuperación'}</p>
      ${plan ? `<details><summary>Ver ejercicios</summary><ul class="lista">${plan.ejercicios.map(filaEjercicio).join('')}</ul></details>` : ''}</section>`;
  }).join('')}</div>`;
}

function vistaComida() {
  const hoy = fechaISO();
  const entrena = !!rutinaDe(estado, hoy);
  const d = dia(hoy);
  return `<header><h1>Qué comer hoy</h1><p>${entrena ? 'Día de entrenamiento: un poco más de arroz, fideos, papa o pan.' : 'Día de descanso: come igual de completo.'}</p></header>
  <div class="columnas"><div class="tarjeta"><ul class="comidas">${Object.entries(COMIDAS).map(([k, c]) => `<li><label><input type="checkbox" data-comida="${k}" ${d.comidas[k] ? 'checked' : ''}><span><small>${c.hora} · ${c.nombre}</small>${comidaDe(hoy, k)}</span></label></li>`).join('')}</ul></div>
  <div><section class="tarjeta"><h2>Tu plato de almuerzo y cena</h2>
    <div class="plato" style="--verd:${entrena ? 33 : 50};--prot:${entrena ? 25 : 25}" role="img" aria-label="Proporciones del plato"></div>
    <ul class="leyenda"><li><i class="c1"></i>Verduras: ${entrena ? 'un tercio' : 'la mitad'}</li><li><i class="c2"></i>Proteína (pollo, pescado, huevo, legumbres, carne): un cuarto</li><li><i class="c3"></i>Arroz, fideos, papa o pan: el resto</li></ul></section>
    <section class="tarjeta"><h2>Reglas simples</h2><ul class="puntos"><li>No te saltes comidas ni hagas dietas: estás creciendo.</li><li>Sin suplementos, quemadores ni bebidas energéticas.</li><li>Agua antes, durante y después de entrenar.</li><li>Si tienes alergias o algo no te cae bien, cámbialo y coméntalo en casa.</li></ul></section></div></div>`;
}

function barrasSemanales() {
  const lunes = lunesDe(fechaISO());
  const semanas = Array.from({ length: 8 }, (_, i) => {
    const ini = sumarDias(lunes, (i - 7) * 7);
    const fin = sumarDias(ini, 6);
    return { ini, n: estado.sesiones.filter((s) => s.fecha >= ini && s.fecha <= fin).length };
  });
  const max = Math.max(estado.perfil.dias, ...semanas.map((s) => s.n));
  return `<div class="barras">${semanas.map((s) => `<div><span>${s.n || ''}</span><i style="height:${100 * s.n / max}%"></i><small>${deISO(s.ini).getDate()}/${deISO(s.ini).getMonth() + 1}</small></div>`).join('')}</div>`;
}

function linea(valores) {
  if (valores.length < 2) return '';
  const min = Math.min(...valores), max = Math.max(...valores);
  const pts = valores.map((v, i) => `${4 + 192 * i / (valores.length - 1)},${max === min ? 25 : 45 - 40 * (v - min) / (max - min)}`);
  return `<svg class="linea" viewBox="0 0 200 50" aria-hidden="true"><polyline points="${pts.join(' ')}"/></svg>`;
}

function marcas() {
  const por = {};
  for (const s of estado.sesiones) for (const x of s.ejercicios) {
    if (!x.series.length || x.id === 'trote') continue;
    const valor = Math.max(...x.series.map((y) => usaPeso(x.id) && y.peso ? +y.peso : y.reps));
    (por[x.id] ||= []).push(valor);
  }
  const filas = Object.entries(por).map(([id, v]) => `<li><span>${EJ[id].nombre}<small>Mejor: ${Math.max(...v)} ${usaPeso(id) ? 'kg' : EJ[id].tipo === 'seg' ? 's' : 'reps'}</small></span>${linea(v.slice(-12))}</li>`);
  return filas.length ? `<ul class="records">${filas.join('')}</ul>` : '<p>Termina tu primer entrenamiento y aquí aparecen tus marcas.</p>';
}

function vistaProgreso() {
  const r = resumen(estado);
  const eq = equilibrio(estado);
  const tope = Math.max(6, ...Object.values(eq));
  const flojos = Object.entries(eq).filter(([, v]) => !v).map(([m]) => MUSCULOS[m]);
  return `<header><h1>Tu progreso</h1></header>
  <div class="cifras"><div><b>${r.sesiones}</b>entrenamientos</div><div><b>${r.racha}</b>racha actual</div><div><b>${r.mejorRacha}</b>mejor racha</div><div><b>${r.xp}</b>puntos</div></div>
  <div class="columnas"><div>
    ${seccionTransformaciones()}
    ${seccionRangos()}
    ${seccionFotos()}
    <section class="tarjeta"><h2>Entrenamientos por semana</h2>${barrasSemanales()}</section>
    <section class="tarjeta"><h2>Equilibrio de los últimos 7 días</h2>${svgCuerpo(Object.fromEntries(Object.entries(eq).map(([m, v]) => [m, v / tope])))}
      <p>${!r.sesiones ? 'Se irá pintando con lo que entrenes.' : flojos.length ? 'Sin trabajar esta semana: ' + flojos.join(', ') + '.' : 'Trabajaste todo el cuerpo. Muy bien.'}</p></section>
  </div><div>
    <section class="tarjeta"><h2>Tus marcas</h2>${marcas()}</section>
    <section class="tarjeta"><h2>Prueba mensual</h2><p>Mídete cada 4 semanas, con buena técnica.</p>
      <form id="prueba" class="fila"><select name="tipo" aria-label="Prueba">${Object.entries(PRUEBAS).map(([k, p]) => `<option value="${k}">${p.nombre}</option>`).join('')}</select><input name="valor" type="number" min="1" max="1000" required placeholder="Resultado" aria-label="Resultado"><button class="boton">Anotar</button></form>
      <ul class="records">${Object.entries(PRUEBAS).map(([k, p]) => { const v = estado.pruebas.filter((x) => x.tipo === k).map((x) => x.valor); return v.length ? `<li><span>${p.nombre}<small>Primera ${v[0]} → ahora ${v.at(-1)} ${p.unidad}</small></span>${linea(v)}</li>` : ''; }).join('')}</ul></section>
    <section class="tarjeta"><h2>Medallas</h2><ul class="medallas">${MEDALLAS.map((m) => `<li class="${m.ok(r) ? '' : 'bloqueada'}"><span>${m.ico}</span><b>${m.nombre}</b><small>${m.desc}</small></li>`).join('')}</ul></section>
  </div></div>`;
}

function vistaYo() {
  return `<header><h1>Tus datos</h1></header><div class="columnas"><section class="tarjeta">${formPerfil(estado.perfil)}</section>
  <section class="tarjeta"><h2>Respaldo</h2><p>Tu avance se guarda solo en este aparato. Para pasarlo del celular al PC, descarga el archivo y cárgalo en el otro. Las fotos no van en el respaldo.</p>
    <button class="boton" data-accion="exportar">Descargar respaldo</button>
    <label class="boton">Cargar respaldo<input type="file" id="importar" accept=".json,application/json" hidden></label>
    <button class="boton peligro" data-accion="borrar">Borrar todo</button></section></div>`;
}

/* ---------- Entrenamiento en curso ---------- */

const camaraDe = (id) => ['flexRodillas', 'flex', 'flexDecl', 'flexDiam'].includes(id) ? 'flex' : ['sent', 'sentPausa', 'goblet', 'sentBarra'].includes(id) ? 'sent' : '';

function vistaSesion() {
  const { plan, i, hechas } = activa;
  if (i >= plan.ejercicios.length) {
    return `<header><h1>¡Terminaste!</h1><p>Estira y cuéntame cómo estuvo.</p></header>
    <section class="tarjeta"><h2>Vuelta a la calma</h2><ul class="puntos">${VUELTA_CALMA.map((x) => `<li>${x}</li>`).join('')}</ul></section>
    <section class="tarjeta"><h2>¿Cómo se sintió?</h2><div class="esfuerzos">
      <button class="boton" data-accion="cerrar" data-v="facil">😎 Fácil</button><button class="boton" data-accion="cerrar" data-v="justo">💪 Justo</button><button class="boton" data-accion="cerrar" data-v="duro">🥵 Muy duro</button></div>
      <button class="enlace" data-accion="anterior">Volver al último ejercicio</button></section>`;
  }
  const item = plan.ejercicios[i];
  const ej = EJ[item.id];
  const series = hechas[i];
  const completo = series.length >= item.series;
  const seg = ej.tipo === 'seg';
  return `<header class="saludo"><div><p class="sobre">Ejercicio ${i + 1} de ${plan.ejercicios.length}</p><h1>${ej.nombre}</h1></div><button class="enlace" data-accion="pausar">Salir</button></header>
  <div class="barra"><i style="width:${100 * i / plan.ejercicios.length}%"></i></div>
  ${i === 0 && !series.length ? `<details class="tarjeta" open><summary>Primero calienta</summary><ul class="puntos">${CALENTAMIENTO.map((x) => `<li>${x}</li>`).join('')}</ul></details>` : ''}
  <div class="columnas"><section class="tarjeta">${svgFigura(ej.fig)}<ol class="puntos">${ej.pasos.map((p) => `<li>${p}</li>`).join('')}</ol>${chipsMusculos([item.id]).html}</section>
  <section class="tarjeta destacada"><p class="meta-grande">${textoMeta(item)}</p>${item.nota ? `<p class="pista">${item.nota}</p>` : ''}
    <ul class="series">${series.map((s, n) => `<li>✅ Serie ${n + 1}: ${s.reps} ${seg ? 's' : 'reps'}${s.peso ? ` · ${s.peso} kg` : ''}</li>`).join('')}</ul>
    <div id="reloj" class="reloj" hidden></div>
    ${completo ? `<button class="boton principal" data-accion="siguiente">${i + 1 < plan.ejercicios.length ? 'Siguiente ejercicio' : 'Terminar'}</button>` : `
    <div class="fila">
      <label class="campo">${seg ? 'Segundos' : 'Reps que hiciste'}<input id="reps" type="number" min="1" max="3600" value="${item.meta}"></label>
      ${item.conPeso ? `<label class="campo">Peso (kg)<input id="peso" type="number" min="0" max="200" step="0.5" value="${series.at(-1)?.peso ?? item.peso ?? ''}"></label>` : ''}
    </div>
    ${seg ? '<button class="boton" data-accion="cronometro">Iniciar cronómetro</button>' : ''}
    ${camaraDe(item.id) ? `<button class="boton" data-accion="camaraSerie" data-v="${camaraDe(item.id)}">📷 Contar con la cámara</button>` : ''}
    <button class="boton principal" data-accion="serie">Serie ${series.length + 1} hecha</button>`}
    <div class="pie-sesion">${i ? '<button class="enlace" data-accion="anterior">Anterior</button>' : '<span></span>'}<button class="enlace" data-accion="dolor">Me duele algo</button>${completo ? '' : '<button class="enlace" data-accion="siguiente">Saltar</button>'}</div>
  </section></div>`;
}

/* ---------- Reloj ---------- */

function pitar() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 880; g.gain.value = .15;
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + .4);
}

function iniciarReloj(segundos, tipo) {
  try { audio ||= new AudioContext(); } catch { audio = null; }
  reloj = { fin: Date.now() + segundos * 1000, tipo };
  tic();
}

function tic() {
  const el = $('#reloj');
  if (!reloj) { if (el) el.hidden = true; return; }
  const quedan = Math.ceil((reloj.fin - Date.now()) / 1000);
  if (quedan <= 0) {
    const tipo = reloj.tipo;
    reloj = null;
    pitar();
    if (tipo === 'trabajo') registrarSerie(); else { aviso('Descanso listo. ¡Vamos!'); tic(); }
    return;
  }
  if (!el) return;
  el.hidden = false;
  const t = `${Math.floor(quedan / 60)}:${String(quedan % 60).padStart(2, '0')}`;
  el.innerHTML = `<small>${reloj.tipo === 'descanso' ? 'Descansa' : 'Aguanta'}</small><b>${t}</b><button class="enlace" data-accion="parar">${reloj.tipo === 'descanso' ? 'Saltar descanso' : 'Detener'}</button>`;
}
setInterval(() => reloj && tic(), 250);

function registrarSerie() {
  if (!activa || activa.i >= activa.plan.ejercicios.length) return;
  const item = activa.plan.ejercicios[activa.i];
  const series = activa.hechas[activa.i];
  if (series.length >= item.series) return;
  const reps = Math.round(+$('#reps')?.value);
  if (!(reps > 0)) return aviso('Anota cuántas hiciste.');
  const peso = +$('#peso')?.value || null;
  series.push({ reps, peso });
  guardarActiva();
  const quedaAlgo = series.length < item.series || activa.i + 1 < activa.plan.ejercicios.length;
  pintar();
  if (quedaAlgo) iniciarReloj(75, 'descanso');
}

function cerrarSesion(esfuerzo) {
  const { plan, hechas, fecha } = activa;
  const ejercicios = plan.ejercicios.map((x, n) => ({ id: x.id, series: hechas[n] })).filter((x) => x.series.length);
  if (!ejercicios.length) { activa = null; guardarActiva(); aviso('No registraste series, así que no se guardó.'); return ir('hoy'); }
  const antes = MEDALLAS.filter((m) => m.ok(resumen(estado))).map((m) => m.id);
  const subidas = guardarSesion(estado, { fecha, clave: plan.clave, esfuerzo, ejercicios }, plan);
  const nueva = MEDALLAS.find((m) => m.ok(resumen(estado)) && !antes.includes(m.id));
  activa = null; reloj = null;
  guardar(); guardarActiva();
  ir('hoy');
  aviso(subidas.length ? `¡Subiste de nivel! La próxima: ${subidas.join(', ')}` : nueva ? `Medalla nueva: ${nueva.ico} ${nueva.nombre}` : 'Guardado. +100 puntos');
}

/* ---------- Navegación y eventos ---------- */

function pintar() {
  const sin = !estado.perfil;
  $('#menu').hidden = sin || vista === 'sesion' || vista === 'camara';
  if (vista !== 'camara') Camara.parar();
  $('#app').innerHTML = sin ? vistaBienvenida() : { hoy: vistaHoy, plan: vistaPlan, comida: vistaComida, progreso: vistaProgreso, yo: vistaYo, sesion: vistaSesion, retos: vistaRetos, camara: vistaCamara }[vista]();
  document.querySelectorAll('#menu button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.vista === vista));
  tic();
}
function ir(v) { if (v === 'retos' && !Social.cortes.length) conectarGrupo(); vista = v; pintar(); scrollTo(0, 0); }

const ACCIONES = {
  empezar(b) {
    const plan = planDe(estado, fechaISO(), b.dataset.clave);
    activa = { fecha: fechaISO(), plan, i: 0, hechas: plan.ejercicios.map(() => []) };
    guardarActiva(); ir('sesion');
  },
  seguir: () => ir('sesion'),
  descartar() { if (confirm('¿Descartar este entrenamiento?')) { activa = null; guardarActiva(); pintar(); } },
  pausar() { reloj = null; ir('hoy'); },
  serie: registrarSerie,
  cronometro() { const s = +$('#reps').value; if (s > 0) iniciarReloj(s, 'trabajo'); },
  parar() { reloj = null; tic(); },
  siguiente() { activa.i++; reloj = null; guardarActiva(); ir('sesion'); },
  anterior() { activa.i--; reloj = null; guardarActiva(); ir('sesion'); },
  dolor() { reloj = null; tic(); alert('Para este ejercicio.\n\nSi es un dolor agudo, en una articulación o no se pasa, no sigas entrenando y avisa a tu papá o mamá.\n\nSi es solo el ardor normal del esfuerzo, descansa un poco y sigue con buena técnica.'); },
  cerrar: (b) => cerrarSesion(b.dataset.v),
  agua(b) { const d = dia(); d.agua = Math.max(0, Math.min(20, d.agua + +b.dataset.v)); guardar(); pintar(); },
  sueno(b) { const d = dia(), v = +b.dataset.v; d.sueno = !d.sueno && v > 0 ? 8 : Math.max(0, Math.min(14, d.sueno + v)); guardar(); pintar(); },
  exportar() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(estado)], { type: 'application/json' }));
    a.download = `ascenso-respaldo-${fechaISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  borrar() { if (confirm('Se borra todo tu avance y tus fotos en este aparato. ¿Seguro?')) { indexedDB.deleteDatabase('ascenso-fotos'); localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE + '-activa'); location.reload(); } }
};

document.addEventListener('click', (ev) => {
  const nav = ev.target.closest('[data-vista]');
  if (nav) return ir(nav.dataset.vista);
  const b = ev.target.closest('[data-accion]');
  if (b) ACCIONES[b.dataset.accion](b);
});

document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = Object.fromEntries(new FormData(ev.target));
  if (ev.target.id === 'perfil') {
    const nuevo = !estado.perfil;
    estado.perfil = { nombre: f.nombre.trim(), edad: +f.edad, peso: +f.peso || null, estatura: +f.estatura || null, equipo: f.equipo, dias: +f.dias, nivel: f.nivel, inicio: estado.perfil?.inicio || fechaISO() };
    estado.apodo = f.apodo.trim();
    guardar(); ir(retoRecibido ? 'retos' : 'hoy');
    aviso(nuevo ? 'Tu plan está listo' : 'Cambios guardados');
  } else if (ev.target.id === 'pegar') {
    const enlace = f.enlace.match(/\?[^\s]+/)?.[0];
    retoRecibido = null;
    const grupo = enlace ? leerEnlace(enlace) : '';
    if (grupo) { estado.grupo = grupo; guardar(); conectarGrupo(); }
    else if (!retoRecibido) return aviso('No encontré un reto en ese texto.');
    document.activeElement.blur(); pintar(); scrollTo(0, 0);
  } else if (ev.target.id === 'unirse') {
    const codigo = f.codigo.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(codigo)) return aviso('El código son 8 letras o números.');
    estado.grupo = codigo; guardar(); conectarGrupo(); pintar();
  } else if (ev.target.id === 'prueba') {
    estado.pruebas.push({ fecha: fechaISO(), tipo: f.tipo, valor: +f.valor });
    guardar(); pintar(); aviso('Prueba anotada');
  }
});

document.addEventListener('change', async (ev) => {
  const c = ev.target.dataset.comida;
  if (c) { dia().comidas[c] = ev.target.checked; return guardar(); }
  if (ev.target.id === 'foto' && ev.target.files[0]) {
    try {
      const img = await reducir(ev.target.files[0]);
      await opFotos('readwrite', (s) => s.add({ fecha: fechaISO(), img }));
      await cargarFotos(); aviso('Foto guardada en este teléfono');
    } catch { aviso('No se pudo guardar la foto.'); }
    return;
  }
  if (ev.target.id === 'importar' && ev.target.files[0]) {
    try {
      const datos = JSON.parse(await ev.target.files[0].text());
      if (!datos.perfil || !Array.isArray(datos.sesiones)) throw new Error();
      if (!confirm('Esto reemplaza el avance de este aparato. ¿Continuar?')) return;
      estado = { ...estadoVacio(), ...datos };
      guardar(); ir('hoy'); aviso('Respaldo cargado');
    } catch { aviso('Ese archivo no es un respaldo de Ascenso.'); }
  }
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
Object.assign(ACCIONES, ACC_EXTRA);
const invitacion = leerEnlace();
if (invitacion) { estado.grupo = invitacion; guardar(); }
if ((retoRecibido || invitacion) && estado.perfil) vista = 'retos';
pintar();
conectarGrupo();
cargarFotos();
