// Interfaz. Todo el texto de usuario se pinta con textContent (nunca innerHTML): los enlaces de
// negociación vienen de fuera y pueden traer cualquier cosa.
import * as K from "./calculo.js";
import * as N from "./negociacion.js";
import * as G from "./guia.js";
import { VERSION, FECHA } from "./version.js";
import { cargarCambios } from "./cambios.js";
const fechaVersion = () => { const [a, m, d] = FECHA.split("-"); return `${+d}-${+m}-${a}`; }; // 2-11-2026, como en el Excel
import { TEXTOS, ENLACES } from "./textos.js";

// ------------------------------------------------------------------ utilidades
const $ = (sel) => document.querySelector(sel);
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

const S = {
  idioma: leer("idioma") || (/^(ca|va)/i.test(navigator.language || "") ? "va" : "es"),
  tab: "tablas",
  abiertas: new Set(), // tablas desplegadas
  consulta: { L: 18, extra: 0, modo: "prop" },
  calc: { nombres: ["", "", ""], lectivas: [14, 4, 0], extra: [0, 0, 0], adscripcion: 0, criterio: 0, resta: 2 },
  tablaL: 18,
  neg: null, // estado de la negociación abierta
  huella: "",
  error: "",
  editor: null, // {modo: "nueva"|"contra", autor, docente, b, c, d, dias, comentario, cTexto, dTexto}
  enlace: null, // {url, para}
  actor: null,
};
if (!["es", "va"].includes(S.idioma)) S.idioma = "es";
S.guia = (() => { try { return G.sanearGuia(JSON.parse(leer("guia") || "null")); } catch { return G.vacia(); } })();
const guardarGuia = () => guardar("guia", JSON.stringify(S.guia));

// Jornada completa (perfil): la de serie (2026: 37:30; 2027: 35 h) o una personalizada, guardada en el
// navegador. Todo el cálculo de las pestañas sale de J(); una negociación usa la de su enlace.
S.jornadaId = ["2026", "2027", "propia"].includes(leer("jornada")) ? leer("jornada") : K.POR_DEFECTO;
S.propia = (() => { try { return K.sanearJornada(JSON.parse(leer("jornadaPropia") || "null")); } catch { return null; } })()
  || { ...K.PERFILES[K.POR_DEFECTO], id: "propia" };
const J = () => (S.jornadaId === "propia" ? S.propia : K.PERFILES[S.jornadaId]);
/** Lo que se guarda en un enlace: el id del perfil o los números del personalizado. */
const jornadaParaEnlace = (j) => (j.id === "propia" ? { lectivas: j.lectivas, b: j.b, c: j.c, d: j.d, maxDeMas: j.maxDeMas, restaMax: j.restaMax } : j.id);
const nombreJornada = (j) => (j.id === "propia" ? t("jPropiaCorta", { x: K.hm(K.jornadaMin(j)) }) : t(`jornada${j.id}`));
function ponerJornada(id) {
  S.jornadaId = id;
  S.calc.resta = K.restaValida(S.calc.resta, J());
  S.calc.extra = S.calc.extra.map((x) => Math.min(x, J().maxDeMas));
  S.consulta.extra = Math.min(S.consulta.extra, J().maxDeMas);
  if (S.consulta.L > J().lectivas) S.consulta.L = J().lectivas;
}
ponerJornada(S.jornadaId);
/** Selector de la resta por lectiva de más (de la máxima de la jornada a 0). */
const selResta = (valor, alCambiar, j = J()) => campo(t("resta", { l: j.lectivas }),
  select([...Array(j.restaMax + 1).keys()].reverse().map((r) => [r, t("restaN", { n: r })]), valor, (v) => alCambiar(Number(v))), t("restaAyuda"));
S.tema = ["auto", "claro", "oscuro"].includes(leer("tema")) ? leer("tema") : "auto";
const aplicarTema = () => {
  if (S.tema === "auto") document.documentElement.removeAttribute("data-tema");
  else document.documentElement.setAttribute("data-tema", S.tema);
};
aplicarTema();

function t(clave, datos = {}) {
  const s = TEXTOS[S.idioma][clave] ?? TEXTOS.es[clave] ?? clave;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in datos ? String(datos[k]) : `{${k}}`));
}

/** h("tag.clase", {atributos}, ...hijos). Los hijos de texto se insertan como texto. */
function h(sel, attrs = {}, ...hijos) {
  const [tag, ...clases] = sel.split(".");
  const el = document.createElement(tag || "div");
  if (clases.length) el.className = clases.join(" ");
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value") el.value = v;
    else if (k === "class") { if (v) el.className = [el.className, v].join(" ").trim(); } // se suma a las del selector
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const x of hijos.flat(Infinity)) {
    if (x === null || x === undefined || x === false) continue;
    el.append(x instanceof Node ? x : document.createTextNode(String(x)));
  }
  return el;
}

const nombreCentro = (i, nombres) => (nombres?.[i]?.trim() || t("centro", { n: i + 1 }));
// «14 + 2 de más» o «14»
const textoLectivas = (l, e) => (e ? `${l} + ${t("deMasN", { n: e })}` : String(l));
const extrasDe = (centros) => centros.map((x) => x[2] || 0);
const signo = (m) => (m > 0 ? `+${m}` : String(m));
const DIAS = ["lun", "mar", "mie", "jue", "vie"];

// El desglose de B en actividades es una propuesta de diseño, no una norma: se marca allí donde sale.
// Si el desglose ya no es el de serie, la etiqueta lo dice («Guía propia» o «Desglose propio»).
const etiquetaPropuesta = (clave = "propuesta") => h("span.propuesta", { title: t(`${clave}Ayuda`) }, t(clave));
const filaDesglose = (columnas, clave) => h("tr.sub.grupo", {},
  h("th", { scope: "rowgroup" }, t("desgloseB"), " ", etiquetaPropuesta(clave)), h("td", { colspan: columnas }));
const nombreOtra = (x) => x?.trim() || t("otraSinNombre");
const columnasDesglose = (base, otras) => [...base.map((k) => t(k)), ...otras.map(nombreOtra)];

function campo(etiqueta, control, ayuda) {
  return h("label.campo", {}, h("span.etiqueta", {}, etiqueta), control, ayuda ? h("small.ayuda", {}, ayuda) : null);
}
function select(opciones, valor, onchange, attrs = {}) {
  return h("select", { onchange: (e) => onchange(e.target.value), ...attrs },
    opciones.map(([v, txt]) => h("option", { value: v, selected: String(v) === String(valor) }, txt)));
}
function mensajes(lista, clase, titulo, nombres) {
  if (!lista.length) return null;
  return h(`div.mensajes.${clase}`, { role: clase === "error" ? "alert" : "status" },
    h("strong", {}, titulo),
    h("ul", {}, lista.map((m) => {
      const d = { ...(m.datos || {}) };
      if ("centro" in d) d.centro = nombreCentro(d.centro, nombres);
      if (m.clave.startsWith("errSuma") && m.clave !== "errSumaB") { d.tiene = K.hm(d.tiene); d.debe = K.hm(d.debe); }
      if ("min" in d) d.min = signo(d.min);
      return h("li", {}, t(m.clave, d));
    })));
}

// ------------------------------------------------------------------ estructura general
function pintar() {
  document.documentElement.lang = S.idioma === "va" ? "ca-valencia" : "es";
  document.title = `${t("titulo")} · ${t("subtitulo")}`;
  const app = $("#app");
  app.replaceChildren(
    h("header.cabecera", {},
      h("div", {},
        h("div.titulo", {}, h("h1", {}, t("titulo")),
          h("span.version", {}, `v${VERSION} · ${fechaVersion()} · `,
            h("a", { href: "#novedades", onclick: (e) => { e.preventDefault(); S.tab = "cambios"; pintar(); window.scrollTo(0, 0); } }, t("novedades")))),
        h("p.sub", {}, t("subtitulo"))),
      h("div.ajustes.no-imprimir", {},
        h("label.jornada", { title: t("jornadaAyuda") }, h("span", {}, t("jornada")),
          select(["2027", "2026", "propia"].map((id) => [id, id === "propia" ? t("jornadaPropia") : t(`jornada${id}`)]), S.jornadaId,
            (v) => { ponerJornada(v); guardar("jornada", v); pintar(); })),
        h("a.boton-descarga", { href: "excel/reparto-horas-docentes.xlsx", download: "reparto-horas-docentes.xlsx", title: t("descargarAyuda") }, t("descargar")),
        h("div.idiomas", { role: "group", "aria-label": t("tema") },
          ["auto", "claro", "oscuro"].map((m) => h("button.idioma", {
            type: "button", "aria-pressed": String(S.tema === m),
            title: m === "auto" ? t("temaAutoAyuda") : null,
            onclick: () => { S.tema = m; guardar("tema", m); aplicarTema(); pintar(); },
          }, t(`tema_${m}`)))),
        h("div.idiomas", { role: "group", "aria-label": t("idioma") },
          ["es", "va"].map((i) => h("button.idioma", {
            type: "button", "aria-pressed": String(S.idioma === i),
            onclick: () => { S.idioma = i; guardar("idioma", i); pintar(); },
          }, i === "es" ? "Castellano" : "Valencià"))))),
    h("nav.pestanas.no-imprimir", { role: "tablist" },
      [["tablas", "tabTablas"], ["consulta", "tabConsulta"], ["calc", "tabCalc"], ["neg", "tabNeg"], ["norma", "tabNorma"]].map(([id, k]) =>
        h("button.pestana", {
          type: "button", role: "tab", "aria-selected": String(S.tab === id),
          onclick: () => {
            if ((id !== "consulta" && location.hash.startsWith("#consulta")) || location.hash.startsWith("#guia")) history.replaceState(null, "", location.pathname + location.search);
            S.tab = id; pintar(); window.scrollTo(0, 0);
          },
        }, t(k)))),
    ...(S.jornadaId === "propia" && S.tab !== "neg" && S.tab !== "guia" ? [editorJornada()] : []),
    h("main", {}, { tablas: vistaTablas, consulta: vistaConsulta, calc: vistaCalc, neg: vistaNeg, norma: vistaNorma, cambios: vistaCambios, guia: vistaGuia }[S.tab]()),
    h("footer.pie.no-imprimir", {},
      h("p", {}, t("privacidad")),
      h("p", {}, t("pie"), " ", h("a", { href: ENLACES.repo, rel: "noopener" }, "GitHub"), "."),
      h("p", {}, t("licencia"), " ", t("licCodigo"), " ", h("a", { href: ENLACES.agpl, rel: "noopener license" }, "AGPL v3"), " · ", t("licContenidos"), " ", h("a", { href: ENLACES[S.idioma].licencia, rel: "noopener license" }, "CC BY-SA 4.0"), "."),
      h("p", {}, t("autoria"), " (", h("a", { href: ENLACES.web, rel: "noopener" }, "jlmirall.es"), "), ", t("conClaude"), " ", h("a", { href: ENLACES.post, rel: "noopener" }, t("masInfo")), "."),
      h("p", {}, t("errores2"), " ", h("a", { href: `mailto:${ENLACES.correo()}` }, ENLACES.correo()),
        " · ", h("a", { href: ENLACES.kofi, rel: "noopener" }, t("kofi")))),
  );
}

