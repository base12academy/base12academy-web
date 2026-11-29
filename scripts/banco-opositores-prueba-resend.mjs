const name = "banco-opositores-prueba-resend-20261129";
if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== name) {
  throw new Error("[banco-resend-test] Solo puede ejecutarse en la vista previa aislada");
}
const key = process.env.RESEND_API_KEY?.trim();
const from = process.env.RESEND_FROM_EMAIL?.trim();
if (!key || !from) {
  throw new Error("[banco-resend-test] Faltan variables de Resend en Preview, sin envío");
}
const api = "https://api.resend.com/emails";
const auth = { Authorization: "Bearer " + key };
const sent = await fetch(api, {
  method: "POST",
  signal: AbortSignal.timeout(12_000),
  headers: { ...auth, "Content-Type": "application/json", "Idempotency-Key": "base12-banco-opositores-test-20261129-v1" },
  body: JSON.stringify({
    from,
    to: ["delivered@resend.dev"],
    subject: "Banco de Opositores · Prueba aislada de entrega",
    html: "<p>Mensaje sintético para el simulador oficial de Resend. Sin datos de cuentas ni convocatorias.</p>",
  }),
});
const accepted = await sent.json().catch(() => null);
if (!sent.ok || typeof accepted?.id !== "string" || !/^[a-f0-9-]{36}$/i.test(accepted.id)) {
  throw new Error("[banco-resend-test] Resend rechazó la prueba HTTP " + sent.status);
}
console.log("[banco-resend-test] accepted=" + accepted.id);
const events = new Set(["sent","delivered","delivery_delayed","bounced","complained","failed","suppressed","queued"]);
for (const delay of [0, 1500, 3000, 5000]) {
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));
  const item = await fetch(api + "/" + accepted.id, { headers: auth, signal: AbortSignal.timeout(8000) });
  if (!item.ok) {
    console.log("[banco-resend-test] estado de entrega no accesible HTTP " + item.status);
    break;
  }
  const data = await item.json().catch(() => null);
  const event = events.has(data?.last_event) ? data.last_event : "unknown";
  console.log("[banco-resend-test] last_event=" + event);
  if (event === "delivered") break;
  if (["bounced","complained","failed","suppressed"].includes(event)) throw new Error("[banco-resend-test] Evento final " + event);
}
