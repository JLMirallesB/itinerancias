# Itinerancias

Calculadora del reparto de la jornada docente (GVA) según las horas lectivas, pensada sobre
todo para **docentes itinerantes** entre 2 o 3 centros.

- **Excel** (`excel/reparto-horas-docentes.xlsx`):
  - reparto proporcional de complementarias, cómputo mensual y preparación de 2 a 20 lectivas,
    redondeado al minuto;
  - propuesta de complementarias en bloques de 1 h (guardia, tutoría, reunión de
    departamento, organización de actividades);
  - comparativa entre ambos;
  - calculadora de itinerancia: lectivas de cada centro → reparto de A, B, C y D por centro.
- **Web** (GitHub Pages, `index.html` + `app/`): <https://jlmirallesb.github.io/itinerancias/>
  - las mismas calculadoras que el Excel, en castellano y valenciano;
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

Todo el repositorio (web, Excel, scripts y documentación) se publica bajo
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es); el texto legal
completo está en `LICENSE`. En resumen: hay que citar al autor, no se permite el uso comercial y
las obras derivadas se comparten con la misma licencia.

La herramienta se ofrece tal cual, sin garantías. No es una aplicación oficial de la Generalitat
Valenciana: el reparto que propone hay que contrastarlo con la normativa vigente.
