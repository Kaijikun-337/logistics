// Local operator command only. Keep the bot token off the web service.
const {
  APP_ORIGIN: origin,
  TELEGRAM_BOT_USERNAME: username,
  TELEGRAM_BOT_TOKEN: token,
  TELEGRAM_WEBHOOK_SECRET: secret,
} = process.env;
if (
  !origin ||
  new URL(origin).origin !== origin ||
  !origin.startsWith("https://") ||
  !token ||
  !username ||
  !/^[A-Za-z0-9_-]{32,128}$/.test(secret || "") ||
  secret === process.env.PLATFORM_ADMIN_KEY
)
  throw Error(
    "Check HTTPS origin (no trailing slash), bot username, token and separate webhook secret.",
  );
async function call(method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res?.ok) throw Error(method + " failed. Check bot setup.");
  const data = await res.json();
  if (!data.ok) throw Error(method + " rejected.");
  return data.result;
}
const me = await call("getMe");
if (me.username.toLowerCase() !== username.toLowerCase())
  throw Error("Token does not match bot username.");
const target = origin + "/api/telegram";
const existing = await call("getWebhookInfo");
if (existing.url && existing.url !== target)
  throw Error("Bot already has another webhook. Use a dedicated bot.");
await call("setWebhook", {
  url: target,
  secret_token: secret,
  allowed_updates: ["message", "edited_message"],
  max_connections: 1,
});
const after = await call("getWebhookInfo");
if (after.url !== target) throw Error("Could not verify webhook");
console.log("Webhook registered. Test a private share and /stop.");