// ------------------------------------------------------------------ jornada personalizada
function editorJornada() {
  const j = { ...S.propia };
  const total = h("p.ayuda");
  const aviso = h("p.txt-aviso");
  const pintarTotal = () => {
    total.textContent = t("jTotal", { t: K.hm(K.jornadaMin(S.propia)), ab: K.hm((S.propia.lectivas + S.propia.b) * 60) });
  };
  const cambiar = (k, v) => {
    const nueva = K.sanearJornada({ ...j, [k]: v });
    if (!nueva) { aviso.textContent = t("jInvalida"); return; }
    aviso.textContent = "";
    j[k] = v;
    S.propia = { ...nueva, id: "propia" };
    guardar("jornadaPropia", JSON.stringify(jornadaParaEnlace(S.propia)));
    ponerJornada("propia");
    pintar();
  };
  const [lmin, lmax] = K.LIMITES.lectivas, [bmin, bmax] = K.LIMITES.b, [mmin, mmax] = K.LIMITES.maxDeMas;
  const num = (k, min, max) => h("input.num", {
    type: "number", min, max, step: 1, inputmode: "numeric", value: j[k],
    onchange: (e) => cambiar(k, e.target.value === "" ? NaN : Number(e.target.value)),
  });
  const hmIn = (k) => h("input.num.hm", {
    type: "text", inputmode: "numeric", size: 6, value: K.hm(j[k]),
    onchange: (e) => { const m = K.leerHM(e.target.value); cambiar(k, m === null ? NaN : m); },
  });
  pintarTotal();
  return h("div.tarjeta.no-imprimir", {},
    h("h2", {}, t("jPropiaTitulo")), h("p.ayuda", {}, t("jPropiaAyuda")),
    h("div.opciones", {},
      campo(t("jLectivas"), num("lectivas", lmin, lmax)), campo(t("jB"), num("b", bmin, bmax)),
      campo(t("jC"), hmIn("c")), campo(t("jD"), hmIn("d")),
      campo(t("jMaxDeMas"), num("maxDeMas", mmin, mmax)),
      campo(t("jRestaMax"), select([2, 1, 0].map((r) => [r, t("restaN", { n: r })]), j.restaMax, (v) => cambiar("restaMax", Number(v))))),
    total, aviso);
}

// ------------------------------------------------------------------ calculadora
function vistaCalc() {
  const c = S.calc;
  const resultado = h("div");
  const repintar = () => resultado.replaceChildren(resultadoCalc());
  const nombres = () => c.nombres;

  const tablaDatos = h("table.datos", {},
    h("thead", {}, h("tr", {}, h("th", {}), [0, 1, 2].map((i) => h("th", { scope: "col" }, t("centro", { n: i + 1 }))))),
    h("tbody", {},
      h("tr", {}, h("th", { scope: "row" }, t("nombreCentro")), [0, 1, 2].map((i) => h("td", {},
        h("input", {
          type: "text", maxlength: N.MAX_TEXTO, value: c.nombres[i], placeholder: t("centro", { n: i + 1 }),
          "aria-label": `${t("nombreCentro")} ${i + 1}`,
          oninput: (e) => { c.nombres[i] = e.target.value; actualizarAdscripcion(); repintar(); },
        })))),
      h("tr", {}, h("th", { scope: "row" }, t("lectivasCentro")), [0, 1, 2].map((i) => h("td", {},
        h("input.num", {
          type: "number", min: 0, max: J().lectivas, step: 1, inputmode: "numeric", value: c.lectivas[i] || "",
          placeholder: "0", "aria-label": `${t("lectivasCentro")} ${i + 1}`,
          oninput: (e) => { c.lectivas[i] = e.target.value === "" ? 0 : Number(e.target.value); repintar(); },
        })))),
      h("tr", {}, h("th", { scope: "row" }, t("deMas"), h("small.ayuda", {}, t("deMasCorta", { m: J().maxDeMas }))), [0, 1, 2].map((i) => h("td", {},
        h("input.num", {
          type: "number", min: 0, max: J().maxDeMas, step: 1, inputmode: "numeric", value: c.extra[i] || "",
          placeholder: "0", "aria-label": `${t("deMas")} ${i + 1}`,
          oninput: (e) => { c.extra[i] = e.target.value === "" ? 0 : Number(e.target.value); repintar(); },
        }))))));

  const selAdscripcion = h("select", { onchange: (e) => { c.adscripcion = Number(e.target.value); repintar(); } });
  function actualizarAdscripcion() {
    selAdscripcion.replaceChildren(...[0, 1, 2].map((i) =>
      h("option", { value: i, selected: i === c.adscripcion }, nombreCentro(i, nombres()))));
  }
  actualizarAdscripcion();

  const descCriterio = h("small.ayuda", {}, t(`critDesc${c.criterio}`));
  const opciones = h("div.opciones", {},
    campo(t("adscripcion"), selAdscripcion, t("adscripcionAyuda")),
    campo(t("criterio"), select([0, 1, 2, 3].map((i) => [i, t(`crit${i}`)]), c.criterio, (v) => { c.criterio = Number(v); descCriterio.textContent = t(`critDesc${c.criterio}`); repintar(); }), descCriterio),
    selResta(c.resta, (v) => { c.resta = v; repintar(); }));

  repintar();
  return h("section", {},
    h("div.tarjeta", {}, h("h2", {}, t("datos")), h("div.desplazable", {}, tablaDatos), opciones),
    resultado,
    h("div.tarjeta.notas", {}, h("h2", {}, t("notas")), h("ul", {}, [1, 2, 3, 4, 5, 6].map((i) => h("li", {}, t(`nota${i}`))))));
}

function resultadoCalc() {
  const c = S.calc;
  const r = K.itinerancia(c.lectivas, c.criterio, c.adscripcion + 1, c.resta, c.extra, J());
  if (!r) return h("div.tarjeta", {}, h("div.mensajes.error", { role: "alert" }, t("errLectivas", { l: J().lectivas, m: J().maxDeMas })));
  const usados = r.centros.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);

  const resumen = h("dl.resumen", {},
    [["lectivasTotales", textoLectivas(r.Lc, r.extra)], ["B", `${r.horasB}:00`], ["C", K.hm(r.c)], ["D", K.hm(r.d)], ["jornadaTotal", K.hm(r.jornada)]]
      .map(([k, v]) => h("div", { class: k === "jornadaTotal" ? "destacado" : "" }, h("dt", {}, t(k)), h("dd", {}, v))));

  const filaT = (etq, f, total, clase = "") => h("tr", { class: clase },
    h("th", { scope: "row" }, etq), usados.map((i) => h("td", {}, f(r.centros[i], i))), h("td.total", {}, total));
  // Desglose de B según la guía (la de serie o la propia de este navegador).
  const filasG = Object.fromEntries(usados.map((i) => [i, G.filaItin(S.guia, Math.min(r.centros[i].b, G.MAX_HB))]));
  const propia = usados.some((i) => filasG[i].propia);
  const act = (etq, j) => filaT(etq, (x, i) => (filasG[i].v[j] ? `${filasG[i].v[j]}:00` : "·"),
    `${usados.reduce((a, i) => a + filasG[i].v[j], 0)}:00`, "sub");
  const suma = (f) => usados.reduce((a, i) => a + f(r.centros[i]), 0);

  const tabla = h("table.reparto", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t("concepto")),
      usados.map((i) => h("th", { scope: "col" }, nombreCentro(i, c.nombres), i === c.adscripcion ? h("span.marca", { title: t("adscripcion") }, " ★") : null)),
      h("th", { scope: "col" }, t("totalDocente")))),
    h("tbody", {},
      filaT(t("A"), (x) => (x.extra ? h("span", {}, `${x.li}:00`, h("small.antes", {}, t("deMasN", { n: x.extra }))) : `${x.li}:00`), `${r.L}:00`, "fuerte"),
      filaT(t("B"), (x) => `${x.b}:00`, `${r.horasB}:00`, "fuerte"),
      r.extra ? filaT(t("restado"), (x) => (x.restado ? `−${x.restado}:00` : "·"), `−${r.extra * c.resta - r.faltaB}:00`, "tenue") : null,
      filaDesglose(usados.length + 1, propia ? "guiaPropia" : "propuesta"),
      columnasDesglose(G.COLS_ITIN, S.guia.itin.o).map(act),
      filaT(t("C"), (x) => K.hm(x.c), K.hm(r.c), "fuerte"),
      filaT(t("D"), (x) => K.hm(x.d), K.hm(r.d), "fuerte"),
      filaT(t("totalAB"), (x) => K.hm(x.totalAB), K.hm(suma((x) => x.totalAB))),
      filaT(t("total"), (x) => K.hm(x.total), K.hm(r.jornada), "fuerte sombreada"),
      filaT(t("exacta"), (x) => K.hm(Math.round(x.exacta)), K.hm(r.jornada), "tenue"),
      filaT(t("diferencia"), (x) => signo(Math.round(x.total - x.exacta)), "0", "tenue")));

  const avisoExtra = r.extra ? h("div.mensajes.aviso", { role: "status" }, h("strong", {}, t("deMas")),
    h("ul", {}, h("li", {}, t("deMasExplica", { e: r.extra, x: r.extra * c.resta, r: c.resta })),
      r.faltaB ? h("li", {}, t("avFaltaB", { x: r.faltaB })) : null,
      r.centros.some((x, i) => x && x.restado > x.extra * c.resta) ? h("li", {}, t("deMasOtroCentro")) : null)) : null;
  const avisoCDeD = r.cDeD ? h("div.mensajes.aviso", { role: "status" }, h("ul", {}, h("li", {}, t("avCDeD", { x: r.cDeD })))) : null;
  return h("div", {},
    h("div.tarjeta", {}, h("h2", {}, t("resumen")), resumen, avisoExtra, avisoCDeD),
    h("div.tarjeta", {}, h("h2", {}, t("reparto")), h("div.desplazable", {}, tabla),
      h("div.acciones", {}, h("button.primario", { type: "button", onclick: () => empezarNegociacion(r) }, t("negociarEste"), " →"))));
}

