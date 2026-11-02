"""Comprueba la hoja «Itinerancia» del Excel contra pruebas/casos.json usando Microsoft Excel
(macOS, por AppleScript), y también la hoja «Complementarias por bloques» contra las tablas por
lectivas. El libro tiene que estar ABIERTO en Excel; el script cambia los datos
de entrada (también la resta de «Reparto proporcional»!B7), lee los resultados y al final deja el
ejemplo 14 + 4 con resta 2, sin guardar.

    python3 pruebas/probar_excel.py reparto-horas-docentes.xlsx

Ojo: no cierres ni guardes otros libros desde aquí (pueden tener cambios del usuario).
"""
import json
import os
import subprocess
import sys

libro = sys.argv[1] if len(sys.argv) > 1 else "reparto-horas-docentes.xlsx"
casos = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "casos.json"),
                       encoding="utf-8"))["casos_itinerancia"]
FILAS = ["25", "26", "27", "28", "29", "30", "31", "32", "33", "34", "36"]  # B, guardia, familias/tutoría, reunión, organiz., otras 1-3, C, D, total

L = ['tell application "Microsoft Excel"', f'set ws to worksheet "Itinerancia" of workbook "{libro}"',
     f'set rp to worksheet "Reparto proporcional" of workbook "{libro}"', "set res to {}"]
for caso in casos:
    for col, v in zip("BCD", caso["lectivas"]):
        L.append(f'set value of range "{col}7" of ws to {v}')
    for col, v in zip("BCD", caso["de_mas"]):
        L.append(f'set value of range "{col}8" of ws to {v}')
    L.append(f'set value of range "B9" of ws to {caso["adscripcion"]}')
    L.append(f'set value of range "B7" of rp to {caso["resta"]}')
    L.append(f'set value of range "B10" of ws to "{caso["criterio"]}"')
    L.append("calculate")
    L.append('set s to (string value of range "B14" of ws) & ";" & (string value of range "E36" of ws)')
    L.append('repeat with col in {"B","C","D"}\nset s to s & ";"\nrepeat with fi in {%s}\n'
             'set s to s & (string value of range (col & fi) of ws) & ","\nend repeat\nend repeat'
             % ",".join(f'"{f}"' for f in FILAS))
    L.append("set end of res to s")
L += ['set value of range "B7" of ws to 14', 'set value of range "C7" of ws to 4',
      'set value of range "B8:D8" of ws to 0',
      'set value of range "D7" of ws to ""', 'set value of range "B9" of ws to 1',
      'set value of range "B7" of rp to 2',
      'set value of range "B10" of ws to "Proporcional: al que más le falte"', "calculate",
      "set AppleScript's text item delimiters to linefeed", "return res as text", "end tell"]
out = subprocess.run(["osascript", "-e", "\n".join(L)], capture_output=True, text=True)
if out.returncode:
    sys.exit(out.stderr)

h = lambda n: f"{n}:00"
fallos = 0
for caso, linea in zip(casos, out.stdout.strip().split("\n")):
    partes = linea.split(";")
    esp = caso["esperado"]
    if esp is None:
        ok = partes[0] != "OK"
    else:
        excel = [p.rstrip(",").split(",") if p.split(",")[0] else None for p in partes[2:]]
        quiero = [None if c is None else [h(c["B_horas"]), h(c["guardia"]), h(c["atencion_familias"] + c["tutoria"]),
                                          h(c["reunion_departamento"]), h(c["organizacion"]), h(0), h(0), h(0),
                                          c["C"], c["D"], c["total"]] for c in esp["centros"]]
        ok = partes[0] == "OK" and partes[1] == esp["jornada_total"] and excel == quiero
    fallos += not ok
    print("OK   " if ok else "FALLO", caso["lectivas"], "de más", caso["de_mas"], caso["criterio"], "adscr.", caso["adscripcion"], "resta", caso["resta"])
    if not ok:
        print("      excel:", partes)
print(f"Itinerancia, fallos: {fallos} de {len(casos)}")

# ---------------------------------------------------------------- Complementarias por bloques
# Filas 7-25 (20 a 2 lectivas). Columnas: B-E actividades, F-H otras, I = B en bloques,
# L = comprobación, M = C ajustado, P = total.
datos = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "casos.json"), encoding="utf-8"))
tablas = {}
for f in datos["tabla_por_lectivas"] + datos["tabla_19_20_otras_restas"]:
    tablas.setdefault(f["resta"], {})[f["lectivas"]] = f
L = ['tell application "Microsoft Excel"', f'set wb to workbook "{libro}"',
     'set ws to worksheet "Complementarias por bloques" of wb', 'set rp to worksheet "Reparto proporcional" of wb', "set res to {}"]
for resta in sorted(tablas):
    L += [f'set value of range "B7" of rp to {resta}', "calculate",
          'repeat with fi from 7 to 25\nset s to "%d"\nrepeat with col in {"A","B","C","D","E","F","G","H","I","L","M","P"}\n'
          'set s to s & ";" & (string value of range (col & fi) of ws)\nend repeat\nset end of res to s\nend repeat' % resta]
L += ['set value of range "B7" of rp to 2', "calculate",
      "set AppleScript's text item delimiters to linefeed", "return res as text", "end tell"]
out = subprocess.run(["osascript", "-e", "\n".join(L)], capture_output=True, text=True)
if out.returncode:
    sys.exit(out.stderr)
fb = nb = 0
for linea in out.stdout.strip().split("\n"):
    resta, lect, g, t, r, o, o1, o2, o3, hb, comp, c, total = linea.split(";")
    esp = tablas[int(resta)].get(int(lect))
    if esp is None:
        continue
    a = esp["actividades"]
    ok = ([int(g), int(t), int(r), int(o), int(o1), int(o2), int(o3), int(hb)] ==
          [a["guardia"], a["tutoria"], a["reunion_departamento"], a["organizacion"], 0, 0, 0, esp["B_bloques"]]
          and c == esp["C_ajustado"] and total == esp["total"] and comp != "Revisar desglose")
    nb += 1
    fb += not ok
    if not ok:
        print("FALLO bloques, resta", resta, "lectivas", lect, linea)
print(f"Complementarias por bloques, fallos: {fb} de {nb}")
