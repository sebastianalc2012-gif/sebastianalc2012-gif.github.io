// Datos de Ascenso: ejercicios, rutinas, comidas y medallas.
const MUSCULOS = {
  pecho: 'Pecho', espalda: 'Espalda', hombros: 'Hombros', brazos: 'Brazos', abdomen: 'Abdomen',
  gluteos: 'Glúteos', piernas: 'Muslos', isquios: 'Femorales', pantorrillas: 'Pantorrillas'
};

// e(nombre, músculos, dibujo, tipo, [min,max], pasos)
const e = (nombre, m, fig, tipo, rango, pasos) => ({ nombre, m, fig, tipo, rango, pasos });

const EJ = {
  flexRodillas: e('Flexiones apoyando rodillas', ['pecho', 'brazos'], 'flexion', 'reps', [8, 15], ['Manos un poco más anchas que los hombros.', 'Cuerpo recto de cabeza a rodillas.', 'Baja el pecho casi hasta el suelo y empuja.']),
  flex: e('Flexiones', ['pecho', 'brazos', 'hombros'], 'flexion', 'reps', [6, 15], ['Aprieta abdomen y glúteos.', 'Codos a unos 45° del cuerpo, no abiertos.', 'Sube sin hundir la cadera.']),
  flexDecl: e('Flexiones con pies elevados', ['pecho', 'hombros', 'brazos'], 'flexion', 'reps', [6, 15], ['Pies sobre una silla firme.', 'Cuerpo en línea recta.', 'Baja controlado en 2 segundos.']),
  flexDiam: e('Flexiones diamante', ['pecho', 'brazos'], 'flexion', 'reps', [6, 12], ['Manos juntas bajo el pecho.', 'Codos pegados al cuerpo.', 'Si pierdes la postura, para la serie.']),
  pressMan: e('Press de pecho con mancuernas', ['pecho', 'brazos'], 'pressPiso', 'reps', [8, 12], ['Acostado, pies firmes en el suelo.', 'Sube las mancuernas sin chocarlas.', 'Baja lento y controlado.']),
  pressBanca: e('Press de banca', ['pecho', 'brazos', 'hombros'], 'pressPiso', 'reps', [8, 12], ['SIEMPRE con un adulto o entrenador que te asista.', 'Hombros atrás y abajo, pies firmes.', 'Barra al centro del pecho, sin rebotar.']),

  pica: e('Flexión en pica', ['hombros', 'brazos'], 'pica', 'reps', [6, 12], ['Cadera arriba, cuerpo en forma de V invertida.', 'Baja la cabeza hacia delante de las manos.', 'Empuja hasta estirar los brazos.']),
  picaElev: e('Flexión en pica con pies elevados', ['hombros', 'brazos'], 'pica', 'reps', [5, 10], ['Pies en una silla firme.', 'Cadera sobre los hombros.', 'Movimiento lento y controlado.']),
  pressHom: e('Press de hombros con mancuernas', ['hombros', 'brazos'], 'press', 'reps', [8, 12], ['Abdomen firme, no arquees la espalda.', 'Sube desde la altura de las orejas.', 'No bloquees los codos con golpe.']),
  elevLat: e('Elevaciones laterales', ['hombros'], 'elevacion', 'reps', [10, 15], ['Peso liviano.', 'Codos apenas doblados.', 'Sube hasta la altura de los hombros.']),

  superman: e('Superman', ['espalda', 'gluteos'], 'superman', 'reps', [8, 15], ['Boca abajo, brazos al frente.', 'Levanta brazos y piernas apenas del suelo.', 'Mantén 1 segundo y baja. Sin dolor lumbar.']),
  remoMochila: e('Remo con mochila', ['espalda', 'brazos'], 'remo', 'reps', [10, 15], ['Mochila con libros o botellas, bien cerrada.', 'Espalda recta, inclinado desde la cadera.', 'Lleva la mochila al ombligo juntando los omóplatos.']),
  remoMochilaL: e('Remo con mochila, pausa de 2 s', ['espalda', 'brazos'], 'remo', 'reps', [8, 15], ['Igual que el remo con mochila.', 'Aguanta 2 segundos arriba.', 'Suma peso a la mochila si sobra.']),
  remoMan: e('Remo con mancuerna', ['espalda', 'brazos'], 'remo', 'reps', [8, 12], ['Apoya una mano en un banco o silla.', 'Espalda plana.', 'Codo hacia la cadera, sin girar el tronco.']),
  jalon: e('Jalón al pecho', ['espalda', 'brazos'], 'jalon', 'reps', [8, 12], ['Pecho arriba.', 'Baja la barra hasta la clavícula, por delante.', 'Sube controlado.']),
  remoMaq: e('Remo sentado en máquina o polea', ['espalda', 'brazos'], 'remo', 'reps', [8, 12], ['Espalda derecha.', 'Junta omóplatos al tirar.', 'No te balancees.']),

  fondos: e('Fondos en silla', ['brazos', 'hombros'], 'fondos', 'reps', [8, 15], ['Silla firme contra la pared.', 'Cadera cerca del borde.', 'Baja hasta unos 90° de codo, no más.']),
  curl: e('Curl de bíceps', ['brazos'], 'curl', 'reps', [10, 15], ['Codos pegados al cuerpo.', 'No te balancees.', 'Baja lento.']),
  curlMochila: e('Curl con mochila', ['brazos'], 'curl', 'reps', [10, 15], ['Toma la mochila por el asa.', 'Codos quietos.', 'Sube y baja sin impulso.']),
  triceps: e('Extensión de tríceps', ['brazos'], 'press', 'reps', [10, 15], ['Una mancuerna o polea.', 'Codos quietos apuntando al frente.', 'Estira completo sin golpe.']),

  sent: e('Sentadillas', ['piernas', 'gluteos'], 'sentadilla', 'reps', [12, 20], ['Pies al ancho de hombros.', 'Cadera atrás y abajo, talones en el suelo.', 'Rodillas siguen la punta de los pies.']),
  sentPausa: e('Sentadillas con pausa', ['piernas', 'gluteos'], 'sentadilla', 'reps', [10, 15], ['Aguanta 3 segundos abajo.', 'Pecho arriba.', 'Sube fuerte.']),
  sentSalto: e('Sentadillas con salto', ['piernas', 'gluteos', 'pantorrillas'], 'salto', 'reps', [8, 12], ['Baja y salta.', 'Cae suave, doblando rodillas.', 'Si las rodillas molestan, vuelve a sentadillas.']),
  goblet: e('Sentadilla goblet', ['piernas', 'gluteos'], 'sentadilla', 'reps', [8, 12], ['Mancuerna pegada al pecho.', 'Codos entre las rodillas abajo.', 'Espalda recta.']),
  sentBarra: e('Sentadilla con barra', ['piernas', 'gluteos'], 'sentadilla', 'reps', [8, 12], ['SIEMPRE con un adulto o entrenador y topes de seguridad.', 'Aprende primero solo con la barra.', 'Nunca sacrifiques técnica por peso.']),
  zancada: e('Zancadas (por pierna)', ['piernas', 'gluteos'], 'zancada', 'reps', [8, 12], ['Paso largo.', 'Rodilla trasera casi al suelo.', 'Tronco derecho.']),
  bulgara: e('Sentadilla búlgara (por pierna)', ['piernas', 'gluteos'], 'zancada', 'reps', [6, 12], ['Pie de atrás sobre una silla firme.', 'Baja vertical.', 'Empuja con el talón de adelante.']),
  puente: e('Puente de glúteos', ['gluteos', 'isquios'], 'puente', 'reps', [12, 20], ['Boca arriba, rodillas dobladas.', 'Sube la cadera apretando glúteos.', 'No arquees la espalda.']),
  puente1: e('Puente a una pierna (por lado)', ['gluteos', 'isquios'], 'puente', 'reps', [8, 15], ['Una pierna estirada.', 'Cadera nivelada.', 'Pausa arriba.']),
  rumano: e('Peso muerto rumano', ['isquios', 'gluteos', 'espalda'], 'bisagra', 'reps', [8, 12], ['Rodillas apenas dobladas.', 'Cadera hacia atrás, espalda plana.', 'El peso baja pegado a las piernas.']),
  gemelos: e('Elevación de talones', ['pantorrillas'], 'talones', 'reps', [12, 25], ['En el borde de un escalón, afirmado.', 'Sube alto y aguanta.', 'Baja lento.']),

  plancha: e('Plancha', ['abdomen', 'hombros'], 'plancha', 'seg', [20, 60], ['Antebrazos bajo los hombros.', 'Cuerpo recto, aprieta abdomen.', 'Respira, no aguantes el aire.']),
  planchaLat: e('Plancha lateral (por lado)', ['abdomen'], 'plancha', 'seg', [15, 45], ['Codo bajo el hombro.', 'Cadera arriba.', 'Cambia de lado.']),
  abd: e('Abdominales cortos', ['abdomen'], 'crunch', 'reps', [12, 25], ['Manos al pecho, no tires del cuello.', 'Despega solo los hombros.', 'Exhala al subir.']),
  elevPiernas: e('Elevación de piernas', ['abdomen'], 'piernas', 'reps', [8, 15], ['Espalda baja pegada al suelo.', 'Baja las piernas solo hasta donde no se arquee.', 'Sin impulso.']),
  deadbug: e('Bicho muerto (por lado)', ['abdomen'], 'piernas', 'reps', [8, 12], ['Boca arriba, brazos al techo.', 'Estira brazo y pierna contrarios.', 'La espalda no se despega.']),
  escalador: e('Escaladores', ['abdomen', 'hombros', 'piernas'], 'escalador', 'seg', [20, 40], ['Posición de flexión.', 'Rodillas al pecho alternadas.', 'Cadera baja.']),
  jacks: e('Saltos de tijera', ['pantorrillas', 'hombros'], 'jacks', 'seg', [30, 60], ['Ritmo constante.', 'Aterriza suave.', 'Brazos completos arriba.']),
  trote: e('Trote, bici o tu deporte', ['piernas', 'pantorrillas'], 'trote', 'seg', [600, 1200], ['Ritmo en el que puedas conversar.', 'Toma agua.', 'Fútbol, bici o nadar también cuentan.'])
};

