import { cx } from "../lib/cx";

export function Eyebrow({ children, rule = false, center = false, className }) {
  return (
    <p
      className={cx(
        "eyebrow flex items-center gap-2.5",
        center && "justify-center",
        className,
      )}
    >
      {rule ? (
        <span aria-hidden="true" className="inline-block h-px w-5 bg-sand/50" />
      ) : null}
      <span>{children}</span>
    </p>
  );
}

export function Loading({ children = "Memuat…", className }) {
  return (
    <p
      role="status"
      className={cx(
        "py-16 text-center font-mono text-[10.5px] uppercase tracking-[0.2em] text-clay",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function ErrorPanel({ title, message, onRetry, children }) {
  return (
    <div className="panel px-5 py-6 text-center sm:px-8">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-cream/60">
        Gagal memuat
      </p>
      <p className="mt-3 text-[14.5px] text-cream">{title}</p>
      {message ? (
        <p className="mx-auto mt-1.5 max-w-[42ch] text-[12.5px] leading-relaxed text-cream/60">
          {message}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <button type="button" className="btn btn-ghost" onClick={onRetry}>
            Coba lagi
          </button>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function Notice({ children }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2.5 rounded-[10px] border border-sand/25 bg-sand/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-cream/80"
    >
      <span aria-hidden="true" className="mt-0.5 font-mono text-[11px] text-sand">
        !
      </span>
      <span>{children}</span>
    </p>
  );
}
