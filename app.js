"use strict";

// ---------- Ajustes fijos ----------
const VOZ = "en-GB-SoniaNeural";        // voz británica del modelo
const IDIOMA = "en-GB";                 // pronunciación que se evalúa
const BIEN = 80;                        // a partir de aquí: verde, sin pista
const REGULAR = 60;                     // a partir de aquí: ámbar
const MAX_INTENTOS = 3;
const FORM = "https://docs.google.com/forms/d/e/1FAIpQLSdiG0hX329SwLOsy06GlnHx38VVBDHMD1xlyhTvT_TqojEnKg/formResponse";
const CAMPOS = {
  nino: "entry.583071465", mision: "entry.544727879", nota: "entry.806516086",
  resumen: "entry.1634698266", datos: "entry.2010918428",
};

// ---------- Guardado local (puede fallar en modo incógnito) ----------
const almacen = {
  leer(clave, porDefecto) {
    try { const v = localStorage.getItem("ollie." + clave); return v === null ? porDefecto : JSON.parse(v); }
    catch { return porDefecto; }
  },
  escribir(clave, valor) {
    try { localStorage.setItem("ollie." + clave, JSON.stringify(valor)); } catch { /* sin guardado */ }
  },
};

const $ = (id) => document.getElementById(id);
const estado = { jugador: null, sesion: null, ocupado: false, audio: null };
const cacheVoz = new Map();

// ---------- Vistas ----------
function mostrar(vista) {
  for (const v of document.querySelectorAll(".vista")) v.hidden = v.id !== vista;
  window.scrollTo(0, 0);
}

function credenciales() {
  return { clave: almacen.leer("clave", ""), region: almacen.leer("region", "northeurope") };
}

function arrancar() {
  const { clave } = credenciales();
  const jugadores = almacen.leer("jugadores", []);
  if (!clave || jugadores.length === 0) return abrirConfig();
  abrirQuien();
}

// ---------- Zona de papá ----------
function abrirConfig() {
  const { clave, region } = credenciales();
  $("cfg-clave").value = clave;
  $("cfg-region").value = region;
  $("cfg-estado").textContent = clave ? "" : "Primero pega la clave de Azure.";
  $("cfg-estado").className = "estado";
  pintarJugadores();
  pintarHistorial();
  mostrar("v-config");
}

function pintarJugadores() {
  const ul = $("cfg-jugadores");
  ul.innerHTML = "";
  const jugadores = almacen.leer("jugadores", []);
  if (jugadores.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Todavía no hay nadie. Añade el nombre de cada niño que use este aparato.";
    ul.appendChild(li);
  }
  jugadores.forEach((nombre, i) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = nombre;
    const quitar = document.createElement("button");
    quitar.textContent = "Quitar";
    quitar.onclick = () => {
      const lista = almacen.leer("jugadores", []);
      lista.splice(i, 1);
      almacen.escribir("jugadores", lista);
      pintarJugadores();
    };
    li.append(span, quitar);
    ul.appendChild(li);
  });
}

function pintarHistorial() {
  const caja = $("cfg-historial");
  caja.innerHTML = "";
  const hist = almacen.leer("historial", []).slice(-20).reverse();
  if (hist.length === 0) { caja.textContent = "Aún no hay prácticas en este aparato."; return; }
  for (const h of hist) {
    const div = document.createElement("div");
    div.className = "hist";
    const b = document.createElement("b");
    b.textContent = `${h.fecha} · ${h.nino} · misión ${h.mision} · nota ${h.nota}`;
    div.append(b, document.createElement("br"), document.createTextNode(h.resumen));
    caja.appendChild(div);
  }
}

async function guardarConfig() {
  const clave = $("cfg-clave").value.trim();
  const region = $("cfg-region").value.trim().toLowerCase() || "northeurope";
  const st = $("cfg-estado");
  if (!clave) { st.textContent = "Falta la clave."; st.className = "estado mal"; return; }
  almacen.escribir("clave", clave);
  almacen.escribir("region", region);
  cacheVoz.clear();
  st.textContent = "Probando…"; st.className = "estado";
  try {
    let r;
    try {
      r = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
        { method: "POST", headers: { "Ocp-Apim-Subscription-Key": clave } });
    } catch {
      throw new Error("Failed to fetch");
    }
    if (r.status === 401 || r.status === 403) throw new Error("401");
    if (!r.ok) throw new Error(`Azure respondió ${r.status}: revisa la región`);
    await reproducir("Hello! I am Ollie.");
    st.textContent = "Funciona: deberías haber oído «Hello! I am Ollie».";
    st.className = "estado ok";
  } catch (e) {
    st.textContent = explicarError(e);
    st.className = "estado mal";
  }
}

