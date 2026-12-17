// Guía de desglose de B en actividades. La de serie (calculo.js) es una propuesta de diseño, no
// una norma; cada jefatura puede cambiarla y añadir «otras» actividades con nombre libre. La guía
// propia se guarda en el navegador (lo hace app.js); aquí solo hay funciones puras.
//
// Guía: { centro: {o, f}, itin: {o, f} }
//   o  nombres de las otras actividades (columnas que se añaden al final)
//   f  filas cambiadas: centro por lectivas (2-29, según la jornada), itinerante por horas B (0-7). Las que no
//      están usan la propuesta de serie con 0 h en las otras.

import { actividadesBloques, actividadesItinerante, bloques, RESTA_POR_DEFECTO } from "./calculo.js";

export const COLS_CENTRO = ["guardia", "tutoria", "reunion", "organizacion"];
// «familias» es «Atención a familias / tutoría»: al itinerante no se le asigna tutoría de grupo (tutoria = 0).
export const COLS_ITIN = ["reunion", "familias", "organizacion", "guardia"];
export const MAX_OTRAS = 6;
export const MAX_NOMBRE = 40;
export const MAX_HB = 7; // horas B de un centro como máximo

const texto = (x, max) => String(x ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);
const suma = (v) => v.reduce((a, b) => a + b, 0);
const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export const vacia = () => ({ centro: { o: [], f: {} }, itin: { o: [], f: {} } });

export const serieCentro = (L, resta = RESTA_POR_DEFECTO, j = undefined) => {
  const a = actividadesBloques(L, resta, 0, j);
  return COLS_CENTRO.map((k) => a[k]);
};
export const serieItin = (n) => {
  const a = actividadesItinerante(n);
  return COLS_ITIN.map((k) => a[k]);
};

/** Limpia una guía leída del navegador o de un fichero: lo que no se entiende se descarta. */
export function sanearGuia(g) {
  const out = vacia();
  for (const [parte, ncols, claves] of [["centro", COLS_CENTRO.length, (k) => k >= 2 && k <= 29], ["itin", COLS_ITIN.length, (k) => k >= 0 && k <= MAX_HB]]) {
    const x = g?.[parte];
    if (!x || typeof x !== "object") continue;
    const o = Array.isArray(x.o) ? x.o.slice(0, MAX_OTRAS).map((s) => texto(s, MAX_NOMBRE)) : [];
    out[parte].o = o;
    for (const [k, v] of Object.entries(x.f && typeof x.f === "object" ? x.f : {})) {
      const n = Number(k);
      if (!Number.isInteger(n) || !claves(n) || !Array.isArray(v) || v.length !== ncols + o.length) continue;
      if (!v.every((y) => Number.isInteger(y) && y >= 0 && y <= MAX_HB)) continue;
      out[parte].f[n] = v.slice();
    }
  }
  return out;
}

/**
 * Fila de la guía. Devuelve {v, propia, invalida}: v son las horas por columna (las de serie más
 * las otras); si la fila propia no suma las horas B, se usa la de serie y se marca invalida.
 */
function fila(parte, clave, serie, horasB) {
  const base = [...serie, ...parte.o.map(() => 0)];
  const p = parte.f[clave];
  if (!p) return { v: base, propia: false, invalida: false };
  if (suma(p) !== horasB) return { v: base, propia: true, invalida: true, editada: p };
  return { v: p.slice(), propia: !iguales(p, base), invalida: false };
}

export const filaCentro = (g, L, resta = RESTA_POR_DEFECTO, j = undefined) =>
  fila(g.centro, L, serieCentro(L, resta, j), bloques(L, resta, 0, j).horasB);
export const filaItin = (g, n) => fila(g.itin, n, serieItin(n), n);

/** Guarda una fila editada; si coincide con la de serie, se borra. */
export function ponerFila(g, parte, clave, v, serie) {
  const base = [...serie, ...g[parte].o.map(() => 0)];
  if (iguales(v, base)) delete g[parte].f[clave];
  else g[parte].f[clave] = v.slice();
}

export function anadirOtra(g, parte, nombre = "") {
  if (g[parte].o.length >= MAX_OTRAS) return;
  g[parte].o.push(texto(nombre, MAX_NOMBRE));
  for (const v of Object.values(g[parte].f)) v.push(0);
}

export function quitarOtra(g, parte, j) {
  const ncols = (parte === "centro" ? COLS_CENTRO : COLS_ITIN).length;
  g[parte].o.splice(j, 1);
  for (const [k, v] of Object.entries(g[parte].f)) {
    v.splice(ncols + j, 1);
    // si al quitar la columna la fila deja de sumar, se queda marcada como inválida para revisarla
    g[parte].f[k] = v;
  }
}

export const esDeSerie = (g) =>
  !g.centro.o.length && !g.itin.o.length && !Object.keys(g.centro.f).length && !Object.keys(g.itin.f).length;

/**
 * Desglose de una propuesta de negociación por centro (columnas COLS_ITIN + otras), a partir de
 * las horas B de cada centro y la guía. Devuelve {o, v}.
 */
export function desgloseInicial(g, b) {
  return { o: g.itin.o.slice(), v: b.map((n) => filaItin(g, Math.min(n, MAX_HB)).v) };
}

/** ¿El desglose coincide con la propuesta de serie? (entonces no hace falta llevarlo en el enlace) */
export const desgloseDeSerie = (ac, b) =>
  ac.v.every((v, i) => iguales(v.slice(0, COLS_ITIN.length), serieItin(Math.min(b[i], MAX_HB))) && v.slice(COLS_ITIN.length).every((x) => x === 0));
