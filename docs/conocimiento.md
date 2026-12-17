# Conocimiento acumulado: reparto de horas docentes e itinerancias

Resumen de la conversación de origen (2-11-2026, carpeta AGENTE,
`tareas/2026-11-02-reparto-horas-docentes/`). Lo que aquí se dice como «decidido» lo
decidió el usuario (jefe de estudios / equipo directivo de un conservatorio de la GVA).

## 1. Marco normativo usado

Texto que facilitó el usuario (en valenciano, sin cita de la norma):

> La jornada laboral completa serà, amb caràcter general, de 37:30 h setmanals. Els
> professors dedicaran a les activitats del centre 30 hores setmanals, de les quals almenys
> 18 seran lectives, i 12 complementàries. Les 7:30 h restants, fins a completar la jornada
> laboral, seran de lliure disposició del professorat per a la preparació de classes, el
> perfeccionament individual o qualsevol altra activitat pedagògica complementària.
> Per al cas de la mitja jornada laboral, serà, amb caràcter general, de 18:45 h setmanals.
> Els professors dedicaran a les activitats del centre 15 hores setmanals, de les quals
> almenys 9 seran lectives, i 6 complementàries.

Las 12 complementarias se dividen en **7 h semanales en horario fijo (tipo B)** y **5 h de
cómputo mensual (tipo C)**, como en la tabla «Temps parcial» de la GVA.

| Tipo | Concepto | Jornada completa |
|---|---|---|
| A | Lectivas (clases + lectivas + complementarias lectivas, p. ej. dedicación al cargo) | 18 |
| B | Complementarias de cómputo semanal (guardia, tutoría/atención a familias, reunión de departamento, organización de actividades) | 7 |
| C | Complementarias de cómputo mensual (claustros, evaluaciones, formación…) | 5 |
| D | Preparación de clases y perfeccionamiento (libre disposición) | 7:30 |
| | **A+B** (horario fijo en el centro) | **25** |
| | **A+B+C+D** (jornada) | **37:30** |

**Regla de 19 y 20 lectivas** (el usuario dice que es de una norma superior; **no
comprobada** por Claude): por cada lectiva por encima de 18 se restan **2 h de B**, y nada
más. Con 19: B = 5, A+B = 24. Con 20: B = 3, A+B = 23. Máximo 20.

**Corrección del 4-11-2026 (usuario):** la jornada de un contrato completo es siempre 37:30. Cada
lectiva de más quita 2 complementarias y **la preparación (D) sube** lo que haga falta: con 19,
D = 8:30; con 20, D = 9:30; jornada 37:30 en los dos casos. Antes la herramienta daba 36:30 y 35:30
(D sin tocar); se corrigió en la 1.0.2. Regla general: D = D del contrato + (h restadas de B − lectivas
de más) · 60, de modo que la jornada total es la del contrato; con resta 1 D no cambia y con resta 0
baja 1 h por lectiva de más (decisión de Claude para mantener la jornada; consultar si se usa). D no
baja de 0. En itinerancia D compensa en cada centro (+ lo restado allí, − sus lectivas de más; si un
centro quedara en negativo, lo que falta sale del de más D), así la parte exacta de cada centro es la
del contrato.

## 1 bis. Jornada de 35 h desde el 1-1-2027 (decidido el 17-12-2026)