// ------------------------------------------------------------------ tablas
function vistaTablas() {
  const resta = S.calc.resta;
  const j = J();
  const filas = [];
  for (let L = K.maxLectivas(j); L >= 2; L--) filas.push(K.fila(L, resta, 0, j));
  const marca = (f) => (f.L === j.lectivas ? "sombreada fuerte" : f.L > j.lectivas ? "tenue" : "");
  const pct = (L) => (Math.min(L, j.lectivas) / j.lectivas * 100).toFixed(2).replace(".", ",");

  const cab = (...cols) => h("thead", {}, h("tr", {}, cols.map((x) => h("th", { scope: "col" }, x))));
  const t1 = h("table.reparto.numerica", {}, cab(t("lectivas"), t("Bc"), t("Cc"), t("Dc"), t("totalAB"), t("total"), t("porcentaje")),
    h("tbody", {}, filas.map((f) => h("tr", { class: marca(f) },
      h("th", { scope: "row" }, f.L), h("td", {}, K.hm(f.b)), h("td", {}, K.hm(f.c)), h("td", {}, K.hm(f.d)),
      h("td", {}, K.hm(f.totalAB)), h("td", {}, K.hm(f.total)), h("td", {}, pct(f.L))))));

  // Bloques: el desglose sale de la guía (la de serie o la propia de este navegador).
  const cajaT2 = h("div.desplazable");
  const construirT2 = () => {
    const cols = columnasDesglose(G.COLS_CENTRO, S.guia.centro.o);
    const propia = filas.some((f) => G.filaCentro(S.guia, f.L, resta, j).propia);
    cajaT2.replaceChildren(h("table.reparto.numerica", {},
      h("thead", {},
        h("tr.grupo", {}, h("th"), h("th.grupo-act", { scope: "colgroup", colspan: cols.length }, t("desgloseB"), " ", etiquetaPropuesta(propia ? "guiaPropia" : "propuesta")), h("th", { colspan: 5 })),
        h("tr", {}, [t("lectivas"), ...cols, t("bBloques"), t("bProp"), t("difMin"), t("cAjustado"), t("Dc")]
          .map((x) => h("th", { scope: "col" }, x)))),
      h("tbody", {}, filas.map((f) => h("tr", { class: marca(f) },
        h("th", { scope: "row" }, f.L),
        G.filaCentro(S.guia, f.L, resta, j).v.map((x) => h("td", {}, x || "·")),
        h("td.fuerte", {}, `${f.horasB}:00`), h("td", {}, K.hm(f.b)), h("td", {}, signo(f.horasB * 60 - f.b)),
        h("td", {}, K.hm(f.cAjustado)), h("td", { title: f.cDeD ? t("avCDeD", { x: f.cDeD }) : null, class: f.cDeD ? "txt-aviso" : "" }, K.hm(f.dBloques)))))));
  };
  construirT2();

  // Guía editable: un centro (por lectivas) e itinerante (por horas B en cada centro).
  const guiaCentro = editorGuia("centro", G.COLS_CENTRO,
    filas.map((f) => ({ clave: f.L, etiqueta: f.L, horasB: f.horasB, serie: G.serieCentro(f.L, resta, j), clase: marca(f) })), construirT2);
  const guiaItin = editorGuia("itin", G.COLS_ITIN,
    [...Array(G.MAX_HB + 1).keys()].map((n) => ({ clave: n, etiqueta: n, horasB: n, serie: G.serieItin(n) })), () => {});

  const sel = S.tablaL;
  const t3 = h("table.reparto.numerica", {}, cab(t("lectivas"), t("abProp"), t("abBloques"), t("difMin"), t("totProp"), t("totBloques"), t("difMin"), ""),
    h("tbody", {}, filas.map((f) => {
      const totB = f.totalABBloques + f.cAjustado + f.dBloques;
      const d2 = totB - f.total;
      return h("tr", { class: f.L === sel ? "elegida" : marca(f) },
        h("th", { scope: "row" }, f.L), h("td", {}, K.hm(f.totalAB)), h("td", {}, K.hm(f.totalABBloques)),
        h("td", {}, signo(f.totalABBloques - f.totalAB)), h("td", {}, K.hm(f.total)), h("td", {}, K.hm(totB)),
        h("td", {}, signo(d2)),
        h("td", {}, d2 === 0 ? (f.totalABBloques === f.totalAB ? t("coincide") : t("ajuste")) : h("span.txt-error", {}, t("revisar"))));
    })));

  // Plegables: plegada se ve el nombre y la fórmula; el estado sobrevive a los repintados.
  const plegable = (id, titulo, formula, ...cuerpo) => h("details.tarjeta.plegable", {
    open: S.abiertas.has(id),
    ontoggle: (e) => { if (e.target.open) S.abiertas.add(id); else S.abiertas.delete(id); },
  },
  h("summary", {}, h("h2", {}, titulo), h("p.formula", {}, formula)),
  h("div.cuerpo", {}, ...cuerpo));

  // Guía para imprimir: la de la jornada elegida (con la resta y la guía de desglose de este
  // navegador) o uno de los PDF ya hechos de las jornadas oficiales (guias/, con la guía de serie).
  const pdfSel = h("select", { "aria-label": t("guiaPdf") }, GUIAS.map((id) => h("option", { value: id, selected: id === S.jornadaId }, t(`jornada${id}`))));
  const descargaPdf = h("a.boton-descarga", { download: "" }, t("guiaDescargar"));
  const ponerPdf = () => { descargaPdf.href = `guias/guia-jornada-${pdfSel.value}-${S.idioma}.pdf`; };
  pdfSel.addEventListener("change", ponerPdf);
  ponerPdf();
  const tarjetaGuia = h("div.tarjeta.no-imprimir", {},
    h("h2", {}, t("guiaTitulo")), h("p.ayuda", {}, t("guiaIntro")),
    h("div.opciones", {},
      campo(t("guiaImprimir"), h("div", {}, h("button.secundario", { type: "button", onclick: () => { location.hash = hashGuia(); } }, t("guiaVer"))),
        t("guiaImprimirAyuda", { x: nombreJornada(j) })),
      campo(t("guiaPdf"), h("div.fila-enlace", {}, pdfSel, descargaPdf), t("guiaPdfAyuda"))));

  return h("section", {},
    tarjetaGuia,
    h("div.tarjeta", {},
      h("div.opciones", {}, selResta(resta, (v) => { S.calc.resta = v; pintar(); }))),
    plegable("prop", t("tProporcional"), t("fProporcional", { r: resta, b: j.b, c: K.hm(j.c), j: K.hm(K.jornadaMin(j)), l: j.lectivas }),
      h("p.ayuda", {}, t("tProporcionalAyuda", { l: j.lectivas, j: K.hm(K.jornadaMin(j)) })), h("div.desplazable", {}, t1)),
    plegable("bloques", t("tBloques"), t("fBloques", { b: j.b, l: j.lectivas }), h("p.ayuda", {}, t("tBloquesAyuda")), h("p.ayuda", {}, t("notaPropuesta")), cajaT2),
    plegable("comp", t("tComparativa"), t("fComparativa"),
      h("div.opciones", {}, campo(t("elige"), select(filas.map((f) => [f.L, f.L]), sel, (v) => { S.tablaL = Number(v); pintar(); }))),
      h("div.desplazable", {}, t3)),
    plegable("guia", t("tGuia"), t("fGuia"),
      h("p.ayuda", {}, t("guiaAyuda")),
      h("h3", {}, t("guiaCentro")), guiaCentro,
      h("h3", {}, t("guiaItin")), h("p.ayuda", {}, t("guiaItinAyuda")), guiaItin));
}

