// Ranking entre amigos con Firebase (plan gratis). Sin CONFIG.firebase queda desactivado.
const Social = {
  lista: [], mensajes: [], error: '', cortes: [], fb: null,
  disponible: () => !!CONFIG.firebase,
  codigoNuevo() {
    const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => letras[n % letras.length]).join('');
  },
  // Una sola carga a la vez: dos inicios de sesión simultáneos hacían que se rechazara el primer envío.
  cargar() {
    return (this.fb ||= this.iniciar().catch((e) => { this.fb = null; throw e; }));
  },
  async iniciar() {
    const v = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
    const [app, auth, db] = await Promise.all([import(v + 'app.js'), import(v + 'auth.js'), import(v + 'firestore.js')]);
    const inst = app.initializeApp(CONFIG.firebase);
    const cred = await auth.signInAnonymously(auth.getAuth(inst));
    return { ...db, db: db.getFirestore(inst), uid: cred.user.uid };
  },
  async escuchar(codigo, alCambiar) {
    this.parar();
    try {
      const f = await this.cargar();
      const fallo = () => { this.error = 'No se pudo leer el grupo. Revisa la conexión.'; alCambiar(); };
      this.cortes = [
        f.onSnapshot(f.collection(f.db, 'grupos', codigo, 'miembros'), (s) => { this.error = ''; this.lista = s.docs.map((d) => ({ ...d.data(), yo: d.id === f.uid })); alCambiar(); }, fallo),
        f.onSnapshot(f.query(f.collection(f.db, 'grupos', codigo, 'mensajes'), f.orderBy('cuando', 'desc'), f.limit(15)), (s) => { this.mensajes = s.docs.map((d) => d.data()); alCambiar(); }, fallo)
      ];
    } catch { this.error = 'No se pudo conectar. Revisa la conexión.'; alCambiar(); }
  },
  parar() { this.cortes.forEach((c) => c()); this.cortes = []; },
  async publicar(codigo, ficha) { const f = await this.cargar(); await f.setDoc(f.doc(f.db, 'grupos', codigo, 'miembros', f.uid), ficha); },
  async saludar(codigo, apodo, saludo) { const f = await this.cargar(); await f.addDoc(f.collection(f.db, 'grupos', codigo, 'mensajes'), { de: f.uid, apodo, saludo, cuando: f.serverTimestamp() }); },
  async salir(codigo) { const f = await this.cargar(); await f.deleteDoc(f.doc(f.db, 'grupos', codigo, 'miembros', f.uid)); this.parar(); this.lista = []; this.mensajes = []; }
};