function anadirJugador() {
  const nombre = $("cfg-nuevo").value.trim();
  if (!nombre) return;
  const lista = almacen.leer("jugadores", []);
  if (!lista.includes(nombre)) lista.push(nombre);
  almacen.escribir("jugadores", lista);
  $("cfg-nuevo").value = "";
  pintarJugadores();
}

// ---------- ¿Quién eres? y misiones ----------
function abrirQuien() {
  const caja = $("quien-botones");
  caja.innerHTML = "";
  for (const nombre of almacen.leer("jugadores", [])) {
    const b = document.createElement("button");
    b.className = "btn";
    b.textContent = nombre;
    b.onclick = () => { estado.jugador = nombre; abrirMisiones(); };
    caja.appendChild(b);
  }
  mostrar("v-quien");
}

function abrirMisiones() {
  $("misiones-hola").textContent = `Hello, ${estado.jugador}!`;
  const hechas = almacen.leer("hechas", {})[estado.jugador] || {};
  const caja = $("misiones-lista");
  caja.innerHTML = "";
  for (const m of MISIONES.filter((m) => !m.solo_papa)) {
    const b = document.createElement("button");
    b.className = "mision";
    const num = document.createElement("span"); num.className = "num"; num.textContent = m.n;
    const tit = document.createElement("span"); tit.className = "tit"; tit.textContent = m.titulo;
    const ok = document.createElement("span"); ok.className = "hecha";
    ok.textContent = hechas[m.n] !== undefined ? "★".repeat(hechas[m.n]) || "✓" : "";
    b.append(num, tit, ok);
    b.onclick = () => empezar(m);
    caja.appendChild(b);
  }
  mostrar("v-misiones");
}

// ---------- Práctica ----------
function empezar(mision) {
  estado.sesion = {
    mision: mision.n,
    idx: 0,
    palabras: mision.palabras.map(([w, pista]) => ({ w, pista, intentos: [] })),
  };
  mostrar("v-practica");
  abrirMicro().catch(() => { /* se vuelve a pedir al pulsar 🎤 */ });
  pintarPalabra(true);
}

function palabraActual() { return estado.sesion.palabras[estado.sesion.idx]; }

function pintarPalabra(escucharYa) {
  const p = palabraActual();
  const total = estado.sesion.palabras.length;
  $("pr-progreso").textContent = `${estado.sesion.idx + 1} / ${total}`;
  $("pr-palabra").textContent = p.w;
  $("pr-palabra").className = "palabra";
  $("pr-estrellas").textContent = "";
  $("pr-mensaje").textContent = "Listen, then say it!";
  $("pr-pista").hidden = true;
  $("pr-siguiente").hidden = true;
  if (escucharYa) escucharModelo();
}

async function escucharModelo() {
  if (estado.ocupado) return;
  estado.ocupado = true;
  bloquear(true);
  try {
    await reproducir(palabraActual().w);
  } catch (e) {
    $("pr-mensaje").textContent = e && e.name === "NotAllowedError" ? "Pulsa 🔊 para escuchar." : explicarError(e);
  } finally {
    estado.ocupado = false;
    bloquear(false);
  }
}

async function hablar() {
  if (estado.ocupado) return;
  const p = palabraActual();
  estado.ocupado = true;
  bloquear(true);
  $("pr-mensaje").textContent = "Un momento…";
  try {
    const r = await evaluar(p.w, () => {
      $("pr-hablar").classList.add("escuchando");
      $("pr-mensaje").textContent = "Now! Say it 🎤";
    });
    if (r.noOido) {
      $("pr-mensaje").textContent = "No te he oído. Pulsa 🎤 y dilo cuando salga «Now!».";
      return;
    }
    p.intentos.push({ acc: r.acc, accW: r.accW, fon: r.fon, oido: r.oido });
    mostrarResultado(p, r.acc);
  } catch (e) {
    $("pr-mensaje").textContent = explicarError(e);
  } finally {
    $("pr-hablar").classList.remove("escuchando");
    estado.ocupado = false;
    bloquear(false);
  }
}

