// Cálculo del reparto de la jornada docente. Traducción literal de pruebas/referencia.py:
// cualquier cambio aquí debe hacerse también allí (y en el Excel). Todo en minutos enteros,
// redondeo «mitad hacia arriba» como ROUND de Excel. Sin dependencias; funciona en el
// navegador y en Node (node --test pruebas/).

export const LECTIVAS_COMPLETA = 18;
export const COMPLEMENTARIAS = 7; // B, horario semanal fijo
export const COMPUTO_MENSUAL = 5; // C
export const PREPARACION = 7.5; // D
export const RESTA_POR_DEFECTO = 2; // h de B que se restan por lectiva por encima de 18 («como máximo dos»)
export const MAX_LECTIVAS = 20;
export const MAX_DE_MAS = 2; // lectivas de más sobre las contratadas (también con contrato parcial)

// Criterios para la hora de B sobrante (el índice es lo que se guarda).
export const CRITERIOS = ["proporcional", "mas", "menos", "adscripcion"];

// Hoja «Complementarias por bloques», ≤ 18 lectivas: (guardia, tutoría, reunión, organización).
export const PATRON = [
  [0, 0, 0, 0], [0, 0, 1, 0], [0, 1, 1, 0], [1, 1, 1, 0],
  [1, 2, 1, 0], [1, 2, 1, 1], [1, 2, 1, 2], [1, 2, 1, 3],
];

// Con 19-20 lectivas se quita primero la guardia, luego organización hasta 1 y luego tutoría.
export function patronMasDe18(n) {
  const g = n >= 7 ? 1 : 0;
  const t = n >= 4 ? 2 : 1;
  return [g, t, 1, n - g - t - 1];
}

// Con lectivas de más: mismo orden que con 19-20; por debajo de 3 h coincide con PATRON.
export const patronConExtra = (n) => (n >= 3 ? patronMasDe18(n) : PATRON[n]);

// Itinerancia: (reunión de departamento, atención a familias, guardia, organización) por horas B.
export const PATRON_ITINERANTE = [
  [0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 0, 1],
  [1, 1, 1, 1], [1, 1, 1, 2], [1, 1, 2, 2], [1, 1, 2, 3],
];

export const red = (x) => Math.floor(x + 0.5 + 1e-9);

