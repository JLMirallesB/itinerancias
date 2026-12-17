"""Implementación de referencia del cálculo (solo biblioteca estándar).

Es la «verdad» contra la que se comprueban el Excel y la futura web. Todo se calcula en
minutos enteros con redondeo «mitad hacia arriba», igual que ROUND de Excel.

    python3 pruebas/referencia.py            # regenera pruebas/casos.json
"""
import json
import math
import os

# --- Jornada completa: perfiles (17-12-2026) -------------------------------------------
# Hasta el 31-12-2026, 37:30 (resolución de inicio de curso 2026-27, 6.1.1). Desde el 1-1-2027, 35 h
# (Acuerdo del Consell de 27-11-2026 e Instrucción de la SAE de 17-12-2026): 18 + 7 + 3 + 7. c y d en
# minutos; b en horas enteras. Todo el cálculo sale del perfil, para poder añadir otros (decreto nuevo).
PERFILES = {
    "2026": {"lectivas": 18, "b": 7, "c": 300, "d": 450, "max_de_mas": 2, "resta_max": 2},
    "2027": {"lectivas": 18, "b": 7, "c": 180, "d": 420, "max_de_mas": 2, "resta_max": 2},
}
J0 = PERFILES["2026"]      # por defecto en las funciones: el del Excel (sin actualizar a 35 h)
RESTA_POR_LECTIVA_EXTRA = 2  # h de B que se restan por cada lectiva de más (0-2; «como máximo dos»)

# Redondeo (17-12-2026): B y C proporcionales al minuto; la jornada total es la parte exacta del
# contrato redondeada al minuto y la preparación (D) se lleva la diferencia. Con 37:30 D sale igual
# que antes (25 min por lectiva). En bloques de 1 h, C absorbe el redondeo de B; si C quedara por
# debajo de 0, se queda en 0 y lo que falta sale de D (aviso).

# Lectivas de más (2-11-2026): un docente puede impartir hasta 2 lectivas más de las contratadas,
# también con contrato parcial. Por cada una se restan `resta` horas de B; C y la proporción salen
# de las contratadas. B nunca baja de 0 (lo que no se puede restar se avisa). La preparación (D)
# compensa la diferencia para que la jornada total sea la del contrato (4-11-2026): con la resta de
# 2 h, D sube 1 h por cada lectiva de más (18 + 1 → D 8:30, jornada 37:30). D no baja de 0. Las
# filas de 19 y 20 lectivas de las tablas son 18 contratadas + 1 o 2 de más.

CRITERIOS = ["Proporcional: al que más le falte", "Al centro con más lectivas",
             "Al centro con menos lectivas", "Al centro de adscripción"]

# Actividades (guardia, tutoría/atención a familias, reunión de departamento, organización)
# según las horas B enteras. Orden de supresión al bajar de 7: organización (3 → 0),
# tutoría (2 → 1), guardia (1 → 0), tutoría (1 → 0). La reunión de departamento se mantiene.
PATRON = {0: (0, 0, 0, 0), 1: (0, 0, 1, 0), 2: (0, 1, 1, 0), 3: (1, 1, 1, 0),
          4: (1, 2, 1, 0), 5: (1, 2, 1, 1), 6: (1, 2, 1, 2), 7: (1, 2, 1, 3)}
# Con 19-20 lectivas (un solo centro), la hoja «Complementarias por bloques» quita primero la guardia,
# después organización hasta 1 y luego 1 h de tutoría: 7 → 1·2·1·3, 6 → 0·2·1·3 … 3 → 0·1·1·1.
def patron_mas_de_18(n):
    g = 1 if n >= 7 else 0
    t = 2 if n >= 4 else 1
    return (g, t, 1, n - g - t - 1)


def patron_con_extra(n):
    """Con lectivas de más (también con contrato parcial): mismo orden de supresión que con 19-20;
    por debajo de 3 h coincide con PATRON (2 → 0·1·1·0, 1 → 0·0·1·0)."""
    return patron_mas_de_18(n) if n >= 3 else PATRON[n]


# Itinerancia: actividades de cada centro según sus horas B (decidido el 2-11-2026).
# (reunión de departamento, atención a familias, guardia, organización); tutoría 0 por defecto.
PATRON_ITINERANTE = {0: (0, 0, 0, 0), 1: (1, 0, 0, 0), 2: (1, 1, 0, 0), 3: (1, 1, 0, 1),
                     4: (1, 1, 1, 1), 5: (1, 1, 1, 2), 6: (1, 1, 2, 2), 7: (1, 1, 2, 3)}


def red(x):
    """Redondeo mitad hacia arriba (como ROUND de Excel para positivos)."""
    return math.floor(x + 0.5 + 1e-9)