**Fuentes** (leídas el 17-12-2026; la instrucción, entera por Claude): Acuerdo del Consell de 27-11-2026 (DOGV núm. 10505, 1-12-2026; ratifica el de la Mesa Sectorial de Educación de 30-06-2026), [PDF es](https://dogv.gva.es/datos/2026/12/01/pdf/2026_37704_es.pdf) · [va](https://dogv.gva.es/datos/2026/12/01/pdf/2026_37704_va.pdf). Instrucción de 17-12-2026 de la Secretaría Autonómica de Educación (CSV KUUE1K3M:TISM1JAG:9RS5CINM; no sale en el DOGV), vigente del 1-1-2027 al final del curso 2026-27 (novena).

**Lo que dice** [N]:
- 35 h = 28 de centro (25 de horario fijo semanal presencial + 3 de cómputo mensual) + 7 de libre disposición (segunda). Cuerpos de 18 lectivas, Música y AAEE incluido (cuarta.1): **18 + 7 + 3 + 7**. Bajan el cómputo mensual (5 → 3, «por meses naturales») y la libre disposición (7:30 → 7); las lectivas y las complementarias semanales no cambian.
- Más de 18 lectivas (cuarta.4): se mantiene el horario fijo semanal tal como se aprobó y el cómputo mensual también baja. No dice nada de la compensación de 19-20; sigue la de la resolución de inicio de curso (6.1.1.2, «como máximo dos»), porque lo demás de esas instrucciones se sigue aplicando (séptima.2).
- Reducción de jornada, tiempo parcial y puestos compartidos (anexo, diligencia, punto 4): «la parte proporcional de cada tipo de horas que corresponda a su jornada». No habla de redondeos. Que la proporción salga de las lectivas (x/18) es criterio nuestro, como antes [I].
- Itinerantes: la instrucción no los nombra; sigue la Orden 44/2012 [I]. ITACA: no se vuelven a grabar horarios; diligencia en la PGA hasta el 5-2-2027 (quinta y sexta).
- Curso 2027-28: lo regulará un decreto nuevo de jornada y horario; ningún texto adelanta su reparto.

**Decisiones del usuario:**
- **Perfiles de jornada** en la web (selector en la cabecera): «Desde el 1-1-2027 (35 h)», por defecto; «Hasta el 31-12-2026 (37:30)»; y «Personalizada» (lectivas, B en horas enteras 0-7, C y D en minutos, máximo de lectivas de más 0-4 y resta máxima 0-2), para probar el reparto del decreto que venga. Todo el cálculo sale del perfil (`PERFILES` en `referencia.py` y `calculo.js`).
- **Redondeo (b2):** B y C proporcionales al minuto; la jornada total es la parte exacta del contrato redondeada al minuto y **D se lleva la diferencia**. Motivo: con 37:30, B y C dejaban fracciones de minuto opuestas (B + C = 40 min por lectiva) y D era entero (25 min/lectiva), así que la suma cuadraba sola; con 35 h, C sale a 10 min/lectiva y B y D a 23 min 20 s/lectiva, con la misma fracción, y en 12 de las 18 filas (las que no son múltiplo de 3) la suma se iba ±1 min de la parte exacta (14 → 27:14 en vez de 27:13). Se eligió D porque la libre disposición no exige presencia ni control horario. Con 37:30 no cambia ningún resultado (los 63 casos siguen iguales).
- **Bloques de 1 h:** igual que antes; C absorbe el redondeo de B a horas enteras. Con 35 h C queda pequeño con pocas lectivas (2 lectivas → 1 h B y 0:07 C) pero nunca negativo. Si en un perfil personalizado quedara negativo, C se queda en 0 y lo que falta sale de D, con aviso.
- **Itinerancia:** sin cambios; B en horas enteras por centro con el criterio elegible, C y D proporcionales al minuto. Como B sigue siendo 7, las horas B de cada centro salen iguales que con 37:30 (14 + 4 → 5 + 2).
- **19-20 lectivas:** la misma resta de 0 a 2 h de B por lectiva de más y D compensa hasta la jornada del contrato (18 + 1 → D 8:00; 18 + 2 → 9:00; 35 h).
- **Excel:** no se actualiza a 35 h. Sigue con 37:30 (versión 1.0.3), descargable y con el aviso en la web y el README, hasta que se conozcan las instrucciones de inicio de curso 2027-28. Por eso, desde la web 1.1.0, la versión de la web y la de la Portada del Excel ya no coinciden.

**Enlaces:** la negociación guarda la jornada en `j` (id del perfil o el perfil personalizado) y entra en la huella; sin `j` el enlace es de antes y se abre con 37:30, con la misma huella (comprobado: 14 + 4 da `DCS-SZJ` con el código de la 1.0.3 y con el de la 1.1.0). La consulta lleva `&j=2027` o `&j=lectivas.b.c.d.maxDeMas.restaMax`; sin `j`, 37:30.

**Guía para imprimir** (pedida el 17-12-2026): vista `#guia?j=…&resta=…` con el reparto proporcional y los bloques de 1 h de la jornada, en dos páginas A4 (botón «Ver e imprimir» en Tablas, con la jornada, la resta y la guía de desglose del navegador). Además, un PDF ya hecho por jornada oficial e idioma en `guias/guia-jornada-<id>-<es|va>.pdf` (resta 2 y desglose de serie), que se elige en un desplegable; los genera `guias/generar.py` con Chrome headless. Etiqueta de la de 35 h: «Del 1-1-2027 al 31-8-2027», por la vigencia de la instrucción (final del curso 2026-27). Si llega otro reparto (decreto), se añade su perfil, su id en `GUIAS` de `app/app.js` y en `JORNADAS` de `generar.py`, y se regeneran.

**Nombre de D** (decidido el 17-12-2026): en la web, «D) Libre disposición» (antes «Preparación»), como en los textos oficiales. En el Excel (37:30, sin actualizar) sigue «Preparación».

