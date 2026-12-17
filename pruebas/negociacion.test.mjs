// node --test pruebas/
import { test } from "node:test";
import assert from "node:assert/strict";
import { itinerancia } from "../app/calculo.js";
import * as k from "../app/calculo.js";
import * as n from "../app/negociacion.js";

const r = itinerancia([14, 4], 0, 1, 2);
const reparto = { b: r.centros.map((c) => c.b), c: r.centros.map((c) => c.c), d: r.centros.map((c) => c.d) };
const base = () => n.nuevoEstado({
  docente: "Coro1", centros: [["Centro 1", 14], ["Centro 2", 4]], adscripcion: 0, resta: 2,
  autor: 0, reparto, dias: [0, 0, 0, 1, 0], comentario: "Primera propuesta",
});

test("ida y vuelta por el enlace", async () => {
  const e = base();
  const cad = await n.codificar(e);
  assert.match(cad, /^1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await n.decodificar(cad), e);
});

test("sin compresión también se lee", async () => {
  const e = base();
  const cad = "0." + Buffer.from(JSON.stringify(e)).toString("base64url");
  assert.deepEqual(await n.decodificar(cad), e);
});

test("enlaces dañados o manipulados se rechazan", async () => {
  await assert.rejects(n.decodificar("1.@@@"), /formato/);
  await assert.rejects(n.decodificar("1.AAAA"), /formato/);
  const malo = { ...base(), c: [["X", 30], ["Y", 4]] };
  await assert.rejects(n.decodificar("0." + Buffer.from(JSON.stringify(malo)).toString("base64url")), /lectivas/);
});

test("los textos se recortan y limpian", () => {
  const e = n.sanear({ ...base(), d: "a\u0000b".padEnd(200, "x") });
  assert.equal(e.d.length, n.MAX_TEXTO);
  assert.ok(!e.d.includes("\u0000"));
});

test("huella estable y sensible al contenido", async () => {
  const e = base();
  const h1 = await n.huella(e);
  assert.match(h1, /^[0-9A-HJKMNP-TV-Z]{3}-[0-9A-HJKMNP-TV-Z]{3}$/);
  assert.equal(await n.huella(n.sanear(JSON.parse(JSON.stringify(e)))), h1);
  const otra = n.conPropuesta(e, { autor: 1, reparto: { ...reparto, b: [4, 3] }, dias: e.h[0].ds, comentario: "" });
  assert.notEqual(await n.huella(otra), h1);
  // aceptar no cambia lo acordado, así que la huella se mantiene
  assert.equal(await n.huella(n.conAceptacion(e, { autor: 1, comentario: "ok" })), h1);
});

test("aceptaciones y acuerdo", () => {
  let e = base();
  assert.deepEqual(n.aceptaciones(e), [true, false]);
  assert.equal(n.hayAcuerdo(e), false);
  e = n.conPropuesta(e, { autor: 1, reparto, dias: [0, 0, 1, 1, 0], comentario: "" });
  assert.deepEqual(n.aceptaciones(e), [false, true]);
  e = n.conAceptacion(e, { autor: 0, comentario: "" });
  assert.equal(n.hayAcuerdo(e), true);
});

test("revisión: sumas, desvío y días", () => {
  const ok = n.revisar({ lectivas: [14, 4], resta: 2, reparto, dias: [0, 0, 0, 1, 0] });
  assert.deepEqual(ok.errores, []);
  assert.deepEqual(ok.dif, [-27, 27]);
  const mal = n.revisar({ lectivas: [14, 4], resta: 2, reparto: { ...reparto, b: [6, 2] }, dias: [0, 0, 0, 1, 1] });
  assert.equal(mal.errores[0].clave, "errSumaB");
  assert.ok(mal.avisos.some((a) => a.clave === "avDesvio"));
  const dias = n.revisar({ lectivas: [14, 4], resta: 2, reparto, dias: [0, 0, 0, 0, 0] });
  assert.ok(dias.avisos.some((a) => a.clave === "avSinDias" && a.datos.centro === 1));
});