// Escaleras de progresión: cada puesto de la rutina sube de variante según el equipo.
const ESCALERAS = {
  casa: {
    empujeH: ['flexRodillas', 'flex', 'flexDecl', 'flexDiam'], empujeV: ['pica', 'picaElev'], tiron: ['remoMochila', 'remoMochilaL'],
    tiron2: ['superman'], sentadilla: ['sent', 'sentPausa', 'sentSalto'], zancada: ['zancada', 'bulgara'], cadera: ['puente', 'puente1'],
    biceps: ['curlMochila'], triceps: ['fondos'], hombro: ['pica'], gemelos: ['gemelos']
  },
  mancuernas: {
    empujeH: ['flex', 'pressMan'], empujeV: ['pressHom'], tiron: ['remoMan'], tiron2: ['superman'], sentadilla: ['sent', 'goblet'],
    zancada: ['zancada', 'bulgara'], cadera: ['puente', 'rumano'], biceps: ['curl'], triceps: ['fondos', 'triceps'], hombro: ['elevLat'], gemelos: ['gemelos']
  },
  gimnasio: {
    empujeH: ['flex', 'pressMan', 'pressBanca'], empujeV: ['pressHom'], tiron: ['jalon'], tiron2: ['remoMaq'], sentadilla: ['goblet', 'sentBarra'],
    zancada: ['zancada', 'bulgara'], cadera: ['rumano'], biceps: ['curl'], triceps: ['triceps'], hombro: ['elevLat'], gemelos: ['gemelos']
  }
};
const CORE = { a: ['plancha'], b: ['deadbug', 'elevPiernas'], c: ['abd'], d: ['planchaLat'] };

