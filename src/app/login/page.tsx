import Link from "next/link";
import { adminReady } from "@/lib/access";
import { RouteMark } from "@/components/icons";
export const dynamic = "force-dynamic";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ org?: string; platform?: string; error?: string }>;
}) {
  const { error, org, platform } = await searchParams;
  const root = platform === "1";
  return (
    <main className="wp mx-auto max-w-md px-5 pt-[12vh]">
      <div className="brand">
        <RouteMark /> Waypoint
      </div>
      <h1 className="mt-9">{root ? "Вход в панель" : "Workspace sign in"}</h1>
      <p className="sub mt-2">
        {root
          ? "Управление компаниями и подписками"
          : "Use the company code and email from your invitation."}
      </p>
      {!adminReady() ? (
        <p className="box mt-6">
          Set DATABASE_URL and a new PLATFORM_ADMIN_KEY to enable account
          access.
        </p>
      ) : (
        <form
          method="post"
          action="/api/session"
          className="box mt-6 grid gap-5"
        >
          {root ? (
            <>
              <input type="hidden" name="mode" value="platform" />
              <label>
                Ключ администратора
                <input
                  name="key"
                  type="password"
                  autoComplete="current-password"
                  maxLength={128}
                  required
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Company code
                <input
                  name="slug"
                  required
                  maxLength={40}
                  defaultValue={org ?? ""}
                  autoCapitalize="none"
                  placeholder="northline"
                />
              </label>
              <label>
                Work email
                <input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  autoComplete="username"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                />
              </label>
            </>
          )}
          {error && (
            <div role="alert" className="warn">
              {root
                ? "Проверь ключ администратора."
                : "Check your credentials or contact your owner about workspace access."}
            </div>
          )}
          <button className="primary">{root ? "Войти" : "Sign in"}</button>
        </form>
      )}
      <Link
        className="mt-5 block text-sm text-brand"
        href={root ? "/login" : "/login?platform=1"}
      >
        {root ? "Вход для сотрудников" : "Platform administrator"}
      </Link>
    </main>
  );
}
