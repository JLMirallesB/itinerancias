# Novetats

Registre de canvis d'Itineràncies (web i Excel). La versió i la data ixen també al costat del títol de la web i en la Portada de l'Excel.

<!-- Traducció de CHANGELOG.md: mantín les mateixes entrades i el mateix format. -->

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
