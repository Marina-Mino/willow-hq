import { Building2, CheckCircle2 } from 'lucide-react';

export function App() {
  return (
    <main className="flex h-full w-full items-center justify-center bg-slate-950 p-6 text-slate-100">
      <section className="max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-8 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">AI Office</h1>
            <p className="text-sm text-slate-400">Phase 0 — Environment Ready</p>
          </div>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-slate-300">
          The frontend foundation (React 19, TypeScript, Vite, Three.js, React Three Fiber,
          Drei, Tailwind CSS v4, and Zustand) and core domain interfaces are installed and
          verified.
        </p>

        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Ready for Phase 1: 3D Office Prototype with three simulated employees.</span>
        </div>
      </section>
    </main>
  );
}
