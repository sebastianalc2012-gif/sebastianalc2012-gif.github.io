// Cuenta repeticiones con la cámara (MediaPipe Pose). El video se procesa en el teléfono y no se guarda.
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELO = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
// puntos: [izquierda, derecha] de la articulación que se mide
const MOVIMIENTOS = {
  flex: { nombre: 'Flexiones', abajo: 95, arriba: 150, puntos: [[11, 13, 15], [12, 14, 16]], consejo: 'Teléfono en el suelo, de lado a ti, que se vea el cuerpo entero.' },
  sent: { nombre: 'Sentadillas', abajo: 105, arriba: 160, puntos: [[23, 25, 27], [24, 26, 28]], consejo: 'Teléfono a la altura de la cadera, de lado, que se vean los pies.' },
  dom: { nombre: 'Dominadas', abajo: 80, arriba: 150, puntos: [[11, 13, 15], [12, 14, 16]], consejo: 'Teléfono detrás de ti, que se vean barra, brazos y cadera. Barra bien firme.' }
};
const HUESOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

const Camara = {
  modelo: null, flujo: null, turno: 0,
  async iniciar(video, lienzo, tipo, alContar, alEstado) {
    this.parar();
    const turno = this.turno;
    const mov = MOVIMIENTOS[tipo];
    try {
      alEstado('Pidiendo permiso de cámara…');
      const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false });
      if (turno !== this.turno) return flujo.getTracks().forEach((t) => t.stop());
      this.flujo = flujo;
      video.srcObject = flujo;
      await video.play();
      alEstado('Cargando el detector (la primera vez tarda)…');
      if (!this.modelo) {
        const v = await import(MP + '/vision_bundle.mjs');
        const archivos = await v.FilesetResolver.forVisionTasks(MP + '/wasm');
        this.modelo = await v.PoseLandmarker.createFromOptions(archivos, { baseOptions: { modelAssetPath: MODELO }, runningMode: 'VIDEO', numPoses: 1 });
      }
      if (turno !== this.turno) return;
      const verifica = verificador(tipo, mov.abajo, mov.arriba);
      const g = lienzo.getContext('2d');
      let antes = 0, suave = null;
      const cuadro = () => {
        if (turno !== this.turno) return;
        requestAnimationFrame(cuadro);
        if (video.currentTime === antes || !video.videoWidth) return;
        antes = video.currentTime;
        lienzo.width = video.videoWidth; lienzo.height = video.videoHeight;
        const p = this.modelo.detectForVideo(video, performance.now()).landmarks[0];
        g.clearRect(0, 0, lienzo.width, lienzo.height);
        if (!p) return alEstado('No te veo: aléjate un poco.');
        const px = (i) => ({ x: p[i].x * lienzo.width, y: p[i].y * lienzo.height, v: p[i].visibility });
        g.strokeStyle = '#ff6a2b'; g.lineWidth = 5; g.fillStyle = '#fff';
        for (const [a, b] of HUESOS) if (px(a).v > .5 && px(b).v > .5) { g.beginPath(); g.moveTo(px(a).x, px(a).y); g.lineTo(px(b).x, px(b).y); g.stroke(); }
        for (let i = 11; i < 29; i++) if (px(i).v > .5) { g.beginPath(); g.arc(px(i).x, px(i).y, 6, 0, 7); g.fill(); }
        // Se mide el lado que mejor se ve
        const vis = mov.puntos.map((t) => Math.min(...t.map((i) => p[i].visibility)));
        const lado = vis[0] >= vis[1] ? 0 : 1;
        if (vis[lado] < .5) return alEstado('No veo bien tus brazos o piernas.');
        const [a, b, c] = mov.puntos[lado].map(px);
        const ang = angulo(a, b, c);
        suave = suave === null ? ang : suave * .5 + ang * .5;
        const cadera = px([23, 24][lado]), pie = px([27, 28][lado]), hombro = px([11, 12][lado]), mano = px([15, 16][lado]);
        if (cadera.v < .5 || (tipo === 'sent' && pie.v < .5)) return alEstado('Aléjate: necesito ver la cadera' + (tipo === 'sent' ? ' y los pies.' : '.'));
        const r = verifica({ hombro, cadera, mano, pie }, suave);
        alContar(r.reps);
        alEstado(r.motivo || (suave < mov.abajo ? '¡Sube!' : suave > mov.arriba ? 'Baja' : 'Sigue'));
      };
      cuadro();
    } catch (e) {
      if (turno !== this.turno) return;
      alEstado(e.name === 'NotAllowedError' ? 'Sin permiso de cámara. Actívalo para poder competir.' : 'La cámara no está disponible aquí. Sin cámara no hay duelo.');
    }
  },
  parar() {
    this.turno++;
    this.flujo?.getTracks().forEach((t) => t.stop());
    this.flujo = null;
  }
};