/** Tabla editable de una parte de la guía. filas: [{clave, etiqueta, horasB, serie, clase}]. */
function editorGuia(parte, base, filas, alCambiar) {
  const g = S.guia[parte];
  const cols = columnasDesglose(base, g.o);
  const nb = base.length;
  const cabeceras = cols.map((etq, j) => (j < nb ? h("th", { scope: "col" }, etq) : h("th", { scope: "col" },
    h("span.otra", {},
      h("input", {
        type: "text", maxlength: G.MAX_NOMBRE, value: g.o[j - nb], placeholder: t("otraNombre"), "aria-label": t("otraNombre"),
        oninput: (e) => { g.o[j - nb] = e.target.value; guardarGuia(); alCambiar(); },
      }),
      h("button.quitar", { type: "button", title: t("quitar"), "aria-label": t("quitar"), onclick: () => { G.quitarOtra(S.guia, parte, j - nb); guardarGuia(); pintar(); } }, "×")))));

  const cuerpo = filas.map((f) => {
    const valores = g.f[f.clave] ? g.f[f.clave].slice() : [...f.serie, ...g.o.map(() => 0)];
    const sumaCelda = h("td");
    const tr = h("tr");
    const pintarFila = () => {
      const sm = valores.reduce((a, x) => a + x, 0);
      sumaCelda.replaceChildren(sm === f.horasB ? `${sm}` : h("span.txt-error", { title: t("guiaNoSuma") }, `${sm} ≠ ${f.horasB}`));
      tr.className = [f.clase || "", g.f[f.clave] ? "propia" : ""].join(" ").trim();
    };
    const entradas = valores.map((x, j) => h("input.num.peq", {
      type: "number", min: 0, max: G.MAX_HB, step: 1, value: x, "aria-label": `${cols[j]} · ${f.etiqueta}`,
      oninput: (e) => {
        valores[j] = Math.max(0, Math.min(G.MAX_HB, Math.trunc(Number(e.target.value) || 0)));
        G.ponerFila(S.guia, parte, f.clave, valores, f.serie);
        guardarGuia(); pintarFila(); alCambiar();
      },
    }));
    tr.append(h("th", { scope: "row" }, f.etiqueta), h("td.fuerte", {}, `${f.horasB}:00`), ...entradas.map((x) => h("td", {}, x)), sumaCelda);
    pintarFila();
    return tr;
  });

  return h("div", {},
    h("div.desplazable", {}, h("table.reparto.numerica.editor-guia", {},
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t(parte === "centro" ? "lectivas" : "horasB")), h("th", { scope: "col" }, t("bBloques")), cabeceras, h("th", { scope: "col" }, t("suma")))),
      h("tbody", {}, cuerpo))),
    h("div.acciones.izq.no-imprimir", {},
      h("button.secundario", {
        type: "button", disabled: g.o.length >= G.MAX_OTRAS,
        onclick: () => { G.anadirOtra(S.guia, parte); guardarGuia(); pintar(); },
      }, t("anadirOtra")),
      h("button.secundario", {
        type: "button", disabled: !g.o.length && !Object.keys(g.f).length,
        onclick: () => { S.guia[parte] = { o: [], f: {} }; guardarGuia(); pintar(); },
      }, t("volverSerie"))));
}

// ------------------------------------------------------------------ consulta (un solo centro)
// Enlace fijo a una consulta: #consulta?l=14&ver=bloques&resta=2&j=2027. j: id del perfil o
// «lectivas.b.c.d.maxDeMas.restaMax» (c y d en minutos) si es personalizada; sin j, 37:30 (enlaces de antes).
/** La jornada de un enlace pasa a ser la de la página (sin guardarla en el navegador). */
function ponerJornadaDeHash(jh) {
  if (K.PERFILES[jh]) { ponerJornada(jh); return; }
  const [lectivas, b, c, d, maxDeMas, restaMax] = String(jh).split(".").map(Number);
  const x = K.sanearJornada({ lectivas, b, c, d, maxDeMas, restaMax });
  if (x) { S.propia = { ...x, id: "propia" }; ponerJornada("propia"); }
}
const jornadaHash = (j) => (j.id === "propia" ? [j.lectivas, j.b, j.c, j.d, j.maxDeMas, j.restaMax].join(".") : j.id);
const hashConsulta = () => `#consulta?l=${S.consulta.L}${S.consulta.extra ? `&mas=${S.consulta.extra}` : ""}&ver=${S.consulta.modo === "bloques" ? "bloques" : "proporcional"}&resta=${S.calc.resta}&j=${jornadaHash(J())}`;
function leerHashConsulta() {
  const m = /^#consulta(?:\?(.*))?$/.exec(location.hash);
  if (!m) return false;
  const p = new URLSearchParams(m[1] || "");
  ponerJornadaDeHash(p.get("j") || "2026");
  const j = J();
  const L = Number(p.get("l"));
  const mas = Number(p.get("mas") || 0);
  if (Number.isInteger(L) && L >= 2 && L <= K.maxLectivas(j)) { // 19 y 20 = 18 + 1 o 2 de más
    S.consulta.L = Math.min(L, j.lectivas);
    S.consulta.extra = Math.min(j.maxDeMas, Math.max(0, L - j.lectivas) + (Number.isInteger(mas) && mas > 0 ? mas : 0));
  }
  if (p.get("ver")) S.consulta.modo = p.get("ver") === "bloques" ? "bloques" : "prop";
  if (p.has("resta")) S.calc.resta = K.restaValida(Number(p.get("resta")), j);
  S.tab = "consulta";
  return true;
}

function vistaConsulta() {
  const q = S.consulta;
  const resultado = h("div");
  const enlace = h("input.enlace", { type: "text", readonly: true, "aria-label": t("enlaceConsulta"), onfocus: (e) => e.target.select() });
  const copiar = h("button.secundario", {
    type: "button",
    onclick: async () => {
      try { await navigator.clipboard.writeText(enlace.value); } catch { enlace.select(); document.execCommand?.("copy"); }
      copiar.textContent = t("copiado");
      setTimeout(() => { copiar.textContent = t("copiar"); }, 1500);
    },
  }, t("copiar"));
  const repintar = () => {
    resultado.replaceChildren(resultadoConsulta());
    // la dirección de la página es siempre el enlace a esta consulta
    if (Number.isInteger(q.L) && q.L >= 2 && q.L <= J().lectivas) {
      history.replaceState(null, "", hashConsulta());
      enlace.value = location.href;
    }
  };
  const modos = h("div.segmentado", { role: "group", "aria-label": t("verComo") },
    [["prop", "modoProp"], ["bloques", "modoBloques"]].map(([m, k]) => h("button", {
      type: "button", "aria-pressed": String(q.modo === m),
      onclick: (e) => {
        q.modo = m;
        for (const b of modos.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
        repintar();
      },
    }, t(k))));
  repintar();
  return h("section", {},
    h("div.tarjeta", {},
      h("h2", {}, t("consultaTitulo")), h("p.ayuda", {}, t("consultaAyuda")),
      h("div.opciones", {},
        campo(t("lectivasContratadas"), h("input.num.grande", {
          type: "number", min: 2, max: J().lectivas, step: 1, inputmode: "numeric", value: q.L,
          oninput: (e) => { q.L = e.target.value === "" ? 0 : Number(e.target.value); repintar(); },
        })),
        campo(t("deMas"), select([...Array(J().maxDeMas + 1).keys()].map((n) => [n, n ? t("deMasN", { n }) : t("ninguna")]), q.extra, (v) => { q.extra = Number(v); repintar(); }), t("deMasAyuda", { m: J().maxDeMas })),
        campo(t("verComo"), modos),
        selResta(S.calc.resta, (v) => { S.calc.resta = v; repintar(); })),
      h("div.enlace-consulta.no-imprimir", {},
        h("span.etiqueta", {}, t("enlaceConsulta")),
        h("div.fila-enlace", {}, enlace, copiar),
        h("small.ayuda", {}, t("enlaceConsultaAyuda")))),
    resultado);
}

function resultadoConsulta() {
  const { L, modo, extra } = S.consulta;
  const j = J();
  if (!Number.isInteger(L) || L < 2 || L > j.lectivas) {
    return h("div.tarjeta", {}, h("div.mensajes.error", { role: "alert" }, t("errLectivas", { l: j.lectivas, m: j.maxDeMas })));
  }
  const f = K.fila(L, S.calc.resta, extra, j);
  const bloques = modo === "bloques";
  // con lectivas de más, el desglose sale de la propuesta de serie (la guía es por lectivas contratadas)
  const fg = extra ? { v: [...G.COLS_CENTRO.map((k) => f.actividades[k]), ...S.guia.centro.o.map(() => 0)], propia: false }
    : G.filaCentro(S.guia, L, S.calc.resta, j);
  const li = f.li;
  const b = bloques ? f.horasB * 60 : f.b;
  const c = bloques ? f.cAjustado : f.c;
  const d = bloques ? f.dBloques : f.d;
  const total = li * 60 + b + c + d;
  const pct = (Math.min(L, j.lectivas) / j.lectivas * 100).toFixed(2).replace(".", ",").replace(/,00$/, "");

  const resumen = h("dl.resumen", {},
    [["A", `${li}:00`], ["B", K.hm(b)], ["C", K.hm(c)], ["D", K.hm(d)], ["totalAB", K.hm(li * 60 + b)], ["jornadaTotal", K.hm(total)]]
      .map(([k, v]) => h("div", { class: k === "jornadaTotal" ? "destacado" : "" }, h("dt", {}, t(k)), h("dd", {}, v))));

  const filaT = (etq, v, clase = "") => h("tr", { class: clase }, h("th", { scope: "row" }, etq), h("td", {}, v));
  const tabla = h("table.reparto", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t("concepto")), h("th", { scope: "col" }, t("horasSemana")))),
    h("tbody", {},
      filaT(t("A"), extra ? `${li}:00 (${L} + ${extra})` : `${L}:00`, "fuerte"),
      filaT(t("B"), K.hm(b), "fuerte"),
      bloques ? filaDesglose(1, fg.propia ? "guiaPropia" : "propuesta") : null,
      bloques ? columnasDesglose(G.COLS_CENTRO, S.guia.centro.o).map((etq, j) =>
        filaT(etq, fg.v[j] ? `${fg.v[j]}:00` : "·", "sub")) : null,
      filaT(t("C"), K.hm(c), "fuerte"),
      filaT(t("D"), K.hm(d), "fuerte"),
      filaT(t("totalAB"), K.hm(li * 60 + b)),
      filaT(t("total"), K.hm(total), "fuerte sombreada")));

  const notas = [t("consultaPct", { p: pct })];
  if (extra) {
    notas.unshift(t("deMasExplica", { e: extra, x: extra * S.calc.resta, r: S.calc.resta }));
    const falta = bloques ? (f.faltaB ? `${f.faltaB} h` : "") : (f.faltaMin ? K.hm(f.faltaMin) : "");
    if (falta) notas.unshift(t("avFaltaBSolo", { x: falta }));
  }
  if (bloques) {
    const dif = f.horasB * 60 - f.b;
    notas.push(dif === 0 ? t("consultaBloquesIgual") : t("consultaBloques", { dif: signo(dif), c: K.hm(f.c), c2: K.hm(f.cAjustado) }));
  } else if (f.b % 60) {
    notas.push(t("consultaProp", { h: f.horasB }));
  }
  if (bloques && f.cDeD) notas.push(t("avCDeD", { x: f.cDeD }));
  if (bloques) notas.push(t("notaPropuesta"));
  notas.push(t("consultaItin"));

  return h("div", {},
    h("div.tarjeta", {}, h("h2", {}, t(bloques ? "tBloques" : "tProporcional")), resumen,
      h("div.desplazable.separado", {}, tabla)),
    h("div.tarjeta.notas", {}, h("h2", {}, t("notas")), h("ul", {}, notas.map((n) => h("li", {}, n)))));
}