const RUTINAS = {
  fullA: { nombre: 'Cuerpo completo A', foco: 'Pecho, muslos y abdomen', puestos: ['sentadilla', 'empujeH', 'tiron', 'cadera', 'core:a', 'core:c'] },
  fullB: { nombre: 'Cuerpo completo B', foco: 'Hombros, espalda y glúteos', puestos: ['zancada', 'empujeV', 'tiron', 'tiron2', 'gemelos', 'core:b'] },
  fullC: { nombre: 'Cuerpo completo C', foco: 'Todo el cuerpo y brazos', puestos: ['sentadilla', 'empujeH', 'cadera', 'biceps', 'triceps', 'core:d'] },
  supA: { nombre: 'Tren superior A', foco: 'Pecho, espalda y brazos', puestos: ['empujeH', 'tiron', 'empujeV', 'biceps', 'triceps', 'core:a'] },
  supB: { nombre: 'Tren superior B', foco: 'Espalda, hombros y pecho', puestos: ['tiron', 'empujeH', 'tiron2', 'hombro', 'biceps', 'core:c'] },
  infA: { nombre: 'Piernas y abdomen A', foco: 'Muslos, glúteos y abdomen', puestos: ['sentadilla', 'cadera', 'zancada', 'gemelos', 'core:b', 'core:a'] },
  infB: { nombre: 'Piernas y abdomen B', foco: 'Glúteos, femorales y abdomen', puestos: ['zancada', 'sentadilla', 'cadera', 'gemelos', 'core:d', 'core:c'] },
  cardio: { nombre: 'Cardio y abdomen', foco: 'Condición física y zona media', fijos: ['jacks', 'trote', 'escalador', 'plancha', 'abd'] }
};