def hm(minutos):
    s = "-" if minutos < 0 else ""
    m = abs(minutos)
    return f"{s}{m // 60}:{m % 60:02d}"


def normalizar(L, extra=0, j=J0):
    """19 o 20 lectivas en las tablas = 18 contratadas + 1 o 2 de más."""
    if L > j["lectivas"]:
        return j["lectivas"], extra + L - j["lectivas"]
    return L, extra


def jornada_min(j):
    return j["lectivas"] * 60 + j["b"] * 60 + j["c"] + j["d"]


def base(L, j=J0):
    """B, C y D proporcionales (minutos) para L lectivas contratadas. D = total redondeado − el resto."""
    LC = j["lectivas"]
    b = red(j["b"] * 60 * L / LC)
    c = red(j["c"] * L / LC)
    d = red(jornada_min(j) * L / LC) - L * 60 - b - c
    if d < 0:
        c, d = max(0, c + d), 0
    return b, c, d


def d_con_extra(d, restado_min, extra):
    """D con lectivas de más: compensa lo que la jornada gana o pierde (extra·60 − lo restado de B)
    para que siga siendo la del contrato. No baja de 0."""
    return max(0, d + restado_min - extra * 60)


def proporcional(L, resta=RESTA_POR_LECTIVA_EXTRA, extra=0, j=J0):
    """Hoja «Reparto proporcional»: minutos de B, C y D para L lectivas (2-20) y las de más."""
    L, extra = normalizar(L, extra, j)
    b, c, d = base(L, j)
    restado = min(b, resta * extra * 60)
    return b - restado, c, d_con_extra(d, restado, extra)


def bloques(L, resta=RESTA_POR_LECTIVA_EXTRA, extra=0, j=J0):
    """Hoja «Complementarias por bloques»: horas B enteras, C ajustado, D (minutos) y los minutos que
    C no ha podido absorber y han salido de D."""
    L, extra = normalizar(L, extra, j)
    b, c, d = base(L, j)
    horas_b = red(j["b"] * L / j["lectivas"])  # 3,5 → 4
    c_ajustado = c - (horas_b * 60 - b)   # el cómputo mensual absorbe el redondeo
    de_d = max(0, -c_ajustado)            # si no llega, lo que falta sale de la preparación
    c_ajustado, d = c_ajustado + de_d, max(0, d - de_d)
    restado = min(horas_b, resta * extra)
    return horas_b - restado, c_ajustado, d_con_extra(d, restado * 60, extra), de_d


def falta_b(L, resta=RESTA_POR_LECTIVA_EXTRA, extra=0, j=J0):
    """Horas de B que no se pueden restar porque B no llega (se avisa)."""
    L, extra = normalizar(L, extra, j)
    return max(0, resta * extra - red(j["b"] * L / j["lectivas"]))


def actividades_bloques(L, resta=RESTA_POR_LECTIVA_EXTRA, extra=0, j=J0):
    """Guardia, tutoría, reunión y organización de la hoja «Complementarias por bloques»."""
    L, extra = normalizar(L, extra, j)
    n = bloques(L, resta, extra, j)[0]
    return patron_con_extra(n) if extra > 0 else PATRON[n]