## 2. Reparto proporcional (hoja «Reparto proporcional»)

Para L ≤ 18 lectivas: B, C y D = valor de jornada completa × L / 18, **redondeado al minuto**
(ROUND, mitad hacia arriba). Los totales salen siempre exactos: las fracciones de minuto de
B y C se compensan (12·L/18 h = 40·L min, entero) y D = 25·L min, siempre entero.

Ejemplos: 17 → B 6:37, C 4:43, D 7:05, total 35:25 · 14 → 5:27, 3:53, 5:50, 29:10 ·
9 → 3:30, 2:30, 3:45, 18:45 (media jornada, cuadra con el texto normativo).

## 3. Complementarias en bloques de 1 h (hoja «Complementarias por bloques»)

- Horas B enteras = proporcional redondeado a la hora (3,5 → 4).
- El **cómputo mensual absorbe la diferencia** (C ajustado = C proporcional − (B bloques − B
  proporcional)), de modo que la jornada total sigue siendo la proporcional exacta. Diferencia
  máxima ±30 min (con 9 lectivas).
- Reparto por actividades (guardia, tutoría, reunión dpto., organización):
  7 → 1·2·1·3 · 6 → 1·2·1·2 · 5 → 1·2·1·1 · 4 → 1·2·1·0 · 3 → 1·1·1·0 · 2 → 0·1·1·0 · 1 → 0·0·1·0.
  Orden de supresión al bajar de 18: organización (3 → 0), tutoría (2 → 1), guardia, tutoría.
  **La reunión de departamento se mantiene siempre.**
- Con 19 y 20 lectivas el usuario cambió el orden: primero se quita la **guardia**.
  19 → 0·2·1·2 · 20 → 0·1·1·1.

## 4. Itinerancia (hoja «Itinerancia») — el motivo del repo

Caso real que la originó: un docente con 14 lectivas en un centro (12 de clase + 2 de cargo)
y 4 en otro. El otro centro proponía: ellos 14 lect. + 6 B + 5 C + 7:30 D (32:30) y nosotros
4 lect. + 1 B (atención a familias) = 37:30. Cuadraba, pero el usuario quería reparto
proporcional. (No se guardan nombres ni horarios reales en este repo.)

