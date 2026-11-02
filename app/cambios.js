// Lee CHANGELOG.md (mismo origen) y lo convierte en nodos. Formato limitado y conocido:
// «# título», «## versión — fecha», «### sección», «- elemento», párrafos y comentarios <!-- -->
// (que se saltan). Todo con textContent.
const limpiar = (s) => s.replace(/\*\*|`/g, "");

export async function cargarCambios(h, idioma = "es") {
  const r = await fetch(idioma === "va" ? "CHANGELOG.va.md" : "CHANGELOG.md", { cache: "no-cache" });
  if (!r.ok) throw new Error(String(r.status));
  const lineas = (await r.text()).split(/\r?\n/);
  const out = [];
  let lista = null, parrafo = null, comentario = false;
  for (const l of lineas) {
    if (comentario || l.trim().startsWith("<!--")) { comentario = !l.includes("-->"); continue; }
    if (/^- /.test(l)) {
      if (!lista) { lista = h("ul.lista"); out.push(lista); }
      lista.append(h("li", {}, limpiar(l.slice(2))));
      continue;
    }
    lista = null;
    if (!l.trim()) { parrafo = null; continue; }
    if (/^# /.test(l)) continue; // el título lo pone la vista
    if (/^## /.test(l)) out.push(h("h2.version", {}, limpiar(l.slice(3))));
    else if (/^### /.test(l)) out.push(h("h3", {}, limpiar(l.slice(4))));
    else if (parrafo) parrafo.append(" " + limpiar(l)); // líneas seguidas: un solo párrafo
    else { parrafo = h("p.ayuda", {}, limpiar(l)); out.push(parrafo); continue; }
    parrafo = null;
  }
  return out;
}