// ------------------------------------------------------------------ guía para imprimir
// Jornadas con PDF ya hecho en guias/ (guias/generar.py), de la más reciente a la más antigua.
const GUIAS = ["2027", "2026"];
// #guia?j=2027&resta=2[&lang=va][&serie=1]: serie = con la guía de desglose de serie (los PDF de guias/).
const hashGuia = () => `#guia?j=${jornadaHash(J())}&resta=${S.calc.resta}`;
function leerHashGuia() {
  const m = /^#guia(?:\?(.*))?$/.exec(location.hash);
  if (!m) return false;
  const p = new URLSearchParams(m[1] || "");
  ponerJornadaDeHash(p.get("j") || K.POR_DEFECTO);
  if (p.has("resta")) S.calc.resta = K.restaValida(Number(p.get("resta")), J());
  if (["es", "va"].includes(p.get("lang"))) S.idioma = p.get("lang");
  S.guiaSerie = p.get("serie") === "1";
  S.tab = "guia";
  return true;
}

function vistaGuia() {
  const j = J();
  const resta = S.calc.resta;
  const guia = S.guiaSerie ? G.vacia() : S.guia;
  const filas = [];
  for (let L = K.maxLectivas(j); L >= 2; L--) filas.push(K.fila(L, resta, 0, j));
  const marca = (f) => (f.L === j.lectivas ? "sombreada fuerte" : f.L > j.lectivas ? "tenue" : "");
  const pct = (L) => (Math.min(L, j.lectivas) / j.lectivas * 100).toFixed(2).replace(".", ",");
  const cab = (...cols) => h("thead", {}, h("tr", {}, cols.map((x) => h("th", { scope: "col" }, x))));
  const total = K.hm(K.jornadaMin(j));

  const t1 = h("table.reparto.numerica.guia", {}, cab(t("lectivas"), t("Bc"), t("Cc"), t("Dc"), t("totalAB"), t("total"), t("porcentaje")),
    h("tbody", {}, filas.map((f) => h("tr", { class: marca(f) },
      h("th", { scope: "row" }, f.L), h("td", {}, K.hm(f.b)), h("td", {}, K.hm(f.c)), h("td", {}, K.hm(f.d)),
      h("td", {}, K.hm(f.totalAB)), h("td", {}, K.hm(f.total)), h("td", {}, pct(f.L))))));

  const cols = columnasDesglose(G.COLS_CENTRO, guia.centro.o);
  const propia = filas.some((f) => G.filaCentro(guia, f.L, resta, j).propia);
  const t2 = h("table.reparto.numerica.guia", {},
    h("thead", {},
      h("tr.grupo", {}, h("th"), h("th"), h("th.grupo-act", { scope: "colgroup", colspan: cols.length }, t("desgloseB"), " ", etiquetaPropuesta(propia ? "guiaPropia" : "propuesta")), h("th", { colspan: 3 })),
      h("tr", {}, [t("lectivas"), t("bBloques"), ...cols, t("cAjustado"), t("Dc"), t("total")].map((x) => h("th", { scope: "col" }, x)))),
    h("tbody", {}, filas.map((f) => h("tr", { class: marca(f) },
      h("th", { scope: "row" }, f.L), h("td.fuerte", {}, `${f.horasB}:00`),
      G.filaCentro(guia, f.L, resta, j).v.map((x) => h("td", {}, x || "·")),
      h("td", {}, K.hm(f.cAjustado)), h("td", {}, K.hm(f.dBloques)),
      h("td", {}, K.hm(f.totalABBloques + f.cAjustado + f.dBloques))))));

  const fuente = j.id === "propia" ? t("guiaFuentePropia") : t(`guiaFuente${j.id}`);
  return h("section.guia-imprimible", {},
    h("div.tarjeta.no-imprimir", {},
      h("div.acciones.izq", {},
        h("button.primario", { type: "button", onclick: () => window.print() }, t("imprimir")),
        h("button.secundario", { type: "button", onclick: () => { history.replaceState(null, "", location.pathname + location.search); S.tab = "tablas"; pintar(); } }, t("volver")))),
    h("div.tarjeta", {},
      h("h2", {}, t("guiaCabecera", { x: nombreJornada(j) })),
      h("p", {}, t("guiaResumen", { l: j.lectivas, b: j.b, c: K.hm(j.c), d: K.hm(j.d), t: total, ab: K.hm((j.lectivas + j.b) * 60) })),
      h("p.ayuda", {}, fuente),
      h("h3", {}, t("tProporcional")),
      h("p.formula", {}, t("fProporcional", { r: resta, b: j.b, c: K.hm(j.c), j: total, l: j.lectivas })),
      t1,
      h("ul.lista.notas-guia", {},
        h("li", {}, t("guiaNotaRedondeo")),
        h("li", {}, t("guiaNotaDeMas", { l: j.lectivas, m: j.maxDeMas, r: resta, t: total })),
        h("li", {}, t("guiaNotaParcial"))),
      h("h3.salto", {}, t("tBloques")),
      h("p.formula", {}, t("fBloques", { b: j.b, l: j.lectivas })),
      t2,
      h("ul.lista.notas-guia", {},
        h("li", {}, t("guiaNotaBloques")),
        h("li", {}, t("notaPropuesta")),
        h("li", {}, t("guiaNotaItin"))),
      h("p.pie-guia", {}, t("generado", { v: VERSION, f: fechaVersion() }))));
}

// ------------------------------------------------------------------ novedades (CHANGELOG.md)
function vistaCambios() {
  const cuerpo = h("div", {}, h("p.ayuda", {}, "…"));
  cargarCambios(h, S.idioma)
    .then((nodos) => cuerpo.replaceChildren(...nodos))
    .catch(() => cuerpo.replaceChildren(h("p.ayuda", {}, t("novedadesError"), " ",
      h("a", { href: `${ENLACES.repo}/blob/main/CHANGELOG.md`, rel: "noopener" }, "CHANGELOG.md"), ".")));
  return h("section", {}, h("div.tarjeta.novedades", {},
    h("h2", {}, t("novedades")),
    cuerpo,
    h("div.acciones.izq", {}, h("button.secundario", { type: "button", onclick: () => { S.tab = "tablas"; pintar(); } }, t("volver")))));
}

// ------------------------------------------------------------------ normativa
function vistaNorma() {
  const e = ENLACES[S.idioma];
  return h("section", {},
    h("div.tarjeta", {}, h("h2", {}, t("normaTitulo")), h("ul.lista", {}, [1, 2, 3, 4, 7, 5, 6].map((i) => h("li", {}, t(`norma${i}`)))),
      h("h3", {}, t("normaEnlaces")),
      h("ul.lista", {},
        h("li", {}, h("a", { href: e.cuaderno, rel: "noopener" }, t("cuaderno"))),
        h("li", {}, h("a", { href: e.orden, rel: "noopener" }, t("orden"))),
        h("li", {}, h("a", { href: e.acuerdo, rel: "noopener" }, t("acuerdo"))))),
    h("div.tarjeta", {}, h("h2", {}, t("comoSeCalcula")), h("ul.lista", {}, [1, 2, 3].map((i) => h("li", {}, t(`calc${i}`)))),
      h("p.ayuda", {}, t("excelNota"))));
}