Reglas decididas:
- Entrada: lectivas contratadas (GVA) en cada centro, 2 o 3 centros, enteros 0-20; total 2-20.
- Totales del docente (B en bloques, C ajustado, D) = fila de su total de lectivas en la hoja 2.
- **B por centro en horas enteras**: cada centro recibe la parte entera de su cuota
  (B_total × L_i / L); las horas sobrantes (1 con 2 centros, hasta 2 con 3) se dan según un
  **criterio elegible**:
  1. «Proporcional: al que más le falte» (mayor resto; método de Hamilton). Por defecto.
  2. «Al centro con más lectivas».
  3. «Al centro con menos lectivas».
  4. «Al centro de referencia».
  Ningún centro recibe más de 1 h extra. Empates: el centro de número más bajo.
  El usuario propuso 3 opciones (más, menos, referencia); Claude mantuvo la proporcional
  porque no equivale a «menos lectivas» (7+7+4: proporcional 3·3·1, menos lectivas 3·2·2).
- **C y D proporcionales al minuto** (C_total y D_total × L_i / L); el minuto de redondeo lo
  absorbe el centro con más lectivas (el primero si empatan).
- **Solo se garantiza la suma del docente** (decisión del usuario), no que cada centro tenga
  exactamente su parte proporcional. Con 14 + 4: centro 1 → 5 B, C 3:53, D 5:50 = 28:43;
  centro 2 → 2 B, C 1:07, D 1:40 = 8:47; total 37:30 (proporcional exacto: 29:10 / 8:20).
- Actividades de cada centro: tabla editable por número de horas B (la de ≤ 18). Cada centro
  con ≥ 1 h B tiene reunión de departamento → un itinerante puede tener dos.

Casos extremos observados (45 casos, todos OK en Excel y en `pruebas/referencia.py`):
- 18 + 1 + 1 (20 en total): solo 3 h B, todas al centro grande; los de 1 lectiva quedan con
  0 B, 0:15 C y 0:23 D.
- Un centro con 1 lectiva normalmente no recibe B (17 + 1 → cuota 0,39), salvo con «menos
  lectivas» o si es el de referencia.
- 1 + 1 + 1: la única hora B va al centro 1 (empate), salvo criterio de referencia.

## 5. Revisión de un listado de centro

Se revisó el listado de horarios de un centro (96 docentes; columnas Clases, Lectivas,
Comp/Lectivas, Comp/No lectivas, TOTAL; sin C ni D). Método: lectivas = suma de las tres
primeras columnas; comparar «No lectivas» con B en bloques; TOTAL esperado = L + B.
Tipos de discrepancia encontrados (los datos no se guardan aquí):
- Contratos de jornada completa con menos de 18 lectivas que se completan a 25 con
  complementarias (p. ej. 16 + 9, 14 + 11): correctos si el contrato es completo; nuestras
  tablas suponen contrato proporcional a las lectivas.
- 19 lectivas con 6 B (debe ser 5, total 24).
- 1 h de más o de menos por redondeo (9 → 5 en vez de 4; 7 u 8 → 4 en vez de 3; 13 → 3 en
  vez de 5; 4 → 0 o 1 en vez de 2, posible itinerante).
Idea para la web: un modo «revisar listado» que haga esto con un CSV pegado.

## 6. Comparación con la tabla «Temps parcial» (GVA)

La tabla oficial redondea a medias horas y no es estrictamente proporcional:
- Fila de 13 lectivas: jornada 26 h cuando su 72,22 % equivale a 27:05 (¿errata? con 5 B
  cuadraría a 27).
- El cómputo mensual no es monótono (11 lect. → 3 h; 10 lect. → 3,5 h).
- Porcentajes truncados (66,66; 55,5; 44,4…).
- Solo cubre de 3 a 13 lectivas.
La hoja proporcional anterior del usuario tenía 14 lect. → B 5:26 (debe 5:27) y 17 lect. ajustada a mano (6:36 / 4:44).

## 7. Detalles técnicos aprendidos

- El Excel tiene formato y un desplegable (hoja «Comparativa», validación de tipo x14) hechos
  por el usuario. **openpyxl borra ese desplegable al guardar**: para modificar el libro se
  usa Microsoft Excel por AppleScript (`excel/scripts/`), no openpyxl.
- En este Mac no hay LibreOffice: para recalcular o comprobar se usa Excel por AppleScript
  (`string value of range`, `calculate`).
