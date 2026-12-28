# Página de prueba: envía el sticker a la app como lo hace la web real.
import base64, sys
img = base64.b64encode(open(sys.argv[1], "rb").read()).decode()
print(f'''<!doctype html><meta name=viewport content="width=device-width">
<body style="background:#111;margin:0"><button style="width:100%;height:60vh;font-size:32px" onclick="window.webkit.messageHandlers.historia.postMessage({{img:'{img}'}})">COMPARTIR</button>''')
