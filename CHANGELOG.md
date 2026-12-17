# Novedades

Registro de cambios de Itinerancias (web y Excel). La versión y la fecha salen también junto al título de la web y en la Portada del Excel.

<!-- Formato (la web lo lee tal cual): «## versión — fecha», «### sección» y una línea «- » por
cambio. Al publicar, sube también app/version.js y la celda B30 de la Portada del Excel, y escribe
la misma entrada en valenciano en CHANGELOG.va.md. -->

## 1.1.0 — 17-12-2026

### Web
- Jornada de 35 horas desde el 1-1-2027 (Acuerdo del Consell de 27-11-2026 e Instrucción de la Secretaría Autonómica de Educación de 17-12-2026): 18 lectivas + 7 complementarias semanales + 3 de cómputo mensual + 7 de libre disposición. Es la jornada que sale por defecto.
- D pasa a llamarse «Libre disposición» (antes «Preparación»), como en la normativa: preparar clases, corregir, formarse…; no exige presencia en el centro.
- Selector «Jornada» en la cabecera: del 1-1-2027 al 31-8-2027 (35 h), hasta el 31-12-2026 (37:30) o personalizada, para probar otros repartos (lectivas, complementarias semanales, cómputo mensual, libre disposición, lectivas de más y complementarias que se restan por cada una).
- Redondeo: B y C proporcionales al minuto, y la libre disposición (D) completa la jornada proporcional redondeada al minuto, de modo que el total es siempre la parte exacta del contrato. Con 37:30 los resultados no cambian.
- Si en bloques de 1 h el cómputo mensual no llega para compensar el redondeo de B, se queda en 0 y lo que falta sale de la libre disposición (con aviso). Con las jornadas de 35 h y 37:30 no pasa.
- La jornada viaja en los enlaces de consulta y de negociación y cuenta para la huella. Los enlaces de antes se siguen abriendo con 37:30 y conservan su huella.
- Normativa: la nueva jornada y enlace al acuerdo del Consell en el DOGV.
- Guía para imprimir (Tablas): cómo queda la jornada según las lectivas, con el reparto proporcional y las complementarias en bloques de 1 h, en dos páginas A4. Se puede imprimir la de la jornada elegida (también la personalizada) o descargar el PDF ya hecho de cada jornada oficial: del 1-1-2027 al 31-8-2027 (35 h) o hasta el 31-12-2026 (37:30), en castellano o en valenciano.

### Excel
- No se actualiza a la jornada de 35 h: sigue calculando con 37:30 (versión 1.0.3) y se actualizará cuando se conozcan las instrucciones de inicio de curso 2027-28. Se puede seguir descargando.

## 1.0.3 — 7-11-2026

### Web y Excel
- Nueva licencia: AGPL v3 para el código y CC BY-SA 4.0 para los contenidos (antes CC BY-NC-SA 4.0). Se permite el uso comercial; lo que se derive se comparte con la misma licencia.
- El pie enlaza a la entrada del blog sobre el proyecto y el correo de contacto pasa a ser joseluismirallesbono@gmail.com.

## 1.0.2 — 4-11-2026

### Web y Excel
- Lectivas de más: la jornada total es siempre la del contrato. Por cada lectiva de más se siguen restando las complementarias que se indiquen (2 por defecto) y la preparación (D) compensa la diferencia: con 18 + 1 lectivas, 5 complementarias y 8:30 de preparación (37:30); con 18 + 2, 3 y 9:30. Antes la preparación no cambiaba y la jornada bajaba a 36:30 o 35:30.
- Itinerancia: la preparación compensa en cada centro (sube en el que pierde complementarias y baja en el que imparte las lectivas de más), así la parte exacta de cada centro es la del contrato.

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