- **Nunca** `close every workbook saving no`: el usuario puede tener libros con cambios. Antes
  de tocar el archivo, mirar `get {name, saved} of every workbook` y, si está abierto con
  cambios sin guardar, pedirle que lo guarde o cierre.
- Validación de datos por AppleScript: `add data validation (validation of range "B10" of ws)
  type validate list … formula1 "a,b,c"` (la coma funciona aunque Excel esté en español).
- `set formula` usa sintaxis inglesa (IF, INDEX, MATCH, separador coma).
- En COUNTIF con `">"&celda` hay riesgo de precisión con decimales: se usa
  `SUMPRODUCT(--(rango>celda))`.
- **`set formula` por AppleScript ignora sin avisar las fórmulas de más de 255 caracteres** (deja
  la anterior). Pasó con la puntuación del criterio al cambiar «referencia» por «adscripción»
  (256): se acortó el desempate a `-n.º/10`. Comprobar siempre con `probar_excel.py`.
- Actualización del 2-11-2026 aplicada con `excel/scripts/actualizar_2026_11.py`: resta de
  19-20 en «Reparto proporcional»!B7 (validación 0-2), actividades de las filas 19-20 de la hoja 2
  con fórmula, patrón del itinerante y «centro de adscripción». 53/53 casos OK.

## 10. Web (`index.html` + `app/`)

- `app/calculo.js`: traducción literal de `referencia.py` (mismos redondeos y desempates).
  `app/negociacion.js`: estado, enlace y huella. `app/textos.js`: textos es/va y enlaces a legis.
  `app/app.js`: interfaz (todo el texto se pinta con `textContent`, nunca `innerHTML`, porque los
  enlaces vienen de fuera). Pruebas: `node --test pruebas/` (82 casos).
- Enlace: `#n=1.<base64url de JSON comprimido con deflate-raw>` (`CompressionStream` del
  navegador); `0.` = sin comprimir (navegadores antiguos). Al abrirlo, el estado se sanea: tipos,
  rangos y textos recortados (60 caracteres los nombres, 500 los comentarios). Un 14 + 4 con
  historial de 3 pasos ocupa unos 250 caracteres.
- Huella: SHA-256 de docente, centros, adscripción, resta y propuesta vigente → 6 caracteres en
  base32 de Crockford (`DHG-5RG`). Aceptar no cambia la huella. No es una firma: detecta errores y
  confusiones de versión, no a alguien que edite el enlace a propósito y lo diga.
- Con 2 centros, al cambiar B, C o D de uno se completa el otro. Avisos: desvío de más de 30 min
  respecto a la parte exacta, centro sin días, menos de 2 o más de 5 lectivas diarias de media,
  jornada completa sin los 5 días.
- Pestañas (por orden): Tablas (se abre por defecto; las tres tablas están plegadas y plegadas
  muestran el nombre y la fórmula), Consulta (un docente en un solo centro: lectivas → A, B, C, D
  en proporcional o en bloques de 1 h, con las actividades de B), Calculadora (itinerancia),
  Negociar y Normativa. Un enlace `#n=` abre directamente Negociar.
- Estética: blanco, negro y grises; tema Auto (el del sistema), Claro u Oscuro, elegible en la cabecera y guardado en el navegador; el color solo para error, aviso y acuerdo.
  CSP estricta en `index.html` (solo scripts y estilos propios).