export function hm(min) {
  const s = min < 0 ? "-" : "";
  const m = Math.abs(Math.round(min));
  return `${s}${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

// «5:27», «5», «5,5» o «5.5» → minutos; null si no se entiende.
export function leerHM(texto) {
  const t = String(texto).trim();
  let m = /^(\d{1,3}):([0-5]\d)$/.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = /^(\d{1,3})(?:[.,](\d+))?$/.exec(t);
  if (m) return red(Number(`${m[1]}.${m[2] || 0}`) * 60);
  return null;
}

export const restaValida = (r) => (r === 0 || r === 1 || r === 2 ? r : RESTA_POR_DEFECTO);

// 19 o 20 lectivas en las tablas = 18 contratadas + 1 o 2 de más.
const normalizar = (L, extra = 0) => (L > LECTIVAS_COMPLETA ? [LECTIVAS_COMPLETA, extra + L - LECTIVAS_COMPLETA] : [L, extra]);

/** B, C y D proporcionales (minutos) para L lectivas contratadas (2-18). */
const base = (L) => ({
  b: red((COMPLEMENTARIAS * 60 * L) / LECTIVAS_COMPLETA),
  c: red((COMPUTO_MENSUAL * 60 * L) / LECTIVAS_COMPLETA),
  d: red((PREPARACION * 60 * L) / LECTIVAS_COMPLETA),
});

/**
 * D con lectivas de más: compensa lo que la jornada gana o pierde (extra·60 − lo restado de B) para
 * que siga siendo la del contrato (4-11-2026; con la resta de 2 h, +1 h por lectiva de más). No baja de 0.
 */
export const dConExtra = (d, restadoMin, extra) => Math.max(0, d + restadoMin - extra * 60);

/** Hoja «Reparto proporcional»: minutos de B, C y D para L lectivas (2-20) y las de más. */
export function proporcional(L0, resta = RESTA_POR_DEFECTO, extra0 = 0) {
  const [L, extra] = normalizar(L0, extra0);
  const { b, c, d } = base(L);
  const restado = Math.min(b, resta * extra * 60);
  return { b: b - restado, c, d: dConExtra(d, restado, extra), faltaMin: Math.max(0, resta * extra * 60 - b) };
}

/** Hoja «Complementarias por bloques»: horas B enteras, C ajustado y D (minutos). */
export function bloques(L0, resta = RESTA_POR_DEFECTO, extra0 = 0) {
  const [L, extra] = normalizar(L0, extra0);
  const { b, c, d } = base(L);
  const horasB0 = red((COMPLEMENTARIAS * L) / LECTIVAS_COMPLETA); // 3,5 → 4
  const restado = Math.min(horasB0, resta * extra);
  return { horasB: horasB0 - restado, c: c - (horasB0 * 60 - b), d: dConExtra(d, restado * 60, extra), faltaB: Math.max(0, resta * extra - horasB0) };
}

export function actividadesBloques(L0, resta = RESTA_POR_DEFECTO, extra0 = 0) {
  const [L, extra] = normalizar(L0, extra0);
  const n = bloques(L, resta, extra).horasB;
  const [guardia, tutoria, reunion, organizacion] = extra > 0 ? patronConExtra(n) : PATRON[n];
  return { guardia, tutoria, reunion, organizacion };
}

/** Fila completa de las tablas para L lectivas (o L contratadas y `extra` de más). */
export function fila(L, resta = RESTA_POR_DEFECTO, extra = 0) {
  const p = proporcional(L, resta, extra);
  const k = bloques(L, resta, extra);
  const li = L + extra; // lectivas que imparte
  return {
    L, extra, li, ...p, totalAB: li * 60 + p.b, total: li * 60 + p.b + p.c + p.d,
    horasB: k.horasB, cAjustado: k.c, totalABBloques: li * 60 + k.horasB * 60, faltaB: k.faltaB,
    actividades: actividadesBloques(L, resta, extra),
  };
}

export function actividadesItinerante(horasB) {
  const [reunion, familias, guardia, organizacion] = PATRON_ITINERANTE[Math.max(0, Math.min(7, horasB))];
  return { reunion, familias, guardia, organizacion, tutoria: 0 };
}

const comparar = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? -Infinity, y = b[i] ?? -Infinity;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

/**
 * Hoja «Itinerancia». lectivas: contratadas en cada centro, 2 o 3 números (0 = centro no usado);
 * extra: lectivas de más en cada centro (0-2, como mucho 2 en total y solo donde hay contratadas).
 * criterio: índice en CRITERIOS; adscripcion: 1, 2 o 3. Devuelve null si las contratadas no suman
 * un entero entre 2 y 18 o las de más no son válidas. Minutos en b/c/d; `exacta` = parte exacta.
 */
export function itinerancia(lectivas, criterio = 0, adscripcion = 1, resta = RESTA_POR_DEFECTO, extra = null) {
  const ls = lectivas.map((x) => Number(x) || 0);
  const ex = (extra || ls.map(() => 0)).map((x) => Number(x) || 0);
  const L = ls.reduce((a, b) => a + b, 0);
  if (!(L >= 2 && L <= LECTIVAS_COMPLETA && Number.isInteger(L))) return null;
  if (ex.length !== ls.length || ex.some((e, i) => !Number.isInteger(e) || e < 0 || (e > 0 && ls[i] <= 0))
    || ex.reduce((a, b) => a + b, 0) > MAX_DE_MAS) return null;
  const { horasB: horasB0, c: cTot, d: dTot } = bloques(L, resta);
  const n = ls.length;
  const cuota = ls.map((l) => (horasB0 * l) / L);
  const entera = cuota.map((q) => Math.trunc(q + 1e-9));
  const resto = cuota.map((q, i) => q - entera[i]);
  const sobrantes = horasB0 - entera.reduce((a, b) => a + b, 0);

  const clave = (i) => {
    const l = ls[i];
    if (l <= 0) return [-1];
    return [
      [resto[i], l, -i],
      [l, resto[i], -i],
      [21 - l, resto[i], -i],
      [i + 1 === adscripcion ? 1 : 0, resto[i], l, -i],
    ][criterio];
  };
  const orden = [...Array(n).keys()].sort((i, j) => comparar(clave(j), clave(i)) || i - j);
  const b = entera.slice();
  for (const i of orden.slice(0, sobrantes)) b[i] += 1;

  const c = ls.map((l) => red((cTot * l) / L));
  const d = ls.map((l) => red((dTot * l) / L));
  const k = ls.indexOf(Math.max(...ls)); // el de más lectivas (el primero si empatan) absorbe el minuto
  c[k] += cTot - c.reduce((a, x) => a + x, 0);
  d[k] += dTot - d.reduce((a, x) => a + x, 0);

  // Lectivas de más: se restan de B del centro donde se imparten; si no llega, de los otros (el de
  // más horas B primero; empate → número menor). Si ni así, B queda en 0 y `faltaB` lo dice.
  const quitado = b.map((x, i) => Math.min(x, resta * ex[i]));
  let faltaB = ex.reduce((a, e) => a + resta * e, 0) - quitado.reduce((a, x) => a + x, 0);
  quitado.forEach((q, i) => { b[i] -= q; });
  for (const i of [...Array(n).keys()].sort((x, y) => b[y] - b[x] || x - y)) {
    const q = Math.min(b[i], faltaB);
    b[i] -= q; quitado[i] += q; faltaB -= q;
  }
  // D compensa en cada centro: + lo restado allí, − sus lectivas de más. Si un centro quedara por
  // debajo de 0, lo que falta sale del centro con más D (empate → número menor).
  ls.forEach((_, i) => { d[i] += (quitado[i] - ex[i]) * 60; });
  let deficit = d.reduce((a, x) => a + Math.max(0, -x), 0);
  ls.forEach((_, i) => { d[i] = Math.max(0, d[i]); });
  for (const i of [...Array(n).keys()].sort((x, y) => d[y] - d[x] || x - y)) {
    const q = Math.min(d[i], deficit);
    d[i] -= q; deficit -= q;
  }
  const dFinal = d.reduce((a, x) => a + x, 0);

  const jornada0 = L * 60 + horasB0 * 60 + cTot + dTot; // la del contrato
  const E = ex.reduce((a, x) => a + x, 0);
  const horasB = b.reduce((a, x) => a + x, 0);
  const jornada = (L + E) * 60 + horasB * 60 + cTot + dFinal;
  const centros = ls.map((l, i) => {
    if (l <= 0) return null;
    const li = l + ex[i];
    return {
      lectivas: l, extra: ex[i], li, b: b[i], restado: quitado[i], c: c[i], d: d[i],
      actividades: actividadesItinerante(b[i]),
      totalAB: li * 60 + b[i] * 60,
      total: li * 60 + b[i] * 60 + c[i] + d[i],
      exacta: (jornada0 * l) / L,
    };
  });
  return { Lc: L, L: L + E, extra: E, horasB, faltaB, c: cTot, d: dFinal, jornada, centros };
}

/** Totales que deben respetar las propuestas de reparto (para la negociación). */
export function totalesDocente(lectivas, resta = RESTA_POR_DEFECTO, extra = null) {
  const ls = lectivas.map((x) => Number(x) || 0);
  const ex = (extra || ls.map(() => 0)).map((x) => Number(x) || 0);
  const Lc = ls.reduce((a, b) => a + b, 0);
  const E = ex.reduce((a, b) => a + b, 0);
  if (!(Lc >= 2 && Lc <= LECTIVAS_COMPLETA && Number.isInteger(Lc)) || E > MAX_DE_MAS) return null;
  const { horasB: horasB0, c, d: d0 } = bloques(Lc, resta);
  const restado = Math.min(horasB0, resta * E);
  const horasB = horasB0 - restado;
  const d = dConExtra(d0, restado * 60, E);
  const jornada0 = Lc * 60 + horasB0 * 60 + c + d0; // la del contrato
  return { Lc, L: Lc + E, extra: E, horasB0, horasB, faltaB: Math.max(0, resta * E - horasB0), c, d0, d, jornada0, jornada: (Lc + E) * 60 + horasB * 60 + c + d };
}
