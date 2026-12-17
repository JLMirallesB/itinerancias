// Comprueba app/calculo.js contra pruebas/casos.json (generado por referencia.py).
//     node --test pruebas/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as k from "../app/calculo.js";

const casos = JSON.parse(readFileSync(new URL("./casos.json", import.meta.url), "utf8"));
const CRIT = ["Proporcional: al que más le falte", "Al centro con más lectivas",
  "Al centro con menos lectivas", "Al centro de adscripción"];

const filaJS = (L, resta, extra = 0, j = undefined) => {
  const f = k.fila(L, resta, extra, j);
  return {
    ...(extra ? { de_mas: extra, B_sin_restar: f.faltaB } : {}),
    lectivas: L, resta, B: k.hm(f.b), C: k.hm(f.c), D: k.hm(f.d), total_AB: k.hm(f.totalAB),
    total: k.hm(f.total), B_bloques: f.horasB, C_ajustado: k.hm(f.cAjustado),
    actividades: {
      guardia: f.actividades.guardia, tutoria: f.actividades.tutoria,
      reunion_departamento: f.actividades.reunion, organizacion: f.actividades.organizacion,
    },
    ...(f.cDeD ? { D_bloques: k.hm(f.dBloques), C_de_D: f.cDeD } : {}),
  };
};

test("tabla por lectivas (resta 2)", () => {
  for (const fila of casos.tabla_por_lectivas) assert.deepEqual(filaJS(fila.lectivas, 2), fila);
});

test("19 y 20 lectivas con resta 0 y 1", () => {
  for (const fila of casos.tabla_19_20_otras_restas) assert.deepEqual(filaJS(fila.lectivas, fila.resta), fila);
});

test("lectivas de más (también con contrato parcial)", () => {
  for (const fila of casos.tabla_lectivas_de_mas) assert.deepEqual(filaJS(fila.lectivas, fila.resta, fila.de_mas), fila);
});

test("patrón de actividades del itinerante", () => {
  for (const [n, a] of Object.entries(casos.patron_itinerante)) {
    const x = k.actividadesItinerante(Number(n));
    assert.deepEqual({ reunion_departamento: x.reunion, atencion_familias: x.familias,
      guardia: x.guardia, organizacion: x.organizacion }, a);
  }
});

function probarItinerancia(caso, j, pref = "") {
  const nombre = `${pref}itinerancia ${caso.lectivas.join("+")} (de más ${caso.de_mas.join("+")}) · ${caso.criterio} · adscr. ${caso.adscripcion} · resta ${caso.resta}`;
  test(nombre, () => {
    const r = k.itinerancia(caso.lectivas, CRIT.indexOf(caso.criterio), caso.adscripcion, caso.resta, caso.de_mas, j);
    const e = caso.esperado;
    if (e === null) return assert.equal(r, null);
    assert.equal(r.Lc, e.lectivas_contratadas);
    assert.equal(r.L, e.lectivas_totales);
    assert.equal(r.horasB, e.B_total);
    assert.equal(r.faltaB, e.B_sin_restar);
    const t = k.totalesDocente(caso.lectivas, caso.resta, caso.de_mas, j);
    assert.equal(t.horasB + 0, e.B_total);
    assert.equal(k.hm(t.jornada), e.jornada_total);
    assert.equal(k.hm(r.c), e.C_total);
    assert.equal(k.hm(r.d), e.D_total);
    assert.equal(k.hm(r.jornada), e.jornada_total);
    const obtenido = r.centros.map((c) => c && ({
      lectivas: c.lectivas, de_mas: c.extra, B_horas: c.b, B_restado: c.restado,
      reunion_departamento: c.actividades.reunion, atencion_familias: c.actividades.familias,
      guardia: c.actividades.guardia, organizacion: c.actividades.organizacion, tutoria: c.actividades.tutoria,
      C: k.hm(c.c), D: k.hm(c.d), total_AB: k.hm(c.totalAB), total: k.hm(c.total),
    }));
    assert.deepEqual(obtenido, e.centros);
  });
}
for (const caso of casos.casos_itinerancia) probarItinerancia(caso);

// Perfiles de jornada: los de serie (2026, 2027) y otros inventados para probar la parte general.
const jsJ = (id, x) => k.PERFILES[id] || k.sanearJornada({ lectivas: x.lectivas, b: x.b, c: x.c, d: x.d, maxDeMas: x.max_de_mas, restaMax: x.resta_max });
for (const [id, p] of Object.entries(casos.perfiles)) {
  const j = jsJ(id, p.jornada);
  test(`perfil ${id}: es válido y coincide con la referencia`, () => {
    assert.ok(j);
    assert.deepEqual({ lectivas: j.lectivas, b: j.b, c: j.c, d: j.d, max_de_mas: j.maxDeMas, resta_max: j.restaMax }, p.jornada);
  });
  test(`perfil ${id}: tablas`, () => {
    for (const fila of p.tabla_por_lectivas) assert.deepEqual(filaJS(fila.lectivas, fila.resta, 0, j), fila);
    for (const fila of p.tabla_19_20_otras_restas) assert.deepEqual(filaJS(fila.lectivas, fila.resta, 0, j), fila);
    for (const fila of p.tabla_lectivas_de_mas) assert.deepEqual(filaJS(fila.lectivas, fila.resta, fila.de_mas, j), fila);
  });
  for (const caso of p.casos_itinerancia) probarItinerancia(caso, j, `[${id}] `);
}

test("con 35 h el total es la parte exacta redondeada al minuto y D se lleva la diferencia", () => {
  const j = k.PERFILES[2027];
  for (let L = 2; L <= 18; L++) {
    const f = k.fila(L, 2, 0, j);
    assert.equal(f.total, k.red((2100 * L) / 18));
    assert.equal(f.c, 10 * L);
    assert.equal(f.totalABBloques + f.cAjustado + f.dBloques, f.total);
  }
  assert.equal(k.hm(k.fila(14, 2, 0, j).d), "5:26");
  assert.equal(k.hm(k.fila(20, 2, 0, j).total), "35:00");
  assert.equal(k.hm(k.fila(20, 2, 0, j).d), "9:00");
});

test("perfiles personalizados fuera de rango se rechazan", () => {
  const ok = { lectivas: 18, b: 7, c: 180, d: 420, maxDeMas: 2, restaMax: 2 };
  assert.ok(k.sanearJornada(ok));
  assert.equal(k.sanearJornada({ ...ok, b: 8 }), null);
  assert.equal(k.sanearJornada({ ...ok, c: 1.5 }), null);
  assert.equal(k.sanearJornada({ ...ok, restaMax: 3 }), null);
  assert.equal(k.sanearJornada("2030"), null);
});

test("leerHM", () => {
  assert.equal(k.leerHM("5:27"), 327);
  assert.equal(k.leerHM("3,5"), 210);
  assert.equal(k.leerHM("2"), 120);
  assert.equal(k.leerHM("5:7"), null);
  assert.equal(k.leerHM("abc"), null);
});

test("con lectivas de más la jornada sigue siendo la del contrato (la preparación compensa)", () => {
  for (const resta of [0, 1, 2]) for (const extra of [1, 2]) {
    const f = k.fila(18, resta, extra);
    assert.equal(k.hm(f.total), "37:30");
    assert.equal(f.d, 450 + (resta - 1) * extra * 60);
  }
  const t = k.totalesDocente([12, 0], 2, [1, 0]); // contrato 12 + 1 de más
  assert.equal(k.hm(t.jornada), "25:00");
  assert.equal(k.hm(t.d), "6:00");
});