function estrellasDe(acc) {
  if (acc >= 85) return 3;
  if (acc >= 70) return 2;
  if (acc >= 50) return 1;
  return 0;
}

function mostrarResultado(p, acc) {
  const n = estrellasDe(acc);
  $("pr-estrellas").textContent = n ? "★".repeat(n) + "☆".repeat(3 - n) : "☆☆☆";
  const caja = $("pr-palabra");
  caja.className = "palabra " + (acc >= BIEN ? "bien" : acc >= REGULAR ? "regular" : "mal");
  $("pr-siguiente").hidden = false;
  if (acc >= BIEN) {
    $("pr-mensaje").textContent = n === 3 ? "Perfect!" : "Great!";
    $("pr-pista").hidden = true;
  } else {
    $("pr-pista").textContent = p.pista;
    $("pr-pista").hidden = false;
    $("pr-mensaje").textContent = p.intentos.length < MAX_INTENTOS
      ? "Almost! Listen again and try again."
      : "Good try! Let's go to the next one.";
  }
}

function siguiente() {
  if (estado.ocupado) return;
  if (estado.sesion.idx < estado.sesion.palabras.length - 1) {
    estado.sesion.idx++;
    pintarPalabra(true);
  } else {
    terminar();
  }
}

function bloquear(si) {
  for (const id of ["pr-escuchar", "pr-hablar", "pr-siguiente"]) $(id).disabled = si;
}

// ---------- Final y envío ----------
function mejorDe(p) { return p.intentos.length ? Math.max(...p.intentos.map((i) => i.acc)) : null; }

function terminar() {
  cerrarMicro();
  const s = estado.sesion;
  const hechas = s.palabras.filter((p) => p.intentos.length);
  const mejores = hechas.map(mejorDe);
  const nota = mejores.length ? Math.round(mejores.reduce((a, b) => a + b, 0) / mejores.length) : 0;
  const estrellas = estrellasDe(nota);

  $("fin-estrellas").textContent = "★".repeat(estrellas) + "☆".repeat(3 - estrellas);
  const ul = $("fin-lista");
  ul.innerHTML = "";
  for (const p of s.palabras) {
    const li = document.createElement("li");
    const a = document.createElement("span"); a.textContent = p.w;
    const b = document.createElement("span");
    const m = mejorDe(p);
    b.textContent = m === null ? "—" : "★".repeat(estrellasDe(m)) || "☆";
    li.append(a, b);
    ul.appendChild(li);
  }

  const resumen = s.palabras.map((p) => {
    if (!p.intentos.length) return `${p.w} (sin hacer)`;
    const notas = p.intentos.map((i) => i.acc).join("→");
    // Con en-GB Azure no da el nombre del fonema: se dice su posición en la palabra.
    const peores = p.intentos[p.intentos.length - 1].fon
      .map(([f, a], i) => [f || `sonido ${i + 1}`, a])
      .filter(([, a]) => a < REGULAR).map(([f]) => f);
    return `${p.w} ${notas}` + (peores.length ? ` (falla ${peores.join(" ")})` : "");
  }).join(" | ");

  const fecha = new Date();
  const registro = {
    fecha: fecha.toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }),
    nino: estado.jugador, mision: s.mision, nota, resumen,
  };
  const hist = almacen.leer("historial", []);
  hist.push(registro);
  almacen.escribir("historial", hist.slice(-100));

  if (s.mision !== 0) {
    const todas = almacen.leer("hechas", {});
    todas[estado.jugador] = todas[estado.jugador] || {};
    todas[estado.jugador][s.mision] = Math.max(estrellas, todas[estado.jugador][s.mision] ?? 0);
    almacen.escribir("hechas", todas);
  }

  const envio = {
    [CAMPOS.nino]: estado.jugador,
    [CAMPOS.mision]: String(s.mision),
    [CAMPOS.nota]: String(nota),
    [CAMPOS.resumen]: resumen,
    [CAMPOS.datos]: JSON.stringify({
      v: 2, fecha: fecha.toISOString(), idioma: IDIOMA, voz: VOZ,
      palabras: s.palabras.map((p) => ({ w: p.w, intentos: p.intentos })),
    }),
  };
  $("fin-envio").textContent = "Guardando el resultado…";
  mostrar("v-final");
  enviar(envio).then((ok) => {
    $("fin-envio").textContent = ok ? "Resultado guardado." : "Sin conexión: se guardará la próxima vez que abras la página.";
  });
}

