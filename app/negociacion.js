// Negociación entre centros sin servidor: todo el estado viaja en el fragmento (#) de la URL,
// que el navegador no envía a GitHub. Sin dependencias; funciona en el navegador y en Node.
//
// Estado (claves cortas para que el enlace no crezca):
//   v  versión del formato (1)
//   d  docente: texto libre, se recomienda un seudónimo («Coro1»)
//   c  centros: [[nombre, lectivas contratadas, lectivas de más (opcional, 0-2)], …] (2 o 3)
//   a  centro de adscripción (índice 0-2)
//   r  resta por lectiva por encima de 18 (0-2)
//   j  jornada (desde el 17-12-2026): id de un perfil de calculo.js («2026», «2027») o un perfil
//      personalizado {lectivas, b, c, d, maxDeMas, restaMax}. Sin j, el enlace es de antes y la
//      jornada es la de 37:30 («2026»); así conserva su huella.
//   h  historial: entradas en orden
//        {t:"p", q, f, m, b:[…], cm:[…], dm:[…], ds:[5]}  propuesta del centro q
//        {t:"a", q, f, m}                                  el centro q acepta la última propuesta
//      f = fecha «AAAA-MM-DD HH:MM», m = comentario, b = horas B, cm/dm = minutos de C y D,
//      ds = centro de cada día de lunes a viernes (-1 = ninguno)
//      ac = (opcional) desglose de B en actividades cuando no es la propuesta de serie:
//           {o: [nombres de otras actividades], v: [[h por actividad] por centro]}, columnas
//           COLS_ITIN de guia.js y luego las otras. Sin ac, el desglose es el de serie.

import { totalesDocente, restaValida, sanearJornada, PERFILES } from "./calculo.js";
import { COLS_ITIN, MAX_OTRAS, MAX_NOMBRE, desgloseDeSerie } from "./guia.js";

export const VERSION = 1;
export const MAX_TEXTO = 60;
export const MAX_COMENTARIO = 500;
export const UMBRAL_AVISO = 30; // min de diferencia con la parte proporcional exacta
export const DIAS = 5;

const texto = (x, max) => String(x ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);
const entero = (x, min, max) => (Number.isInteger(x) && x >= min && x <= max ? x : null);
const fechaValida = (f) => (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(f) ? f : "");

/** Devuelve un estado limpio con las claves en orden fijo, o lanza Error con el motivo. */
export function sanear(e) {
  if (!e || typeof e !== "object") throw new Error("formato");
  if (e.v !== VERSION) throw new Error("version");
  let jj;
  if (e.j !== undefined) {
    const p = sanearJornada(e.j);
    if (!p) throw new Error("jornada");
    jj = p.id === "propia" ? { lectivas: p.lectivas, b: p.b, c: p.c, d: p.d, maxDeMas: p.maxDeMas, restaMax: p.restaMax } : p.id;
  }
  const J = jornadaDe({ j: jj });
  if (!Array.isArray(e.c) || e.c.length < 2 || e.c.length > 3) throw new Error("centros");
  const c = e.c.map((x) => {
    if (!Array.isArray(x)) throw new Error("centros");
    const l = entero(x[1], 1, J.lectivas);
    const m = x[2] === undefined ? 0 : entero(x[2], 0, J.maxDeMas);
    if (l === null || m === null) throw new Error("lectivas");
    return m ? [texto(x[0], MAX_TEXTO), l, m] : [texto(x[0], MAX_TEXTO), l];
  });
  const n = c.length;
  const lect = c.map((x) => x[1]);
  const r = restaValida(e.r, J);
  const tot = totalesDocente(lect, r, c.map((x) => x[2] || 0), J);
  if (!tot) throw new Error("lectivas");
  const a = entero(e.a, 0, n - 1);
  if (a === null) throw new Error("adscripcion");
  if (!Array.isArray(e.h) || e.h.length === 0 || e.h.length > 60) throw new Error("historial");
  const h = e.h.map((x) => {
    const q = entero(x?.q, 0, n - 1);
    if (q === null) throw new Error("historial");
    const base = { t: x.t, q, f: fechaValida(x.f), m: texto(x.m, MAX_COMENTARIO) };
    if (x.t === "a") return base;
    if (x.t !== "p") throw new Error("historial");
    const lista = (v, max) => {
      if (!Array.isArray(v) || v.length !== n) throw new Error("reparto");
      return v.map((y) => { const z = entero(y, 0, max); if (z === null) throw new Error("reparto"); return z; });
    };
    const ds = Array.isArray(x.ds) && x.ds.length === DIAS
      ? x.ds.map((y) => (entero(y, 0, n - 1) === null ? -1 : y)) : Array(DIAS).fill(-1);
    const p = { ...base, b: lista(x.b, 20), cm: lista(x.cm, 24 * 60), dm: lista(x.dm, 24 * 60), ds };
    const ac = sanearDesglose(x.ac, n);
    return ac ? { ...p, ac } : p;
  });
  if (h[0].t !== "p") throw new Error("historial");
  const out = { v: VERSION, d: texto(e.d, MAX_TEXTO), c, a, r };
  if (jj !== undefined) out.j = jj;
  out.h = h;
  return out;
}