- El desglose de B en actividades (patrones de un centro y del itinerante) es una **propuesta de
  diseño**, no una norma. La web lo marca con la etiqueta «Propuesta» (o «Guía propia» /
  «Desglose propio» cuando se ha cambiado) en Tablas, Consulta, Calculadora y negociación.
  Decisiones del 2-11-2026:
  - **Guía editable** (Tablas → Guía de desglose de B, `app/guia.js`): un centro por lectivas
    (2-20) e itinerante por horas B (0-7); se puede cambiar cualquier fila y añadir hasta 6
    «otras» actividades con nombre libre. Se guarda solo en el navegador (`localStorage`, clave
    `guia`). Una fila que no suma sus horas B sale en rojo y se usa la de serie.
  - **Se negocia** si la guía no sirve: en el editor de propuestas cada centro ajusta su columna y
    puede añadir otras. Si no es el de serie, viaja en la propuesta (`ac`) y entra en la huella;
    sin `ac` la huella es la de antes, así que los enlaces antiguos siguen igual. El desglose del
    enlace manda sobre la guía de quien lo abre. Error si un centro no suma sus horas B o si una
    otra con horas no tiene nombre.
  - Una sola guía de serie para todos; las diferencias entre centros se resuelven en la propuesta.
  - «Atención a familias / tutoría» es siempre una sola actividad, con ese nombre (web y Excel). Al
    itinerante no se le asigna tutoría de grupo, así que esa hora es de atención a familias.
  - **Excel** (`excel/scripts/actualizar_desglose.py`): «Complementarias por bloques» tiene
    columnas F–H «Otra 1-3» (nombre editable en la fila 6) y las horas B (columna I) ya no son la
    suma de las actividades sino `ROUND(J*24,0)`; «Comprobación» dice «Revisar desglose» si no
    cuadran. «Itinerancia» tiene filas 30-32 para las otras y la tabla de actividades (fila 70)
    con columnas F–H. Las columnas y filas se insertaron con Excel, que corrige las referencias.
- **Excel, hojas «Negociación» y «Propuesta para imprimir»** (`crear_hojas_negociacion.py`):
  1) reparto calculado (de «Itinerancia»), 2) cambios a mano (celda vacía = valor calculado),
  3) propuesta resultante; días (desplegable con los centros), comprobaciones como en la web,
  «Reparto: calculado con el criterio…» o «Ajustado a mano», estado y conformidad de cada centro.
  La hoja de imprimir cabe en una página A4 con casillas de firma. Sin huella ni historial: en
  el Excel cada propuesta es un fichero (o un PDF) con su número y fecha.
- Si el reparto del editor no sale de ningún criterio, el selector dice «Ajustado a mano» y el
  recuadro pasa a aviso; si vuelve a coincidir con uno, lo muestra.
- Al ver una propuesta, se resalta lo que cambia respecto a la anterior (B, C, D, desglose por
  actividad —comparado por nombre de columna— y días), con «antes X» debajo; el historial muestra
  también los días y el desglose de cada propuesta.
- Versión junto al título («v1.0.0 · 2-11-2026 · Novedades»); «Novedades» lee `CHANGELOG.md`
  (mismo origen, formato limitado, con `textContent`). En valenciano avisa de que está en castellano.
- Consulta con enlace fijo: `#consulta?l=14&ver=bloques&resta=2`. La dirección se actualiza sola
  al cambiar los datos y hay un cuadro con el enlace y «Copiar»; al ir a otra pestaña se quita.
- **Lectivas de más** (decisión del 2-11-2026, caso real en el conservatorio): un docente puede
  impartir hasta 2 lectivas más de las contratadas, también con contrato parcial. Por cada una se
  restan de B las horas de la resta (0-2); C, la proporción entre centros y la parte exacta salen
  de las contratadas, y D compensa para que la jornada sea la del contrato (4-11-2026, ver § 1). B no baja de 0: lo que no se puede restar se avisa. En itinerancia se restan
  en el centro donde se imparten; si ese centro no tiene B suficiente, el resto sale del centro con
  más horas B (empate → número menor), para que la jornada del docente sea la que toca. Las filas
  de 19 y 20 de las tablas son 18 contratadas + 1 o 2 de más (mismos resultados que antes). Con
  lectivas de más en un centro, el desglose sigue el orden de 19-20 (guardia, organización hasta 1,
  tutoría…). Ejemplo: 14 contratadas + 2 de más → A 16, B 1 h (bloques), C 4:20, D 7:50 = 29:10.
  En la web: fila «Lectivas de más» en la Calculadora, campo en la Consulta (`&mas=` en el enlace) y
  tercer elemento de cada centro en el enlace de negociación. En el Excel: fila 8 de Itinerancia.
