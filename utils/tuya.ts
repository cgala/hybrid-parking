// lib/tuya.ts
// Cliente minimo de la API de Tuya (modo simple, credenciales del proyecto).
// Lo comparten todas las rutas: token, firma y consultas.
import crypto from "crypto";

const HOST = process.env.TUYA_HOST || "https://openapi.tuyaus.com";
const ACCESS_ID = process.env.TUYA_ACCESS_ID!;
const ACCESS_SECRET = process.env.TUYA_ACCESS_SECRET!;

const EMPTY_BODY_HASH = crypto.createHash("sha256").update("").digest("hex");

function hmac(str: string) {
  return crypto.createHmac("sha256", ACCESS_SECRET).update(str, "utf8").digest("hex").toUpperCase();
}
function stringToSign(method: string, path: string) {
  return [method, EMPTY_BODY_HASH, "", path].join("\n");
}
// Tuya exige la query ordenada alfabeticamente en la firma.
function buildPath(basePath: string, params?: Record<string, string>) {
  if (!params || Object.keys(params).length === 0) return basePath;
  const query = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return `${basePath}?${query}`;
}

// Cache del token en memoria (dura ~2h; lo renovamos 1 min antes)
const g = globalThis as any;
g.__tuyaToken ??= null as null | { token: string; exp: number };

export async function getToken(): Promise<string> {
  if (g.__tuyaToken && Date.now() < g.__tuyaToken.exp) return g.__tuyaToken.token;
  const path = "/v1.0/token?grant_type=1";
  const t = Date.now().toString();
  const sign = hmac(ACCESS_ID + t + stringToSign("GET", path));
  const res = await fetch(HOST + path, {
    headers: { client_id: ACCESS_ID, sign, t, sign_method: "HMAC-SHA256" },
  });
  const json = await res.json();
  if (!json.success) throw new Error("Token fallo: " + JSON.stringify(json));
  g.__tuyaToken = {
    token: json.result.access_token,
    exp: Date.now() + (json.result.expire_time - 60) * 1000,
  };
  return g.__tuyaToken.token;
}

export async function tuyaGet(basePath: string, params?: Record<string, string>) {
  const token = await getToken();
  const path = buildPath(basePath, params);
  const t = Date.now().toString();
  const sign = hmac(ACCESS_ID + token + t + stringToSign("GET", path));
  const res = await fetch(HOST + path, {
    headers: { client_id: ACCESS_ID, access_token: token, sign, t, sign_method: "HMAC-SHA256" },
  });
  const json = await res.json();
  if (!json.success) throw new Error(`${basePath} fallo: ` + JSON.stringify(json));
  return json.result;
}

// ---------- Consultas de alto nivel ----------

/** Dispositivos de una cuenta Smart Life vinculada al proyecto (por su UID). */
export async function getUserDevices(uid: string) {
  const result = await tuyaGet(`/v1.0/users/${uid}/devices`);
  // Normalizamos a lo que nos importa
  return (result as any[]).map((d) => ({
    device_id: d.id,
    nombre: d.name,
    producto: d.product_name,
    categoria: d.category,
    online: d.online,
  }));
}

/** Estado en vivo (potencia, voltaje, corriente) con escalas aplicadas. */
export async function getDeviceStatus(deviceId: string) {
  const status = await tuyaGet(`/v1.0/iot-03/devices/${deviceId}/status`);
  const dp = Object.fromEntries((status as any[]).map((s) => [s.code, s.value]));
  return {
    encendido: dp.switch_1,
    corriente_mA: dp.cur_current,
    potencia_W: (dp.cur_power ?? 0) / 10,
    voltaje_V: (dp.cur_voltage ?? 0) / 10,
  };
}

/** Consumo en kWh (hoy / mes / total), misma fuente que la app. Requiere "Beta APIs". */
export async function getEnergyStats(deviceId: string) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const ym = `${d.getFullYear()}${p(d.getMonth() + 1)}`;
  const ymd = `${ym}${p(d.getDate())}`;
  const base = `/v1.0/devices/${deviceId}/statistics`;
  const [total, dias, meses] = await Promise.all([
    tuyaGet(`${base}/total`, { code: "add_ele" }),
    tuyaGet(`${base}/days`, { code: "add_ele", start_day: ymd, end_day: ymd }),
    tuyaGet(`${base}/months`, { code: "add_ele", start_month: ym, end_month: ym }),
  ]);
  return {
    hoy: Number(dias.days?.[ymd] ?? 0),
    mes: Number(meses.months?.[ym] ?? 0),
    total: Number(total.total ?? 0),
  };
}

// ---------- Comandos (POST firmado) ----------
// Para POST, la cadena a firmar lleva el SHA-256 del cuerpo JSON
// (ver docs/tuya-handoff/CONTEXTO-TUYA.md §5.1).

export async function tuyaPost(basePath: string, body: Record<string, unknown>) {
  const token = await getToken();
  const bodyStr = JSON.stringify(body);
  const bodyHash = crypto.createHash("sha256").update(bodyStr, "utf8").digest("hex");
  const t = Date.now().toString();
  const sign = hmac(ACCESS_ID + token + t + ["POST", bodyHash, "", basePath].join("\n"));
  const res = await fetch(HOST + basePath, {
    method: "POST",
    headers: {
      client_id: ACCESS_ID,
      access_token: token,
      sign,
      t,
      sign_method: "HMAC-SHA256",
      "Content-Type": "application/json",
    },
    body: bodyStr,
  });
  const json = await res.json();
  if (!json.success) throw new Error(`${basePath} fallo: ` + JSON.stringify(json));
  return json.result;
}

/** Enciende o apaga el punto de carga (switch_1). UC-T2, T4, T5. */
export async function sendCommand(deviceId: string, encender: boolean) {
  return tuyaPost(`/v1.0/iot-03/devices/${deviceId}/commands`, {
    commands: [{ code: "switch_1", value: encender }],
  });
}

/** Historial para el grafico (UC-T6): por dia del mes en curso y por mes del año. */
export async function getEnergyHistory(deviceId: string) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const anio = d.getFullYear();
  const ym = `${anio}${p(d.getMonth() + 1)}`;
  const base = `/v1.0/devices/${deviceId}/statistics`;

  const [dias, meses] = await Promise.all([
    tuyaGet(`${base}/days`, { code: "add_ele", start_day: `${ym}01`, end_day: `${ym}${p(d.getDate())}` }),
    tuyaGet(`${base}/months`, { code: "add_ele", start_month: `${anio}01`, end_month: ym }),
  ]);

  // Tuya devuelve objetos { "20261118": "0.28" }: los ordenamos por clave
  const porDia = Object.entries((dias.days ?? {}) as Record<string, string>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, kwh]) => ({
      etiqueta: `${fecha.slice(6, 8)}/${fecha.slice(4, 6)}`, // DD/MM
      kwh: Number(kwh),
    }));
  const porMes = Object.entries((meses.months ?? {}) as Record<string, string>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, kwh]) => ({
      etiqueta: `${mes.slice(4, 6)}/${mes.slice(2, 4)}`, // MM/AA
      kwh: Number(kwh),
    }));

  return { porDia, porMes };
}
