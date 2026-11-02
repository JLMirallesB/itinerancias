"""Desglose de B en el Excel, como en la web (decisiones del 2-11-2026):

- «Tutoría» → «Atención a familias / tutoría» en todas las hojas.
- El desglose de B en actividades se marca como PROPUESTA editable.
- Hasta tres actividades más («Otras», con nombre libre) en «Complementarias por bloques» y en la
  tabla de actividades de «Itinerancia».
- En «Complementarias por bloques» las horas B ya no son la suma de las actividades: son el
  proporcional redondeado a la hora, y «Comprobación» avisa si el desglose no las suma (igual que
  en la web, donde B no depende del desglose).

Inserta filas y columnas con Excel, que corrige solo todas las referencias (también las de
«Comparativa»). No usa openpyxl. Se aplica UNA vez sobre el libro anterior a este cambio.

Uso:  python actualizar_desglose.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
Sin --guardar deja el libro abierto sin guardar para revisarlo.
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


FT = "Atención a familias / tutoría"
GRIS = "{128, 128, 128}"
L = [f"set p to POSIX file {q(ruta)}",
     'tell application "Microsoft Excel"',
     "open p",
     "set wb to active workbook"]

# ------------------------------------------------------------------ Portada
L += ['set ws to worksheet "Portada" of wb',
      f'set value of range "D14" of ws to {q("Propuesta de reparto de las complementarias en horas enteras (guardia, " + FT.lower() + ", reunión de departamento, organización de actividades y otras que se añadan). Editable.")}']

# ------------------------------------------------------------------ Complementarias por bloques
# Columnas nuevas F:G:H (otras). Después: I = B en bloques, J = B proporcional, K = diferencia,
# L = comprobación, M = C ajustado, N = D, O = A+B, P = total.
L += ['set ws to worksheet "Complementarias por bloques" of wb',
      'insert into range (entire column of range "F1:H1" of ws) shift shift to right',
      f'set value of range "C6" of ws to {q(FT)}',
      'set value of range "F6" of ws to "Otra 1"', 'set value of range "G6" of ws to "Otra 2"', 'set value of range "H6" of ws to "Otra 3"',
      'set color of interior object of range "F6:H6" of ws to {217, 217, 217}',
      'set value of range "B5" of ws to "DESGLOSE DE B · PROPUESTA (editable; F–H: otras actividades, pon el nombre en la fila 6)"',
      'set italic of font object of range "B5" of ws to true',
      f'set color of font object of range "B5" of ws to {GRIS}']
for r in range(7, 26):
    L += [f'set value of range "F{r}:H{r}" of ws to 0',
          f'set formula of range "I{r}" of ws to {q(f"=ROUND(J{r}*24,0)")}',
          f'set formula of range "L{r}" of ws to ' + q('=IF(SUM(B{r}:H{r})<>I{r},"Revisar desglose",IF(ABS(I{r}/24-J{r})<=1/48+1/86400,"OK","Revisar"))'.format(r=r))]
L += ['set color of interior object of range "F7:H25" of ws to {217, 217, 217}']
for r in (7, 8):  # 19 y 20 lectivas: organización completa lo que falte
    L.append(f'set formula of range "E{r}" of ws to {q(f"=ROUND(J{r}*24,0)-B{r}-C{r}-D{r}-SUM(F{r}:H{r})")}')
notas_bloques = {
    "A2": "Las actividades de cada fila son una propuesta editable (celdas sombreadas), con hasta tres actividades más en F–H "
          "(pon el nombre en la fila 6). Las horas B (columna I) son el proporcional redondeado a la hora; los minutos que sobran "
          "o faltan se compensan en el cómputo mensual (columna M), para que la jornada total siga siendo la proporcional exacta.",
    "A4": "Propuesta al bajar de 18 lectivas (de 7 h): 1.º Organización de actividades (3 → 0), 2.º " + FT + " (2 → 1), "
          "3.º Guardia (1 → 0), 4.º " + FT + " (1 → 0).  Con 19 y 20 lectivas: 1.º Guardia (1 → 0), 2.º Organización de "
          "actividades (3 → 1), 3.º " + FT + " (2 → 1), 4.º Organización de actividades (1 → 0). La reunión de departamento "
          "se mantiene siempre.",
    "A28": "• Celdas sombreadas (B–H): propuesta editable; cada fila tiene que sumar las horas B de la columna I. Texto gris: "
           "viene de la hoja «Reparto proporcional». Negro: fórmulas.",
    "A29": "• I se redondea a la hora entera más próxima (con 9 lectivas, 3,5 h → 4 h) y no depende del desglose.",
    "A30": "• K: minutos de complementarias que el bloque añade (+) o quita (−) respecto al proporcional exacto.",
    "A31": "• M: el cómputo mensual absorbe esa diferencia (M = cómputo proporcional − K), así que B+C y la jornada total "
           "siguen siendo proporcionales.",
    "A32": "• 19 y 20 lectivas: 7 h menos las que indique «Reparto proporcional»!B7 por lectiva extra (con 2 h: 5 h y 3 h). "
           "Las actividades de estas dos filas se calculan solas: se quita primero la guardia, después organización de "
           "actividades hasta 1 h y luego 1 h de " + FT.lower() + ". No hay diferencia que compensar.",
    "A33": "• «Comprobación»: «Revisar desglose» si las actividades no suman las horas B; «Revisar» si un bloque se aparta "
           "más de 30 min del proporcional.",
}
for c, t in notas_bloques.items():
    L.append(f'set value of range "{c}" of ws to {q(t)}')

# ------------------------------------------------------------------ Itinerancia
# Filas nuevas 30-32 (otras) en el reparto por centro: lo de debajo baja 3 filas (horas B del
# centro: fila 61; tabla de actividades: cabecera 71, filas 72-79). En la tabla, columnas F-H nuevas.
L += ['set ws to worksheet "Itinerancia" of wb',
      'insert into range (entire row of range "A30:A32" of ws) shift shift down',
      'insert into range (range "F71:H79" of ws) shift shift to right',
      'set value of range "A70" of ws to "PROPUESTA DE ACTIVIDADES SEGÚN LAS HORAS B DE CADA CENTRO (editable; F–H: otras actividades, pon el nombre en la fila 71)"',
      'set value of range "F71" of ws to "Otra 1"', 'set value of range "G71" of ws to "Otra 2"', 'set value of range "H71" of ws to "Otra 3"',
      'set value of range "F72:H79" of ws to 0',
      'set color of interior object of range "F71:H79" of ws to {242, 242, 242}']
for r in range(72, 80):
    L += [f'set formula of range "I{r}" of ws to {q(f"=SUM(B{r}:H{r})")}',
          f'set formula of range "J{r}" of ws to ' + q('=IF(I{r}=A{r},"OK","Revisar")'.format(r=r))]
for fila, col in zip((30, 31, 32), "FGH"):
    L.append(f'set formula of range "A{fila}" of ws to ' + q('="      · "&{col}$71'.format(col=col)))
    for c in "BCD":
        L.append(f'set formula of range "{c}{fila}" of ws to '
                 + q(f'=IF(OR(N({c}$7)<=0,NOT($B$14="OK")),"",INDEX(${col}$72:${col}$79,{c}$61+1)/24)'))
    L.append(f'set formula of range "E{fila}" of ws to ' + q('=IF(NOT($B$14="OK"),"",SUM(B{f}:D{f}))'.format(f=fila)))
for c in "BCD":
    L.append(f'set formula of range "{c}39" of ws to '
             + q(f'=IF(OR(N({c}$7)<=0,NOT($B$14="OK")),"",IF(ROUND((SUM({c}26:{c}32)-{c}25)*1440,0)=0,"OK","Revisar"))'))
L += ['set value of range "F26" of ws to "← desglose de B: propuesta (tabla de la fila 70)"',
      'set italic of font object of range "F26" of ws to true',
      f'set color of font object of range "F26" of ws to {GRIS}',
      'set value of range "A48" of ws to "• El desglose de B en actividades es una propuesta: sale de la tabla «Propuesta de actividades» '
      '(fila 70) según las horas B de cada centro. Se puede editar y admite hasta tres actividades más (nombre en F71:H71); cada '
      'fila tiene que sumar sus horas B."',
      'set value of range "A81" of ws to "Patrón del itinerante (propuesta): por orden, reunión de departamento, atención a familias / '
      'tutoría, organización de actividades y guardia. Al itinerante no se le asigna la tutoría de un grupo salvo necesidad '
      '(Orden 44/2012, art. 4.8): esa hora es de atención a familias. La reunión de departamento se mantiene en cada centro."',
      "calculate"]
if guardar:
    L.append("save wb")
L += ['return (string value of range "B14" of ws) & " / " & (string value of range "E36" of ws) & " / " & (formula of range "B26" of ws) & " / " & (formula of range "B25" of ws)',
      "end tell"]
print("\n".join(L))
