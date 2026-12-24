"use client";

/**
 * Log in: the two-panel card used across EVOQ apps (form on the left, product
 * panel on the right from tablet width up). The `login` Server Action checks
 * the credentials and sets the session cookie.
 */
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { login, type LoginState } from "@/app/actions/auth";
import { LogoMark } from "@/components/layout/app-logo";
import { cn } from "@/lib/utils";

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card px-3.5 text-[13.5px] text-ink outline-none transition-colors placeholder:text-ink-muted hover:border-brand-soft focus:border-brand focus:ring-3 focus:ring-brand-10 aria-invalid:border-danger";

export function LoginView({ from = "", signedOut = false }: { from?: string; signedOut?: boolean }) {
  const [state, action, pending] = useActionState<LoginState | undefined, FormData>(login, undefined);
  const [visible, setVisible] = useState(false);
  // Controlled, so a failed attempt keeps what was typed.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const usernameError = state?.errors?.username;
  const passwordError = state?.errors?.password;
  const message = state?.message;

  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-4 py-8 sm:py-12">
      <div className="grid w-full max-w-[400px] rounded-2xl border border-line bg-card p-3.5 shadow-pop md:max-w-[640px] md:grid-cols-[minmax(0,1fr)_306px] md:gap-3.5">
        <div className="flex min-w-0 flex-col justify-center p-3.5">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-heading text-[19px] font-extrabold text-ink">
              Route<span className="text-brand-depth">Go</span>
            </span>
          </div>
          <h1 className="mt-5 text-[24px] leading-8 font-bold tracking-[-0.01em] text-ink">Welcome back</h1>
          <p className="mt-2.5 text-[13px] leading-[19px] text-ink-muted">Sign in to plan and track your routes.</p>
          {signedOut && !state && (
            <p role="status" className="mt-5 rounded-lg border border-line bg-brand-surface px-3.5 py-2.5 text-[12.5px] leading-[18px] text-ink-body">
              You&apos;ve been signed out. Log in to continue.
            </p>
          )}
          {message && (
            <p role="alert" className="mt-5 rounded-lg bg-[var(--danger-bg)] px-3.5 py-2.5 text-[12.5px] leading-[18px] font-medium text-danger">
              {message}
            </p>
          )}
          <form noValidate action={action} className="mt-5 grid gap-3.5">
            <input type="hidden" name="from" value={from} />
            <div className="grid gap-2">
              <label htmlFor="login-username" className="text-[12px] leading-4 font-semibold text-ink">
                Username
              </label>
              <input
                id="login-username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-invalid={!!usernameError || !!message}
                aria-describedby={usernameError ? "login-username-error" : undefined}
                className={inputClass}
              />
              {usernameError && (
                <p id="login-username-error" role="alert" className="text-[12px] leading-4 font-medium text-danger">
                  {usernameError}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <label htmlFor="login-password" className="text-[12px] leading-4 font-semibold text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!passwordError || !!message}
                  aria-describedby={passwordError ? "login-password-error" : undefined}
                  className={cn(inputClass, "pr-10")}
                />
                <button
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  aria-pressed={visible}
                  className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink"
                >
                  {visible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
                </button>
              </div>
              {passwordError && (
                <p id="login-password-error" role="alert" className="text-[12px] leading-4 font-medium text-danger">
                  {passwordError}
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-[12px] leading-4 text-ink-muted">
              <input type="checkbox" name="remember" className="size-4 accent-[var(--brand)]" />
              Keep me signed in on this device
            </label>
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="mt-1 inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-brand-press disabled:opacity-60"
            >
              {pending ? "Signing in…" : "Log in"}
            </button>
          </form>
        </div>
        <aside aria-label="About RouteGo" className="relative hidden min-h-[520px] flex-col justify-between overflow-hidden rounded-xl bg-[#174ea6] p-[18px] md:flex">
          <div className="flex flex-wrap gap-1.5">
            {["Route planning", "Field teams"].map((chip) => (
              <span key={chip} className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] leading-3 font-semibold text-white">
                {chip}
              </span>
            ))}
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 p-[18px]">
            <p className="font-heading text-[16px] leading-[22px] font-bold text-white">Plan the day. Visit more. Drive less.</p>
            <p className="mt-2.5 text-[11.5px] leading-[18px] font-medium text-white/85">
              Plan and optimise visit routes, dispatch drivers and follow every stop from one workspace.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
