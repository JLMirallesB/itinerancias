# Novedades

Registro de cambios de Itinerancias (web y Excel). La versión y la fecha salen también junto al título de la web y en la Portada del Excel.

<!-- Formato (la web lo lee tal cual): «## versión — fecha», «### sección» y una línea «- » por
cambio. Al publicar, sube también app/version.js y la celda B30 de la Portada del Excel, y escribe
la misma entrada en valenciano en CHANGELOG.va.md. -->

## 1.0.1 — 4-11-2026

### Excel
- Propuesta para imprimir: los avisos largos de las comprobaciones (por ejemplo, «Aviso: quedan días sin centro») ya no salen cortados.

## 1.0.0 — 2-11-2026

Primera versión publicada de la web y del Excel con la negociación entre centros.

### Web
- Tablas del reparto proporcional, de complementarias en bloques de 1 hora y comparativa, plegables con su fórmula a la vista.
- Consulta: con las lectivas contratadas, cómo queda la jornada de un docente en un solo centro (proporcional o en bloques).
- Enlace fijo a cada consulta (lectivas, lectivas de más, forma de verlo y resta) para volver siempre a ese cálculo.
- Calculadora de itinerancia entre 2 o 3 centros, con cuatro criterios para la hora de complementaria sobrante y su descripción.
- Negociación por enlace, sin servidor: propuestas, contrapropuestas, aceptación, historial, huella de comprobación e impresión o PDF.
- En cada propuesta se resalta lo que cambia respecto a la anterior; el historial muestra también los días y el desglose.
- Aviso «Ajustado a mano» cuando el reparto ya no sale de ningún criterio.
- Desglose de B en actividades marcado como propuesta, con guía editable y hasta seis actividades más con nombre libre; en la negociación cada centro puede ajustar el suyo.
- «Atención a familias / tutoría» como una sola actividad.
- Lectivas de más: hasta 2 sobre las contratadas, también con contrato parcial; por cada una se restan de 0 a 2 h de B (B no baja de 0 y se avisa). En itinerancia, en el centro donde se imparten.
- Castellano y valenciano; tema claro, oscuro o el del sistema.
- Botón para descargar el Excel y página de normativa con enlaces a Legis CPMDEM.

### Excel
- Hojas Negociación y Propuesta para imprimir (una página A4 con casillas de firma).
- Complementarias por bloques: horas B independientes del desglose, comprobación «Revisar desglose» y tres columnas para otras actividades.
- Itinerancia: filas para otras actividades y tabla de actividades editable.
- Centro de adscripción en lugar de centro de referencia y resta de 19-20 lectivas configurable.
- Itinerancia: fila de lectivas de más por centro, con el mismo cálculo que la web; la hoja para imprimir muestra las de más y lo restado en cada centro.
- Exportación del libro en PDF (`excel/reparto-horas-docentes.pdf`).

### Licencia
- CC BY-NC-SA 4.0 para todo el repositorio, con el texto legal completo en `LICENSE`.
- Textos de la web y registro de cambios revisados en valenciano.
