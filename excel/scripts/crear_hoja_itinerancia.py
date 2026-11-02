"""Genera un AppleScript que añade la hoja «Itinerancia» a reparto-horas-docentes.xlsx
usando Microsoft Excel (así se conservan el formato y el desplegable que hizo el usuario).

Uso:  python crear_hoja_itinerancia.py > itinerancia.applescript ; osascript itinerancia.applescript
"""
import os
import sys

RUTA = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "reparto-horas-docentes.xlsx"))
HOJA = "Itinerancia"
CB = "'Complementarias por bloques'"
RP = "'Reparto proporcional'"
CRITERIOS = ["Proporcional: al que más le falte", "Al centro con más lectivas",
             "Al centro con menos lectivas", "Al centro de adscripción"]
ESTADO = ('=IF(AND(B13>=2,B13<=20,B13=INT(B13)),"OK",'
          '"Las lectivas totales deben ser un número entero entre 2 y 20")')
# Desempate: -n.º de centro/10 (el de número más bajo gana). Excel ignora sin avisar las fórmulas de
# más de 255 caracteres puestas por AppleScript: no alargar esta.
PUNTUACION = ('=IF({c}50<=0,-1,IF($B$10="Al centro con más lectivas",{c}50*1000+{c}54*10-{c}49/10,'
              'IF($B$10="Al centro con menos lectivas",(21-{c}50)*1000+{c}54*10-{c}49/10,'
              'IF($B$10="Al centro de adscripción",({c}49=$B$9)*100000+{c}54*1000+{c}50-{c}49/10,'
              '{c}54*1000+{c}50-{c}49/10))))')
NOTA_CRITERIO = ("• Criterio para la hora sobrante: «Proporcional» la da al centro cuya cuota está más cerca de la hora siguiente "
                 "(el reparto más ajustado); «más» o «menos lectivas» y «de adscripción» la dan a ese centro. "
                 "Si sobran 2 h (3 centros), se dan al primero y al segundo según ese orden.")

NOTA_RESTA = ("• Con 19 o 20 lectivas se restan las complementarias que indica la hoja «Reparto proporcional» (B7: de 0 a 2 h "
              "por lectiva extra; la norma dice «como máximo dos»).")
NOTA_PATRON = ("Patrón del itinerante: por orden, reunión de departamento, atención a familias, organización de actividades y guardia. "
               "La tutoría no se asigna al itinerante salvo necesidad (Orden 44/2012, art. 4.8). La reunión de departamento se mantiene en cada centro.")

cmds = []  # líneas AppleScript dentro de «tell application "Microsoft Excel"»


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def val(ref, v):
    cmds.append(f"set value of range {q(ref)} of ws to {v if isinstance(v, (int, float)) else q(v)}")


def frm(ref, f):
    cmds.append(f"set formula of range {q(ref)} of ws to {q(f)}")


def fmt(ref, nf):
    cmds.append(f"set number format of range {q(ref)} of ws to {q(nf)}")


def font(ref, size=None, bold=None, color=None, italic=None):
    if size:
        cmds.append(f"set font size of font object of range {q(ref)} of ws to {size}")
    if bold is not None:
        cmds.append(f"set bold of font object of range {q(ref)} of ws to {str(bold).lower()}")
    if italic is not None:
        cmds.append(f"set italic of font object of range {q(ref)} of ws to {str(italic).lower()}")
    if color:
        cmds.append(f"set color of font object of range {q(ref)} of ws to {{{color[0]}, {color[1]}, {color[2]}}}")


def fill(ref, rgb):
    cmds.append(f"set color of interior object of range {q(ref)} of ws to {{{rgb[0]}, {rgb[1]}, {rgb[2]}}}")


def center(ref):
    cmds.append(f"set horizontal alignment of range {q(ref)} of ws to horizontal align center")


GRIS_T = (89, 89, 89)
GRIS_C = (140, 140, 140)
OSCURO = (31, 31, 31)
SOMBRA = (242, 242, 242)
BLANCO = (255, 255, 255)
COLS = "BCD"

# ---------------------------------------------------------------- cabecera
val("A1", "Calculadora de itinerancia")
font("A1", 20, True)
val("A2", "Reparto de la jornada de un docente entre 2 o 3 centros. Introduce los datos en las celdas sombreadas.")
font("A2", 11, color=GRIS_T)

# ---------------------------------------------------------------- datos
val("A4", "DATOS")
font("A4", 9, True, GRIS_C)
for i, c in enumerate(COLS, start=1):
    val(f"{c}5", f"Centro {i}")
