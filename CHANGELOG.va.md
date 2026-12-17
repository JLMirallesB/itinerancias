# Novetats

Registre de canvis d'Itineràncies (web i Excel). La versió i la data ixen també al costat del títol de la web i en la Portada de l'Excel.

<!-- Traducció de CHANGELOG.md: mantín les mateixes entrades i el mateix format. -->

## 1.1.0 — 17-12-2026

### Web
- Jornada de 35 hores des de l'1-1-2027 (Acord del Consell de 27-11-2026 i Instrucció de la Secretaria Autonòmica d'Educació de 17-12-2026): 18 lectives + 7 complementàries setmanals + 3 de còmput mensual + 7 de lliure disposició. És la jornada que ix per defecte.
- D passa a dir-se «Lliure disposició» (abans «Preparació»), com en la normativa: preparar classes, corregir, formar-se…; no exigeix presència al centre.
- Selector «Jornada» a la capçalera: de l'1-1-2027 al 31-8-2027 (35 h), fins al 31-12-2026 (37:30) o personalitzada, per a provar altres repartiments (lectives, complementàries setmanals, còmput mensual, lliure disposició, lectives de més i complementàries que es resten per cada una).
- Arredoniment: B i C proporcionals al minut, i la lliure disposició (D) completa la jornada proporcional arredonida al minut, de manera que el total és sempre la part exacta del contracte. Amb 37:30 els resultats no canvien.
- Si en blocs d'1 h el còmput mensual no arriba per a compensar l'arredoniment de B, es queda en 0 i el que falta ix de la lliure disposició (amb avís). Amb les jornades de 35 h i 37:30 no passa.
- La jornada viatja en els enllaços de consulta i de negociació i compta per a l'empremta. Els enllaços d'abans s'obrin amb 37:30 i conserven l'empremta.
- Normativa: la nova jornada i enllaç a l'acord del Consell en el DOGV.
- Guia per a imprimir (Taules): com queda la jornada segons les lectives, amb el repartiment proporcional i les complementàries en blocs d'1 h, en dues pàgines A4. Es pot imprimir la de la jornada triada (també la personalitzada) o descarregar el PDF ja fet de cada jornada oficial: de l'1-1-2027 al 31-8-2027 (35 h) o fins al 31-12-2026 (37:30), en castellà o en valencià.

### Excel
- No s'actualitza a la jornada de 35 h: continua calculant amb 37:30 (versió 1.0.3) i s'actualitzarà quan es coneguen les instruccions d'inici de curs 2027-28. Es pot continuar descarregant.

## 1.0.3 — 7-11-2026

### Web i Excel
- Nova llicència: AGPL v3 per al codi i CC BY-SA 4.0 per als continguts (abans CC BY-NC-SA 4.0). Es permet l'ús comercial; el que se'n derive es comparteix amb la mateixa llicència.
- El peu enllaça a l'entrada del blog sobre el projecte i el correu de contacte passa a ser joseluismirallesbono@gmail.com.

## 1.0.2 — 4-11-2026

### Web i Excel
- Lectives de més: la jornada total és sempre la del contracte. Per cada lectiva de més es continuen restant les complementàries que s'indiquen (2 per defecte) i la preparació (D) compensa la diferència: amb 18 + 1 lectives, 5 complementàries i 8:30 de preparació (37:30); amb 18 + 2, 3 i 9:30. Abans la preparació no canviava i la jornada baixava a 36:30 o 35:30.
- Itinerància: la preparació compensa en cada centre (puja en el que perd complementàries i baixa en el que imparteix les lectives de més), així la part exacta de cada centre és la del contracte.

## 1.0.1 — 4-11-2026

### Excel
- Proposta per a imprimir: els avisos llargs de les comprovacions (per exemple, «Aviso: quedan días sin centro») ja no ixen tallats.

## 1.0.0 — 2-11-2026

Primera versió publicada de la web i de l'Excel amb la negociació entre centres.

### Web
- Taules del repartiment proporcional, de complementàries en blocs d'1 hora i comparativa, plegables amb la fórmula a la vista.
- Consulta: amb les lectives contractades, com queda la jornada d'un docent en un sol centre (proporcional o en blocs).
- Enllaç fix a cada consulta (lectives, lectives de més, manera de veure-ho i resta) per a tornar sempre a eixe càlcul.
- Calculadora d'itinerància entre 2 o 3 centres, amb quatre criteris per a l'hora complementària sobrant i la seua descripció.
- Negociació per enllaç, sense servidor: propostes, contrapropostes, acceptació, historial, empremta de comprovació i impressió o PDF.
- En cada proposta es ressalta el que canvia respecte a l'anterior; l'historial mostra també els dies i el desglossament.
- Avís «Ajustat a mà» quan el repartiment ja no ix de cap criteri.
- Desglossament de B en activitats marcat com a proposta, amb guia editable i fins a sis activitats més amb nom lliure; en la negociació cada centre pot ajustar el seu.
- «Atenció a famílies / tutoria» com una sola activitat.
- Lectives de més: fins a 2 sobre les contractades, també amb contracte parcial; per cada una es resten de 0 a 2 h de B (B no baixa de 0 i s'avisa). En itinerància, en el centre on s'imparteixen.
- Castellà i valencià; tema clar, fosc o el del sistema.
- Botó per a descarregar l'Excel i pàgina de normativa amb enllaços a Legis CPMDEM.

### Excel
- Fulls Negociació i Proposta per a imprimir (una pàgina A4 amb caselles de signatura).
- Complementàries per blocs: hores B independents del desglossament, comprovació «Revisar desglose» i tres columnes per a altres activitats.
- Itinerància: files per a altres activitats i taula d'activitats editable.
- Centre d'adscripció en lloc de centre de referència i resta de 19-20 lectives configurable.
- Itinerància: fila de lectives de més per centre, amb el mateix càlcul que la web; el full per a imprimir mostra les de més i el que s'ha restat en cada centre.
- Exportació del llibre en PDF (`excel/reparto-horas-docentes.pdf`).

### Llicència
- CC BY-NC-SA 4.0 per a tot el repositori, amb el text legal complet en `LICENSE`.
- Textos de la web i registre de canvis revisats en valencià.
