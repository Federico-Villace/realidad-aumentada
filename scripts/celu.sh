#!/usr/bin/env bash
#
# Levanta el servidor estatico Y el tunel HTTPS de ngrok con un solo comando,
# y te imprime la URL lista para abrir en el celular.
#
# Por que hace falta el tunel: getUserMedia (la camara) solo funciona en un
# "secure context", o sea HTTPS o localhost. Tu IP de LAN es ninguna de las dos,
# asi que el navegador del celu te niega la camara sin decirte por que.
#
# Ctrl-C corta los dos procesos.

set -e
PUERTO="${PUERTO:-8080}"
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"

command -v ngrok >/dev/null 2>&1 || {
  echo "ngrok no esta instalado. Instalalo con: brew install ngrok" >&2
  exit 1
}

PID_SERVIDOR=""
PID_NGROK=""
limpiar() {
  [ -n "$PID_SERVIDOR" ] && kill "$PID_SERVIDOR" 2>/dev/null
  [ -n "$PID_NGROK" ]    && kill "$PID_NGROK" 2>/dev/null
  return 0
}
trap limpiar EXIT INT TERM

cd "$RAIZ"
python3 -m http.server "$PUERTO" --bind 127.0.0.1 >/dev/null 2>&1 &
PID_SERVIDOR=$!

ngrok http "$PUERTO" --log stdout >/dev/null 2>&1 &
PID_NGROK=$!

# La API local de ngrok publica la URL apenas el tunel queda arriba.
URL=""
INTENTO=0
while [ "$INTENTO" -lt 40 ]; do
  URL=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null | python3 -c '
import sys, json
try:
    tuneles = json.load(sys.stdin).get("tunnels", [])
except Exception:
    tuneles = []
print(next((t["public_url"] for t in tuneles if t.get("public_url", "").startswith("https")), ""))
' 2>/dev/null) || URL=""
  [ -n "$URL" ] && break
  INTENTO=$((INTENTO + 1))
  sleep 0.5
done

if [ -z "$URL" ]; then
  echo "El tunel no levanto. Fijate si tenes el authtoken cargado: ngrok config check" >&2
  exit 1
fi

printf '\n  \033[1;36m%s\033[0m\n' "$URL"
printf '  \033[2mAbri ese link en el celular. La primera vez ngrok te muestra\n'
printf '  una pantalla de advertencia: toca "Visit Site" y segui.\033[0m\n\n'
printf '  \033[2mEn la compu: http://127.0.0.1:%s\033[0m\n' "$PUERTO"
printf '  \033[2mCtrl-C para cortar los dos procesos.\033[0m\n\n'

wait "$PID_NGROK"