- Excel, pies de página: «Reparto de horas docentes · hoja · página / fichero», sin la ruta (el `&Z`
  que había sacaba la carpeta del ordenador en el PDF). Al exportar a PDF por AppleScript, si el
  fichero ya existe Excel pide confirmación y la orden se queda colgada: bórralo antes.
- Valenciano: formas «este/esta» en toda la interfaz (admitidas por la AVL), revisadas el 2-11-2026.
- Pie: autoría (José Luis Miralles Bono, jlmirall.es, con ayuda de Claude), correo para errores o
  propuestas (se compone en el código para no estar entero) y Ko-fi (ko-fi.com/miralles).
- Negociación: el tipo de reparto (criterio de la hora sobrante) va arriba del editor, con su
  descripción, y al elegirlo se recalculan B, C y D. Los avisos van encima de la tabla.
- Pendiente: desplazamientos y km (Orden 44/2012, art. 5); modo «revisar listado».

## 8. Marco legal según legis_cpmdem (consulta del 2-11-2026)

Fuente: Legis CPMDEM. Cuaderno «Profesorado itinerante y con puesto compartido»
([es](https://jlmirallesb.github.io/legis_cpmdem/es/cuadernos/profesorado-itinerante/) ·
[va](https://jlmirallesb.github.io/legis_cpmdem/va/quaderns/profesorado-itinerante/)); fichero
fuente `data/notebooks/profesorado-itinerante.json` en el repo legis_cpmdem. Normas:
[Orden 44/2012](https://jlmirallesb.github.io/legis_cpmdem/es/ley/orden-44-2012/) (va:
`/va/llei/orden-44-2012/`) y [Decreto 80/2025](https://jlmirallesb.github.io/legis_cpmdem/es/ley/decreto-80-2025/)
(va: `/va/llei/decreto-80-2025/`). [N] = texto normativo; [CI] = criterio interpretativo de legis.

- **Términos** (O. 44/2012, arts. 2 y 4) [N]. *Itinerante*: más de un centro de **distinta**
  localidad. *Compartido*: más de un centro de la **misma** localidad. En los dos casos hay un
  único **centro de adscripción**. Máximo 3 centros, o 5 en un CRA (art. 5.3).
- **Reparto proporcional** (art. 4.6) [N]: en cada centro cumple «la parte proporcional» de las
  complementarias semanales y mensuales, según los criterios de la jefatura de estudios o, si no
  hay acuerdo, de la Inspección. **Ninguna norma regula la hora sobrante.**
- **Horario** (art. 5.4-5.6) [N]: lo elaboran coordinadamente las jefaturas de estudios. Es
  responsabilidad de la del **centro de adscripción**; si no hay acuerdo, decide la Inspección.
  Lo aprueba la Dirección Territorial y se graba en la aplicación de gestión de cada centro (ITACA [CI]).
- **Días** (Resolución de inicio de curso 26-27, anexo 6.1.2.3) [N]: las direcciones acuerdan
  los días de cada centro; en conservatorios **no se puede dar clase en dos centros el mismo día**.
  Las reuniones de departamento, en lo posible, dentro de esos días.
- **Desplazamientos** (art. 5.1-5.2) [N]: se quitan complementarias semanales según los km
  semanales: hasta 60 km, 2 h; de 60 a 120, 3 h; de 120 a 160, 4 h; de 160 a 200, 5 h; de 200 a 240, 5 h
  (la tabla no dice nada por encima de 240). Por encima de 200 km, además, 1 lectiva menos.
  Cómputo de km (art. 6.8): si pasa el día entero en un centro, no se computa nada; si va a varios
  el mismo día, se computa la ida desde el de adscripción hasta el más alejado, y la vuelta solo
  si después hay clase ese día en el de adscripción. La distancia se mide con el mapa oficial de
  carreteras (art. 6.7). Importe: 0,26 €/km en turismo y 0,106 €/km en moto (D. 80/2025, anexo B), con
  cargo al centro de adscripción (art. 6.3). **Decidido: por ahora no entra en la web; se estudiará
  más adelante.**
- **19-20 lectivas** (Resolución 26-27, anexo 6.1.1.2) [N]: «El régimen de compensación con
  horas complementarias será, **como máximo**, de dos horas complementarias por cada periodo
  lectivo». Es un tope, no una resta automática. Además, de 2 a 5 lectivas al día.
- **Complementarias semanales, «hasta 7»** (anexo 6.1.1.5.1) [N]: guardias (hasta 3), 1 h de
  atención a familias, reunión de departamento y actividades artísticas o materiales.
- **Claustro**: el Decreto 57/2020, art. 21.3 (conservatorios), lo integra en el del centro
  **donde imparte más horas** y «podrá» integrarse en los demás. La O. 44/2012, art. 8.2, dice
  todos [N]; según legis prevalece el decreto [CI]. **Tutoría**: no se le asigna mientras haya otro
  profesorado sin tutoría (O. 44/2012, art. 4.8) [N].
- Las 7:30 de libre disposición no son de permanencia en ningún centro [CI]. Calendario y días de
  libre disposición: los del centro de adscripción (art. 4.9) [N].

## 9. Decisiones para la web (2-11-2026)

- Repo **público** (Pages gratis). **HTML + JS sin dependencias**: cálculo en un único `calculo.js`
  probado con `node --test` contra `pruebas/casos.json`; Pages publicado desde la rama, sin Actions.
- **Bilingüe es/va**.
- «Centro de referencia» pasa a llamarse **«centro de adscripción»**, también en el criterio de la
  hora sobrante. La web recuerda quién resuelve si no hay acuerdo (jefatura del de adscripción,
  luego la Inspección).
- **19-20 lectivas: la resta es configurable de 0 a 2 h por lectiva extra** (por defecto 2). Hay que
  cambiar `referencia.py`, `casos.json` y el Excel.
- **Patrón de actividades del itinerante** (por centro, según sus horas B; la tutoría a 0 por defecto, editable):

  | B | Reunión dpto. | Atención a familias | Guardia | Organización |
  |---|---|---|---|---|
  | 0 | 0 | 0 | 0 | 0 |
  | 1 | 1 | 0 | 0 | 0 |
  | 2 | 1 | 1 | 0 | 0 |
  | 3 | 1 | 1 | 0 | 1 |
  | 4 | 1 | 1 | 1 | 1 |
  | 5 | 1 | 1 | 1 | 2 |
  | 6 | 1 | 1 | 2 | 2 |
  | 7 | 1 | 1 | 2 | 3 |

  Sustituye en la hoja Itinerancia al patrón de un solo centro (el de la hoja 2 no cambia).
- **Negociación por enlace, sin servidor:**
  - Entre 2 o 3 centros.
  - Se negocian las horas B por centro, C, D y los **días de la semana** (un centro por día, con
    aviso si se da clase en dos centros el mismo día o si un día queda fuera de 2-5 lectivas).
    Las lectivas son fijas.
  - Se pueden mover horas libremente: B en horas enteras; C y D en minutos. La suma del docente
    se garantiza siempre y la web avisa cuando el reparto se aparta del proporcional.
  - Historial dentro del enlace: propuesta → contrapropuesta…, cada una con su autor (centro) y
    un comentario. Cuando todos aceptan, queda un acuerdo final imprimible.
  - Todo va en el `#` de la URL (no llega a GitHub). Integridad: una **huella** corta y visible
    calculada sobre el contenido.
  - Datos: nombres de centros sí; el docente, en un campo libre con la recomendación de usar un
    seudónimo (p. ej. «Coro1»).
- Enlazar el cuaderno de legis (es/va) y la Orden 44/2012 desde la web.
- Más adelante: desplazamientos y km; modo «revisar listado».