// Semana: índice 0 = lunes.
const SEMANAS = {
  3: ['fullA', null, 'fullB', null, 'fullC', null, null],
  4: ['supA', 'infA', null, 'supB', 'infB', null, null],
  5: ['supA', 'infA', 'cardio', 'supB', 'infB', null, null]
};

const CALENTAMIENTO = ['2 minutos de trote en el puesto o saltos de tijera', '10 círculos de brazos hacia cada lado', '10 sentadillas lentas', '10 balanceos de cada pierna', '1 serie suave del primer ejercicio'];
const VUELTA_CALMA = ['Estira muslos (30 s por pierna)', 'Estira pecho en el marco de una puerta (30 s)', 'Estira espalda abrazando las rodillas (30 s)', 'Respira hondo 5 veces y toma agua'];

// Comidas del día. Sin calorías ni suplementos.
const COMIDAS = {
  desayuno: { nombre: 'Desayuno', hora: '07:30', op: ['Arepa con perico (huevo, tomate y cebolla), 1 fruta y leche', 'Arepa con queso blanco y aguacate, y yogur', 'Avena con leche, cambur y maní', 'Arepa con caraotas y queso, y jugo natural', 'Empanada al horno de queso o carne mechada y leche'] },
  colacion: { nombre: 'Merienda de la mañana', hora: '10:30', op: ['1 fruta y un puñado de frutos secos', 'Yogur natural con avena', 'Sándwich de pollo y tomate', 'Cambur y 1 caja de leche'] },
  almuerzo: { nombre: 'Almuerzo', hora: '13:30', op: ['Pabellón: carne mechada, caraotas, arroz y tajadas, con ensalada', 'Pollo guisado con arroz y ensalada', 'Sancocho de pollo o res con verduras', 'Lentejas con arroz, huevo y tajadas', 'Pescado, puré de papas y ensalada', 'Pasta con carne molida y verduras', 'Arroz con pollo y ensalada rallada'] },
  once: { nombre: 'Merienda / antes de entrenar', hora: '17:30', op: ['Arepita con queso y 1 fruta', 'Merengada de cambur con avena y leche', 'Pan con huevo y tomate', 'Yogur, granola y fruta'] },
  cena: { nombre: 'Cena', hora: '20:30', op: ['Arepa rellena de reina pepiada (pollo y aguacate)', 'Cachapa con queso y ensalada', 'Asopado de pollo', 'Arepa con atún, tomate y cebolla', 'Pollo a la plancha con verduras y plátano'] }
};

const CONSEJOS = [
  'El músculo crece cuando descansas: duerme de 8 a 10 horas.',
  'La técnica primero. El peso llega solo.',
  'A tu edad no necesitas suplementos ni quemadores: comida de verdad.',
  'Dolor agudo no es esfuerzo. Para y avisa a tu papá o mamá.',
  'No te saltes comidas: estás creciendo y entrenando.',
  'Compárate solo contigo de la semana pasada.',
  'Si estás enfermo, hoy se descansa. La racha puede esperar.'
];

