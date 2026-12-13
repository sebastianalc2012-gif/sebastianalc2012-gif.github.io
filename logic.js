// Lógica sin pantalla: fechas, plan del día, progresión, racha y puntos.
const CLAVE = 'ascenso-v1';

const fechaISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deISO = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const sumarDias = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return fechaISO(d); };
const diaSemana = (s) => (deISO(s).getDay() + 6) % 7; // 0 = lunes
const lunesDe = (s) => sumarDias(s, -diaSemana(s));

const estadoVacio = () => ({ perfil: null, sesiones: [], niveles: {}, dias: {}, pruebas: [], subidas: 0, duelos: [], apodo: '', grupo: '' });

const rutinaDe = (estado, fecha) => SEMANAS[estado.perfil.dias][diaSemana(fecha)];

const semanaDelPlan = (estado, fecha) => Math.round((deISO(lunesDe(fecha)) - deISO(lunesDe(estado.perfil.inicio))) / 6048e5) + 1;
const esDescarga = (estado, fecha) => semanaDelPlan(estado, fecha) % 5 === 0;

const CON_PESO = ['pressMan', 'pressBanca', 'pressHom', 'elevLat', 'remoMan', 'jalon', 'remoMaq', 'curl', 'triceps', 'goblet', 'sentBarra', 'rumano'];
const usaPeso = (id) => CON_PESO.includes(id);

// Último registro de un ejercicio
function ultimoDe(estado, id) {
  for (let i = estado.sesiones.length - 1; i >= 0; i--) {
    const x = estado.sesiones[i].ejercicios.find((y) => y.id === id);
    if (x && x.series.length) return { ...x, esfuerzo: estado.sesiones[i].esfuerzo };
  }
  return null;
}

const escaleraDe = (estado, puesto) => puesto.startsWith('core:') ? CORE[puesto.slice(5)] : ESCALERAS[estado.perfil.equipo][puesto];

// Lista de ejercicios de un día, con series, meta y peso sugerido.
function planDe(estado, fecha, clave = rutinaDe(estado, fecha)) {
  if (!clave) return null;
  const r = RUTINAS[clave];
  const p = estado.perfil;
  let series = p.nivel === 'intermedio' ? 3 : 2;
  if (p.nivel === 'principiante' && semanaDelPlan(estado, fecha) > 2) series = 3;
  if (esDescarga(estado, fecha)) series = 2;

  const puestos = r.fijos ? r.fijos.map((id) => ({ puesto: null, id })) : r.puestos.map((puesto) => {
    const esc = escaleraDe(estado, puesto);
    const nivel = Math.min(estado.niveles[`${p.equipo}:${puesto}`] || 0, esc.length - 1);
    return { puesto, id: esc[nivel] };
  });

  return {
    clave, nombre: r.nombre, foco: r.foco, descarga: esDescarga(estado, fecha),
    ejercicios: puestos.map(({ puesto, id }) => {
      const ej = EJ[id];
      const [min, max] = ej.rango;
      const ant = ultimoDe(estado, id);
      let meta = min;
      let peso = ant?.series.at(-1)?.peso ?? null;
      let nota = '';
      if (ant) {
        const peor = Math.min(...ant.series.map((s) => s.reps));
        const paso = ej.tipo === 'seg' ? 5 : 1;
        if (ant.esfuerzo === 'duro') { meta = Math.max(min, Math.min(max, peor)); nota = 'Repite la meta: la última vez fue muy duro.'; }
        else if (peor >= max && peso) { meta = min; peso = +peso + 2.5; nota = 'Sube un poco el peso y vuelve a menos repeticiones.'; }
        else if (peor < min && peso) { peso = Math.max(0, +peso - 2.5); meta = min; nota = 'Baja un poco el peso y cuida la técnica.'; }
        else { meta = Math.max(min, Math.min(max, peor + paso)); if (peor >= min && meta > peor) nota = `La última vez: ${peor}. Hoy busca un poco más.`; }
      }
      if (!ant && usaPeso(id)) nota = `Primera vez: parte con poco peso, uno con el que hagas ${min} repeticiones y te sobren 3. No pruebes tu máximo.`;
      return { puesto, id, series: id === 'trote' ? 1 : series, meta, peso, nota, conPeso: usaPeso(id) };
    })
  };
}

// Guarda la sesión y sube de variante cuando se llega al máximo en todas las series sin sufrir.
function guardarSesion(estado, sesion, plan) {
  estado.sesiones.push(sesion);
  const subidas = [];
  if (plan.descarga || sesion.esfuerzo === 'duro') return subidas;
  for (const item of plan.ejercicios) {
    if (!item.puesto) continue;
    const esc = escaleraDe(estado, item.puesto);
    const hecho = sesion.ejercicios.find((x) => x.id === item.id);
    const pos = esc.indexOf(item.id);
    if (!hecho || pos < 0 || pos >= esc.length - 1 || hecho.series.length < item.series) continue;
    const clave = `${estado.perfil.equipo}:${item.puesto}`;
    if ((estado.niveles[clave] || 0) === pos && hecho.series.every((s) => s.reps >= EJ[item.id].rango[1])) {
      estado.niveles[clave] = pos + 1;
      estado.subidas++;
      subidas.push(EJ[esc[pos + 1]].nombre);
    }
  }
  return subidas;
}

