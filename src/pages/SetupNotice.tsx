import { KeyRound } from 'lucide-react'

/** Shown instead of a broken page when the Supabase environment variables are missing. */
export function SetupNotice() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-lg rounded-2xl border border-line bg-surface p-8">
        <KeyRound className="mb-4 h-6 w-6 text-cyan" aria-hidden />
        <h1 className="text-4xl">Supabase is not configured</h1>
        <p className="mt-3 text-muted">
          Add your project URL and anon (public) key to a <code className="rounded bg-fg/10 px-1.5 py-0.5 text-sm">.env</code> file, then restart the dev server.
        </p>
        <pre className="mt-5 overflow-x-auto rounded-lg border border-line bg-bg p-4 text-xs leading-relaxed">{`VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>`}</pre>
        <p className="mt-4 text-sm text-muted">
          Find both in Supabase: Project Settings, then API. See README.md for the full setup.
        </p>
      </div>
    </main>
  )
}
