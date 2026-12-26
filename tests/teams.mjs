// Run against a NEW isolated test database and a loopback production build only.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import pg from "pg";
import XLSX from "xlsx";
const base = process.env.APP_ORIGIN,
  secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(base) ||
  !process.env.DATABASE_URL?.includes("@127.0.0.1:") ||
  process.env.WAYPOINT_TEST !== "1"
)
  throw Error("Local isolated test only");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
let cookie = "",
  checks = 0;
const eq = (x, y) => {
  assert.equal(x, y);
  checks++;
};
const req = (path, method = "GET", data, extra = {}) =>
  fetch(base + path, {
    method,
    redirect: "manual",
    headers: {
      origin: base,
      cookie,
      ...(data ? { "content-type": "application/json" } : {}),
      ...extra,
    },
    body: data ? JSON.stringify(data) : undefined,
  });
const fleet = async () => (await (await req("/api/fleet")).json()).shares;
const invite = async (truck) => {
  const r = await req("/api/fleet", "POST", { truck });
  eq(r.status, 201);
  return await r.json();
};
let time = Math.floor(Date.now() / 1000);
const msg = {
  date: time,
  message_id: 8,
  chat: { type: "private", id: 1001 },
  from: { id: 1001, is_bot: false },
};
const point = { latitude: 34.1, longitude: -118.4, live_period: 3600 };
const send = async (i, p, edit = false) => {
  const res = await req(
    "/api/telegram",
    "POST",
    {
      update_id: i,
      [edit ? "edited_message" : "message"]: {
        ...msg,
        ...(edit ? { edit_date: time + 1 } : {}),
        ...p,
      },
    },
    { "x-telegram-bot-api-secret-token": secret, cookie: "" },
  );
  eq(res.status, 200);
  return res.json();
};
const link = (iv) => "/start " + new URL(iv.url).searchParams.get("start");
try {
  eq((await (await req("/api/health")).json()).mode, "connected");
  eq((await req("/")).status, 307);
  for (const path of [
    "/api/imports",
    "/api/aliases",
    "/api/imports/1",
    "/api/fleet",
  ])
    eq((await req(path)).status, 401);
  eq((await req("/api/telegram", "POST", {})).status, 403);
  const password = randomUUID();
  const endpoint = async (fields, expected = 303) => {
    const res = await fetch(base + "/api/session", {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: new URLSearchParams(fields),
    });
    eq(res.status, expected);
    return res.headers.get("set-cookie")?.split(";")[0] || "";
  };
  const admin = await endpoint({
    mode: "platform",
    key: process.env.PLATFORM_ADMIN_KEY,
  });
  const act = async (auth, url, data, expected = 200) => {
    const r = await req("/api/" + url, data ? "POST" : "GET", data, {
      cookie: auth,
    });
    const j = await r.json();
    if (r.status !== expected) console.log(url, r.status, j.error);
    eq(r.status, expected);
    return j;
  };
  const create = async (slug, state = "active") =>
    act(admin, "admin", {
      action: "create",
      slug,
      name: slug + " Transport",
      state,
      owner: "owner@example.test",
      plan: "Operations",
      cents: 24900,
      through: "2099-12-31",
    });
  const accept = async (j) =>
    endpoint({ mode: "join", token: j.link.token, password });
  const ca = await create("north"),
    cb = await create("south", "trial");
  const a = await accept(ca),
    b = await accept(cb);
  eq(await accept(ca), "");
  eq((await act(admin, "admin")).companies.length, 2);
  await act(admin, "imports", null, 403);
  await act(a, "admin", null, 403);
  await act(
    a,
    "team",
    { action: "invite", role: "Owner", email: "other@example.test" },
    400,
  );
  const dispatcher = await accept(
    await act(a, "team", {
      action: "invite",
      role: "Dispatcher",
      email: "dispatch@example.test",
    }),
  );
  const manager = await accept(
    await act(a, "team", {
      action: "invite",
      role: "Manager",
      email: "manager@example.test",
    }),
  );
  await act(dispatcher, "team", null, 403);
  await act(manager, "team", null, 403);
  const members = (await act(a, "team")).members,
    person = members.find((m) => m.role === "Dispatcher");
  eq(members.length, 3);
  await act(b, "team", { action: "disable", id: person.id }, 404);
  await act(
    a,
    "team",
    { action: "disable", id: members.find((m) => m.role === "Owner").id },
    404,
  );
  const filename = "North-only-" + randomUUID();
  const batch = await act(
    dispatcher,
    "imports",
    {
      companyId: cb.id,
      headers: ["Driver"],
      rows: [{ Driver: "Test" }],
      fileName: filename,
    },
    201,
  );
  const path = "/api/imports/" + batch.batch.id;
  cookie = b;
  eq((await req(path)).status, 404);
  eq((await req(path, "DELETE")).status, 404);
  eq((await act(b, "imports")).history.length, 0);
  eq((await (await req("/")).text()).includes(filename), false);
  eq((await req(path, "DELETE", null, { cookie: dispatcher })).status, 403);
  eq((await req(path, "GET", null, { cookie: manager })).status, 200);
  eq(
    (await req(path, "GET", null, { cookie: manager, "x-workspace": cb.id }))
      .status,
    409,
  );
  eq((await req(path, "DELETE", null, { cookie: manager })).status, 200);
  const mapping = { header: "Run", field: "driver" };
  await act(dispatcher, "aliases", mapping, 403);
  await act(manager, "aliases", mapping);
  await act(b, "aliases", { ...mapping, field: "mode" });
  eq((await act(a, "aliases")).aliases.run, "driver");
  eq((await act(b, "aliases")).aliases.run, "mode");
  // Check actual row-level policies independently of the application filters.
  eq((await db.query("SELECT * FROM teams.column_aliases")).rowCount, 0);
  await db.query("BEGIN");
  await db.query("SELECT set_config('waypoint.company',$1,true)", [ca.id]);
  eq((await db.query("SELECT * FROM teams.column_aliases")).rowCount, 1);
  eq(
    (
      await db.query("DELETE FROM teams.column_aliases WHERE company_id=$1", [
        cb.id,
      ])
    ).rowCount,
    0,
  );
  await db.query("COMMIT");
  eq((await db.query("SELECT * FROM teams.column_aliases")).rowCount, 0);
  await act(a, "team", { action: "role", id: person.id, role: "Manager" });
  await act(dispatcher, "imports", null, 401);
  const promoted = await endpoint({
    slug: "north",
    email: "dispatch@example.test",
    password,
  });
  await act(promoted, "aliases", mapping);
  await act(a, "team", { action: "disable", id: person.id });
  await act(promoted, "imports", null, 401);
  eq(
    await endpoint({ slug: "north", email: "dispatch@example.test", password }),
    "",
  );
  const reset = await act(a, "team", { action: "reset", id: person.id });
  eq(!!(await accept(reset)), true);
  const saveOrg = async (org, changes, expected = 200) =>
    act(admin, "admin", { ...org, ...changes, action: "save" }, expected);
  const findOrg = async (id) =>
    (await act(admin, "admin")).companies.find((o) => o.id === id);
  const before = await findOrg(cb.id);
  cookie = b;
  const bs = await invite("same");
  cookie = a;
  const as = await invite("same");
  eq((await fleet()).length, 1);
  await req("/api/fleet", "DELETE", { id: bs.id });
  eq((await act(b, "fleet")).shares.length, 1);
  await req("/api/fleet", "DELETE", { id: as.id });
  const outstanding = await act(b, "team", {
    action: "invite",
    role: "Manager",
    email: "pending@example.test",
  });
  await saveOrg(before, { state: "suspended" });
  await saveOrg(before, { state: "active" }, 409);
  await act(b, "imports", null, 401);
  eq(
    await endpoint({ slug: "south", email: "owner@example.test", password }),
    "",
  );
  await saveOrg(await findOrg(cb.id), {
    state: "active",
    plan: "Essential",
    cents: 14900,
  });
  eq(await accept(outstanding), "");
  const renewed = await endpoint({
    slug: "south",
    email: "owner@example.test",
    password,
  });
  await act(renewed, "fleet", null, 403);
  await act(renewed, "imports");
  await db.query(
    "UPDATE teams.companies SET through='2020-01-01' WHERE id=$1",
    [cb.id],
  );
  eq((await findOrg(cb.id)).effective, "expired");
  await act(renewed, "imports", null, 403);
  await saveOrg(await findOrg(cb.id), {
    state: "active",
    plan: "Operations",
    through: "2099-12-31",
  });
  await act(renewed, "imports", null, 401);
  const south = await endpoint({
    slug: "south",
    email: "owner@example.test",
    password,
  });
  eq((await act(south, "fleet")).shares.length, 0);
  const newLink = await act(admin, "admin", {
    action: "ownerLink",
    id: cb.id,
    version: (await findOrg(cb.id)).version,
  });
  await act(south, "imports", null, 401);
  eq(!!(await accept(newLink)), true);
  cookie = a;
  await db.query("SELECT set_config('waypoint.company',$1,false)", [ca.id]);
  eq(
    (
      await req(
        "/api/fleet",
        "POST",
        { truck: "T1" },
        { origin: "https://invalid.example" },
      )
    ).status,
    403,
  );
  eq((await req("/")).status, 200);
  eq((await req("/pricing")).status, 404);
  const f = new FormData(),
    book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      ["Driver", "Miles"],
      ["Test", 30],
    ]),
    "Week",
  );
  f.set(
    "file",
    new Blob([XLSX.write(book, { bookType: "xlsx", type: "buffer" })]),
    "test.xlsx",
  );
  const parsed = await fetch(base + "/api/parse", {
    method: "POST",
    headers: { cookie, origin: base },
    body: f,
  });
  eq(parsed.status, 200);
  eq((await parsed.json()).matrix[1][1], "30");
  const fileName = randomUUID();
  const saved = await req("/api/imports", "POST", {
    headers: ["Truck"],
    rows: [{ Truck: "B7" }],
    fileName,
    layout: "records",
  });
  eq(saved.status, 201);
  const bid = (await saved.json()).batch.id;
  eq(
    (await (await req("/api/imports/" + bid)).json()).batch.rows[0].Truck,
    "B7",
  );
  eq((await req("/api/imports/" + bid, "DELETE")).status, 200);
  msg.date = time = Math.floor(Date.now() / 1000);
  const iv = await invite("tx-103");
  eq((await req("/api/fleet", "POST", { truck: "TX-103" })).status, 409);
  await send(1, { text: link(iv), chat: { id: 1001, type: "group" } });
  eq((await fleet())[0].status, "Invited");
  await send(2, { text: link(iv) });
  eq((await fleet())[0].status, "Waiting");
  eq((await send(3, { text: link(iv) })).text.startsWith("Invite used"), true);
  await send(4, { location: { latitude: 1, longitude: 1 } });
  eq((await fleet())[0].latitude, null);
  await send(5, {
    location: point,
    from: { id: 1044 },
    chat: { id: 1044, type: "private" },
  });
  await send(6, { location: point, forward_origin: { type: "user" } });
  await send(7, { location: { ...point, latitude: 180 } });
  eq((await fleet())[0].latitude, null);
  await send(8, { location: point });
  eq((await fleet())[0].status, "Recent");
  eq(
    (await (await req("/api/fleet", "GET", null, { cookie: manager })).json())
      .shares[0].latitude,
    34.1,
  );
  await send(10, { location: { ...point, latitude: 35 } }, true);
  await send(9, { location: point }, true);
  await send(11, { message_id: 777, location: point }, true);
  eq((await fleet())[0].latitude, 35);
  await db.query(
    "UPDATE teams.shares SET observed_at=now()-interval '6 minutes' WHERE id=$1",
    [iv.id],
  );
  eq((await fleet())[0].status, "Stale");
  await send(12, { location: { latitude: 35, longitude: -118 } }, true);
  eq((await fleet()).length, 0);
  const iv2 = await invite("T2");
  await send(13, { text: link(iv2) });
  await send(14, { location: { ...point, live_period: 2147483647 } });
  eq(Date.parse((await fleet())[0].expires_at) / 1000 - time, 43200);
  await send(15, { text: "/stop" });
  eq((await fleet()).length, 0);
  await send(16, { location: point }, true);
  eq((await fleet()).length, 0);
  const iv3 = await invite("T3");
  await db.query(
    "UPDATE teams.shares SET expires_at=now()-interval '1 minute' WHERE id=$1",
    [iv3.id],
  );
  eq((await fleet()).length, 0);
  const iv4 = await invite("T4");
  eq((await req("/api/fleet", "DELETE", { id: iv4.id })).status, 200);
  eq((await fleet()).length, 0);
  eq(
    (
      await req(
        "/api/imports",
        "POST",
        { headers: ["Truck"], rows: [{ Truck: "B7" }] },
        { cookie: b, "x-workspace": ca.id },
      )
    ).status,
    401,
  );
  eq(
    (
      await req(
        "/api/imports",
        "POST",
        { headers: ["Truck"], rows: [{ Truck: "B7" }] },
        { cookie: a, "x-workspace": cb.id },
      )
    ).status,
    409,
  );
  const legacy = await create("history", "trial");
  const dest = await accept(legacy);
  await db.query(
    await readFile(new URL("../scripts/pilot.sql", import.meta.url), "utf8"),
  );
  await db.query(`INSERT INTO public.import_batches(file_name,row_count,column_count,headers,mapping,rows) VALUES ('legacy',1,1,'["Truck"]','{}','[{"Truck":"OLD"}]');
  INSERT INTO public.column_aliases(alias_key,header,field) VALUES('old','Old','driver')`);
  eq((await act(dest, "imports")).history.length, 0);
  const copy = (slug, confirm = slug) =>
    execFileSync(
      process.execPath,
      ["scripts/migrate-pilot.mjs", slug, "--confirm-owner=" + confirm],
      { stdio: "pipe" },
    );
  assert.throws(() => copy("history", "north"));
  assert.throws(() => copy("north"));
  copy("history");
  assert.throws(() => copy("history"));
  eq((await act(dest, "imports")).history[0].fileName, "legacy");
  eq((await act(dest, "aliases")).aliases.old, "driver");
  eq((await act(a, "imports")).history.length, 0);
  eq((await act(a, "aliases")).aliases.old, undefined);
  eq(
    (await db.query("SELECT count(*)::int AS n FROM public.import_batches"))
      .rows[0].n,
    1,
  );
  console.log(checks, "integration assertions passed");
} finally {
  await db.end();
}