const entrenoEn = (estado, fecha) => estado.sesiones.some((s) => s.fecha === fecha);

// Racha: entrenamientos seguidos sin saltarse un día planificado. Los descansos no la cortan.
function rachas(estado, hoy = fechaISO()) {
  if (!estado.perfil) return { actual: 0, mejor: 0 };
  let actual = 0, mejor = 0;
  const desde = estado.sesiones.map((s) => s.fecha).concat(estado.perfil.inicio).sort()[0];
  for (let f = desde; f <= hoy; f = sumarDias(f, 1)) {
    if (entrenoEn(estado, f)) { actual++; mejor = Math.max(mejor, actual); }
    else if (f < hoy && f >= estado.perfil.inicio && rutinaDe(estado, f)) actual = 0;
  }
  return { actual, mejor };
}

const metaAgua = (estado) => Math.min(10, Math.max(6, Math.round((estado.perfil.peso || 55) * 35 / 250)));

function resumen(estado, hoy = fechaISO()) {
  const dias = Object.values(estado.dias);
  const r = rachas(estado, hoy);
  const meta = estado.perfil ? metaAgua(estado) : 8;
  const s = {
    sesiones: estado.sesiones.length,
    mejorRacha: r.mejor,
    racha: r.actual,
    subidas: estado.subidas,
    diasAgua: dias.filter((d) => (d.agua || 0) >= meta).length,
    diasSueno: dias.filter((d) => (d.sueno || 0) >= 8).length,
    pruebas: estado.pruebas.length
  };
  const comidas = dias.reduce((t, d) => t + Object.values(d.comidas || {}).filter(Boolean).length, 0);
  s.xp = s.sesiones * 100 + comidas * 5 + s.diasAgua * 15 + s.diasSueno * 15 + s.pruebas * 30 + s.subidas * 50;
  s.nivel = Math.floor(Math.sqrt(s.xp / 100)) + 1;
  s.xpBase = (s.nivel - 1) ** 2 * 100;
  s.xpSiguiente = s.nivel ** 2 * 100;
  return s;
}

// Series por músculo en los últimos 7 días (equilibrio del entrenamiento).
function equilibrio(estado, hoy = fechaISO()) {
  const desde = sumarDias(hoy, -6);
  const t = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const s of estado.sesiones.filter((x) => x.fecha >= desde && x.fecha <= hoy))
    for (const ej of s.ejercicios) for (const m of EJ[ej.id]?.m || []) t[m] += ej.series.length;
  return t;
}

const comidaDe = (fecha, clave) => {
  const n = Math.floor(deISO(fecha).getTime() / 864e5) + Object.keys(COMIDAS).indexOf(clave);
  return COMIDAS[clave].op[n % COMIDAS[clave].op.length];
};

// Puntos por músculo: series acumuladas, con tope semanal para no premiar el exceso.
function puntosMusculo(estado) {
  const semanas = {};
  for (const s of estado.sesiones) {
    const sem = (semanas[lunesDe(s.fecha)] ||= {});
    for (const ej of s.ejercicios) for (const m of EJ[ej.id]?.m || []) sem[m] = (sem[m] || 0) + ej.series.length;
  }
  const t = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const sem of Object.values(semanas)) for (const [m, n] of Object.entries(sem)) t[m] += Math.min(12, n);
  return t;
}
// Índice de rango por músculo (-1 = sin rango). Todo en Diamante o más = Simétrico.
function rangos(estado) {
  const pts = puntosMusculo(estado);
  const r = Object.fromEntries(Object.entries(pts).map(([m, p]) => [m, RANGOS.findLastIndex((x) => p >= x.pts)]));
  if (Object.values(r).every((i) => i >= 6)) for (const m in r) r[m] = 8;
  return { pts, r };
}

// Mejor marca de una prueba, sumando duelos de 60 s.
function mejorMarca(estado, tipo) {
  const v = estado.pruebas.filter((x) => x.tipo === tipo).map((x) => x.valor);
  const d = estado.duelos.filter((x) => x.tipo === tipo).map((x) => x.reps);
  return Math.max(0, ...v, ...d);
}
// Mejora media (%) frente a la primera medición, en las pruebas medidas dos o más veces.
function mejoraPropia(estado) {
  const m = Object.keys(PRUEBAS).map((t) => estado.pruebas.filter((x) => x.tipo === t).map((x) => x.valor))
    .filter((v) => v.length > 1).map((v) => 100 * (Math.max(...v) / v[0] - 1));
  return { pruebas: m.length, pct: m.length ? Math.round(m.reduce((a, b) => a + b, 0) / m.length) : 0 };
}
function transformacion(estado, hoy = fechaISO()) {
  const semanas = estado.perfil ? Math.max(0, Math.floor((deISO(hoy) - deISO(estado.perfil.inicio)) / 6048e5)) : 0;
  const { r } = rangos(estado);
  const mej = mejoraPropia(estado);
  let actual = 0;
  const lista = TRANSFORMACIONES.map((t) => {
    const req = [
      { texto: `${t.semanas} semanas en el plan`, hay: semanas, meta: t.semanas },
      { texto: `${t.sesiones} entrenamientos`, hay: estado.sesiones.length, meta: t.sesiones }
    ];
    if (t.mejora) req.push({ texto: `Mejorar ${t.mejora}% en al menos 2 pruebas (llevas ${mej.pruebas})`, hay: mej.pruebas >= 2 ? mej.pct : 0, meta: t.mejora });
    if (t.musculos) req.push({ texto: `${t.musculos} músculos en ${RANGOS[t.rango].nombre} o más`, hay: Object.values(r).filter((i) => i >= t.rango).length, meta: t.musculos });
    const ok = req.every((x) => x.hay >= x.meta) && actual === t.v - 1;
    if (ok) actual = t.v;
    return { ...t, req, ok };
  });
  return { actual, lista };
}