/** Perfil de jornada de un estado (los enlaces sin jornada son de 37:30). */
export const jornadaDe = (estado) => sanearJornada(estado.j ?? "2026") || PERFILES[2026];

/** Desglose de B: null si no hay; lanza «reparto» si está mal formado. No comprueba sumas (revisar). */
function sanearDesglose(ac, n) {
  if (ac === undefined || ac === null) return null;
  if (typeof ac !== "object" || !Array.isArray(ac.o) || ac.o.length > MAX_OTRAS || !Array.isArray(ac.v) || ac.v.length !== n) throw new Error("reparto");
  const o = ac.o.map((s) => texto(s, MAX_NOMBRE));
  const ncols = COLS_ITIN.length + o.length;
  const v = ac.v.map((fila) => {
    if (!Array.isArray(fila) || fila.length !== ncols) throw new Error("reparto");
    return fila.map((y) => { const z = entero(y, 0, 20); if (z === null) throw new Error("reparto"); return z; });
  });
  return { o, v };
}

/** Desglose que se guarda en la propuesta: sin columnas vacías y sin nada si es el de serie. */
export function desgloseParaEnlace(ac, b) {
  if (!ac) return undefined;
  const k = COLS_ITIN.length;
  const usar = ac.o.map((nombre, j) => nombre.trim() !== "" || ac.v.some((v) => v[k + j] > 0));
  const limpio = {
    o: ac.o.filter((_, j) => usar[j]).map((x) => x.trim()),
    v: ac.v.map((v) => [...v.slice(0, k), ...v.slice(k).filter((_, j) => usar[j])]),
  };
  return limpio.o.length === 0 && desgloseDeSerie(limpio, b) ? undefined : limpio;
}

// ------------------------------------------------------------------ codificación del enlace
const b64url = {
  de(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  a(s) {
    const t = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(t, (ch) => ch.charCodeAt(0));
  },
};

async function transformar(bytes, flujo) {
  const s = new Blob([bytes]).stream().pipeThrough(flujo);
  return new Uint8Array(await new Response(s).arrayBuffer());
}

const hayCompresion = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";

/** Estado → texto para el fragmento: «1.xxxx» (deflate) o «0.xxxx» (sin comprimir). */
export async function codificar(estado) {
  const json = new TextEncoder().encode(JSON.stringify(sanear(estado)));
  if (hayCompresion()) return "1." + b64url.de(await transformar(json, new CompressionStream("deflate-raw")));
  return "0." + b64url.de(json);
}

export async function decodificar(cadena) {
  const m = /^([01])\.([A-Za-z0-9_-]+)$/.exec(String(cadena).trim());
  if (!m) throw new Error("formato");
  let bytes;
  try {
    bytes = b64url.a(m[2]);
    if (m[1] === "1") {
      if (!hayCompresion()) throw new Error("navegador");
      bytes = await transformar(bytes, new DecompressionStream("deflate-raw"));
    }
  } catch (err) {
    throw new Error(err.message === "navegador" ? "navegador" : "formato");
  }
  if (bytes.length > 100000) throw new Error("formato");
  let obj;
  try { obj = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error("formato"); }
  return sanear(obj);
}

// ------------------------------------------------------------------ huella
const ALFABETO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // base32 de Crockford (sin I, L, O, U)

/** Huella corta (p. ej. «7F3-K2Q») de lo que se acuerda: docente, centros y propuesta vigente. */
export async function huella(estado) {
  const p = propuestaVigente(estado);
  const datos = [estado.d, estado.c, estado.a, estado.r, p.b, p.cm, p.dm, p.ds];
  if (p.ac) datos.push(p.ac); // los enlaces sin desglose propio conservan su huella
  if (estado.j !== undefined) datos.push({ j: estado.j }); // ni los de antes de los perfiles de jornada
  const contenido = JSON.stringify(datos);
  const dig = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(contenido)));
  let bits = 0, acc = 0, out = "";
  for (const byte of dig) {
    acc = (acc << 8) | byte; bits += 8;
    while (bits >= 5 && out.length < 6) { out += ALFABETO[(acc >> (bits - 5)) & 31]; bits -= 5; }
    if (out.length >= 6) break;
  }
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

// ------------------------------------------------------------------ lectura del estado
export function indicePropuestaVigente(estado) {
  for (let i = estado.h.length - 1; i >= 0; i--) if (estado.h[i].t === "p") return i;
  return -1;
}
export const propuestaVigente = (estado) => estado.h[indicePropuestaVigente(estado)];

/** Quién ha aceptado la propuesta vigente (el que la propone cuenta como aceptante). */
export function aceptaciones(estado) {
  const i = indicePropuestaVigente(estado);
  const ok = Array(estado.c.length).fill(false);
  ok[estado.h[i].q] = true;
  for (const x of estado.h.slice(i + 1)) if (x.t === "a") ok[x.q] = true;
  return ok;
}
export const hayAcuerdo = (estado) => aceptaciones(estado).every(Boolean);