test("lectivas de más en la negociación", async () => {
  // 14 + 4 contratadas, 1 de más en Centro 1 (resta 2): B total 5, Centro 1 pasa de 5 a 3
  const r2 = itinerancia([14, 4], 0, 1, 2, [1, 0]);
  const rep = { b: r2.centros.map((c) => c.b), c: r2.centros.map((c) => c.c), d: r2.centros.map((c) => c.d) };
  const e = n.nuevoEstado({ docente: "Coro1", centros: [["Centro 1", 14, 1], ["Centro 2", 4]], adscripcion: 0, resta: 2,
    autor: 0, reparto: rep, dias: [0, 0, 0, 1, 0], comentario: "" });
  assert.deepEqual(e.c, [["Centro 1", 14, 1], ["Centro 2", 4]]);
  assert.deepEqual(await n.decodificar(await n.codificar(e)), e);
  const rev = n.revisar({ lectivas: [14, 4], extra: [1, 0], resta: 2, reparto: rep, dias: e.h[0].ds });
  assert.deepEqual(rev.errores, []);
  assert.equal(rev.tot.horasB, 5);
  assert.equal(Math.round(rev.exacta[0] + rev.exacta[1]), rev.tot.jornada);
  // las de más no pueden pasar de 2 ni el contrato de 18
  assert.throws(() => n.sanear({ ...e, c: [["Centro 1", 14, 3], ["Centro 2", 4]] }), /lectivas/);
  assert.throws(() => n.sanear({ ...e, c: [["Centro 1", 15, 2], ["Centro 2", 4]] }), /lectivas/);
  assert.throws(() => n.sanear({ ...e, c: [["Centro 1", 14, 2], ["Centro 2", 4, 1]] }), /lectivas/);
});

test("jornada en el enlace: sin ella es la de 37:30 y conserva la huella", async () => {
  const e = base();
  assert.equal(e.j, undefined);
  assert.equal(n.jornadaDe(e).id, "2026");
  const h0 = await n.huella(e);
  const e35 = n.sanear({ ...e, j: "2027" });
  assert.equal(n.jornadaDe(e35).id, "2027");
  assert.notEqual(await n.huella(e35), h0);
  assert.deepEqual(await n.decodificar(await n.codificar(e35)), e35);
  const propia = { lectivas: 17, b: 6, c: 150, d: 405, maxDeMas: 3, restaMax: 1 };
  // 14 + 4 = 18 no cabe en una jornada de 17 lectivas
  assert.throws(() => n.sanear({ ...e, j: propia, r: 1 }), /lectivas/);
  const ep = n.sanear({ ...e, c: [["Centro 1", 13], ["Centro 2", 4]], j: propia, r: 1 });
  assert.deepEqual(ep.j, propia);
  assert.equal(n.jornadaDe(ep).lectivas, 17);
  assert.deepEqual(await n.decodificar(await n.codificar(ep)), ep);
  assert.throws(() => n.sanear({ ...e, j: "2030" }), /jornada/);
  assert.throws(() => n.sanear({ ...e, j: { ...propia, b: 9 } }), /jornada/);
});

test("con 35 h la revisión usa los totales de esa jornada", () => {
  const { itinerancia, PERFILES } = k;
  const j = PERFILES[2027];
  const r35 = itinerancia([14, 4], 0, 1, 2, null, j);
  const rep = { b: r35.centros.map((c) => c.b), c: r35.centros.map((c) => c.c), d: r35.centros.map((c) => c.d) };
  const rev = n.revisar({ lectivas: [14, 4], resta: 2, reparto: rep, dias: [0, 0, 0, 1, 0], jornada: j });
  assert.equal(rev.errores.length, 0);
  assert.equal(rev.tot.jornada, 35 * 60);
  // el reparto de 37:30 no cuadra con la de 35 h
  const r37 = itinerancia([14, 4], 0, 1, 2);
  const rev2 = n.revisar({ lectivas: [14, 4], resta: 2, reparto: { b: r37.centros.map((c) => c.b), c: r37.centros.map((c) => c.c), d: r37.centros.map((c) => c.d) }, dias: [0, 0, 0, 1, 0], jornada: j });
  assert.ok(rev2.errores.some((x) => x.clave === "errSumaC"));
});
