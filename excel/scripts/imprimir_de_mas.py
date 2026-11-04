"""Lectivas de más en «Negociación» (comprobación) y en «Propuesta para imprimir» (filas 8-9 y
comprobación), después de actualizar_de_mas.py. Una sola vez. No usa openpyxl.

Uso:  python imprimir_de_mas.py ruta.xlsx [--guardar] > x.applescript ; osascript x.applescript
"""
import os
import sys

ruta = os.path.abspath(sys.argv[1])
guardar = "--guardar" in sys.argv
IT, NG = "'Itinerancia'", "'Negociación'"


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') + '"'


L = [f"set p to POSIX file {q(ruta)}", 'tell application "Microsoft Excel"', "open p", "set wb to active workbook"]


def f(celda, formula):
    assert len(formula) < 255, (celda, len(formula))
    L.append(f'set formula of range "{celda}" of ws to {q(formula)}')


# Negociación: comprobación de las lectivas de más (fila 81) y estado
L.append(f"set ws to worksheet {q('Negociación')} of wb")
L.append('set value of range "A81" of ws to "Lectivas de más"')
f("B81", f'=IF(SUM({IT}!B8:D8)=0,"No hay",IF({IT}!B74>0,"Aviso: B no llega; quedan "&{IT}!B74&" h sin restar",'
         f'IF(SUM({IT}!B72:D72)>0,"Restadas en parte en otro centro (no había B suficiente)","OK")))')
f("B82", '=IF(AND(B72="OK",B73="OK",B74="OK",COUNTIF(B76:D76,"Revisar*")=0),IF(COUNTIF(B77:D78,"Aviso*")'
         '+COUNTIF(B78:D78,"Sin*")+(B79<>"OK")+COUNTIF(B81,"Aviso*")=0,"Correcta","Correcta, con avisos"),"Hay que corregir")')
L.append('set horizontal alignment of range "B81" of ws to horizontal align left')

# Propuesta para imprimir: dos filas nuevas tras «Centro de adscripción»
L += [f"set ws to worksheet {q('Propuesta para imprimir')} of wb",
      'insert into range (entire row of range "A8:A9" of ws) shift shift down',
      'set value of range "A8" of ws to "Lectivas de más"',
      'set value of range "A9" of ws to "Restado de B por lectivas de más"']
for c, k in zip("BCD", "BCD"):
    f(f"{c}8", f'=IF({NG}!{c}$13="","",{NG}!{c}17)')
    f(f"{c}9", f'=IF({NG}!{c}$13="","",IF({IT}!{k}69+{IT}!{k}72=0,"·","−"&({IT}!{k}69+{IT}!{k}72)&":00"))')
f("E8", f"={NG}!E17")
f("E9", f'=IF(SUM({IT}!B69:D69,{IT}!B72:D72)=0,"·","−"&SUM({IT}!B69:D69,{IT}!B72:D72)&":00")')
L += ['set number format of range "B8:E8" of ws to "0"',
      'set horizontal alignment of range "B8:E9" of ws to horizontal align center',
      'set bold of font object of range "A8:E9" of ws to false']
# comprobación de las de más, en la fila libre antes de «Comentario»
f("A41", f"={NG}!A81")
f("B41", f"={NG}!B81")
L += ['set horizontal alignment of range "B33:B35" of ws to horizontal align left',
      'set horizontal alignment of range "B40:B41" of ws to horizontal align left']  # textos largos sin recortar
L += ["calculate"]
if guardar:
    L.append("save wb")
L += ['return (string value of range "A8" of ws) & " | " & (string value of range "B32" of ws) & " | " & (string value of range "A42" of ws) & " | " & (string value of range "B41" of ws)', "end tell"]
print("\n".join(L))