fill("B5:D5", OSCURO); font("B5:D5", 11, True, BLANCO); center("B5:D5")
val("A6", "Nombre del centro")
val("A7", "Horas lectivas contratadas (GVA)")
for i, c in enumerate(COLS, start=1):
    val(f"{c}6", f"Centro {i}")
val("B7", 14); val("C7", 4)
fill("B6:D7", SOMBRA); center("B6:D7"); font("B7:D7", 14, True)
val("A9", "Centro de adscripción (n.º 1, 2 o 3)")
val("B9", 1)
frm("C9", "=INDEX($B$6:$D$6,$B$9)")
font("C9", color=GRIS_T)
val("A10", "Criterio para la hora de complementaria sobrante")
cmds.append('merge range "B10:D10" of ws')
val("B10", CRITERIOS[0])
fill("B9", SOMBRA); fill("B10:D10", SOMBRA); center("B9")
cmds.append('add data validation (validation of range "B9" of ws) type validate list alert style valid alert stop operator operator equal formula1 "1,2,3"')
cmds.append('add data validation (validation of range "B10" of ws) type validate list alert style valid alert stop operator operator equal formula1 '
            + q(",".join(CRITERIOS)))
cmds.append('add data validation (validation of range "B7:D7" of ws) type validate whole number alert style valid alert stop operator operator between formula1 "0" formula2 "20"')
for r in (6, 7, 9, 10):
    font(f"A{r}", 11, True, (38, 38, 38))

# ---------------------------------------------------------------- resumen del docente
val("A12", "RESUMEN DEL DOCENTE")
font("A12", 9, True, GRIS_C)
OK = '$B$14="OK"'
resumen = [
    (13, "Lectivas totales", "=SUM(B7:D7)", "0"),
    (14, "Estado", ESTADO, "General"),
    (15, "B) Complementarias (bloques de 1 h)",
     f'=IF({OK},INDEX({CB}!$F$7:$F$25,MATCH($B$13,{CB}!$A$7:$A$25,0))/24,"")', "[h]:mm"),
    (16, "C) Cómputo mensual (ajustado por los bloques)",
     f'=IF({OK},INDEX({CB}!$J$7:$J$25,MATCH($B$13,{CB}!$A$7:$A$25,0)),"")', "[h]:mm"),
    (17, "D) Preparación",
     f'=IF({OK},INDEX({CB}!$K$7:$K$25,MATCH($B$13,{CB}!$A$7:$A$25,0)),"")', "[h]:mm"),
    (18, "Jornada total del docente (A+B+C+D)", f'=IF({OK},B13/24+B15+B16+B17,"")', "[h]:mm"),
    (19, "Jornada de referencia (hoja «Reparto proporcional»)",
     f'=IF({OK},INDEX({RP}!$F$10:$F$28,MATCH($B$13,{RP}!$A$10:$A$28,0)),"")', "[h]:mm"),
    (20, "Comprobación", f'=IF(NOT({OK}),"",IF(ROUND((B18-B19)*1440,0)=0,"OK","Revisar"))', "General"),
]
for r, etiqueta, f, nf in resumen:
    val(f"A{r}", etiqueta)
    frm(f"B{r}", f)
    fmt(f"B{r}", nf)
font("A13:A20", 11, color=(38, 38, 38))
font("B13:B20", 13, True)
font("A18:B18", bold=True)
center("B13:B20")

# ---------------------------------------------------------------- reparto por centro
val("A22", "REPARTO POR CENTRO")
font("A22", 9, True, GRIS_C)
val("A23", "Concepto")
for c in COLS:
    frm(f"{c}23", f"={c}6")
val("E23", "Total docente")
fill("A23:E23", OSCURO); font("A23:E23", 11, True, BLANCO); center("B23:E23")

P = 69  # primera fila de la tabla de actividades (n = 0)
filas = [
    (24, "A) Lectivas", "{c}$7/24"),
    (25, "B) Complementarias (bloques de 1 h)", "{c}$58/24"),
    (26, "      · Guardia", f"INDEX($B${P}:$B${P+7},{{c}}$58+1)/24"),
    (27, "      · Atención a familias / tutoría", f"INDEX($C${P}:$C${P+7},{{c}}$58+1)/24"),
    (28, "      · Reunión departamento didáctico", f"INDEX($D${P}:$D${P+7},{{c}}$58+1)/24"),
    (29, "      · Organización de actividades", f"INDEX($E${P}:$E${P+7},{{c}}$58+1)/24"),
    (30, "C) Cómputo mensual", "{c}$62"),
    (31, "D) Preparación", "{c}$63"),
    (32, "Total A+B", "{c}24+{c}25"),
    (33, "Total A+B+C+D", "{c}24+{c}25+{c}30+{c}31"),
    (34, "Referencia: parte proporcional exacta", "$B$19*{c}$51"),
    (35, "Diferencia con la referencia (min)", "ROUND(({c}33-{c}34)*1440,0)"),
]
for r, etiqueta, expr in filas:
    val(f"A{r}", etiqueta)
    for c in COLS:
        frm(f"{c}{r}", f'=IF(OR(N({c}$7)<=0,NOT({OK})),"",{expr.format(c=c)})')
    if r == 35:
        frm(f"E{r}", f'=IF(NOT({OK}),"",ROUND((E33-E34)*1440,0))')
        fmt(f"B{r}:E{r}", "+0;-0;0")
    else:
        frm(f"E{r}", f'=IF(NOT({OK}),"",SUM(B{r}:D{r}))')
        fmt(f"B{r}:E{r}", "[h]:mm")