// ------------------------------------------------------------------ negociación
function empezarNegociacion(r) {
  const c = S.calc;
  const usados = r.centros.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  if (usados.length < 2) { S.tab = "neg"; S.editor = null; S.neg = null; pintar(); return; }
  const ads = usados.includes(c.adscripcion) ? usados.indexOf(c.adscripcion) : 0;
  S.neg = null; S.enlace = null; S.error = "";
  S.editor = {
    modo: "nueva", autor: ads, docente: "", comentario: "",
    centros: usados.map((i) => (r.centros[i].extra ? [nombreCentro(i, c.nombres), r.centros[i].lectivas, r.centros[i].extra] : [nombreCentro(i, c.nombres), r.centros[i].lectivas])),
    adscripcion: ads, resta: c.resta, jornada: jornadaParaEnlace(J()), J: J(),
    b: usados.map((i) => r.centros[i].b), c: usados.map((i) => r.centros[i].c), d: usados.map((i) => r.centros[i].d),
    dias: Array(5).fill(-1), criterio: c.criterio,
  };
  S.editor.guia = S.guia;
  S.editor.ac = G.desgloseInicial(S.guia, S.editor.b);
  S.editor.acAuto = S.editor.b.map(() => true);
  S.tab = "neg";
  history.replaceState(null, "", location.pathname + location.search);
  pintar();
}

function vistaNeg() {
  if (S.error) return h("section", {}, h("div.tarjeta", {}, h("div.mensajes.error", { role: "alert" }, S.error), botonNueva()));
  if (S.editor) return vistaEditor();
  if (S.neg) return vistaPropuesta();
  return h("section", {}, h("div.tarjeta", {},
    h("h2", {}, t("negIntroTitulo")),
    h("ol.pasos", {}, [1, 2, 3, 4].map((i) => h("li", {}, t(`negIntro${i}`)))),
    h("div.acciones", {}, h("button.primario", { type: "button", onclick: () => { S.tab = "calc"; pintar(); } }, t("empezar")))));
}

function botonNueva() {
  return h("button.secundario.no-imprimir", {
    type: "button",
    onclick: () => {
      S.neg = null; S.editor = null; S.enlace = null; S.error = "";
      history.replaceState(null, "", location.pathname + location.search);
      S.tab = "calc"; pintar();
    },
  }, t("nuevaNeg"));
}

/** Tabla de un reparto (solo lectura) con días. */
/** Valores del desglose por etiqueta de columna (para comparar propuestas con otras distintas). */
function desglosePorEtiqueta(p) {
  const ac = p.ac || { o: [], v: p.b.map((x) => G.serieItin(Math.min(x, G.MAX_HB))) };
  const etq = columnasDesglose(G.COLS_ITIN, ac.o);
  return { ac, etq, mapa: Object.fromEntries(etq.map((e, j) => [e, ac.v.map((v) => v[j])])) };
}

/** Tabla de una propuesta. Si hay propuesta anterior (ant), resalta lo que ha cambiado. */
function tablaPropuesta(centros, p, resta, ant = null, jornada = J()) {
  const nombres = centros.map((x) => x[0]);
  const lect = centros.map((x) => x[1]);
  const ex = extrasDe(centros);
  const li = lect.map((l, i) => l + ex[i]);
  const rev = N.revisar({ lectivas: lect, resta, reparto: { b: p.b, c: p.cm, d: p.dm }, dias: p.ds, desglose: p.ac, extra: ex, jornada });
  const tot = rev.tot;
  let cambios = 0;
  // celda con el valor nuevo y, si cambia respecto a la anterior, el de antes
  const celda = (nuevo, antes) => {
    if (antes === undefined || antes === nuevo) return h("td", {}, nuevo);
    cambios++;
    const x = antes === "·" ? "0:00" : antes;
    return h("td.cambio", { title: t("antes", { x }) }, nuevo, h("span.antes", {}, t("antes", { x })));
  };
  const fila = (etq, f, total, clase = "", fAntes = null) => h("tr", { class: clase }, h("th", { scope: "row" }, etq),
    centros.map((_, i) => celda(f(i), ant && fAntes ? fAntes(i) : undefined)), h("td.total", {}, total));
  const { ac, etq } = desglosePorEtiqueta(p);
  const previo = ant ? desglosePorEtiqueta(ant).mapa : null;
  const horas = (v) => (v ? `${v}:00` : "·");
  const act = (e, j) => fila(e, (i) => horas(ac.v[i][j]), `${ac.v.reduce((a, v) => a + v[j], 0)}:00`, "sub",
    (i) => horas(previo[e]?.[i] ?? 0));
  const cuerpo = [
    fila(t("A"), (i) => `${li[i]}:00`, `${tot.L}:00`, "fuerte"),
    fila(t("B"), (i) => `${p.b[i]}:00`, `${tot.horasB}:00`, "fuerte", (i) => `${ant.b[i]}:00`),
    filaDesglose(centros.length + 1, p.ac ? "desglosePropio" : "propuesta"),
    etq.map(act),
    fila(t("C"), (i) => K.hm(p.cm[i]), K.hm(tot.c), "fuerte", (i) => K.hm(ant.cm[i])),
    fila(t("D"), (i) => K.hm(p.dm[i]), K.hm(tot.d), "fuerte", (i) => K.hm(ant.dm[i])),
    fila(t("total"), (i) => K.hm(li[i] * 60 + p.b[i] * 60 + p.cm[i] + p.dm[i]), K.hm(tot.jornada), "fuerte sombreada"),
    fila(t("exacta"), (i) => K.hm(Math.round(rev.exacta[i])), K.hm(tot.jornada), "tenue"),
    fila(t("diferencia"), (i) => h("span", { class: Math.abs(rev.dif[i]) > N.UMBRAL_AVISO ? "txt-aviso" : "" }, signo(rev.dif[i])), "", "tenue"),
  ];
  // columnas del desglose que estaban antes y ya no
  if (previo) for (const e of Object.keys(previo)) if (!etq.includes(e) && previo[e].some((x) => x > 0)) {
    cuerpo.splice(4, 0, fila(e, () => "·", "", "sub", (i) => horas(previo[e][i])));
  }
  const nombreDia = (x) => (x >= 0 ? nombres[x] : t("ninguno"));
  const semana = h("div.semana", {}, DIAS.map((d, j) => {
    const cambia = ant && ant.ds[j] !== p.ds[j];
    if (cambia) cambios++;
    return h("div.dia", { class: [p.ds[j] >= 0 ? "" : "vacio", cambia ? "cambio" : ""].join(" ").trim() },
      h("span.dia-nombre", {}, t(d)), h("span.dia-centro", {}, nombreDia(p.ds[j])),
      cambia ? h("span.antes", {}, t("antes", { x: nombreDia(ant.ds[j]) })) : null);
  }));
  const tabla = h("div.desplazable", {}, h("table.reparto", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t("concepto")), nombres.map((n) => h("th", { scope: "col" }, n)), h("th", { scope: "col" }, t("totalDocente")))),
    h("tbody", {}, cuerpo)));
  return h("div", {},
    mensajes(rev.errores.filter((m) => m.clave.startsWith("errDesglose") || m.clave === "errOtraSinNombre"), "error", t("errores"), nombres),
    mensajes(rev.avisos, "aviso", t("avisos"), nombres),
    ant ? h("p.leyenda-cambios", {}, cambios ? t("cambiosLeyenda", { n: ant.n }) : t("sinCambios", { n: ant.n })) : null,
    tabla,
    h("p.ayuda", {}, t("notaPropuesta")),
    h("h3", {}, t("dias")),
    semana);
}

/** Propuesta anterior a la de índice iv, con su número (n), o null. */
function propuestaAnterior(e, iv) {
  const props = e.h.slice(0, iv).filter((x) => x.t === "p");
  return props.length ? { ...props[props.length - 1], n: props.length } : null;
}

/** Resumen de días y desglose de una propuesta para el historial. */
function detalleHistorial(x, nombres) {
  const cortos = t("diasCortos").split(",");
  const dias = x.ds.some((d) => d >= 0)
    ? x.ds.map((d, j) => `${cortos[j]} ${d >= 0 ? nombres[d] : "—"}`).join(" · ") : t("hSinDias");
  let desglose = t("hDesgloseSerie");
  if (x.ac) {
    const etq = columnasDesglose(G.COLS_ITIN, x.ac.o);
    desglose = nombres.map((n, i) => `${n}: ${etq.map((e, j) => (x.ac.v[i][j] ? `${e} ${x.ac.v[i][j]}` : "")).filter(Boolean).join(", ") || "—"}`).join(" | ");
  }
  return h("div.detalle", {},
    h("div", {}, `B ${x.b.join(" / ")} · C ${x.cm.map(K.hm).join(" / ")} · D ${x.dm.map(K.hm).join(" / ")}`),
    h("div", {}, `${t("dias")}: ${dias}`),
    h("div", {}, `${t("desgloseB")}: ${desglose}`));
}