// Daño de aventura: repeticiones (10 segundos = 1) de entrenamientos y duelos.
function aventura(estado) {
  let dano = 0;
  for (const s of estado.sesiones) for (const e of s.ejercicios) for (const x of e.series) dano += EJ[e.id]?.tipo === 'seg' ? Math.floor(x.reps / 10) : x.reps;
  for (const d of estado.duelos) dano += d.reps;
  let resto = dano, i = 0;
  while (i < MONSTRUOS.length - 1 && resto >= MONSTRUOS[i].vida) resto -= MONSTRUOS[i++].vida;
  return { dano, i, vida: Math.max(0, MONSTRUOS[i].vida - resto), vencidos: i + (i === MONSTRUOS.length - 1 && resto >= MONSTRUOS[i].vida ? 1 : 0) };
}

// Lo único que ven los amigos.
function fichaPublica(estado, hoy = fechaISO()) {
  return {
    apodo: (estado.apodo || estado.perfil.nombre).slice(0, 16), v: transformacion(estado, hoy).actual, camara: true,
    flex: marcaCamara(estado, 'flex'), sent: marcaCamara(estado, 'sent'), dom: marcaCamara(estado, 'dom')
  };
}

// En la competencia solo valen las marcas de duelos contados por la cámara.
const marcaCamara = (estado, tipo) => Math.max(0, ...estado.duelos.filter((d) => d.tipo === tipo && d.camara).map((d) => d.reps));

// Exige la postura del ejercicio y que el cuerpo se mueva de verdad: en flexiones y dominadas las manos
// quedan fijas y se mueven los hombros; en sentadillas los pies quedan fijos y baja la cadera.
function verificador(tipo, abajo, arriba) {
  let cuenta = contador(abajo, arriba), leidas = 0, reps = 0, enAbajo = false, cuerpo = [], ancla = [];
  const reiniciar = () => { cuenta = contador(abajo, arriba); leidas = 0; enAbajo = false; cuerpo = []; ancla = []; };
  const recorrido = (v) => Math.max(...v) - Math.min(...v);
  return ({ hombro, cadera, mano, pie }, ang) => {
    const dx = Math.abs(cadera.x - hombro.x), dy = cadera.y - hombro.y, torso = Math.hypot(dx, dy) || 1;
    const acostado = Math.abs(dy) < dx * 0.75;
    let motivo = '';
    if (tipo === 'flex' && !(acostado && mano.y > hombro.y)) motivo = 'Ponte en posición de flexión, de lado.';
    if (tipo === 'sent' && !(dy > dx * 0.8 && pie.y > cadera.y)) motivo = 'Ponte de pie, de lado, con los pies visibles.';
    if (tipo === 'dom' && !(mano.y < hombro.y && dy > 0)) motivo = 'Cuélgate de la barra con las manos arriba.';
    if (motivo) { reiniciar(); return { reps, motivo }; }
    const fijo = tipo === 'sent' ? pie : mano, movil = tipo === 'sent' ? cadera : hombro;
    if (ang > arriba && !enAbajo) { cuerpo = []; ancla = []; }
    if (ang < abajo) enAbajo = true;
    cuerpo.push(movil.y); ancla.push(fijo.y);
    if (cuenta(ang) > leidas) {
      leidas++; enAbajo = false;
      const mueve = recorrido(cuerpo), quieto = recorrido(ancla);
      cuerpo = []; ancla = [];
      if (mueve >= torso * (tipo === 'flex' ? 0.2 : 0.3) && quieto < mueve * 0.6) reps++;
      else motivo = 'Esa no contó: mueve todo el cuerpo.';
    }
    return { reps, motivo };
  };
}

// Cuenta repeticiones a partir del ángulo de la articulación: bajar (< abajo) y volver (> arriba).
function contador(abajo, arriba) {
  let enAbajo = false, reps = 0;
  return (angulo) => {
    if (angulo < abajo) enAbajo = true;
    else if (angulo > arriba && enAbajo) { enAbajo = false; reps++; }
    return reps;
  };
}
const angulo = (a, b, c) => {
  const g = Math.abs((Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)) * 180 / Math.PI);
  return g > 180 ? 360 - g : g;
};
