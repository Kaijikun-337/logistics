"use client";
import Link from "next/link";
export function Join({ error }: { error: boolean }) {
  return (
    <main className="wp mx-auto max-w-md px-5 pt-[12vh]">
      <div className="brand">Waypoint / Teams</div>
      <h1 className="mt-8">Activate your account</h1>
      {error ? (
        <div role="alert" className="warn mt-5">
          The invitation is invalid, expired or unavailable. Ask your
          administrator for a new link.
        </div>
      ) : (
        <form
          className="box mt-6 grid gap-5"
          method="post"
          action="/api/session"
          onSubmit={(e) => {
            const f = e.currentTarget;
            const confirm = f.elements.namedItem("confirm") as HTMLInputElement;
            if (
              confirm.value !==
              (f.elements.namedItem("password") as HTMLInputElement).value
            ) {
              e.preventDefault();
              confirm.setCustomValidity("Passwords do not match");
              confirm.reportValidity();
              return;
            }
            (f.elements.namedItem("token") as HTMLInputElement).value =
              window.location.hash.slice(1);
            window.history.replaceState(null, "", window.location.pathname);
          }}
        >
          <input type="hidden" name="mode" value="join" />
          <input name="token" type="hidden" />
          <label>
            New password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              name="confirm"
              autoComplete="new-password"
              required
              onChange={(e) => e.currentTarget.setCustomValidity("")}
            />
          </label>
          <p className="sub">
            Use 12–128 characters. Your invitation works once and expires in 48
            hours.
          </p>
          <button className="primary">Activate account</button>
        </form>
      )}
      <Link className="mt-5 block text-sm text-brand" href="/login">
        Back to sign in
      </Link>
    </main>
  );
}
