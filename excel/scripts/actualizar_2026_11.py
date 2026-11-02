"""Actualiza un Excel ya existente con las decisiones del 2-11-2026:

- «Centro de referencia» → «Centro de adscripción» (etiqueta, criterio y fórmulas de puntuación).
- Patrón de actividades del itinerante (reunión, familias, organización, guardia; tutoría 0).
- Resta de 19-20 lectivas configurable de 0 a 2 h: validación en «Reparto proporcional»!B7 y
  actividades de las filas 19-20 de «Complementarias por bloques» calculadas con fórmula.
- Notas actualizadas.

Toma textos y fórmulas de crear_hoja_itinerancia.py para que las dos versiones no se separen.
No usa openpyxl (borraría el desplegable de «Comparativa»).

Uso:  python actualizar_2026_11.py ruta.xlsx > x.applescript ; osascript x.applescript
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


P = 69
L = [f"set p to POSIX file {q(ruta)}",
     'tell application "Microsoft Excel"',
     "open p",
     "set wb to active workbook",
     # ---------------------------------------------------------------- Itinerancia
     'set ws to worksheet "Itinerancia" of wb',
     'set value of range "A9" of ws to "Centro de adscripción (n.º 1, 2 o 3)"',
     'set value of range "A27" of ws to "      · Atención a familias / tutoría"',
     'set value of range "C68" of ws to "Atención a familias / tutoría"']
for c in "BCD":
    L.append(f'set formula of range "{c}56" of ws to {q(g["PUNTUACION"].format(c=c))}')
L += ['delete validation of range "B10" of ws',
      'add data validation (validation of range "B10" of ws) type validate list alert style valid alert stop '
      f'operator operator equal formula1 {q(",".join(g["CRITERIOS"]))}',
      f'set value of range "B10" of ws to {q(g["CRITERIOS"][0])}']
for n, fila in g["PATRON"].items():
    for col, v in zip("BCDE", fila):
        L.append(f'set value of range "{col}{P + n}" of ws to {v}')
L.append(f'set value of range "A{P + 9}" of ws to {q(g["NOTA_PATRON"])}')
for i, t in enumerate(g["notas"], start=38):
    L.append(f'set value of range "A{i}" of ws to {q(t)}')

# ---------------------------------------------------------------- Reparto proporcional
L += ['set ws to worksheet "Reparto proporcional" of wb',
      'set value of range "A7" of ws to "Complementarias que se restan por cada lectiva por encima de 18 (h, de 0 a 2)"',
      'try',
      'delete validation of range "B7" of ws',
      'end try',
      'add data validation (validation of range "B7" of ws) type validate whole number alert style valid alert stop '
      'operator operator between formula1 "0" formula2 "2"',
      'set value of range "A32" of ws to "• Filas 19 y 20 (en cursiva gris): por cada lectiva de más se restan las horas de B7 '
      '(de 0 a 2; la resolución de inicio de curso dice «como máximo dos»); C y D no cambian."',
      'set value of range "A33" of ws to "  Con 2 h, A+B baja a 24 h y 23 h, y la jornada total a 36:30 y 35:30."']

# ---------------------------------------------------------------- Complementarias por bloques
L.append('set ws to worksheet "Complementarias por bloques" of wb')
for r in (7, 8):  # filas de 20 y 19 lectivas
    n = f"ROUND(G{r}*24,0)"
    L += [f'set formula of range "B{r}" of ws to {q(f"=IF({n}>=7,1,0)")}',
          f'set formula of range "C{r}" of ws to {q(f"=IF({n}>=4,2,1)")}',
          f'set formula of range "D{r}" of ws to "=1"',
          f'set formula of range "E{r}" of ws to {q(f"={n}-B{r}-C{r}-D{r}")}']
L += ['set value of range "A32" of ws to "• 19 y 20 lectivas: 7 h menos las que indique «Reparto proporcional»!B7 por lectiva extra '
      '(con 2 h: 5 h y 3 h). Las actividades de estas dos filas se calculan solas: se quita primero la guardia, después '
      'organización de actividades hasta 1 h y luego 1 h de tutoría. No hay diferencia que compensar."',
      "calculate",
      "save wb",
      'set ws to worksheet "Itinerancia" of wb',
      'return (string value of range "B14" of ws) & " / " & (string value of range "E36" of ws)',
      "end tell"]
print("\n".join(L))