val("A36", "Comprobación (actividades = B · total = jornada de referencia)")
for c in COLS:
    frm(f"{c}36", f'=IF(OR(N({c}$7)<=0,NOT({OK})),"",IF(ROUND(({c}26+{c}27+{c}28+{c}29-{c}25)*1440,0)=0,"OK","Revisar"))')
frm("E36", f'=IF(NOT({OK}),"",IF(ROUND((E33-$B$19)*1440,0)=0,"OK","Revisar"))')
center("B24:E36")
font("A24:E36", 12)
font("A24:E25", bold=True); font("A30:E31", bold=True); font("A33:E33", bold=True)
font("A26:E29", 11, color=GRIS_T)
font("A34:E35", 11, color=GRIS_T, italic=True)
fill("A33:E33", SOMBRA)
font("E24:E36", bold=True)

notas = [
    "NOTAS",
    "• Las complementarias (B) se reparten en horas enteras: cada centro recibe la parte entera de su cuota y las horas sobrantes se asignan según el criterio elegido.",
    "• El cómputo mensual (C) y la preparación (D) se reparten proporcionalmente a las lectivas, redondeados al minuto; el centro con más lectivas absorbe el minuto de redondeo.",
    "• El cómputo mensual total ya compensa el redondeo de las complementarias en bloques, así que la jornada total del docente es siempre la proporcional (37:30 con 18 lectivas).",
    "• El total de cada centro puede apartarse unos minutos de su parte proporcional exacta (fila «Diferencia»): solo se garantiza la suma del docente.",
    NOTA_CRITERIO,
    NOTA_RESTA,
    "• Las actividades de cada centro salen de la tabla de abajo según las horas B que le tocan; puede editarse.",
]
for i, t in enumerate(notas, start=38):
    val(f"A{i}", t)
font("A38", 9, True, GRIS_C)
font("A39:A45", 10, color=GRIS_T)

# ---------------------------------------------------------------- auxiliares
val("A48", "CÁLCULOS AUXILIARES (no editar)")
font("A48", 9, True, GRIS_C)
val("A49", "N.º de centro")
for i, c in enumerate(COLS, start=1):
    val(f"{c}49", i)
aux = [
    (50, "Lectivas", "=N({c}7)", "0"),
    (51, "Proporción de lectivas", "=IF($B$13>0,{c}50/$B$13,0)", "0.0000"),
    (52, "Cuota de horas B", '=IF($B$14="OK",ROUND($B$15*24,0)*{c}51,0)', "0.000"),
    (53, "Parte entera", "=INT(ROUND({c}52,9))", "0"),
    (54, "Resto", "={c}52-{c}53", "0.000"),
    (56, "Puntuación para la hora sobrante",
     PUNTUACION, "0.000"),
    (57, "Orden", '=IF({c}50<=0,"",SUMPRODUCT(--($B$56:$D$56>{c}56))+1)', "0"),
    (58, "Horas B del centro", "=IF({c}50<=0,0,{c}53+IF({c}57<=$B$55,1,0))", "0"),
    (59, "Cómputo mensual sin ajustar", '=IF($B$14="OK",ROUND($B$16*{c}51*1440,0)/1440,0)', "[h]:mm"),
    (60, "Preparación sin ajustar", '=IF($B$14="OK",ROUND($B$17*{c}51*1440,0)/1440,0)', "[h]:mm"),
    (61, "Absorbe el redondeo (más lectivas)",
     "=IF(AND({c}50>0,{c}50=MAX($B$50:$D$50),SUMPRODUCT(($B$49:$D$49<{c}49)*($B$50:$D$50=MAX($B$50:$D$50)))=0),1,0)", "0"),
    (62, "Cómputo mensual", '=IF($B$14="OK",{c}59+{c}61*($B$16-SUM($B$59:$D$59)),0)', "[h]:mm"),
    (63, "Preparación", '=IF($B$14="OK",{c}60+{c}61*($B$17-SUM($B$60:$D$60)),0)', "[h]:mm"),
]
for r, etiqueta, f, nf in aux:
    val(f"A{r}", etiqueta)
    for c in COLS:
        frm(f"{c}{r}", f.format(c=c))
    fmt(f"B{r}:D{r}", nf)