async function enviar(envio) {
  try {
    await fetch(FORM, { method: "POST", mode: "no-cors", body: new URLSearchParams(envio) });
    return true;
  } catch {
    const pend = almacen.leer("pendientes", []);
    pend.push(envio);
    almacen.escribir("pendientes", pend);
    return false;
  }
}

async function enviarPendientes() {
  const pend = almacen.leer("pendientes", []);
  if (!pend.length) return;
  const quedan = [];
  for (const e of pend) {
    try { await fetch(FORM, { method: "POST", mode: "no-cors", body: new URLSearchParams(e) }); }
    catch { quedan.push(e); }
  }
  almacen.escribir("pendientes", quedan);
}

// ---------- Azure: voz y evaluación ----------
function sdk() {
  if (!window.SpeechSDK) throw new Error("SDK no cargado");
  return window.SpeechSDK;
}

function configAzure() {
  const { clave, region } = credenciales();
  if (!clave) throw new Error("Falta la clave");
  return sdk().SpeechConfig.fromSubscription(clave, region);
}

function xml(t) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;").replace(/"/g, "&quot;");
}

function sintetizar(texto) {
  if (cacheVoz.has(texto)) return Promise.resolve(cacheVoz.get(texto));
  const S = sdk();
  const cfg = configAzure();
  cfg.speechSynthesisOutputFormat = S.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
  const synth = new S.SpeechSynthesizer(cfg, null);
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-GB">` +
    `<voice name="${VOZ}"><prosody rate="-15%">${xml(texto)}</prosody></voice></speak>`;
  return new Promise((ok, mal) => {
    synth.speakSsmlAsync(ssml, (r) => {
      synth.close();
      if (r.reason === S.ResultReason.SynthesizingAudioCompleted) {
        cacheVoz.set(texto, r.audioData);
        ok(r.audioData);
      } else {
        mal(new Error(r.errorDetails || "Error de voz"));
      }
    }, (err) => { synth.close(); mal(new Error(String(err))); });
  });
}

async function reproducir(texto) {
  const datos = await sintetizar(texto);
  if (estado.audio) { estado.audio.pause(); }
  const url = URL.createObjectURL(new Blob([datos], { type: "audio/mpeg" }));
  const audio = new Audio(url);
  estado.audio = audio;
  await new Promise((ok, mal) => {
    audio.onended = ok;
    audio.onerror = () => mal(new Error("No se pudo reproducir el audio"));
    audio.play().catch(mal);
  });
  URL.revokeObjectURL(url);
}

// El micro se abre una vez por misión y se reutiliza: así no se pierde el principio de la palabra.
let micro = null;

async function abrirMicro() {
  if (micro && micro.getAudioTracks().some((t) => t.readyState === "live")) return micro;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("getUserMedia no disponible");
  micro = await navigator.mediaDevices.getUserMedia({
    // Sin el procesado de Chrome: con él la palabra llegaba saturada y Azure la descartaba (NoMatch).
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false,
  });
  return micro;
}

function cerrarMicro() {
  if (micro) micro.getTracks().forEach((t) => t.stop());
  micro = null;
}