def itinerancia(lectivas, criterio=0, adscripcion=1, resta=RESTA_POR_LECTIVA_EXTRA, extra=None, j=J0):
    """Hoja «Itinerancia». lectivas: contratadas en cada centro, lista de 2 o 3 enteros (0 = centro
    no usado); extra: lectivas de más en cada centro (0-2, como mucho 2 en total y solo donde hay
    contratadas). Devuelve None si las contratadas no suman un entero entre 2 y 18 o las de más no
    son válidas. Las de más restan B en su centro (si no llega, en los otros); C no cambia y D compensa
    en cada centro (lo restado allí − sus lectivas de más) para que la jornada sea la del contrato."""
    extra = list(extra) if extra else [0] * len(lectivas)
    L = sum(lectivas)
    if not (2 <= L <= j["lectivas"] and L == int(L)):
        return None
    if (len(extra) != len(lectivas) or any(e != int(e) or e < 0 for e in extra) or sum(extra) > j["max_de_mas"]
            or any(e > 0 and l <= 0 for e, l in zip(extra, lectivas))):
        return None
    horas_b, c_tot, d_tot, _ = bloques(L, resta, 0, j)
    n = len(lectivas)
    cuota = [horas_b * l / L for l in lectivas]
    entera = [int(x + 1e-9) for x in cuota]
    resto = [q - e for q, e in zip(cuota, entera)]
    sobrantes = horas_b - sum(entera)

    def clave(i):  # mayor = recibe antes la hora sobrante; empate → centro de número menor
        if lectivas[i] <= 0:
            return (-1,)
        return [(resto[i], lectivas[i], -i),
                (lectivas[i], resto[i], -i),
                (100 - lectivas[i], resto[i], -i),
                (i + 1 == adscripcion, resto[i], lectivas[i], -i)][criterio]

    b = entera[:]
    for i in sorted(range(n), key=clave, reverse=True)[:sobrantes]:
        b[i] += 1
    c = [red(c_tot * l / L) for l in lectivas]
    d = [red(d_tot * l / L) for l in lectivas]
    k = lectivas.index(max(lectivas))   # el de más lectivas (el primero si empatan) absorbe el minuto
    c[k] += c_tot - sum(c)
    d[k] += d_tot - sum(d)
    # Lectivas de más: se restan de B del centro donde se imparten. Si ese centro no tiene B
    # suficiente, el resto sale de los otros centros (el de más horas B primero; empate → número
    # menor), para que la jornada del docente sea la que toca. Si ni así llega, B queda en 0 y se avisa.
    quitado = [min(x, resta * e) for x, e in zip(b, extra)]
    pendiente = sum(resta * e for e in extra) - sum(quitado)
    b = [x - q for x, q in zip(b, quitado)]
    for i in sorted(range(n), key=lambda i: (-b[i], i)):
        q = min(b[i], pendiente)
        b[i] -= q
        quitado[i] += q
        pendiente -= q
    # D compensa en cada centro: + lo restado allí, − sus lectivas de más. Si un centro se quedara
    # por debajo de 0, lo que falta se quita del centro con más D (empate → número menor).
    d = [x + (q - e) * 60 for x, q, e in zip(d, quitado, extra)]
    deficit = sum(-x for x in d if x < 0)
    d = [max(0, x) for x in d]
    for i in sorted(range(n), key=lambda i: (-d[i], i)):
        q = min(d[i], deficit)
        d[i] -= q
        deficit -= q
    d_tot = sum(d)
    centros = []
    for i in range(n):
        if lectivas[i] <= 0:
            centros.append(None)
            continue
        r, f, g, o = PATRON_ITINERANTE[b[i]]
        li = lectivas[i] + extra[i]
        centros.append({
            "lectivas": lectivas[i], "de_mas": extra[i], "B_horas": b[i], "B_restado": quitado[i],
            "reunion_departamento": r, "atencion_familias": f, "guardia": g, "organizacion": o,
            "tutoria": 0,
            "C": hm(c[i]), "D": hm(d[i]),
            "total_AB": hm(li * 60 + b[i] * 60),
            "total": hm(li * 60 + b[i] * 60 + c[i] + d[i]),
        })
    Li = L + sum(extra)
    return {"lectivas_contratadas": L, "lectivas_totales": Li, "B_total": sum(b), "B_sin_restar": pendiente,
            "C_total": hm(c_tot),
            "D_total": hm(d_tot), "jornada_total": hm(Li * 60 + sum(b) * 60 + c_tot + d_tot), "centros": centros}


# (contratadas, criterio, centro de adscripción, resta por lectiva de más, lectivas de más)
SIN = [0, 0, 0]
CASOS = []
for crit in range(4):
    CASOS += [([14, 4, 0], crit, 1, 2, SIN), ([16, 1, 1], crit, 1, 2, [2, 0, 0]), ([6, 6, 6], crit, 2, 2, SIN),
              ([1, 1, 1], crit, 3, 2, SIN), ([17, 1, 0], crit, 1, 2, SIN), ([10, 8, 0], crit, 2, 2, SIN),
              ([1, 1, 0], crit, 2, 2, SIN), ([7, 7, 4], crit, 3, 2, SIN)]
CASOS += [([18, 0, 0], 0, 1, 2, SIN), ([0, 0, 18], 0, 1, 2, SIN), ([0, 9, 0], 3, 1, 2, SIN),
          ([18, 0, 0], 0, 1, 2, [1, 0, 0]), ([18, 0, 0], 0, 1, 2, [2, 0, 0]), ([9, 9, 0], 1, 1, 2, SIN),
          ([2, 2, 2], 2, 1, 2, SIN), ([16, 2, 0], 2, 1, 2, SIN), ([13, 4, 1], 3, 3, 2, SIN), ([1, 0, 0], 0, 1, 2, SIN),
          ([19, 0, 0], 0, 1, 2, SIN), ([21, 0, 0], 0, 1, 2, SIN), ([4.5, 4, 0], 0, 1, 2, SIN), ([12, 7, 2], 0, 1, 2, SIN)]
# Resta configurable (0-2 h por lectiva de más)
CASOS += [([18, 0, 0], 0, 1, 1, [1, 0, 0]), ([18, 0, 0], 0, 1, 1, [2, 0, 0]), ([18, 0, 0], 0, 1, 0, [1, 0, 0]),
          ([18, 0, 0], 0, 1, 0, [2, 0, 0]), ([14, 4, 0], 0, 1, 1, [0, 2, 0]), ([12, 6, 0], 2, 2, 0, [0, 2, 0]),
          ([10, 5, 3], 0, 1, 1, [0, 0, 2]), ([15, 3, 0], 3, 2, 0, [0, 2, 0])]
