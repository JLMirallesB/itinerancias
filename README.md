# Itinerancias

Calculadora del reparto de la jornada docente (GVA) según las horas lectivas, pensada sobre
todo para **docentes itinerantes** entre 2 o 3 centros.

- **Excel** (`excel/reparto-horas-docentes.xlsx`). **Calcula con la jornada de 37:30: no está
  actualizado a la de 35 h** (desde el 1-1-2027) y se actualizará cuando se conozcan las
  instrucciones de inicio de curso 2027-28. Se puede seguir descargando.
  - reparto proporcional de complementarias, cómputo mensual y preparación de 2 a 20 lectivas,
    redondeado al minuto;
  - propuesta de complementarias en bloques de 1 h (guardia, tutoría, reunión de
    departamento, organización de actividades);
  - comparativa entre ambos;
  - calculadora de itinerancia: lectivas de cada centro → reparto de A, B, C y D por centro.
- **Web** (GitHub Pages, `index.html` + `app/`): <https://jlmirallesb.github.io/itinerancias/>
  - las mismas calculadoras que el Excel, en castellano y valenciano, con la jornada elegible:
    35 h del 1-1-2027 al 31-8-2027 (por defecto), 37:30 hasta el 31-12-2026 o una personalizada;
  - **guía para imprimir** de cada jornada (dos páginas A4): desde la web o en PDF ya hecho en
    `guias/` (`python3 guias/generar.py` los rehace con Chrome sin ventana);
  - **negociación entre centros sin servidor**: un centro propone un reparto y la web genera un
    enlace con todo dentro (en el `#`, que no llega al servidor). El otro centro acepta o
    contrapropone y genera un enlace nuevo con el historial. Cuando todos aceptan, hay acuerdo
    imprimible. Cada propuesta lleva una huella corta para comprobar que todos ven lo mismo.

Las reglas, su origen y los casos extremos están en [`docs/conocimiento.md`](docs/conocimiento.md).

## Pruebas

```bash
python3 pruebas/referencia.py                                  # regenera pruebas/casos.json
python3 pruebas/probar_excel.py reparto-horas-docentes.xlsx    # con el libro abierto en Excel (macOS)
node --test pruebas/                                           # la web (app/calculo.js y app/negociacion.js)
python3 -m http.server 8765                                    # ver la web en http://127.0.0.1:8765/
```

La web no tiene dependencias ni paso de compilación: GitHub Pages publica la rama tal cual.

## Licencia

Copyright (c) 2026 José Luis Miralles Bono ([jlmirall.es](https://jlmirall.es)). Diseñada con ayuda de Claude.

Contacto: joseluismirallesbono@gmail.com · Más información: [Itinerancias en El pulpo en el vaso](https://elpulpoenelvaso.jlmirall.es/?p=1109)

- **Código** (web, scripts y fórmulas del Excel): [GNU AGPL v3](LICENSE).
- **Contenidos** (textos, guía, documentación y el Excel como documento): [CC BY-SA 4.0](LICENSE-CONTENIDOS).

En resumen: se permite cualquier uso, también comercial, citando al autor, y lo que se derive se
comparte con la misma licencia y con su código fuente disponible. Hasta la versión 1.0.2 (4-11-2026)
todo el repositorio se publicaba con CC BY-NC-SA 4.0; las copias obtenidas antes conservan esa licencia.

La herramienta se ofrece tal cual, sin garantías. No es una aplicación oficial de la Generalitat
Valenciana: el reparto que propone hay que contrastarlo con la normativa vigente.
