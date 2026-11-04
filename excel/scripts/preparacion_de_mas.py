"""La preparación compensa las lectivas de más (corrección del 4-11-2026, versión 1.0.2), como en la
web y en pruebas/referencia.py:

- La jornada total es siempre la del contrato. Por cada lectiva de más se restan de B las horas de
  «Reparto proporcional»!B7 y D cambia en (horas restadas − lectivas de más): con la resta de 2 h,
  D sube 1 h por lectiva de más (18 + 1 → D 8:30, jornada 37:30). D no baja de 0.
- «Reparto proporcional», filas 19 y 20: D = 7:30 + (B7 − 1) · lectivas de más.
- «Itinerancia»: 6 filas auxiliares nuevas (75-80). D de cada centro = D del contrato + lo restado
  allí − sus lectivas de más; si un centro quedara por debajo de 0, lo que falta sale del centro con
  más D (empate → número menor). La jornada y la parte exacta de referencia son las del contrato.

Inserta las filas con Excel, que corrige las referencias (también las de «Negociación»). No usa
openpyxl; fórmulas de menos de 255 caracteres. Se aplica una vez, después de imprimir_de_mas.py.

Uso:  python preparacion_de_mas.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv
RP = "'Reparto proporcional'"
CB = "'Complementarias por bloques'"
L = [f"set p to POSIX file {chr(34) + ruta + chr(34)}", 'tell application "Microsoft Excel"', "open p",
     "set wb to active workbook"]


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def f(celda, formula):
    assert len(formula) < 255, (celda, len(formula), formula)
    L.append(f'set formula of range "{celda}" of ws to {q(formula)}')


def v(celda, valor):
    L.append(f'set value of range "{celda}" of ws to {q(valor)}')


cen = lambda c: f"OR(N({c}$7)<=0,NOT($B$14=\"OK\"))"

# ------------------------------------------------------------------ Reparto proporcional
L.append(f"set ws to worksheet {q('Reparto proporcional')} of wb")
for r in (10, 11):  # 20 y 19 lectivas
    f(f"D{r}", f"=IF(A{r}>$B$3,($B$6+($B$7-1)*(A{r}-$B$3))/24,ROUND($B$6*60*A{r}/$B$3,0)/1440)")
v("A32", "• Filas 19 y 20 (en cursiva gris): por cada lectiva de más se restan las horas de B7 (de 0 a 2; la "
         "resolución de inicio de curso dice «como máximo dos») y la preparación (D) compensa la diferencia, "
         "para que la jornada siga siendo la del contrato. C no cambia.")
v("A33", "  Con 2 h: A+B baja a 24 h y 23 h, D sube a 8:30 y 9:30, y la jornada total sigue en 37:30.")

# ------------------------------------------------------------------ Complementarias por bloques
L.append(f"set ws to worksheet {q('Complementarias por bloques')} of wb")
v("A32", "• 19 y 20 lectivas: 7 h menos las que indique «Reparto proporcional»!B7 por lectiva extra (con 2 h: 5 h y 3 h). "
         "Las actividades de estas dos filas se calculan solas: se quita primero la guardia, después organización de "
         "actividades hasta 1 h y luego 1 h de atención a familias / tutoría. La preparación (N) compensa: la jornada "
         "total sigue siendo 37:30.")

# ------------------------------------------------------------------ Itinerancia
L += [f"set ws to worksheet {q('Itinerancia')} of wb",
      'insert into range (entire row of range "A75:A80" of ws) shift shift down']
aux = [(75, "Preparación del contrato (total)"),
       (76, "Ajuste de la preparación por lectivas de más (restadas − de más)"),
       (77, "Preparación con el ajuste"),
       (78, "Preparación sin negativos"),
       (79, "Orden para cubrir lo que falte (más preparación primero)"),
       (80, "Preparación del centro (final)")]
for fila, t in aux:
    v(f"A{fila}", t)
f("B75", f'=IF($B$14="OK",INDEX({CB}!$N$7:$N$25,MATCH($B$13,{CB}!$A$7:$A$25,0)),0)')
for c in "BCD":
    f(f"{c}63", f'=IF($B$14="OK",ROUND($B$75*{c}54*1440,0)/1440,0)')
    f(f"{c}66", f'=IF($B$14="OK",{c}63+{c}64*($B$75-SUM($B$63:$D$63)),0)')
    f(f"{c}76", f'=IF({c}53<=0,0,({c}69+{c}72-N({c}$8))/24)')
    f(f"{c}77", f'=ROUND(({c}66+{c}76)*1440,0)/1440')
    f(f"{c}78", f'=MAX(0,{c}77)')
    f(f"{c}79", f'=SUMPRODUCT(--($B$78:$D$78>{c}78))+SUMPRODUCT(--($B$78:$D$78={c}78),--($B$52:$D$52<{c}52))+1')
    f(f"{c}80", f'={c}78-MIN({c}78,MAX(0,SUMPRODUCT(($B$77:$D$77<0)*(-$B$77:$D$77))-SUMPRODUCT(($B$79:$D$79<{c}79)*$B$78:$D$78)))')
    f(f"{c}34", f'=IF({cen(c)},"",{c}$80)')
    f(f"{c}37", f'=IF({cen(c)},"",$B$19*{c}$54)')
L += ['set number format of range "B75:D78" of ws to "[h]:mm"', 'set number format of range "B80:D80" of ws to "[h]:mm"',
      'set number format of range "B79:D79" of ws to "0"']
v("A17", "D) Preparación (compensa las lectivas de más)")
f("B17", '=IF($B$14="OK",SUM(B80:D80),"")')
v("A19", "Jornada de referencia (la del contrato)")
f("B19", f'=IF($B$14="OK",INDEX({RP}!$F$10:$F$28,MATCH($B$13,{RP}!$A$10:$A$28,0)),"")')
v("A47", "• Lectivas de más (fila 8): hasta 2 sobre las contratadas, también con contrato parcial. Por cada una se "
         "restan de B las horas de «Reparto proporcional»!B7 en el centro donde se imparten; si no llega, en el centro "
         "con más horas B, y si tampoco, B queda en 0 y se avisa. La preparación compensa en cada centro (+ lo restado "
         "allí − sus lectivas de más), así la jornada es la del contrato. C y la proporción salen de las contratadas.")
v("A48", "• El desglose de B en actividades es una propuesta: sale de la tabla «Propuesta de actividades» (fila 84) "
         "según las horas B de cada centro. Se puede editar y admite hasta tres actividades más (nombre en F85:H85); "
         "cada fila tiene que sumar sus horas B.")
v("F26", "← desglose de B: propuesta (tabla de la fila 84)")
v("A84", "PROPUESTA DE ACTIVIDADES SEGÚN LAS HORAS B DE CADA CENTRO (editable; F–H: otras actividades, pon el nombre en la fila 85)")

L.append("calculate")
if guardar:
    L.append("save wb")
L += [f"set ws to worksheet {q('Itinerancia')} of wb",
      'return (string value of range "B14" of ws) & " / " & (string value of range "E36" of ws) & " / " & (formula of range "B26" of ws) & " / " & (formula of range "B34" of ws)',
      "end tell"]
print("\n".join(L))
