// Genera las claves para notificaciones push. Ejecútalo UNA vez: si las cambias, todos deberán activar los avisos de nuevo.
import { createECDH, randomBytes } from "node:crypto";
const c = createECDH("prime256v1");
c.generateKeys();
const privada = Buffer.concat([Buffer.alloc(32), c.getPrivateKey()]).subarray(-32).toString("base64url");
console.log(`NEXT_PUBLIC_VAPID_PUBLICA y VAPID_PUBLICA:\n${c.getPublicKey().toString("base64url")}\n\nVAPID_PRIVADA (secreta):\n${privada}\n\nPUSH_CLAVE (secreta):\n${randomBytes(32).toString("hex")}`);
