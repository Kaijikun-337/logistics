"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  plans,
  states,
  type Company,
  type Entry,
  type Member,
  type Workspace,
  isOpen,
  usd,
  future,
} from "@/lib/teams";
import { RouteMark } from "./icons";

type Invitation = { email: string; token: string };
type Result = { companies?: Company[]; members?: Member[]; events: Entry[] };
type Submit = (data: Record<string, unknown>) => Promise<string | null>;
const labels: Record<string, string> = {
  active: "Активна",
  trial: "Пробная",
  suspended: "На паузе",
  cancelled: "Отменена",
  expired: "Истекла",
};
function Frame({ admin, children }: { admin?: boolean; children: ReactNode }) {
  return (
    <main
      lang={admin ? "ru" : "en"}
      className="wp mx-auto max-w-[1350px] px-4 pb-16 sm:px-8"
    >
      <header className="mb-8 flex items-center justify-between gap-3 border-b border-line py-5">
        <div className="brand">
          <RouteMark />
          Waypoint{" "}
          <span className="hidden text-sm font-medium tracking-normal text-muted sm:inline">
            {" "}
            / {admin ? "Администратор" : "Workspace"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {!admin && (
            <Link className="btn" href="/">
              Intake
            </Link>
          )}
          <form action="/api/session" method="post">
            <button name="logout" value="1">
              {admin ? "Выйти" : "Sign out"}
            </button>
          </form>
        </div>
      </header>
      {children}
    </main>
  );
}
function useConsole(admin: boolean, company?: string, enabled = true) {
  const route = admin ? "/api/admin" : "/api/team";
  const [data, setData] = useState<Result | null>(null);
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [link, setLink] = useState<Invitation | null>(null);
  const reload = useCallback(async () => {
    if (!enabled) return;
    try {
      const response = await fetch(route, {
        cache: "no-store",
        headers: company ? { "x-workspace": company } : {},
      });
      if ([401, 403, 409].includes(response.status)) {
        window.location.replace(admin ? "/login?platform=1" : "/login");
        return;
      }
      if (!response.ok) throw Error();
      setData(await response.json());
      setProblem("");
    } catch {
      setProblem(
        admin
          ? "Нет связи с сервером. Обнови данные."
          : "Unable to load team. Try again.",
      );
    }
  }, [admin, company, enabled, route]);
  useEffect(() => {
    const t = setTimeout(reload, 0);
    return () => clearTimeout(t);
  }, [reload]);
  const save: Submit = async (body) => {
    if (saving) return null;
    setSaving(true);
    setNotice("");
    setProblem("");
    try {
      const response = await fetch(route, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(company ? { "x-workspace": company } : {}),
        },
        body: JSON.stringify(body),
      });
      const j = await response.json();
      if (!response.ok) {
        setProblem(j.error);
        return null;
      }
      setLink(j.link ?? null);
      if (!j.link) setNotice(admin ? "Изменения сохранены" : "Team updated");
      await reload();
      return j.id || "ok";
    } catch {
      setProblem(
        admin
          ? "Не удалось подтвердить изменения. Обнови данные."
          : "Unable to confirm changes. Reload first.",
      );
      return null;
    } finally {
      setSaving(false);
    }
  };
  const messages = (
    <div aria-live="polite">
      {problem && (
        <p className="warn my-4" role="alert">
          {problem}
        </p>
      )}
      {notice && <p className="notice my-4">{notice}</p>}
      {link && (
        <ShareInvite
          key={link.token}
          link={link}
          admin={admin}
          close={() => setLink(null)}
        />
      )}
    </div>
  );
  return { data, reload, messages, save, saving, link };
}
function ShareInvite({
  link,
  admin,
  close,
}: {
  link: Invitation;
  admin: boolean;
  close: () => void;
}) {
  const value = window.location.origin + "/join#" + link.token;
  const [state, setState] = useState("");
  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={admin ? "Приглашение" : "Invitation"}
      className="fixed inset-0 z-50 grid place-items-center bg-[#08292066] p-4"
    >
      <div className="box grid w-full max-w-lg gap-4">
        <h2>{admin ? "Приглашение владельца" : "Private invitation"}</h2>
        <b className="wrap">{link.email}</b>
        <p className="sub">
          {admin
            ? "Отправь ссылку лично после проверки адресата. Она сработает один раз в течение 48 часов. Письмо автоматически не отправляется."
            : "Send privately to the verified recipient. This single-use link expires in 48 hours. No email was sent."}
        </p>
        <input
          aria-label="Invitation URL"
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
        />
        <div className="flex flex-wrap gap-2">
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(value);
                setState(admin ? "Скопировано" : "Copied");
              } catch {
                setState(
                  admin ? "Скопируй вручную" : "Select and copy manually",
                );
              }
            }}
          >
            {state || (admin ? "Скопировать" : "Copy link")}
          </button>
          <button onClick={close}>{admin ? "Закрыть" : "Done"}</button>
        </div>
      </div>
    </section>
  );
}
function Events({ items, admin }: { items: Entry[]; admin?: boolean }) {
  return (
    <section className="box mt-5">
      <h2>{admin ? "Последние изменения" : "Recent changes"}</h2>
      {items.length === 0 && (
        <p className="sub mt-3">
          {admin
            ? "Здесь появится история управления подписками."
            : "No team changes yet."}
        </p>
      )}
      {items.slice(0, 8).map((e, i) => (
        <div key={i} className="line">
          <div className="wrap">
            <b>{admin ? e.name : e.actor}</b>
            <p className="sub">{e.event}</p>
          </div>
          <time className="sub">
            {new Date(e.at).toLocaleString(admin ? "ru-RU" : "en-US")}
          </time>
        </div>
      ))}
    </section>
  );
}
function Editor({
  org,
  save,
  busy,
  done,
}: {
  org?: Company;
  save: Submit;
  busy: boolean;
  done: (id: string) => void;
}) {
  const [state, setState] = useState(org?.state ?? "trial");
  const [through, setThrough] = useState(org?.through ?? future(13));
  const [plan, setPlan] = useState(org?.plan ?? "Operations");
  const [price, setPrice] = useState(org ? String(org.cents / 100) : "249");
  return (
    <section className="box self-start">
      <p className="eyebrow mb-1">{org ? org.slug : "Регистрация"}</p>
      <h2 className="wrap">{org ? org.name : "Новая компания"}</h2>
      <form
        className="gridform"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          if (
            org &&
            isOpen(org.effective) &&
            (!isOpen(state) ||
              (org.plan !== "Essential" && plan === "Essential")) &&
            !confirm(
              "Передача координат прекратится. При остановке подписки сеансы завершатся, приглашения будут отозваны. Сохранить изменения?",
            )
          )
            return;
          const id = await save({
            ...fields,
            state,
            plan,
            through,
            cents: Math.round(Number(price) * 100),
            action: org ? "save" : "create",
            id: org?.id,
            version: org?.version,
          });
          if (id) done(org?.id ?? id);
        }}
      >
        <label className="full">
          Название
          <input
            name="name"
            required
            maxLength={90}
            defaultValue={org?.name}
            placeholder="Northline Transport"
          />
        </label>
        {!org ? (
          <>
            <label className="full">
              Код для входа
              <input
                name="slug"
                autoCapitalize="none"
                required
                pattern="[a-z0-9][a-z0-9\-]{1,39}"
                maxLength={40}
                placeholder="northline"
              />
              <span className="sub">
                2–40 символов. Маленькие латинские буквы, цифры и дефис.
              </span>
            </label>
            <label className="full">
              Email владельца
              <input
                required
                type="email"
                name="owner"
                maxLength={254}
                placeholder="owner@example.com"
              />
            </label>
          </>
        ) : (
          <div className="full sub">
            Owner · {org.owner}
            <br />
            {org.pending ? "Ожидает активации" : "Аккаунт активирован"} ·
            Активированных аккаунтов {org.seats}
          </div>
        )}
        <label>
          Тариф
          <select
            value={plan}
            onChange={(e) => {
              const p = e.target.value as Company["plan"];
              setPlan(p);
              if (!org)
                setPrice(
                  { Essential: "149", Operations: "249", Enterprise: "499" }[p],
                );
            }}
          >
            {plans.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          USD в месяц
          <input
            type="number"
            required
            min="0"
            max="1000000"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          Статус
          <select
            value={state}
            onChange={(e) => setState(e.target.value as Company["state"])}
          >
            {states
              .filter((s) => org || isOpen(s))
              .map((s) => (
                <option key={s} value={s}>
                  {labels[s]}
                </option>
              ))}
          </select>
        </label>
        <label>
          По дату включительно
          <input
            type="date"
            value={through}
            required
            onChange={(e) => setThrough(e.target.value)}
          />
        </label>
        <div className="full flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setThrough(
                through >= future(0) ? future(30, through) : future(29),
              );
              setState("active");
            }}
          >
            Продлить на 30 дней
          </button>
          <button
            type="button"
            onClick={() => {
              setThrough(future(13));
              setState("trial");
            }}
          >
            Пробные 14 дней
          </button>
        </div>
        <p className="sub full">
          {plan === "Essential"
            ? "Отчёты без Live fleet."
            : "Отчёты и Live fleet."}{" "}
          Срок до конца дня по UTC. Оплата учитывается вручную.
        </p>
        <button className="primary full" disabled={busy}>
          {org ? "Сохранить изменения" : "Создать и пригласить"}
        </button>
      </form>
      {org && isOpen(org.effective) && (
        <div className="line">
          <button
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Пароль и активные сеансы владельца будут сброшены. Выпустить новую ссылку?",
                )
              )
                void save({
                  action: "ownerLink",
                  id: org.id,
                  version: org.version,
                });
            }}
          >
            Перевыпустить ссылку Owner
          </button>
        </div>
      )}
    </section>
  );
}
export function AdminPanel() {
  const { data, messages, reload, save, saving } = useConsole(true);
  const [id, setId] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const all = data?.companies ?? [],
    selected =
      id === "new" ? undefined : (all.find((o) => o.id === id) ?? all[0]);
  const list = all.filter(
    (o) =>
      (!status || status === o.effective) &&
      [o.slug, o.name, o.owner]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const paid = all.filter((o) => o.effective === "active");
  const metrics = [
    ["Подписки в месяц", usd(paid.reduce((a, o) => a + o.cents, 0))],
    ["Активные", paid.length],
    ["Пробные", all.filter((o) => o.effective === "trial").length],
    [
      "Срок до 7 дней",
      all.filter((o) => isOpen(o.effective) && o.through <= future(6)).length,
    ],
  ];
  const choose = (next: string) => {
    setId(next);
    if (window.innerWidth < 1024)
      requestAnimationFrame(() =>
        document.getElementById("editor")?.scrollIntoView({ block: "start" }),
      );
  };
  return (
    <Frame admin>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Компании и подписки</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void reload()}>Обновить</button>
          <button className="primary" onClick={() => choose("new")}>
            + Компания
          </button>
        </div>
      </div>
      <div className="my-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map(([k, v]) => (
          <div className="stat" key={k}>
            <span>{k}</span>
            <b>{data ? v : "…"}</b>
          </div>
        ))}
      </div>
      {messages}
      {data && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(360px,1fr)]">
          <div>
            <section className="overflow-hidden rounded-[18px] border border-line bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <h2>Компании · {list.length}</h2>
                <div className="grid w-full grid-cols-[1.45fr_1fr] gap-2 sm:w-[360px]">
                  <input
                    aria-label="Поиск"
                    placeholder="Поиск по компании"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <select
                    aria-label="Статус компании"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="">Все статусы</option>
                    {Object.entries(labels).map(([s, l]) => (
                      <option key={s} value={s}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {!list.length && (
                <div className="border-t border-line px-6 py-10 text-center">
                  <h2>
                    {all.length ? "Нет совпадений" : "Создай первую компанию"}
                  </h2>
                  <p className="sub mt-2">
                    {all.length
                      ? "Измени поиск или фильтр."
                      : "Задай тариф, срок и адрес владельца. После создания появится одноразовая ссылка."}
                  </p>
                </div>
              )}
              {list.map((o) => (
                <button
                  className={"row " + (o.id === selected?.id ? "chosen" : "")}
                  key={o.id}
                  onClick={() => choose(o.id)}
                >
                  <span className="wrap">
                    <strong>{o.name}</strong>
                    <span className="sub block">{o.slug}</span>
                  </span>
                  <span>
                    <b>{usd(o.cents)}</b>
                    <span className="sub block">{o.plan}</span>
                  </span>
                  <span className={"tag " + o.effective}>
                    {labels[o.effective]}
                  </span>
                  <span className="text-xs">
                    до {o.through.split("-").reverse().join(".")}
                  </span>
                </button>
              ))}
            </section>
            <p className="sub mt-3">
              Месячная сумма включает только действующие платные подписки.
              Фактические поступления проверяй отдельно.
            </p>
            <Events items={data.events} admin />
          </div>
          <div id="editor" className="scroll-mt-5">
            <Editor
              key={(selected?.id ?? "new") + (selected?.version ?? 0)}
              org={selected}
              save={save}
              busy={saving}
              done={(v) => {
                setId(v);
                setQuery("");
                setStatus("");
              }}
            />
          </div>
        </div>
      )}
    </Frame>
  );
}
export function TeamPanel({ me }: { me: Workspace }) {
  const owner = me.role === "Owner";
  const { data, messages, save, saving } = useConsole(false, me.company, owner);
  return (
    <Frame>
      <p className="eyebrow mb-2">
        {me.role} / {me.slug}
      </p>
      <h1 className="wrap">{me.name}</h1>
      <div className="box line mb-6">
        <div>
          <b className="wrap">{me.email}</b>
          <p className="sub">
            Sign in with company code <strong>{me.slug}</strong> and your email.
          </p>
        </div>
        <div>
          <b>{me.plan}</b>
          <p className="sub">Access through {me.through} UTC</p>
        </div>
        {me.plan !== "Essential" ? (
          <Link className="btn" href="/fleet">
            Live fleet
          </Link>
        ) : (
          <span className="sub">
            Fleet tracking requires Operations or Enterprise.
          </span>
        )}
      </div>
      {messages}
      {owner ? (
        <div className="grid items-start gap-5 lg:grid-cols-[1.9fr_1fr]">
          <div>
            <section className="box">
              <h2>Team members</h2>
              {data?.members?.map((m) => (
                <div key={m.id} className="line">
                  <div className="wrap">
                    <b>{m.email}</b>
                    <p className="sub">{m.role}</p>
                  </div>
                  <span className={"tag " + m.status}>{m.status}</span>
                  {m.role !== "Owner" && (
                    <div className="flex flex-wrap items-center gap-2">
                      {m.status !== "Disabled" && (
                        <label>
                          <select
                            aria-label={"Role for " + m.email}
                            disabled={saving}
                            value={m.role}
                            onChange={(e) => {
                              if (
                                confirm("Change role and end current sessions?")
                              )
                                void save({
                                  action: "role",
                                  id: m.id,
                                  role: e.target.value,
                                });
                            }}
                          >
                            <option>Manager</option>
                            <option>Dispatcher</option>
                          </select>
                        </label>
                      )}
                      <button
                        disabled={saving}
                        onClick={() => {
                          if (
                            confirm(
                              "Replace their password and sessions with a new invitation?",
                            )
                          )
                            void save({ action: "reset", id: m.id });
                        }}
                      >
                        {m.status === "Disabled" ? "Reinvite" : "Reset access"}
                      </button>
                      {m.status !== "Disabled" && (
                        <button
                          className="danger"
                          disabled={saving}
                          onClick={() => {
                            if (
                              confirm(
                                "Disable this account and end all its sessions?",
                              )
                            )
                              void save({ action: "disable", id: m.id });
                          }}
                        >
                          Disable
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </section>
            {data && <Events items={data.events} />}
          </div>
          <form
            className="box grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget;
              if (
                await save({
                  action: "invite",
                  ...Object.fromEntries(new FormData(f)),
                })
              )
                f.reset();
            }}
          >
            <h2>Invite a teammate</h2>
            <label>
              Work email
              <input type="email" name="email" required maxLength={254} />
            </label>
            <label>
              Role
              <select name="role">
                <option>Dispatcher</option>
                <option>Manager</option>
              </select>
            </label>
            <p className="sub">
              Both roles can view, export and import company reports and manage
              available live shares. Managers can also delete imports and save
              team column mappings.
            </p>
            <button className="primary" disabled={saving}>
              Create invitation
            </button>
          </form>
        </div>
      ) : (
        <div className="box">
          <h2>Workspace permissions</h2>
          <p className="sub mt-2">
            You can read, export and import reports and use fleet tools included
            in your plan.{" "}
            {me.role === "Manager"
              ? "Managers can also delete imports and save mappings."
              : "Ask a manager to delete an import or save team mappings."}{" "}
            Contact your owner to change access.
          </p>
        </div>
      )}
    </Frame>
  );
}
