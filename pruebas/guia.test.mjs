// node --test pruebas/  — guía de desglose de B y desglose en las propuestas de negociación
import { test } from "node:test";
import assert from "node:assert/strict";
import { itinerancia, actividadesBloques, actividadesItinerante } from "../app/calculo.js";
import * as G from "../app/guia.js";
import * as n from "../app/negociacion.js";

test("la guía vacía da la propuesta de serie", () => {
  const g = G.vacia();
  for (let L = 2; L <= 20; L++) {
    const a = actividadesBloques(L, 2);
    assert.deepEqual(G.filaCentro(g, L, 2).v, G.COLS_CENTRO.map((k) => a[k]));
  }
  for (let h = 0; h <= 7; h++) {
    const a = actividadesItinerante(h);
    assert.deepEqual(G.filaItin(g, h).v, G.COLS_ITIN.map((k) => a[k]));
  }
});

test("filas propias, otras actividades y filas que no suman", () => {
  const g = G.vacia();
  G.anadirOtra(g, "itin", "Coordinación TIC");
  // 3 h B: reunión 1, organización 1, otra 1
  G.ponerFila(g, "itin", 3, [1, 0, 1, 0, 1], G.serieItin(3));
  assert.deepEqual(G.filaItin(g, 3), { v: [1, 0, 1, 0, 1], propia: true, invalida: false });
  assert.deepEqual(G.filaItin(g, 2).v, [...G.serieItin(2), 0]);
  // una fila que no suma se marca y se usa la de serie
  g.itin.f[4] = [1, 1, 1, 1, 1];
  const f4 = G.filaItin(g, 4);
  assert.equal(f4.invalida, true);
  assert.deepEqual(f4.v, [...G.serieItin(4), 0]);
  // si se deja igual que la de serie, la fila se borra
  G.ponerFila(g, "itin", 2, [...G.serieItin(2), 0], G.serieItin(2));
  assert.equal(2 in g.itin.f, false);
  G.quitarOtra(g, "itin", 0);
  assert.deepEqual(g.itin.o, []);
  assert.equal(g.itin.f[3].length, G.COLS_ITIN.length);
});

test("sanearGuia descarta lo que no entiende", () => {
  const g = G.sanearGuia({ centro: { o: ["x".repeat(99)], f: { 14: [1, 2, 1, 1, 0], 99: [1], 15: "no" } }, itin: null, otra: 1 });
  assert.equal(g.centro.o[0].length, G.MAX_NOMBRE);
  assert.deepEqual(Object.keys(g.centro.f), ["14"]);
  assert.deepEqual(g.itin, { o: [], f: {} });
  assert.deepEqual(G.sanearGuia(null), G.vacia());
});

const r = itinerancia([14, 4], 0, 1, 2);
const reparto = { b: r.centros.map((c) => c.b), c: r.centros.map((c) => c.c), d: r.centros.map((c) => c.d) };
const datos = (desglose) => ({
  docente: "Coro1", centros: [["Centro 1", 14], ["Centro 2", 4]], adscripcion: 0, resta: 2,
  autor: 0, reparto, dias: [0, 0, 0, 1, 0], comentario: "", desglose,
});

test("el desglose de serie no viaja en el enlace y no cambia la huella", async () => {
  const sin = n.nuevoEstado(datos(undefined));
  const deSerie = n.nuevoEstado(datos(G.desgloseInicial(G.vacia(), reparto.b)));
  assert.equal("ac" in deSerie.h[0], false);
  assert.equal(await n.huella(deSerie), await n.huella(sin));
});

test("un desglose propio viaja, se valida y cambia la huella", async () => {
  // Centro 1 (5 h B): cambia una guardia por «Biblioteca»; Centro 2 (2 h) como la guía
  const ac = { o: ["Biblioteca", ""], v: [[1, 1, 2, 0, 1, 0], [1, 1, 0, 0, 0, 0]] };
  const e = n.nuevoEstado(datos(ac));
  assert.deepEqual(e.h[0].ac, { o: ["Biblioteca"], v: [[1, 1, 2, 0, 1], [1, 1, 0, 0, 0]] }); // la otra vacía se quita
  assert.deepEqual(await n.decodificar(await n.codificar(e)), e);
  assert.notEqual(await n.huella(e), await n.huella(n.nuevoEstado(datos(undefined))));
  assert.equal(n.revisar({ lectivas: [14, 4], resta: 2, reparto, dias: e.h[0].ds, desglose: e.h[0].ac }).errores.length, 0);

  const mal = { o: [""], v: [[1, 1, 1, 0, 1], [1, 1, 0, 0, 0]] };
  const claves = n.revisar({ lectivas: [14, 4], resta: 2, reparto, dias: [0, 0, 0, 1, 0], desglose: mal }).errores.map((x) => x.clave);
  assert.deepEqual(claves, ["errDesglose", "errOtraSinNombre"]);
});

test("desgloses mal formados se rechazan", () => {
  const e = n.nuevoEstado(datos(undefined));
  const con = (ac) => ({ ...e, h: [{ ...e.h[0], ac }] });
  assert.throws(() => n.sanear(con({ o: [], v: [[1, 1, 1]] })), /reparto/);
  assert.throws(() => n.sanear(con({ o: ["a"], v: [[1, 1, 1, 1], [1, 1, 0, 0]] })), /reparto/);
  assert.throws(() => n.sanear(con({ o: [], v: [[1, 1, 1, -1], [1, 1, 0, 0]] })), /reparto/);
  assert.equal(n.sanear(con(null)).h[0].ac, undefined);
});