function vistaPropuesta() {
  const e = S.neg;
  const nombres = e.c.map((x) => x[0]);
  const iv = N.indicePropuestaVigente(e);
  const p = e.h[iv];
  const nProp = e.h.slice(0, iv + 1).filter((x) => x.t === "p").length;
  const ok = N.aceptaciones(e);
  const acuerdo = ok.every(Boolean);
  if (S.actor === null || S.actor >= e.c.length) S.actor = Math.max(0, ok.findIndex((x) => !x));

  const estado = acuerdo
    ? h("div.estado.acuerdo", {}, h("strong", {}, t("acuerdo")), " ", t("acuerdoTexto", { n: nProp }))
    : h("div.estado", {}, h("strong", {}, t("propuestaN", { n: nProp, x: nombres[p.q] })), " · ",
      t("faltan", { x: nombres.filter((_, i) => !ok[i]).join(", ") }));

  const comentario = h("textarea", { maxlength: N.MAX_COMENTARIO, rows: 2, "aria-label": t("comentario") });
  const acciones = h("div.tarjeta.no-imprimir", {},
    h("div.opciones", {},
      campo(t("actuoComo"), select(nombres.map((n, i) => [i, n]), S.actor, (v) => { S.actor = Number(v); pintar(); })),
      campo(t("comentario"), comentario)),
    ok[S.actor] && !acuerdo ? h("p.ayuda", {}, t("yaAceptado", { x: nombres[S.actor] })) : null,
    h("div.acciones", {},
      !ok[S.actor] ? h("button.primario", {
        type: "button",
        onclick: () => publicar(N.conAceptacion(e, { autor: S.actor, comentario: comentario.value })),
      }, t("aceptar")) : null,
      h("button.secundario", {
        type: "button",
        onclick: () => {
          S.editor = {
            modo: "contra", autor: S.actor, docente: e.d, comentario: comentario.value,
            centros: e.c, adscripcion: e.a, resta: e.r, jornada: e.j, J: N.jornadaDe(e),
            b: p.b.slice(), c: p.cm.slice(), d: p.dm.slice(), dias: p.ds.slice(), criterio: 0,
            // sin desglose propio en la propuesta, se parte del de serie (no de la guía de este navegador)
            guia: p.ac ? S.guia : G.vacia(),
            ac: p.ac ? { o: p.ac.o.slice(), v: p.ac.v.map((v) => v.slice()) } : G.desgloseInicial(G.vacia(), p.b),
            acAuto: p.b.map(() => !p.ac),
          };
          S.enlace = null; pintar();
        },
      }, t("contraproponer")),
      h("button.secundario", { type: "button", onclick: () => window.print() }, t("imprimir")),
      botonNueva()));

  const historial = h("ol.historial", {}, e.h.map((x) => h("li", { class: x.t === "a" ? "acepta" : "" },
    h("span.cuando", {}, x.f), " ",
    h("strong", {}, t(x.t === "p" ? "hProp" : "hAcepta", { x: nombres[x.q] })),
    x.t === "p" ? detalleHistorial(x, nombres) : null,
    x.m ? h("blockquote", {}, x.m) : null)));

  return h("section", {},
    S.enlace ? cajaEnlace() : null,
    h("div.tarjeta", {},
      h("div.cabecera-neg", {},
        h("div", {},
          h("h2", {}, `${t("docente")}: ${e.d || "—"}`),
          h("p.ayuda", {}, e.c.map(([n, l, m], i) => `${n} (${textoLectivas(l, m || 0)}${i === e.a ? ` · ${t("adscrito")}` : ""})`).join(" · "),
            e.r !== N.jornadaDe(e).restaMax ? ` · ${t("resta", { l: N.jornadaDe(e).lectivas })}: ${e.r} h` : ""),
          h("p.ayuda", {}, t("jornadaEnlace", { x: nombreJornada(N.jornadaDe(e)) }))),
        h("div.huella", { title: t("huellaAyuda") }, h("span.etiqueta", {}, t("huella")), h("code", {}, S.huella))),
      estado,
      tablaPropuesta(e.c, p, e.r, propuestaAnterior(e, iv), N.jornadaDe(e)),
      h("p.solo-imprimir", {}, t("generado", { v: VERSION, f: fechaVersion() }))),
    acciones,
    h("div.tarjeta", {}, h("h2", {}, t("historial")), historial));
}

function cajaEnlace() {
  const { url, para } = S.enlace;
  const entrada = h("input.enlace", { type: "text", readonly: true, value: url, "aria-label": "URL", onfocus: (ev) => ev.target.select() });
  const copiar = h("button.primario", {
    type: "button",
    onclick: async () => {
      try { await navigator.clipboard.writeText(url); } catch { entrada.select(); document.execCommand?.("copy"); }
      copiar.textContent = t("copiado");
      setTimeout(() => { copiar.textContent = t("copiar"); }, 1500);
    },
  }, t("copiar"));
  return h("div.tarjeta.enlace-listo.no-imprimir", {},
    h("p", {}, h("strong", {}, t("enlaceListo", { x: para }))),
    h("div.fila-enlace", {}, entrada, copiar,
      navigator.share ? h("button.secundario", { type: "button", onclick: () => navigator.share({ title: t("titulo"), url }).catch(() => {}) }, t("compartir")) : null),
    h("p.ayuda", {}, t("enlaceAviso")));
}

