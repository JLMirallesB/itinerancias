// Comprueba app/calculo.js contra pruebas/casos.json (generado por referencia.py).
//     node --test pruebas/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as k from "../app/calculo.js";

const casos = JSON.parse(readFileSync(new URL("./casos.json", import.meta.url), "utf8"));
const CRIT = ["Proporcional: al que más le falte", "Al centro con más lectivas",
  "Al centro con menos lectivas", "Al centro de adscripción"];

const filaJS = (L, resta, extra = 0) => {
  const f = k.fila(L, resta, extra);
  return {
    ...(extra ? { de_mas: extra, B_sin_restar: f.faltaB } : {}),
    lectivas: L, resta, B: k.hm(f.b), C: k.hm(f.c), D: k.hm(f.d), total_AB: k.hm(f.totalAB),
    total: k.hm(f.total), B_bloques: f.horasB, C_ajustado: k.hm(f.cAjustado),
    actividades: {
      guardia: f.actividades.guardia, tutoria: f.actividades.tutoria,
      reunion_departamento: f.actividades.reunion, organizacion: f.actividades.organizacion,
    },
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

for (const caso of casos.casos_itinerancia) {
  const nombre = `itinerancia ${caso.lectivas.join("+")} (de más ${caso.de_mas.join("+")}) · ${caso.criterio} · adscr. ${caso.adscripcion} · resta ${caso.resta}`;
  test(nombre, () => {
    const r = k.itinerancia(caso.lectivas, CRIT.indexOf(caso.criterio), caso.adscripcion, caso.resta, caso.de_mas);
    const e = caso.esperado;
    if (e === null) return assert.equal(r, null);
    assert.equal(r.Lc, e.lectivas_contratadas);
    assert.equal(r.L, e.lectivas_totales);
    assert.equal(r.horasB, e.B_total);
    assert.equal(r.faltaB, e.B_sin_restar);
    const t = k.totalesDocente(caso.lectivas, caso.resta, caso.de_mas);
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