val("A55", "Horas B sobrantes a repartir")
frm("B55", '=IF($B$14="OK",ROUND($B$15*24,0)-SUM(B53:D53),0)')
font("A49:E63", 10, color=GRIS_C)
center("B49:D63")

# ---------------------------------------------------------------- tabla de actividades
val("A67", "PROPUESTA DE ACTIVIDADES SEGÚN LAS HORAS B DE CADA CENTRO (editable)")
font("A67", 9, True, GRIS_C)
for c, t in zip("ABCDEFG", ["Horas B del centro", "Guardia", "Atención a familias / tutoría",
                            "Reunión dpto. didáctico", "Organización de actividades", "Suma", "Comprobación"]):
    val(f"{c}68", t)
fill("A68:G68", OSCURO); font("A68:G68", 11, True, BLANCO); center("A68:G68")
cmds.append('set wrap text of range "A68:G68" of ws to true')
# Patrón del itinerante (2-11-2026), en el orden de las columnas: guardia, familias/tutoría, reunión, organización
PATRON = {0: (0, 0, 0, 0), 1: (0, 0, 1, 0), 2: (0, 1, 1, 0), 3: (0, 1, 1, 1),
          4: (1, 1, 1, 1), 5: (1, 1, 1, 2), 6: (2, 1, 1, 2), 7: (2, 1, 1, 3)}
for n in range(8):
    r = P + n
    val(f"A{r}", n)
    for c, v in zip("BCDE", PATRON[n]):
        val(f"{c}{r}", v)
    frm(f"F{r}", f"=SUM(B{r}:E{r})")
    frm(f"G{r}", f'=IF(F{r}=A{r},"OK","Revisar")')
fill(f"B{P}:E{P+7}", SOMBRA)
center(f"A{P}:G{P+7}")
font(f"A{P}:A{P+7}", bold=True)
val(f"A{P+9}", NOTA_PATRON)
font(f"A{P+9}", 10, color=GRIS_T)

# ---------------------------------------------------------------- anchos y ajustes
anchos = {"A": 52, "B": 18, "C": 18, "D": 18, "E": 18, "F": 10, "G": 14}

script = [f'set p to POSIX file {q(RUTA)}',
          'tell application "Microsoft Excel"',
          '\topen p',
          '\tset wb to active workbook',
          f'\tif (exists worksheet {q(HOJA)} of wb) then error "La hoja {HOJA} ya existe"',
          '\tset ws to make new worksheet at end of wb',
          f'\tset name of ws to {q(HOJA)}',
          f'\tset ws to worksheet {q(HOJA)} of wb',
          '\tset name of font object of range "A1:H90" of ws to "Arial"']
script += ["\t" + c for c in cmds]
for col, w in anchos.items():
    script.append(f'\tset column width of range "{col}:{col}" of ws to {w}')
script += [
    '\tactivate object ws',
    '\tset display gridlines of active window to false',
    # índice de la portada
    '\ttry',
    '\t\tset po to worksheet "Portada" of wb',
    '\t\tcopy range range "B15:F15" of po destination range "B16:F16" of po',
    '\t\tset value of range "B16" of po to "04"',
    '\t\tset value of range "C16" of po to "Itinerancia"',
    '\t\tset value of range "D16" of po to "Calculadora del reparto de la jornada de un docente itinerante entre 2 o 3 centros."',
    '\tend try',
    '\tcalculate',
    '\tset r to {}',
    '\trepeat with a in {"B13", "B14", "B15", "B16", "B17", "B18", "B19", "B20"}',
    '\t\tset end of r to (a & "=" & (string value of range a of ws))',
    '\tend repeat',
    '\trepeat with fila in {"23", "24", "25", "26", "27", "28", "29", "30", "31", "32", "33", "34", "35", "36"}',
    '\t\tset linea to fila & ":"',
    '\t\trepeat with col in {"B", "C", "D", "E"}',
    '\t\t\tset linea to linea & " | " & (string value of range (col & fila) of ws)',
    '\t\tend repeat',
    '\t\tset end of r to linea',
    '\tend repeat',
    '\tsave wb',
    "\tset AppleScript's text item delimiters to linefeed",
    '\treturn r as text',
    'end tell',
]
print("\n".join(script))