function vistaEditor() {
  const ed = S.editor;
  const nombres = ed.centros.map((x) => x[0]);
  const lect = ed.centros.map((x) => x[1]);
  const ex = extrasDe(ed.centros);
  const li = lect.map((l, i) => l + ex[i]);
  const n = nombres.length;
  const revision = h("div");
  const totales = K.totalesDocente(lect, ed.resta, ex, ed.J);
  const celdasTotal = [];
  const celdaDif = [];
  const boton = h("button.primario", { type: "button", onclick: () => crear() }, t("crearEnlace"));
  const selCriterio = h("select", { "aria-label": t("criterio"), onchange: (e) => { ed.criterio = Number(e.target.value); restablecer(); } },
    [0, 1, 2, 3].map((i) => h("option", { value: i }, t(`crit${i}`))),
    h("option", { value: -1, disabled: true }, t("critManual")));
  const descCriterio = h("p.descripcion");
  const cajaCriterio = h("div.tipo-reparto", {},
    h("h3", {}, t("tipoReparto")),
    h("div.acciones.izq", {}, selCriterio, h("button.secundario", { type: "button", onclick: restablecer }, t("restablecer"))),
    descCriterio,
    h("p.ayuda", {}, t("tipoRepartoAyuda")));

  function recalcular() {
    const rev = N.revisar({ lectivas: lect, resta: ed.resta, reparto: ed, dias: ed.dias, desglose: ed.ac, extra: ex, jornada: ed.J });
    totalesAct.forEach((celda, j) => { celda.textContent = `${ed.ac.v.reduce((a, v) => a + (v[j] || 0), 0)}:00`; });
    const errHM = ed.c.some((x) => x === null) || ed.d.some((x) => x === null);
    for (let i = 0; i < n; i++) {
      const ok = !errHM;
      celdasTotal[i].textContent = ok ? K.hm(li[i] * 60 + ed.b[i] * 60 + ed.c[i] + ed.d[i]) : "—";
      celdaDif[i].textContent = ok ? signo(rev.dif[i]) : "—";
      celdaDif[i].className = ok && Math.abs(rev.dif[i]) > N.UMBRAL_AVISO ? "txt-aviso" : "";
    }
    const errores = errHM ? [{ clave: "errHM" }] : rev.errores;
    revision.replaceChildren(...[mensajes(errores, "error", t("errores"), nombres), errHM ? null : mensajes(rev.avisos, "aviso", t("avisos"), nombres)].filter(Boolean));
    boton.disabled = errores.length > 0;
    marcarCriterio();
  }

  // El selector refleja el criterio con el que salen los números; si se han tocado a mano (o vienen
  // de una propuesta anterior que no sale de ningún criterio), lo dice en vez de mostrar uno falso.
  function criterioActual() {
    if (ed.c.some((x) => x === null) || ed.d.some((x) => x === null)) return -1;
    const coincide = (k) => {
      const r = K.itinerancia(lect, k, ed.adscripcion + 1, ed.resta, ex, ed.J);
      return r && r.centros.every((x, i) => x.b === ed.b[i] && x.c === ed.c[i] && x.d === ed.d[i]);
    };
    if (ed.criterio >= 0 && coincide(ed.criterio)) return ed.criterio;
    return [0, 1, 2, 3].find(coincide) ?? -1;
  }
  function marcarCriterio() {
    const k = criterioActual();
    if (k >= 0) ed.criterio = k;
    selCriterio.value = String(k);
    descCriterio.textContent = t(k >= 0 ? `critDesc${k}` : "critDescManual");
    cajaCriterio.classList.toggle("manual", k < 0);
  }

  // En 2 centros, al cambiar uno se completa el otro para que la suma cuadre.
  function completar(campoK, i, total) {
    if (n !== 2 || ed[campoK][i] === null) return;
    const otro = 1 - i;
    const v = total - ed[campoK][i];
    if (v >= 0) { ed[campoK][otro] = v; return otro; }
  }

  const inputsB = [], inputsC = [], inputsD = [];
  const entradaB = (i) => h("input.num", {
    type: "number", min: 0, max: 7, step: 1, value: ed.b[i], "aria-label": `${t("B")} · ${nombres[i]}`,
    oninput: (e) => {
      ed.b[i] = Math.max(0, Math.trunc(Number(e.target.value) || 0));
      const o = completar("b", i, totales.horasB);
      if (o !== undefined) inputsB[o].value = ed.b[o];
      // los centros cuyo desglose no se ha tocado siguen a la guía
      for (const k of [i, o]) if (k !== undefined && ed.acAuto[k]) {
        ed.ac.v[k] = filaAuto(k);
        ed.ac.v[k].forEach((x, j) => { if (inputsAct[j]) inputsAct[j][k].value = x; });
      }
      recalcular();
    },
  });
  const entradaHM = (k, lista, total) => (i) => h("input.num.hm", {
    type: "text", inputmode: "numeric", value: K.hm(ed[k][i]), size: 6, "aria-label": `${t(k.toUpperCase())} · ${nombres[i]}`,
    oninput: (e) => {
      ed[k][i] = K.leerHM(e.target.value);
      const o = completar(k, i, total);
      if (o !== undefined) lista[o].value = K.hm(ed[k][o]);
      recalcular();
    },
    onblur: (e) => { if (ed[k][i] !== null) e.target.value = K.hm(ed[k][i]); },
  });
  const fC = entradaHM("c", inputsC, totales.c), fD = entradaHM("d", inputsD, totales.d);

  // Desglose de B por centro: parte de la guía y cada centro puede cambiarlo; se pueden añadir otras.
  const nBase = G.COLS_ITIN.length;
  function filaAuto(k) {
    const go = ed.guia.itin.o;
    const n = Math.min(ed.b[k], G.MAX_HB);
    const mismas = ed.ac.o.length >= go.length && go.every((x, j) => ed.ac.o[j] === x);
    const base = mismas ? G.filaItin(ed.guia, n).v : G.serieItin(n);
    return [...base, ...Array(nBase + ed.ac.o.length - base.length).fill(0)];
  }
  const inputsAct = [], totalesAct = [];
  const entradaAct = (j, i) => h("input.num.peq", {
    type: "number", min: 0, max: G.MAX_HB, step: 1, value: ed.ac.v[i][j], "aria-label": `${columnasDesglose(G.COLS_ITIN, ed.ac.o)[j]} · ${nombres[i]}`,
    oninput: (e) => { ed.ac.v[i][j] = Math.max(0, Math.trunc(Number(e.target.value) || 0)); ed.acAuto[i] = false; recalcular(); },
  });
  const filasAct = columnasDesglose(G.COLS_ITIN, ed.ac.o).map((etq, j) => {
    inputsAct[j] = nombres.map((_, i) => entradaAct(j, i));
    const otra = j >= nBase ? j - nBase : -1;
    const cabecera = otra < 0 ? etq : h("span.otra", {},
      h("input", {
        type: "text", maxlength: G.MAX_NOMBRE, value: ed.ac.o[otra], placeholder: t("otraNombre"), "aria-label": t("otraNombre"),
        oninput: (e) => { ed.ac.o[otra] = e.target.value; recalcular(); },
      }),
      h("button.quitar", {
        type: "button", title: t("quitar"), "aria-label": t("quitar"),
        onclick: () => { ed.ac.o.splice(otra, 1); ed.ac.v.forEach((v) => v.splice(j, 1)); pintar(); },
      }, "×"));
    return h("tr.sub", {}, h("th", { scope: "row" }, cabecera), inputsAct[j].map((x) => h("td", {}, x)), (totalesAct[j] = h("td.total")));
  });

  const tabla = h("table.reparto.editor", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, t("concepto")), nombres.map((x) => h("th", { scope: "col" }, x)), h("th", { scope: "col" }, t("totalDocente")))),
    h("tbody", {},
      h("tr.fuerte", {}, h("th", { scope: "row" }, t("A")), li.map((l) => h("td", {}, `${l}:00`)), h("td.total", {}, `${totales.L}:00`)),
      h("tr", {}, h("th", { scope: "row" }, t("B")), nombres.map((_, i) => h("td", {}, (inputsB[i] = entradaB(i)))), h("td.total", {}, `${totales.horasB}:00`)),
      filaDesglose(n + 1, N.desgloseParaEnlace(ed.ac, ed.b) ? "desglosePropio" : "propuesta"),
      filasAct,
      h("tr.sub.no-imprimir", {}, h("th", { colspan: n + 2 },
        h("button.enlace-texto", {
          type: "button", disabled: ed.ac.o.length >= G.MAX_OTRAS,
          onclick: () => { ed.ac.o.push(""); ed.ac.v.forEach((v) => v.push(0)); pintar(); },
        }, t("anadirOtra")),
        " ",
        h("button.enlace-texto", {
          type: "button",
          onclick: () => { ed.ac = G.desgloseInicial(ed.guia, ed.b); ed.acAuto = ed.b.map(() => true); pintar(); },
        }, t("volverGuia")))),
      h("tr", {}, h("th", { scope: "row" }, t("C")), nombres.map((_, i) => h("td", {}, (inputsC[i] = fC(i)))), h("td.total", {}, K.hm(totales.c))),
      h("tr", {}, h("th", { scope: "row" }, t("D")), nombres.map((_, i) => h("td", {}, (inputsD[i] = fD(i)))), h("td.total", {}, K.hm(totales.d))),
      h("tr.fuerte.sombreada", {}, h("th", { scope: "row" }, t("total")), nombres.map((_, i) => (celdasTotal[i] = h("td"))), h("td.total", {}, K.hm(totales.jornada))),
      h("tr.tenue", {}, h("th", { scope: "row" }, t("diferencia")), nombres.map((_, i) => h("td", {}, (celdaDif[i] = h("span")))), h("td")),
    ));

  const semana = h("div.semana.editable", {}, DIAS.map((d, j) => h("label.dia", {},
    h("span.dia-nombre", {}, t(d)),
    select([[-1, t("ninguno")], ...nombres.map((x, i) => [i, x])], ed.dias[j], (v) => { ed.dias[j] = Number(v); recalcular(); }))));

  const docente = ed.modo === "nueva"
    ? campo(t("docente"), h("input", { type: "text", maxlength: N.MAX_TEXTO, value: ed.docente, placeholder: "Coro1", oninput: (e) => { ed.docente = e.target.value; } }), t("docenteAyuda"))
    : h("p", {}, h("strong", {}, `${t("docente")}: `), ed.docente || "—");
  const autor = ed.modo === "nueva"
    ? campo(t("propone"), select(nombres.map((x, i) => [i, x]), ed.autor, (v) => { ed.autor = Number(v); }))
    : h("p", {}, h("strong", {}, `${t("propone")}: `), nombres[ed.autor]);

  function restablecer() {
    const r = K.itinerancia(lect, ed.criterio, ed.adscripcion + 1, ed.resta, ex, ed.J);
    ed.b = r.centros.map((x) => x.b); ed.c = r.centros.map((x) => x.c); ed.d = r.centros.map((x) => x.d);
    ed.ac = G.desgloseInicial(ed.guia, ed.b); ed.acAuto = ed.b.map(() => true);
    pintar();
  }

  async function crear() {
    const reparto = { b: ed.b, c: ed.c, d: ed.d };
    const estado = ed.modo === "nueva"
      ? N.nuevoEstado({ docente: ed.docente, centros: ed.centros, adscripcion: ed.adscripcion, resta: ed.resta, jornada: ed.jornada, autor: ed.autor, reparto, dias: ed.dias, comentario: ed.comentario, desglose: ed.ac })
      : N.conPropuesta(S.neg, { autor: ed.autor, reparto, dias: ed.dias, comentario: ed.comentario, desglose: ed.ac });
    S.editor = null;
    await publicar(estado);
  }

  recalcular();
  return h("section", {}, h("div.tarjeta", {},
    h("h2", {}, ed.modo === "nueva" ? t("nueva") : t("contraproponer")),
    h("p.ayuda", {}, t("jornadaEnlace", { x: nombreJornada(ed.J) })),
    h("div.opciones", {}, docente, autor),
    cajaCriterio,
    revision,
    h("h3", {}, t("reparto")),
    h("p.ayuda", {}, t("desgloseEditorAyuda")),
    h("div.desplazable", {}, tabla),
    h("h3", {}, t("dias")), h("p.ayuda", {}, t("diasAyuda")), semana,
    campo(t("comentario"), h("textarea", { maxlength: N.MAX_COMENTARIO, rows: 2, value: ed.comentario, oninput: (e) => { ed.comentario = e.target.value; } })),
    h("div.acciones", {}, boton,
      h("button.secundario", { type: "button", onclick: () => { S.editor = null; pintar(); } }, t("cancelar")))));
}

async function publicar(estado) {
  const cadena = await N.codificar(estado);
  const url = `${location.origin}${location.pathname}#n=${cadena}`;
  history.replaceState(null, "", `#n=${cadena}`);
  S.neg = estado;
  S.huella = await N.huella(estado);
  const ok = N.aceptaciones(estado);
  const nombres = estado.c.map((x) => x[0]);
  const ultimo = estado.h[estado.h.length - 1].q;
  const para = nombres.filter((_, i) => i !== ultimo && (!ok[i] || N.hayAcuerdo(estado)));
  S.enlace = { url, para: para.join(", ") };
  S.actor = ultimo;
  S.tab = "neg";
  pintar();
  window.scrollTo(0, 0);
}

async function cargarDesdeHash() {
  const m = /^#n=(.+)$/.exec(location.hash);
  if (!m) return false;
  S.tab = "neg"; S.editor = null; S.enlace = null;
  try {
    S.neg = await N.decodificar(m[1]);
    S.huella = await N.huella(S.neg);
    S.error = ""; S.actor = null;
  } catch (err) {
    S.neg = null;
    S.error = t("errEnlace", { x: t(`err${err.message}`) });
  }
  return true;
}

window.addEventListener("hashchange", async () => { if (leerHashConsulta() || leerHashGuia() || await cargarDesdeHash()) { pintar(); window.scrollTo(0, 0); } });
if (!leerHashConsulta() && !leerHashGuia()) await cargarDesdeHash();
pintar();
