"""Lectivas de más (decisión del 2-11-2026), como en la web y en pruebas/referencia.py:

- Fila 8 de «Itinerancia»: lectivas de más en cada centro (0-2; como mucho 2 en total y solo donde
  hay contratadas). Las contratadas (fila 7) suman de 2 a 18.
- Por cada lectiva de más se restan de B las horas de «Reparto proporcional»!B7 en el centro donde
  se imparte; si ese centro no tiene B suficiente, el resto sale del centro con más horas B
  (empate → número menor); si ni así llega, B queda en 0 y se avisa. C, D y la proporción salen de
  las contratadas.
- Negociación y Propuesta para imprimir muestran las lectivas con las de más.

Inserta 8 filas de cálculos auxiliares (67-74) con Excel, que corrige las referencias. Se aplica
una vez, después de crear_hojas_negociacion.py. No usa openpyxl; fórmulas de menos de 255 caracteres.

Uso:  python actualizar_de_mas.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv
RP = "'Reparto proporcional'"
CB = "'Complementarias por bloques'"
NG = "'Negociación'"
IT = "'Itinerancia'"
L = [f"set p to POSIX file {chr(34) + ruta + chr(34)}", 'tell application "Microsoft Excel"', "open p",
     "set wb to active workbook"]


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def f(celda, formula):
    assert len(formula) < 255, (celda, len(formula), formula)
    L.append(f'set formula of range "{celda}" of ws to {q(formula)}')


def v(celda, valor):
    L.append(f'set value of range "{celda}" of ws to {q(valor)}')


cen = lambda c: f"OR(N({c}$7)<=0,NOT($B$14=\"OK\"))"  # centro sin lectivas o datos no válidos

# ------------------------------------------------------------------ Reparto proporcional
L.append(f"set ws to worksheet {q('Reparto proporcional')} of wb")
v("A7", "Complementarias que se restan por cada lectiva de más (h, de 0 a 2; también con 19 o 20)")

# ------------------------------------------------------------------ Itinerancia
L += [f"set ws to worksheet {q('Itinerancia')} of wb",
      'insert into range (entire row of range "A67:A74" of ws) shift shift down']
# Datos
v("A8", "Lectivas de más (0-2; restan B en ese centro)")
L += ['set color of interior object of range "B8:D8" of ws to (color of interior object of range "B7" of ws)',
      'try', 'delete validation of range "B8:D8" of ws', 'end try',
      'add data validation (validation of range "B8:D8" of ws) type validate whole number alert style valid alert stop '
      'operator operator between formula1 "0" formula2 "2"',
      'set horizontal alignment of range "B8:D8" of ws to (horizontal alignment of range "B7" of ws)']
# Resumen
v("A13", "Lectivas contratadas (total)")
f("B14", '=IF(AND(B13>=2,B13<=18,B13=INT(B13),SUM(B8:D8)<=2,SUMPRODUCT((B7:D7<=0)*(B8:D8>0))=0),"OK",'
         '"Contratadas: de 2 a 18 en total. De más: hasta 2 y solo en centros con lectivas")')
v("A15", "B) Complementarias (bloques de 1 h, tras las lectivas de más)")
f("B15", '=IF($B$14="OK",SUM(B73:D73)/24,"")')
f("B18", '=IF($B$14="OK",(B13+SUM(B8:D8))/24+B15+B16+B17,"")')
v("A19", "Jornada de referencia (contrato y lectivas de más)")
f("B19", f'=IF($B$14="OK",INDEX({RP}!$F$10:$F$28,MATCH($B$13,{RP}!$A$10:$A$28,0))+SUM(B8:D8)*(1-{RP}!$B$7)/24,"")')
f("B20", '=IF(NOT($B$14="OK"),"",IF($B$74>0,"Aviso: B no llega; quedan "&$B$74&" h sin restar",'
         'IF(ROUND((B18-B19)*1440,0)=0,"OK","Revisar")))')
# Reparto por centro
v("A24", "A) Lectivas (con las de más)")
for c in "BCD":
    f(f"{c}24", f'=IF({cen(c)},"",({c}$7+N({c}$8))/24)')
    f(f"{c}25", f'=IF({cen(c)},"",{c}$73/24)')
    for fila, col in zip(range(26, 33), "BCDEFGH"):
        f(f"{c}{fila}", f'=IF({cen(c)},"",INDEX(${col}$80:${col}$87,{c}$73+1)/24)')
    f(f"{c}37", f'=IF({cen(c)},"",($B$19-SUM($B$8:$D$8)*(1-{RP}!$B$7)/24)*{c}$54+N({c}$8)*(1-{RP}!$B$7)/24)')
# Cálculos auxiliares: el reparto de B se hace con las horas del contrato
for c in "BCD":
    f(f"{c}55", f'=IF($B$14="OK",$B$67*{c}54,0)')
    f(f"{c}58", '=IF($B$14="OK",$B$67-SUM(B56:D56),0)') if c == "B" else None
aux = [(67, "Horas B del contrato (antes de las lectivas de más)"),
       (68, "Horas que restan sus lectivas de más"),
       (69, "Restadas en el propio centro"),
       (70, "Horas B tras restar en el propio centro"),
       (71, "Orden para restar lo que falte (más horas B primero)"),
       (72, "Restadas aquí por lectivas de más de otro centro"),
       (73, "Horas B del centro (final)"),
       (74, "Horas B que no se han podido restar")]
for fila, t in aux:
    v(f"A{fila}", t)
f("B67", f'=IF($B$14="OK",INDEX({CB}!$I$7:$I$25,MATCH($B$13,{CB}!$A$7:$A$25,0)),0)')
for c in "BCD":
    f(f"{c}68", f'=IF({c}53<=0,0,{RP}!$B$7*N({c}$8))')
    f(f"{c}69", f'=MIN({c}61,{c}68)')
    f(f"{c}70", f'={c}61-{c}69')
    f(f"{c}71", f'=SUMPRODUCT(--($B$70:$D$70>{c}70))+SUMPRODUCT(--($B$70:$D$70={c}70),--($B$52:$D$52<{c}52))+1')
    f(f"{c}72", f'=MIN({c}70,MAX(0,SUM($B$68:$D$68)-SUM($B$69:$D$69)-SUMPRODUCT(($B$71:$D$71<{c}71)*$B$70:$D$70)))')
    f(f"{c}73", f'={c}70-{c}72')
f("B74", "=MAX(0,SUM($B$68:$D$68)-SUM($B$69:$D$69)-SUM($B$70:$D$70))")
L.append('set number format of range "B67:D74" of ws to "0"')
# Notas (las filas de la tabla de actividades han bajado 8)
v("A47", "• Lectivas de más (fila 8): hasta 2 sobre las contratadas, también con contrato parcial. Por cada una se "
         "restan de B las horas de «Reparto proporcional»!B7 en el centro donde se imparten; si no llega, en el centro "
         "con más horas B, y si tampoco, B queda en 0 y se avisa. C, D y la proporción salen de las contratadas.")
v("A48", "• El desglose de B en actividades es una propuesta: sale de la tabla «Propuesta de actividades» (fila 78) "
         "según las horas B de cada centro. Se puede editar y admite hasta tres actividades más (nombre en F79:H79); "
         "cada fila tiene que sumar sus horas B.")
v("F26", "← desglose de B: propuesta (tabla de la fila 78)")
v("A78", "PROPUESTA DE ACTIVIDADES SEGÚN LAS HORAS B DE CADA CENTRO (editable; F–H: otras actividades, pon el nombre en la fila 79)")

# ------------------------------------------------------------------ Negociación
L.append(f"set ws to worksheet {q('Negociación')} of wb")
v("A14", "A) Lectivas (con las de más)")
v("A17", "Lectivas de más (restan B en ese centro)")
for c in "BCD":
    f(f"{c}14", f'=IF({c}$13="","",{IT}!{c}7+N({IT}!{c}8))')
    f(f"{c}17", f'=IF({c}$13="","",N({IT}!{c}8))')
f("E14", f"={IT}!B13+SUM({IT}!B8:D8)")
f("E17", f"=SUM({IT}!B8:D8)")
L.append('set horizontal alignment of range "B17:E17" of ws to horizontal align center')

# ------------------------------------------------------------------ Propuesta para imprimir
L.append(f"set ws to worksheet {q('Propuesta para imprimir')} of wb")
f("A6", f"={NG}!A14")

L.append("calculate")
if guardar:
    L.append("save wb")
L += [f"set ws to worksheet {q('Itinerancia')} of wb",
      'return (string value of range "B14" of ws) & " / " & (string value of range "E36" of ws) & " / " & (formula of range "B26" of ws)',
      "end tell"]
print("\n".join(x for x in L if x))
