"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RouteMark } from "@/components/icons";
type Share = {
  id: string;
  truck: string;
  status: "Invited" | "Waiting" | "Recent" | "Stale";
  latitude: number | null;
  longitude: number | null;
  observed_at: string | null;
  expires_at: string;
};
type Invitation = {
  truck: string;
  url: string;
  id: string;
  expires_at: string;
};
const samples: Share[] = [
  {
    id: "a",
    truck: "TX-103",
    latitude: 32.78,
    longitude: -96.8,
    status: "Recent",
    observed_at: null,
    expires_at: "",
  },
  {
    id: "b",
    truck: "IL-208",
    latitude: 41.88,
    longitude: -87.63,
    status: "Recent",
    observed_at: null,
    expires_at: "",
  },
  {
    id: "c",
    truck: "AZ-511",
    latitude: 35.2,
    longitude: -111.65,
    status: "Stale",
    observed_at: null,
    expires_at: "",
  },
  {
    id: "d",
    truck: "CA-024",
    latitude: null,
    longitude: null,
    status: "Waiting",
    observed_at: null,
    expires_at: "",
  },
];
const clock = (stamp: string) =>
  new Date(stamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
const label = (s: Share) =>
  s.status === "Invited"
    ? "Invited"
    : s.status === "Waiting"
      ? "Awaiting share"
      : s.status === "Recent"
        ? "Recent"
        : "Stale";
function position(s: Share) {
  if (s.longitude === null || s.latitude === null) return null;
  const x = ((s.longitude + 126) * 15) / 930,
    y = ((51 - s.latitude) * 19) / 532;
  return x > 0 && x < 1 && y > 0 && y < 1
    ? { left: x * 100 + "%", top: y * 100 + "%" }
    : null;
}
export function Fleet({
  demo,
  signedIn,
  company,
  name,
}: {
  demo: boolean;
  signedIn: boolean;
  company?: string;
  name?: string;
}) {
  const [rows, setRows] = useState<Share[]>(demo ? samples : []);
  const [selected, setSelected] = useState<string | null>(null);
  const [invite, setInvite] = useState<Invitation | null>(null);
  const [truck, setTruck] = useState("");
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState(0);
  const offset = useRef(0);
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    if (demo || document.hidden) return;
    const ticket = ++seq.current;
    try {
      const r = await fetch("/api/fleet", {
        headers: { "x-workspace": company ?? "" },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (ticket !== seq.current) return;
      if ([401, 403, 409].includes(r.status)) {
        location.replace("/login");
        return;
      }
      if (!r.ok) throw Error();
      const j = await r.json();
      if (ticket !== seq.current) return;
      offset.current = j.serverTime - Date.now();
      setTime(j.serverTime);
      setRows(j.shares);
      setInvite((old) =>
        j.shares.some((s: Share) => s.id === old?.id && s.status === "Invited")
          ? old
          : null,
      );
      setOffline(false);
    } catch {
      if (ticket === seq.current) {
        setOffline(true);
        setRows([]);
        setInvite(null);
      }
    }
  }, [demo, company]);
  useEffect(() => {
    if (demo) return;
    const first = setTimeout(refresh, 0);
    const tick = setInterval(() => setTime(Date.now() + offset.current), 1000);
    const poll = setInterval(refresh, 30000);
    const visibility = () => {
      ++seq.current;
      setRows([]);
      setInvite(null);
      if (!document.hidden) void refresh();
    };
    window.addEventListener("pageshow", visibility);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
      clearInterval(poll);
      window.removeEventListener("pageshow", visibility);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [refresh, demo]);
  async function change(id?: string) {
    if (busy || demo) return;
    if (id && !window.confirm("End this session and remove the last position?"))
      return;
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const r = await fetch("/api/fleet", {
        method: id ? "DELETE" : "POST",
        headers: {
          "x-workspace": company ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(id ? { id } : { truck }),
        signal: AbortSignal.timeout(15000),
      });
      const j = await r.json();
      if (!r.ok) {
        setError(j.error || "Could not change session.");
        return;
      }
      ++seq.current;
      if (!id) {
        setInvite(j);
        setTruck("");
      } else setInvite((old) => (old?.id === id ? null : old));
      await refresh();
    } catch {
      setError("Connection failed. Refresh before trying again.");
    } finally {
      setBusy(false);
    }
  }
  const current = demo
    ? rows
    : rows
        .filter((r) => Date.parse(r.expires_at) > time)
        .map((s) =>
          s.observed_at && time - Date.parse(s.observed_at) > 300000
            ? { ...s, status: "Stale" as const }
            : s,
        );
  const focus = current.find((s) => s.id === selected);
  const count = (state: string) =>
    current.filter((s) => s.status === state).length;
  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-8">
      <header className="flex items-center justify-between border-b border-line py-5 text-sm font-medium">
        <Link href="/" className="flex items-center gap-2 text-brand">
          <RouteMark className="h-6 w-6" />
          {name || "Waypoint"} / Intake
        </Link>
        <div className="flex items-center gap-4">
          {!demo && (
            <button
              className="cursor-pointer text-brand"
              onClick={() => void refresh()}
            >
              Refresh
            </button>
          )}
          {signedIn && (
            <form method="post" action="/api/session">
              <button name="logout" value="1" className="cursor-pointer">
                Sign out
              </button>
            </form>
          )}
        </div>
      </header>
      <div className="my-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-bold tracking-[0.2em] text-brand uppercase">
            Telegram Live Location
          </p>
          <h1 className="text-4xl font-semibold tracking-tight">Live fleet</h1>
        </div>
        <p className="text-sm text-ink-soft">
          {count("Recent")} recent · {count("Stale")} stale ·{" "}
          {count("Invited") + count("Waiting")} pending
        </p>
      </div>
      {demo ? (
        <p className="mb-4 rounded-xl bg-amber-100 p-4 text-sm">
          Preview only · Fictional positions. Connect PostgreSQL and configure
          Telegram to invite drivers.
        </p>
      ) : (
        <form
          className="mb-5 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void change();
          }}
        >
          <input
            aria-label="Truck number"
            placeholder="Truck # e.g. TX-103"
            value={truck}
            onChange={(e) => setTruck(e.target.value)}
            required
            maxLength={25}
            className="min-w-0 rounded-xl border border-line bg-white px-4 py-3 text-sm"
          />
          <button
            disabled={busy || !!invite}
            className="cursor-pointer rounded-xl bg-brand px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
          >
            Create driver link
          </button>
          <span className="text-xs text-ink-soft">
            Private, one use · Expires in 15 min
          </span>
        </form>
      )}
      {invite && Date.parse(invite.expires_at) > time && (
        <div className="mb-4 rounded-xl border border-line bg-white p-4 text-sm">
          <p>
            Send only to the verified driver of <strong>{invite.truck}</strong>{" "}
            before {clock(invite.expires_at)}. Copy before leaving this tab.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <input
              aria-label="Driver link"
              className="min-w-0 grow rounded border border-line px-2 py-2"
              readOnly
              value={invite.url}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              className="cursor-pointer font-semibold text-brand"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(invite.url);
                  setCopied(true);
                } catch {
                  setError("Select the link and copy it manually.");
                }
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <button className="cursor-pointer" onClick={() => setInvite(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      {(error || offline) && (
        <p role="alert" className="mb-4 text-red-700">
          {error || "Connection lost. Positions hidden until reconnect."}
        </p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[1.8fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between p-4 text-sm">
            <h2 className="font-semibold">Contiguous US</h2>
            <span className="text-xs text-ink-soft">
              {demo ? "Sample view" : "Refreshes every 30s"}
            </span>
          </div>
          <div
            role="group"
            aria-label="Fleet overview map"
            className="relative aspect-[930/532] bg-[#cfe5e5] bg-cover"
            style={{ backgroundImage: "url(/dispatch-map.svg)" }}
          >
            {current.map((s) => {
              const at = position(s);
              return at ? (
                <button
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  style={at}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-white px-2 py-1 text-[10px] font-semibold text-white shadow-md ${s.status === "Recent" ? "bg-brand" : "bg-[#98440c]"} ${focus?.id === s.id ? "z-10 ring-2 ring-ink" : ""}`}
                >
                  {s.truck}
                </button>
              ) : null;
            })}
          </div>
          <p className="p-4 text-xs leading-5 text-ink-soft">
            Positions come from drivers’ phones. Orange means no update for over
            5 minutes. Select a unit for details. Map boundaries © US Census
            Bureau, via us-atlas.
          </p>
        </section>
        <section className="rounded-2xl border border-line bg-white shadow-card">
          <h2 className="p-4 font-semibold">
            Units <span className="text-muted">/ {current.length}</span>
          </h2>
          {!current.length && (
            <p className="border-t border-line p-5 text-sm text-ink-soft">
              {offline
                ? "Offline"
                : time
                  ? "Create a link and send it privately to a driver. Ask them to share only when parked."
                  : "Loading sessions…"}
            </p>
          )}
          {current.map((s) => (
            <div className="border-t border-line" key={s.id}>
              <button
                aria-expanded={selected === s.id}
                className="flex w-full cursor-pointer items-center justify-between p-4 text-left hover:bg-brand-soft"
                onClick={() => setSelected(selected === s.id ? null : s.id)}
              >
                <span className="font-semibold">
                  {s.truck}
                  <span className="mt-1 block text-xs font-normal text-ink-soft">
                    {s.observed_at
                      ? clock(s.observed_at)
                      : demo
                        ? "Sample"
                        : s.status === "Invited"
                          ? "Link created"
                          : "Driver linked"}
                  </span>
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${s.status === "Recent" ? "bg-brand-soft text-brand" : s.status === "Stale" ? "bg-amber-100 text-amber-900" : "bg-canvas"}`}
                >
                  {label(s)} ▾
                </span>
              </button>
              {selected === s.id && (
                <div className="space-y-2 px-4 pb-4 text-sm">
                  {s.latitude !== null && s.longitude !== null && (
                    <>
                      <p className="num">
                        {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}{" "}
                        {!position(s) && "· Outside overview"}
                      </p>
                      <a
                        className="block font-semibold text-brand underline"
                        href={`https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Send point to Google Maps ↗
                      </a>
                    </>
                  )}
                  {!demo && (
                    <>
                      <p className="text-xs text-ink-soft">
                        Expires {clock(s.expires_at)}
                      </p>
                      <button
                        disabled={busy}
                        className="cursor-pointer text-red-700"
                        onClick={() => void change(s.id)}
                      >
                        End session
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
      <footer className="mt-6 max-w-3xl text-xs leading-5 text-ink-soft">
        Voluntary sharing only. Waypoint keeps the latest point for each active
        session. Drivers can send /stop and stop sharing in Telegram. Sessions
        end after 12 hours at most. Never use this view as an emergency locator.
      </footer>
    </main>
  );
}