# Lectivas de más con contrato parcial; B no baja de 0; datos no válidos
CASOS += [([14, 0, 0], 0, 1, 2, [2, 0, 0]), ([14, 4, 0], 0, 1, 2, [1, 0, 0]), ([4, 0, 0], 0, 1, 2, [2, 0, 0]),
          ([6, 6, 0], 0, 1, 2, [0, 2, 0]), ([10, 5, 0], 1, 2, 1, [1, 1, 0]), ([8, 4, 2], 3, 3, 2, [0, 0, 1]),
          ([10, 0, 0], 0, 1, 2, [3, 0, 0]), ([10, 0, 0], 0, 1, 2, [0, 1, 0]), ([10, 5, 0], 0, 1, 2, [2, 1, 0])]


def fila(L, resta, extra=0, j=J0):
    """Fila de las tablas. L: lectivas de la tabla (2-20) o contratadas si extra > 0."""
    b, c, d = proporcional(L, resta, extra, j)
    hb, ca, dd, de_d = bloques(L, resta, extra, j)
    g, t, r, o = actividades_bloques(L, resta, extra, j)
    li = L + extra  # lectivas que imparte
    x = {"lectivas": L, "resta": resta, "B": hm(b), "C": hm(c), "D": hm(d), "total_AB": hm(li * 60 + b),
         "total": hm(li * 60 + b + c + d), "B_bloques": hb, "C_ajustado": hm(ca),
         "actividades": {"guardia": g, "tutoria": t, "reunion_departamento": r, "organizacion": o}}
    if de_d:
        x.update({"D_bloques": hm(dd), "C_de_D": de_d})
    if extra:
        x = {"de_mas": extra, "B_sin_restar": falta_b(L, resta, extra, j), **x}
    return x


# Perfiles inventados para probar la parte general: poco cómputo mensual (C se queda en 0 en bloques y
# lo que falta sale de D), y otra jornada lectiva (17) con 3 lectivas de más y compensación de 1 h.
PRUEBA = {
    "c_pequeno": {"lectivas": 18, "b": 7, "c": 20, "d": 420, "max_de_mas": 2, "resta_max": 2},
    "lectivas_17": {"lectivas": 17, "b": 6, "c": 150, "d": 405, "max_de_mas": 3, "resta_max": 1},
}


def tablas(j):
    """Tablas y casos de itinerancia de un perfil."""
    LC, M = j["lectivas"], j["max_de_mas"]
    rm = j["resta_max"]
    casos = [{"lectivas": l, "de_mas": e, "criterio": CRITERIOS[c], "adscripcion": a, "resta": min(r, rm),
              "esperado": itinerancia(l, c, a, min(r, rm), e, j)} for l, c, a, r, e in CASOS]
    return {
        "tabla_por_lectivas": [fila(L, rm, 0, j) for L in range(LC + M, 1, -1)],
        "tabla_19_20_otras_restas": [fila(L, r, 0, j) for r in range(rm) for L in range(LC + M, LC, -1)],
        "tabla_lectivas_de_mas": [fila(L, r, e, j) for L in (4, 6, 10, 14, 17) if L <= LC
                                  for e in range(1, M + 1) for r in range(rm, -1, -1)],
        "casos_itinerancia": casos,
    }


if __name__ == "__main__":
    viejo = tablas(J0)
    salida = os.path.join(os.path.dirname(os.path.abspath(__file__)), "casos.json")
    with open(salida, "w", encoding="utf-8") as f:
        json.dump({"_nota": "Generado por pruebas/referencia.py. Horas en h:mm; B en horas enteras. "
                            "Las claves de primer nivel son de la jornada de 37:30 (la del Excel); "
                            "«perfiles» tiene las de cada perfil.",
                   **viejo,
                   "patron_itinerante": {str(k): dict(zip(["reunion_departamento", "atencion_familias",
                                                           "guardia", "organizacion"], v))
                                         for k, v in PATRON_ITINERANTE.items()},
                   "perfiles": {k: {"jornada": j, **tablas(j)} for k, j in {**PERFILES, **PRUEBA}.items()}},
                  f, ensure_ascii=False, indent=1)
    for k, j in {**PERFILES, **PRUEBA}.items():
        t = tablas(j)
        print(f"{k}: {len(t['tabla_por_lectivas'])} filas, {len(t['tabla_19_20_otras_restas'])} con otras restas, "
              f"{len(t['tabla_lectivas_de_mas'])} con lectivas de más y {len(t['casos_itinerancia'])} casos")
    print("→", salida)