export function ahora() {
  const d = new Date();
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
}

const entrada = ({ autor, reparto, dias, comentario, desglose }) => {
  const x = { t: "p", q: autor, f: ahora(), m: comentario, b: reparto.b, cm: reparto.c, dm: reparto.d, ds: dias };
  const ac = desgloseParaEnlace(desglose, reparto.b);
  return ac ? { ...x, ac } : x;
};

export function nuevoEstado({ docente, centros, adscripcion, resta, jornada, ...resto }) {
  return sanear({ v: VERSION, d: docente, c: centros, a: adscripcion, r: resta, j: jornada, h: [entrada(resto)] });
}

export const conPropuesta = (estado, datos) => sanear({ ...estado, h: [...estado.h, entrada(datos)] });

export const conAceptacion = (estado, { autor, comentario }) =>
  sanear({ ...estado, h: [...estado.h, { t: "a", q: autor, f: ahora(), m: comentario }] });

// ------------------------------------------------------------------ comprobaciones
/**
 * Errores (impiden crear el enlace) y avisos (se muestran pero se permite seguir) de un reparto.
 * Cada elemento es {clave, datos} para que la interfaz lo traduzca.
 */
export function revisar({ lectivas, resta, reparto, dias, desglose, extra, jornada = PERFILES[2026] }) {
  const errores = [], avisos = [];
  const ex = extra || lectivas.map(() => 0);
  const tot = totalesDocente(lectivas, resta, ex, jornada);
  if (!tot) return { errores: [{ clave: "errLectivas" }], avisos, tot: null };
  const n = lectivas.length;
  const suma = (v) => v.reduce((a, b) => a + b, 0);
  if (suma(reparto.b) !== tot.horasB) errores.push({ clave: "errSumaB", datos: { tiene: suma(reparto.b), debe: tot.horasB } });
  if (suma(reparto.c) !== tot.c) errores.push({ clave: "errSumaC", datos: { tiene: suma(reparto.c), debe: tot.c } });
  if (suma(reparto.d) !== tot.d) errores.push({ clave: "errSumaD", datos: { tiene: suma(reparto.d), debe: tot.d } });

  // Desglose de B: cada centro debe sumar sus horas B; las otras actividades con horas, con nombre.
  if (desglose) {
    for (let i = 0; i < n; i++) {
      const s = suma(desglose.v[i] || []);
      if (s !== reparto.b[i]) errores.push({ clave: "errDesglose", datos: { centro: i, tiene: s, debe: reparto.b[i] } });
    }
    const k = COLS_ITIN.length;
    if (desglose.o.some((nombre, j) => !nombre.trim() && desglose.v.some((v) => v[k + j] > 0))) errores.push({ clave: "errOtraSinNombre" });
  }

  if (tot.faltaB > 0) avisos.push({ clave: "avFaltaB", datos: { x: tot.faltaB } });
  if (tot.cDeD > 0) avisos.push({ clave: "avCDeD", datos: { x: tot.cDeD } });

  // Parte exacta: la del contrato repartida por lectivas contratadas (las de más no cambian la
  // jornada: lo que restan de B lo compensa la preparación).
  const jornada0 = tot.jornada0;
  const exacta = [], dif = [];
  const li = lectivas.map((l, i) => l + (ex[i] || 0));
  for (let i = 0; i < n; i++) {
    const total = li[i] * 60 + reparto.b[i] * 60 + reparto.c[i] + reparto.d[i];
    exacta[i] = (jornada0 * lectivas[i]) / tot.Lc;
    dif[i] = Math.round(total - exacta[i]);
    if (Math.abs(dif[i]) > UMBRAL_AVISO) avisos.push({ clave: "avDesvio", datos: { centro: i, min: dif[i] } });
  }

  // Días: un centro por día; de 2 a 5 lectivas diarias (anexo 6.1.1 de la resolución de inicio de curso).
  const diasDe = Array(n).fill(0);
  for (const x of dias) if (x >= 0 && x < n) diasDe[x]++;
  if (dias.some((x) => x >= 0)) {
    for (let i = 0; i < n; i++) {
      if (diasDe[i] === 0) avisos.push({ clave: "avSinDias", datos: { centro: i } });
      else if (li[i] < 2 * diasDe[i]) avisos.push({ clave: "avPocasLectivas", datos: { centro: i, dias: diasDe[i], lectivas: li[i] } });
      else if (li[i] > 5 * diasDe[i]) avisos.push({ clave: "avMuchasLectivas", datos: { centro: i, dias: diasDe[i], lectivas: li[i] } });
    }
    if (tot.L >= jornada.lectivas && dias.some((x) => x < 0)) avisos.push({ clave: "avCincoDias" });
  } else {
    avisos.push({ clave: "avDiasVacios" });
  }
  return { errores, avisos, tot, exacta, dif, diasDe };
}