async function evaluar(palabra, alEscuchar) {
  const S = sdk();
  const cfg = configAzure();
  cfg.speechRecognitionLanguage = IDIOMA;
  cfg.setProperty(S.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs, "5000");
  cfg.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, "800");  // si no, espera ~8 s de silencio
  const audio = S.AudioConfig.fromStreamInput(await abrirMicro());
  const pa = new S.PronunciationAssessmentConfig(
    palabra, S.PronunciationAssessmentGradingSystem.HundredMark, S.PronunciationAssessmentGranularity.Phoneme, false);
  pa.phonemeAlphabet = "IPA";
  const reco = new S.SpeechRecognizer(cfg, audio);
  pa.applyTo(reco);
  reco.sessionStarted = () => { if (alEscuchar) alEscuchar(); };
  return new Promise((ok, mal) => {
    reco.recognizeOnceAsync((r) => {
      try {
        if (r.reason === S.ResultReason.RecognizedSpeech) {
          const j = JSON.parse(r.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult));
          const nb = (j.NBest || [])[0] || {};
          const palabras = nb.Words || [];
          let acc = nb.PronunciationAssessment && nb.PronunciationAssessment.AccuracyScore;
          if (acc === undefined && palabras.length) {
            acc = palabras.reduce((a, w) => a + (w.PronunciationAssessment?.AccuracyScore ?? 0), 0) / palabras.length;
          }
          if (!palabras.length && !r.text) { ok({ noOido: true }); return; }
          const fon = palabras.flatMap((w) => (w.Phonemes || []).map((f) =>
            [f.Phoneme, Math.round(f.PronunciationAssessment?.AccuracyScore ?? 0)]));
          const accW = palabras.length
            ? Math.round(palabras.reduce((a, w) => a + (w.PronunciationAssessment?.AccuracyScore ?? 0), 0) / palabras.length)
            : null;
          ok({ acc: Math.round(acc ?? 0), accW, fon, oido: nb.Display || r.text || "" });
        } else if (r.reason === S.ResultReason.NoMatch) {
          ok({ noOido: true });
        } else {
          const c = S.CancellationDetails.fromResult(r);
          mal(new Error(c.errorDetails || "Cancelado"));
        }
      } catch (e) { mal(e); } finally { reco.close(); }
    }, (err) => { reco.close(); mal(new Error(String(err))); });
  });
}

function explicarError(e) {
  const t = String((e && e.message) || e || "");
  if (/Falta la clave/.test(t)) return "Falta la clave de Azure: pídele a papá que la ponga (⚙️).";
  if (/401|403|Unauthorized|authentication|forbidden/i.test(t)) return "La clave o la región no son correctas (⚙️).";
  if (/NotReadable|Could not start|in use/i.test(t)) return "El micro lo está usando otro programa: ciérralo y prueba otra vez.";
  if (/NotFound|Requested device not found/i.test(t)) return "No encuentro ningún micrófono.";
  if (/Permission|NotAllowed|microphone|getUserMedia/i.test(t)) return "Hay que dar permiso al micrófono en el navegador.";
  if (/SDK no cargado|Failed to fetch/i.test(t)) return "No hay conexión a internet.";
  if (/network|websocket|1006/i.test(t)) return "No se puede conectar con Azure: revisa internet o la clave (⚙️).";
  return "Algo ha fallado: " + t.slice(0, 120);
}

// ---------- Botones ----------
$("btn-inicio").onclick = () => { if (!estado.ocupado) { cerrarMicro(); arrancar(); } };
$("btn-papa").onclick = () => { if (!estado.ocupado) { cerrarMicro(); abrirConfig(); } };
document.addEventListener("visibilitychange", () => { if (document.hidden && !estado.ocupado) cerrarMicro(); });
$("cfg-guardar").onclick = guardarConfig;
$("cfg-anadir").onclick = anadirJugador;
$("cfg-nuevo").addEventListener("keydown", (e) => { if (e.key === "Enter") anadirJugador(); });
$("cfg-prueba").onclick = () => {
  if (!credenciales().clave) { $("cfg-estado").textContent = "Primero guarda la clave."; return; }
  estado.jugador = "PRUEBA-papa";
  empezar(MISIONES.find((m) => m.n === 0));
};
$("pr-escuchar").onclick = escucharModelo;
$("pr-hablar").onclick = hablar;
$("pr-siguiente").onclick = siguiente;
$("fin-volver").onclick = () => (estado.jugador === "PRUEBA-papa" ? abrirConfig() : abrirMisiones());

arrancar();
enviarPendientes();
