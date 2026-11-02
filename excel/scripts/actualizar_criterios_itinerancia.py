"""Actualiza en un Excel ya existente la hoja «Itinerancia»: criterios de la hora sobrante,
centro de referencia, validación de lectivas y notas. Toma los textos y fórmulas de
crear_hoja_itinerancia.py para que las dos versiones no se separen.

Uso:  python actualizar_criterios_itinerancia.py ruta.xlsx > x.applescript ; osascript x.applescript
"""
import contextlib
import io
import os
import runpy
import sys

ruta = os.path.abspath(sys.argv[1])
aqui = os.path.dirname(os.path.abspath(__file__))
with contextlib.redirect_stdout(io.StringIO()):
    g = runpy.run_path(os.path.join(aqui, "crear_hoja_itinerancia.py"), run_name="no_main")


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


L = [f"set p to POSIX file {q(ruta)}",
     'tell application "Microsoft Excel"',
     "open p",
     "set wb to active workbook",
     'set ws to worksheet "Itinerancia" of wb',
     'set value of range "A9" of ws to "Centro de referencia (n.º 1, 2 o 3)"',
     f'set formula of range "B14" of ws to {q(g["ESTADO"])}']
for c in "BCD":
    L.append(f'set formula of range "{c}56" of ws to {q(g["PUNTUACION"].format(c=c))}')
L += ['delete validation of range "B10" of ws',
      'add data validation (validation of range "B10" of ws) type validate list alert style valid alert stop '
      f'operator operator equal formula1 {q(",".join(g["CRITERIOS"]))}',
      f'set value of range "B10" of ws to {q(g["CRITERIOS"][0])}',
      'delete validation of range "B7:D7" of ws',
      'add data validation (validation of range "B7:D7" of ws) type validate whole number alert style valid alert stop '
      'operator operator between formula1 "0" formula2 "20"']
for i, t in enumerate(g["notas"], start=38):
    L.append(f'set value of range "A{i}" of ws to {q(t)}')
L += ['set name of font object of range "A39:A45" of ws to "Arial"',
      'set font size of font object of range "A39:A45" of ws to 10',
      'set color of font object of range "A39:A45" of ws to {89, 89, 89}',
      "calculate",
      "save wb",
      'return (string value of range "B14" of ws) & " / " & (string value of range "E36" of ws)',
      "end tell"]
print("\n".join(L))
