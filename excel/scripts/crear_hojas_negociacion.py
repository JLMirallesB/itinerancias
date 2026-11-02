"""Hojas «Negociación» y «Propuesta para imprimir» (decisiones del 2-11-2026).

Negociación: parte del reparto de la hoja «Itinerancia» (centros, lectivas, adscripción, criterio)
y permite proponer cambios a mano para 2 o 3 centros. Las celdas de cambios vacías conservan el
valor calculado. Lleva días de cada centro, comprobaciones (las mismas que la web) y la
conformidad de cada centro. Si hay cambios, lo dice: el reparto ya no es el del criterio.

Propuesta para imprimir: recoge la propuesta en una página A4 para guardarla en PDF y firmarla.

Se aplica una vez sobre el libro con Itinerancia ya actualizada (actualizar_desglose.py).
No usa openpyxl. Fórmulas de menos de 255 caracteres (límite de «set formula» por AppleScript).

Uso:  python crear_hojas_negociacion.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv

IT = "Itinerancia"
NG = "Negociación"
IM = "Propuesta para imprimir"
SOMBRA = "{242, 242, 242}"
GRIS = "{110, 110, 110}"
FT = "Atención a familias / tutoría"


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


def hoja(nombre):
    return "'" + nombre + "'"


L = [f"set p to POSIX file {q(ruta)}",
     'tell application "Microsoft Excel"',
     "open p",
     "set wb to active workbook"]


def valor(celda, v):
    L.append(f'set value of range "{celda}" of ws to {q(v)}')


def formula(celda, f):
    assert len(f) < 255, (celda, len(f), f)
    L.append(f'set formula of range "{celda}" of ws to {q(f)}')


def formato(rango, fmt):
    L.append(f'set number format of range "{rango}" of ws to {q(fmt)}')


def negrita(rango, tam=None):
    L.append(f'set bold of font object of range "{rango}" of ws to true')
    if tam:
        L.append(f'set font size of font object of range "{rango}" of ws to {tam}')


def gris(rango, cursiva=True):
    L.append(f'set color of font object of range "{rango}" of ws to {GRIS}')
    if cursiva:
        L.append(f'set italic of font object of range "{rango}" of ws to true')


def sombra(rango):
    L.append(f'set color of interior object of range "{rango}" of ws to {SOMBRA}')


def seccion(fila, texto):
    valor(f"A{fila}", texto)
    negrita(f"A{fila}")
    L.append(f'set weight of (get border (range "A{fila}:E{fila}" of ws) which border edge bottom) to border weight thin')


def cabecera(fila, primera="Concepto"):
    valor(f"A{fila}", primera)
    for c in "BCD":
        formula(f"{c}{fila}", f"={c}$13")
    valor(f"E{fila}", "Total")
    negrita(f"A{fila}:E{fila}")


CENTROS = "BCD"
vacio = lambda c: f'{c}$13=""'  # centro sin lectivas

# --------------------------------------------------------------------------- Negociación
L += ["make new worksheet at end of wb", "set ws to active sheet", f"set name of ws to {q(NG)}"]
valor("A1", "Negociación de una propuesta de reparto")
negrita("A1", 15)
valor("A2", "Para preparar una propuesta entre 2 o 3 centros. Centros, lectivas, adscripción y criterio se toman de la hoja "
            "«Itinerancia». Cambia solo las celdas sombreadas: en la tabla 2, lo que dejes vacío conserva el valor calculado. "
            "Después imprime la hoja «Propuesta para imprimir».")
L.append('set wrap text of range "A2:E2" of ws to true')
L.append('merge range "A2:E2" of ws')
L.append('set row height of range "A2" of ws to 48')
gris("A2", False)

seccion(4, "DATOS DE LA PROPUESTA")
for f, t in [(5, "Docente (mejor un seudónimo, p. ej. «Coro1»)"), (6, "Propuesta n.º"), (7, "Fecha"), (8, "Propone"), (9, "Comentario")]:
    valor(f"A{f}", t)
valor("B6", 1)
formato("B7", "dd/mm/yyyy")
sombra("B5:B8")
L.append('merge range "B9:E9" of ws')
L.append('set wrap text of range "B9" of ws to true')
L.append('set row height of range "B9" of ws to 45')
sombra("B9:E9")
L.append('add data validation (validation of range "B8" of ws) type validate list alert style valid alert stop '
         'operator operator equal formula1 "=$B$13:$D$13"')

seccion(11, "CENTROS (de la hoja «Itinerancia»)")
valor("A12", "Concepto")
for i, c in enumerate(CENTROS, start=1):
    valor(f"{c}12", f"Centro {i}")
valor("E12", "Total")
negrita("A12:E12")
valor("A13", "Centro")
valor("A14", "A) Lectivas")
valor("A15", "Centro de adscripción")
valor("A16", "Criterio de la hora de B sobrante")
for i, c in enumerate(CENTROS, start=1):
    formula(f"{c}13", f"=IF(N({hoja(IT)}!{c}7)>0,{hoja(IT)}!{c}6,\"\")")
    formula(f"{c}14", f"=IF({vacio(c)},\"\",{hoja(IT)}!{c}7)")
    formula(f"{c}15", f"=IF({vacio(c)},\"\",IF({hoja(IT)}!$B$9={i},\"Sí\",\"No\"))")
formula("E14", f"={hoja(IT)}!B13")
formula("B16", f"={hoja(IT)}!B10")
negrita("A13:E13")

# Filas de conceptos: (etiqueta, fila en Itinerancia, ¿horas B?)
CONCEPTOS = [("B) Complementarias semanales (h)", 25, True),
             ("      · Guardia", 26, True), (f"      · {FT}", 27, True),
             ("      · Reunión de departamento", 28, True), ("      · Organización de actividades", 29, True),
             (None, 30, True), (None, 31, True), (None, 32, True),
             ("C) Cómputo mensual", 33, False), ("D) Preparación", 34, False)]
OTRAS = {30: "F", 31: "G", 32: "H"}


def etiquetas(fila0):
    for k, (et, fi, _) in enumerate(CONCEPTOS):
        if et:
            valor(f"A{fila0 + k}", et)
        else:
            formula(f"A{fila0 + k}", f"=\"      · \"&{hoja(IT)}!${OTRAS[fi]}$71")


def formatos(fila0):
    formato(f"B{fila0}:E{fila0 + 7}", "0")
    formato(f"B{fila0 + 8}:E{fila0 + 9}", "[h]:mm")
    negrita(f"A{fila0}:E{fila0}")
    negrita(f"A{fila0 + 8}:E{fila0 + 9}")


# 1. Calculado (filas 20-29)
seccion(18, "1. REPARTO CALCULADO (hoja «Itinerancia»)")
cabecera(19)
etiquetas(20)
for k, (_, fi, horas) in enumerate(CONCEPTOS):
    f = 20 + k
    for c in CENTROS:
        x = f"{hoja(IT)}!{c}{fi}" + ("*24" if horas else "")
        formula(f"{c}{f}", f"=IF({vacio(c)},\"\",{x})")
    formula(f"E{f}", f"=SUM(B{f}:D{f})")
formatos(20)

# 2. Cambios (filas 33-42)
seccion(31, "2. CAMBIOS QUE SE PROPONEN (deja vacío lo que no cambia)")
cabecera(32)
etiquetas(33)
sombra("B33:D42")
formatos(33)
valor("E33", "")
L.append('add data validation (validation of range "B33:D40" of ws) type validate whole number alert style valid alert stop '
         'operator operator between formula1 "0" formula2 "20"')

# 3. Resultado (filas 46-58)
seccion(44, "3. PROPUESTA RESULTANTE")
cabecera(45)
etiquetas(46)
for k in range(len(CONCEPTOS)):
    f = 46 + k
    for c in CENTROS:
        formula(f"{c}{f}", f"=IF({vacio(c)},\"\",IF({c}{33 + k}=\"\",{c}{20 + k},{c}{33 + k}))")
    formula(f"E{f}", f"=SUM(B{f}:D{f})")
formatos(46)
valor("A56", "Total A+B+C+D")
valor("A57", "Parte proporcional exacta")
valor("A58", "Diferencia con la parte exacta (min)")
for c in CENTROS:
    formula(f"{c}56", f"=IF({vacio(c)},\"\",({c}14+{c}46)/24+{c}54+{c}55)")
    formula(f"{c}57", f"=IF({vacio(c)},\"\",{hoja(IT)}!{c}37)")
    formula(f"{c}58", f"=IF({vacio(c)},\"\",ROUND(({c}56-{c}57)*1440,0))")
formula("E56", "=SUM(B56:D56)")
formula("E57", "=SUM(B57:D57)")
formula("E58", "=ROUND((E56-E57)*1440,0)")
formato("B56:E57", "[h]:mm")
negrita("A56:E56")
L.append('set color of interior object of range "A56:E56" of ws to {230, 230, 230}')
gris("A57:E58", False)

# Días (filas 61-69)
seccion(60, "DÍAS DE CADA CENTRO (un centro por día; los acuerdan las direcciones)")
for k, d in enumerate(["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]):
    valor(f"A{61 + k}", d)
sombra("B61:B65")
L.append('add data validation (validation of range "B61:B65" of ws) type validate list alert style valid alert stop '
         'operator operator equal formula1 "=$B$13:$D$13"')
cabecera(67)
valor("A68", "Días")
valor("A69", "Lectivas por día (media)")
for c in CENTROS:
    formula(f"{c}68", f"=IF({vacio(c)},\"\",COUNTIF($B$61:$B$65,{c}$13))")
    formula(f"{c}69", f"=IF(OR({vacio(c)},N({c}68)=0),\"\",{c}14/{c}68)")
formato("B69:D69", "0.0")

# Comprobaciones (filas 72-80)
seccion(71, "COMPROBACIONES")
valor("A72", "Horas B: suman las del docente")
formula("B72", f"=IF(ROUND(E46-{hoja(IT)}!E25*24,0)=0,\"OK\",\"No cuadra: deben ser \"&ROUND({hoja(IT)}!E25*24,0)&\" h\")")
valor("A73", "C: suma el cómputo mensual del docente")
formula("B73", f"=IF(ROUND((E54-{hoja(IT)}!E33)*1440,0)=0,\"OK\",\"No cuadra: debe ser \"&TEXT({hoja(IT)}!E33,\"[h]:mm\"))")
valor("A74", "D: suma la preparación del docente")
formula("B74", f"=IF(ROUND((E55-{hoja(IT)}!E34)*1440,0)=0,\"OK\",\"No cuadra: debe ser \"&TEXT({hoja(IT)}!E34,\"[h]:mm\"))")
cabecera(75, "Por centro")
valor("A76", "Desglose de B (las actividades suman sus horas B)")
valor("A77", "Diferencia con la parte exacta (aviso si pasa de 30 min)")
valor("A78", "Días (de 2 a 5 lectivas por día)")
for c in CENTROS:
    formula(f"{c}76", f"=IF({vacio(c)},\"\",IF(SUM({c}47:{c}53)={c}46,\"OK\",\"Revisar: suma \"&SUM({c}47:{c}53)))")
    formula(f"{c}77", f"=IF({vacio(c)},\"\",IF(ABS({c}58)>30,\"Aviso: \"&{c}58&\" min\",\"OK\"))")
    formula(f"{c}78", f"=IF({vacio(c)},\"\",IF(COUNTA($B$61:$B$65)=0,\"Sin días\",IF({c}68=0,\"Aviso: sin días\","
                      f"IF(OR({c}69<2,{c}69>5),\"Aviso: \"&TEXT({c}69,\"0.0\")&\" por día\",\"OK\"))))")
valor("A79", "Jornada completa: los 5 días ocupados")
formula("B79", "=IF(OR(E14<18,COUNTA(B61:B65)=5),\"OK\",\"Aviso: quedan días sin centro\")")
valor("A80", "Reparto")
formula("B80", "=IF(COUNTA(B33:D42)=0,\"Calculado con el criterio «\"&B16&\"»\",\"Ajustado a mano: ya no es el del criterio «\"&B16&\"»\")")
valor("A82", "ESTADO")
negrita("A82:B82", 12)
formula("B82", "=IF(AND(B72=\"OK\",B73=\"OK\",B74=\"OK\",COUNTIF(B76:D76,\"Revisar*\")=0),"
               "IF(COUNTIF(B77:D78,\"Aviso*\")+COUNTIF(B78:D78,\"Sin*\")+(B79<>\"OK\")=0,\"Correcta\",\"Correcta, con avisos\"),\"Hay que corregir\")")
for r in ("B72:B74", "B76:D80"):
    L.append(f'set horizontal alignment of range "{r}" of ws to horizontal align left')

# Conformidad (filas 85-89)
seccion(84, "CONFORMIDAD DE LOS CENTROS")
cabecera(85)
for f, t in [(86, "Conforme (Sí / No)"), (87, "Fecha"), (88, "Cargo (p. ej. jefatura de estudios)"), (89, "Observaciones")]:
    valor(f"A{f}", t)
sombra("B86:D89")
formato("B87:D87", "dd/mm/yyyy")
L.append('add data validation (validation of range "B86:D86" of ws) type validate list alert style valid alert stop '
         'operator operator equal formula1 "Sí,No"')
valor("A91", "Notas: las horas B y su desglose van en horas enteras; C y D en h:mm (escribe, por ejemplo, 3:53). "
             "El desglose de B es una propuesta: cada centro puede cambiarlo. Si la tabla 2 tiene algún valor, la propuesta "
             "queda marcada como «ajustada a mano».")
L.append('merge range "A91:E91" of ws')
L.append('set wrap text of range "A91" of ws to true')
L.append('set row height of range "A91" of ws to 45')
gris("A91", False)

L += ['set column width of range "A1" of ws to 50', 'set column width of range "B1:E1" of ws to 16',
      'set horizontal alignment of range "B12:E69" of ws to horizontal align center',
      'set horizontal alignment of range "B85:D89" of ws to horizontal align center',
      'set horizontal alignment of range "B5:B8" of ws to horizontal align left',
      'set horizontal alignment of range "B16" of ws to horizontal align left',
      'set horizontal alignment of range "B61:B65" of ws to horizontal align left']

# --------------------------------------------------------------------------- Propuesta para imprimir
N = hoja(NG)
L += ["make new worksheet at end of wb", "set ws to active sheet", f"set name of ws to {q(IM)}"]
valor("A1", "Propuesta de reparto de la jornada · docente itinerante")
negrita("A1", 15)
formula("A2", f"=\"Docente: \"&IF({N}!B5=\"\",\"—\",{N}!B5)&\"   ·   Propuesta n.º \"&{N}!B6&\"   ·   \"&IF({N}!B7=\"\",\"sin fecha\",TEXT({N}!B7,\"dd/mm/yyyy\"))")
formula("A3", f"=\"Propone: \"&IF({N}!B8=\"\",\"—\",{N}!B8)&\"   ·   \"&{N}!B80")
gris("A3", False)

valor("A5", "Concepto")
for c in CENTROS:
    formula(f"{c}5", f"={N}!{c}13")
valor("E5", "Total")
negrita("A5:E5")
L.append('set weight of (get border (range "A5:E5" of ws) which border edge bottom) to border weight thin')
valor("A6", "A) Lectivas")
valor("A7", "Centro de adscripción")
for c in "BCDE":
    formula(f"{c}6", f"=IF({N}!{c}14=\"\",\"\",{N}!{c}14/24)")
for c in CENTROS:
    formula(f"{c}7", f"={N}!{c}15")
for k in range(10):  # B, desglose, otras, C, D
    f = 8 + k
    formula(f"A{f}", f"={N}!A{46 + k}")
    for c in "BCDE":
        src = f"{N}!{c}{46 + k}"
        formula(f"{c}{f}", f"=IF({src}=\"\",\"\",{src}" + ("/24)" if k < 8 else ")"))
valor("A18", "Total A+B+C+D")
valor("A19", "Parte proporcional exacta")
valor("A20", "Diferencia con la parte exacta (min)")
for c in "BCDE":
    for f, s in [(18, 56), (19, 57), (20, 58)]:
        formula(f"{c}{f}", f"={N}!{c}{s}")
formato("B6:E19", "[h]:mm")
formato("B20:E20", "0")
negrita("A6:E6")
negrita("A8:E8")
negrita("A16:E18")
L.append('set color of interior object of range "A18:E18" of ws to {230, 230, 230}')
gris("A19:E20", False)

valor("A22", "Días")
negrita("A22")
L.append('set weight of (get border (range "A22:E22" of ws) which border edge bottom) to border weight thin')
for k, d in enumerate(["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]):
    valor(f"A{23 + k}", d)
    formula(f"B{23 + k}", f"=IF({N}!B{61 + k}=\"\",\"—\",{N}!B{61 + k})")

valor("A29", "Comprobaciones")
negrita("A29")
L.append('set weight of (get border (range "A29:E29" of ws) which border edge bottom) to border weight thin')
valor("A30", "Estado")
formula("B30", f"={N}!B82")
negrita("A30:B30")
for f, s in [(31, 72), (32, 73), (33, 74), (38, 79)]:
    formula(f"A{f}", f"={N}!A{s}")
    formula(f"B{f}", f"={N}!B{s}")
for f, s in [(34, 75), (35, 76), (36, 77), (37, 78)]:
    formula(f"A{f}", f"={N}!A{s}")
    for c in CENTROS:
        formula(f"{c}{f}", f"={N}!{c}{s}")
negrita("A34:D34")

valor("A40", "Comentario")
negrita("A40")
formula("A41", f"=IF({N}!B9=\"\",\"—\",{N}!B9)")
L.append('merge range "A41:E41" of ws')
L.append('set wrap text of range "A41" of ws to true')
L.append('set row height of range "A41" of ws to 45')

valor("A43", "Conformidad de los centros")
negrita("A43")
L.append('set weight of (get border (range "A43:E43" of ws) which border edge bottom) to border weight thin')
for c in CENTROS:
    formula(f"{c}44", f"={N}!{c}13")
negrita("A44:D44")
for f, s, t in [(45, 86, None), (46, 87, None), (47, 88, None), (48, 89, None)]:
    formula(f"A{f}", f"={N}!A{s}")
    for c in CENTROS:
        formula(f"{c}{f}", f"=IF({c}$44=\"\",\"\",IF({N}!{c}{s}=\"\",\"\",{N}!{c}{s}))")
formato("B46:D46", "dd/mm/yyyy")
valor("A49", "Firma")
L.append('set row height of range "A49" of ws to 60')
for c in CENTROS:
    for borde in ("edge top", "edge bottom", "edge left", "edge right"):
        L.append(f'set weight of (get border (range "{c}49" of ws) which border {borde}) to border weight thin')
valor("A51", "Horas B y su desglose en horas enteras; C y D en h:mm. El desglose de B es una propuesta, no una norma. "
             "Reparto según la Orden 44/2012 (art. 4.6: parte proporcional en cada centro; art. 5.5: coordina la jefatura "
             "de estudios del centro de adscripción).")
L.append('merge range "A51:E51" of ws')
L.append('set wrap text of range "A51" of ws to true')
L.append('set row height of range "A51" of ws to 45')
gris("A51", False)

L += ['set column width of range "A1" of ws to 44', 'set column width of range "B1:E1" of ws to 15',
      'set horizontal alignment of range "B5:E20" of ws to horizontal align center',
      'set horizontal alignment of range "B34:D38" of ws to horizontal align center',
      'set horizontal alignment of range "B44:D48" of ws to horizontal align center',
      'set ps to page setup object of ws',
      'set print area of ps to "A1:E51"',
      'try', 'set orientation of ps to portrait', 'end try',
      'try', 'set zoom of ps to false', 'end try',
      'try', 'set fit to pages wide of ps to 1', 'end try',
      'try', 'set fit to pages tall of ps to 1', 'end try',
      'try', 'set center horizontally of ps to true', 'end try']

# --------------------------------------------------------------------------- Portada
L += ['set ws to worksheet "Portada" of wb',
      'insert into range (entire row of range "A17:A18" of ws) shift shift down',
      'set value of range "B17" of ws to "05"', f'set value of range "C17" of ws to {q(NG)}',
      'set value of range "D17" of ws to "Preparar una propuesta entre 2 o 3 centros a partir de «Itinerancia»: cambios a mano, '
      'días, comprobaciones y conformidad de cada centro."',
      'set value of range "B18" of ws to "06"', f'set value of range "C18" of ws to {q(IM)}',
      'set value of range "D18" of ws to "La propuesta en una página A4, lista para imprimir o guardar en PDF y firmar."',
      "calculate"]
if guardar:
    L.append("save wb")
L += [f'set ws to worksheet {q(NG)} of wb',
      'return (string value of range "B82" of ws) & " | " & (string value of range "B80" of ws) & " | " & (string value of range "E56" of ws)',
      "end tell"]
print("\n".join(L))
