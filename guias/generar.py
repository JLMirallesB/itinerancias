"""Genera los PDF de la guía de cada jornada oficial (guias/guia-jornada-<id>-<idioma>.pdf).

Sirve la web en local y la imprime con Chrome sin ventana (headless), desde la vista
#guia?j=<id>&resta=2&lang=<idioma>&serie=1: la misma que el botón «Ver e imprimir» de Tablas,
con la resta de 2 h y la guía de desglose de serie. Vuelve a ejecutarlo cuando cambie el cálculo,
los textos o la versión, y si se añade una jornada (y en GUIAS de app/app.js).

    python3 guias/generar.py
"""
import functools
import http.server
import os
import subprocess
import tempfile
import threading

JORNADAS = ["2027", "2026"]
IDIOMAS = ["es", "va"]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


manejador = functools.partial(Callado, directory=raiz)
servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), manejador)
threading.Thread(target=servidor.serve_forever, daemon=True).start()
puerto = servidor.server_address[1]

with tempfile.TemporaryDirectory() as perfil:
    for j in JORNADAS:
        for idioma in IDIOMAS:
            salida = os.path.join(raiz, "guias", f"guia-jornada-{j}-{idioma}.pdf")
            url = f"http://127.0.0.1:{puerto}/#guia?j={j}&resta=2&lang={idioma}&serie=1"
            subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run",
                            f"--user-data-dir={perfil}", "--no-pdf-header-footer",
                            "--virtual-time-budget=8000", f"--print-to-pdf={salida}", url],
                           check=True, capture_output=True)
            print("→", os.path.relpath(salida, raiz))
servidor.shutdown()