const PRUEBAS = {
  flex: { nombre: 'Flexiones seguidas', unidad: 'reps' },
  plancha: { nombre: 'Plancha máxima', unidad: 'seg' },
  sent: { nombre: 'Sentadillas en 60 s', unidad: 'reps' },
  salto: { nombre: 'Salto largo sin carrera', unidad: 'cm' }
};

const MEDALLAS = [
  { id: 'primera', ico: '🥇', nombre: 'Primer paso', desc: 'Termina 1 entrenamiento', ok: (s) => s.sesiones >= 1 },
  { id: 'diez', ico: '🔟', nombre: 'Constante', desc: '10 entrenamientos', ok: (s) => s.sesiones >= 10 },
  { id: 'cincuenta', ico: '🏆', nombre: 'Imparable', desc: '50 entrenamientos', ok: (s) => s.sesiones >= 50 },
  { id: 'racha3', ico: '🔥', nombre: 'En llamas', desc: 'Racha de 3', ok: (s) => s.mejorRacha >= 3 },
  { id: 'racha12', ico: '⚡', nombre: 'Un mes sin fallar', desc: 'Racha de 12', ok: (s) => s.mejorRacha >= 12 },
  { id: 'subida', ico: '⬆️', nombre: 'Subí de nivel', desc: 'Desbloquea un ejercicio más difícil', ok: (s) => s.subidas >= 1 },
  { id: 'agua', ico: '💧', nombre: 'Hidratado', desc: '7 días con la meta de agua', ok: (s) => s.diasAgua >= 7 },
  { id: 'sueno', ico: '😴', nombre: 'Buen descanso', desc: '7 noches de 8 h o más', ok: (s) => s.diasSueno >= 7 },
  { id: 'prueba', ico: '📏', nombre: 'Me mido', desc: 'Registra una prueba física', ok: (s) => s.pruebas >= 1 }
];

// Rangos por músculo: se suben con series hechas (máximo 12 por músculo a la semana).
const RANGOS = [
  { nombre: 'Hierro', pts: 1, color: '#8b939c' }, { nombre: 'Bronce', pts: 20, color: '#c07a45' }, { nombre: 'Plata', pts: 60, color: '#d7dee4' },
  { nombre: 'Oro', pts: 120, color: '#e9b92f' }, { nombre: 'Rubí', pts: 200, color: '#e02f58' }, { nombre: 'Esmeralda', pts: 300, color: '#23b869' },
  { nombre: 'Diamante', pts: 420, color: '#5cc8ee' }, { nombre: 'Campeón', pts: 600, color: '#9454e0' }, { nombre: 'Simétrico', pts: Infinity, color: '#3f6cf0' }
];

// Transformaciones: se miden contra el punto de partida de cada persona.
const TRANSFORMACIONES = [
  { v: 1, nombre: 'Despertar', color: '#5cc8ee', semanas: 4, sesiones: 10, mejora: 0, rango: 0, musculos: 0 },
  { v: 2, nombre: 'Impulso', color: '#23b869', semanas: 12, sesiones: 30, mejora: 25, rango: 0, musculos: 0 },
  { v: 3, nombre: 'Fuego', color: '#ff6a2b', semanas: 26, sesiones: 65, mejora: 50, rango: 3, musculos: 5 },
  { v: 4, nombre: 'Leyenda', color: '#9454e0', semanas: 52, sesiones: 130, mejora: 75, rango: 4, musculos: 9 }
];

// Aventura: cada repetición hace daño. Monstruos propios.
const MONSTRUOS = [
  { ico: '🦥', nombre: 'Flojonazo', vida: 150 }, { ico: '🛋️', nombre: 'El Sofá Devorador', vida: 350 }, { ico: '📱', nombre: 'Pantallón', vida: 700 },
  { ico: '🧟', nombre: 'Trasnochado', vida: 1200 }, { ico: '🐲', nombre: 'Dragón Excusa', vida: 2000 }, { ico: '👑', nombre: 'Rey Mañana-Empiezo', vida: 3500 }
];

const SALUDOS = ['💪 ¡Vamos!', '🔥 ¡Qué nivel!', '😎 Te voy a ganar', '👏 ¡Bien hecho!', '🥊 Te reto hoy', '😴 ¿Y el entreno?', '🤝 ¿Entrenamos?'];
