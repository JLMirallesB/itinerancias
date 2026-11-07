"""Licencia AGPL v3 + CC BY-SA 4.0 (antes CC BY-NC-SA 4.0) y versión 1.0.3 en el libro.
Portada B27 (autoría y licencia), Portada B30 (versión) y la fórmula de A54 de «Propuesta para
imprimir». Una sola vez, después de los demás scripts. No usa openpyxl.

Uso:  python licencia_2026_11.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


L = [f"set p to POSIX file {q(ruta)}", 'tell application "Microsoft Excel"', "open p", "set wb to active workbook"]
L.append(f"set ws to worksheet {q('Portada')} of wb")
L.append('set value of range "B27" of ws to ' + q(
    "Diseñado por José Luis Miralles Bono (jlmirall.es), con ayuda de Claude. Licencia: AGPL v3 para el código "
    "y las fórmulas, y CC BY-SA 4.0 para los contenidos: se permite cualquier uso, también comercial, citando al "
    "autor, y lo que se derive se comparte con la misma licencia."))
L.append('set value of range "B30" of ws to "Versión 1.0.3 · 7-11-2026"')
L.append(f"set ws to worksheet {q('Propuesta para imprimir')} of wb")
formula = ('="Generado con el Excel de Itinerancias, "&LOWER(LEFT(Portada!B30,1))&MID(Portada!B30,2,99)'
           '&" · jlmirallesb.github.io/itinerancias · AGPL v3 · CC BY-SA 4.0"')
assert len(formula) < 255
L.append(f'set formula of range "A54" of ws to {q(formula)}')
L += ["calculate"]
if guardar:
    L.append("save wb")
L += ['return (string value of range "B27" of worksheet "Portada" of wb) & " | " & (string value of range "B30" of worksheet "Portada" of wb) & " | " & (string value of range "A54" of ws)', "end tell"]
print("\n".join(L))
