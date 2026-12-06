import { Link, useParams, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow, ErrorPanel, Loading } from "../components/ui";
import { ArrowLeftIcon } from "../components/Icons";
import { cx } from "../lib/cx";
import { fdec, fint, formatTitle } from "../lib/format";
import { filterQuery, modeLabel, readFilters, yearLabel } from "../lib/query";
import { useResource } from "../lib/useResource";
import NotFound from "./NotFound";

function StatCardCompact({ label, value, sub, accent = false }) {
  return (
    <div
      className={cx(
        "panel rounded-lg px-3 py-2 text-center",
        accent ? "border-sand/40 bg-sand/[0.08]" : "bg-ink-soft/70",
      )}
    >
      <p className="font-mono text-[9px] uppercase tracking-wider text-clay">
        {label}
      </p>
      <p
        className={cx(
          "mt-0.5 font-mono text-[16px] font-bold tabular-nums",
          accent ? "text-sand" : "text-cream",
        )}
      >
        {value}
      </p>
      {sub ? (
        <p className="mt-0.5 text-[9px] leading-tight text-cream/55">{sub}</p>
      ) : null}
    </div>
  );
}

export default function Detail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const filters = readFilters(searchParams);

  const backHref = `/hasil?${filterQuery(filters, { withTop: true })}`;
  const { data, error, loading, reload } = useResource(
    `/api/movie/${encodeURIComponent(id)}?${filterQuery(filters)}`,
  );

  if (error && (error.status === 404 || error.status === 422)) {
    return (
      <NotFound
        title="Film tidak ditemukan"
        message={`Film dengan ID ${id} tidak ada di dataset.`}
      />
    );
  }

  if (loading && !data) {
    return (
      <Shell className="flex flex-col justify-between py-2 sm:py-3">
        <Link to={backHref} className="link-quiet">
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Kembali ke hasil
        </Link>
        <Loading label="Memuat rincian film…" className="my-auto py-20" />
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell className="flex flex-col justify-between py-2 sm:py-3">
        <Link to={backHref} className="link-quiet">
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Kembali ke hasil
        </Link>
        <div className="my-auto">
          <ErrorPanel
            title="Rincian film tidak bisa dimuat."
            message={error?.message}
            onRetry={reload}
          />
        </div>
      </Shell>
    );
  }

  const active = { ...filters, ...(data.filters ?? {}) };
  const genres = data.genres ?? [];
  const prioHref = `/prioritas?${filterQuery(active)}`;

  return (
    <Shell className="flex h-full flex-col justify-between py-1 sm:py-2">
      {/* Header Rincian Film */}
      <div className="shrink-0 border-b border-ink-line/50 pb-2">
        <div className="flex items-center justify-between">
          <Link to={backHref} className="link-quiet rise">
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Kembali ke hasil
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-wider text-sand">
            {data.in_candidates ? "Rincian TOPSIS" : "Di Luar Filter"}
          </span>
        </div>

        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {data.poster ? (
              <img
                src={data.poster}
                alt={data.display_title}
                className="h-14 w-10 shrink-0 rounded object-cover border border-ink-line shadow-md"
                referrerPolicy="no-referrer"
              />
            ) : null}
            <div>
              <h1 className="text-[20px] font-bold text-cream sm:text-[24px]">
                {formatTitle(data.display_title || data.title)}
              </h1>
              <p className="font-mono text-[11px] text-cream/70">
                {data.year ?? "Tahun tidak tercatat"} · {genres.join(", ") || "Tanpa genre"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-mono text-[9px] uppercase text-clay">Filter:</span>
            {active.genres.length ? (
              active.genres.map((g) => (
                <span key={g} className="chip chip-sand chip-xs">
                  {g}
                </span>
              ))
            ) : (
              <span className="chip chip-xs">Semua genre</span>
            )}
            <span className="text-[11px] text-cream/65">
              ({modeLabel(active.mode)} · {yearLabel(active)})
            </span>
          </div>
        </div>
      </div>

      {data.in_candidates ? (
        <div className="flex flex-1 min-h-0 flex-col gap-2 pt-1.5">
          {/* Sinopsis Film */}
          {data.plot ? (
            <div className="shrink-0 rounded-lg border border-ink-line/60 bg-ink-soft/40 px-3 py-2">
              <span className="font-mono text-[9px] uppercase tracking-wider text-sand block mb-0.5">
                Sinopsis Film
              </span>
              <p className="text-[12px] leading-relaxed text-cream/85 italic">
                "{data.plot}"
              </p>
            </div>
          ) : null}

          {/* 4 Kartu Statistik Ringkas */}
          <div className="shrink-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatCardCompact
              label="Skor Rekomendasi (CC)"
              value={fdec(data.cc, 4)}
              sub="Semakin mendekati 1 semakin ideal"
              accent
            />
            <StatCardCompact
              label="Peringkat"
              value={`#${fint(data.rank)} dari ${fint(data.n_candidates)}`}
              sub="Posisi di antara kandidat lolos"
            />
            <StatCardCompact
              label="Jarak D+ (Ideal Positif)"
              value={fdec(data.d_plus, 6)}
              sub="Jarak Euclidean ke nilai ideal"
            />
            <StatCardCompact
              label="Jarak D− (Ideal Negatif)"
              value={fdec(data.d_minus, 6)}
              sub="Jarak Euclidean ke anti-ideal"
            />
          </div>

          {/* Tabel Perhitungan 4 Kriteria */}
          <div className="flex flex-1 min-h-0 flex-col rounded-lg border border-ink-line/70 bg-ink/30 overflow-hidden">
            <div className="border-b border-ink-line/60 bg-ink/50 px-3 py-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-clay">
                Matriks Nilai Kriteria TOPSIS (4 Kriteria)
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-ink-line bg-ink-soft/95">
                  <tr>
                    <th className="px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-clay">
                      Kriteria
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-clay">
                      Nilai Asli (x)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-clay">
                      Ternormalisasi (r)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-clay">
                      Bobot (w)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-sand">
                      Terbobot (v)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-clay">
                      Solusi Ideal (A+)
                    </th>
                    <th className="px-3 py-2 text-right font-mono text-[9px] uppercase tracking-wider text-clay">
                      Solusi Anti-Ideal (A−)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-line/40">
                  {data.steps.map((step) => (
                    <tr key={step.code} className="hover:bg-ink-soft/50">
                      <td className="px-3 py-1.5">
                        <span className="font-mono font-bold text-sand mr-1.5">
                          {step.code}
                        </span>
                        <span className="font-medium text-cream">
                          {step.name}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-cream/80">
                        {fdec(step.x, 4)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-cream/80">
                        {fdec(step.r, 6)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-cream/80">
                        {fdec(step.w, 2)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono font-bold text-sand bg-sand/[0.06]">
                        {fdec(step.v, 6)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-cream/65">
                        {fdec(step.ideal, 6)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono text-cream/65">
                        {fdec(step.anti, 6)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Catatan Rumus Singkat */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-md border border-ink-line/60 bg-ink/40 px-3 py-1.5 text-[10px] font-mono text-clay">
            <span>x = nilai asli · r = normalisasi vektor · w = bobot prioritas Anda · v = r × w</span>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-cream">CC = D− / (D+ + D−)</span>
              <Link to={prioHref} className="link-quiet text-[10px]">
                Ubah prioritas
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="my-auto mx-auto max-w-lg rounded-xl border border-ink-line bg-ink/40 p-6 text-center">
          <h2 className="text-base font-semibold text-cream">
            Film ini tidak lolos filter yang aktif
          </h2>
          <p className="mt-1 text-xs text-cream/65">
            Film tidak memenuhi syarat genre atau tahun yang dipilih, sehingga tidak dihitung dalam pemeringkatan TOPSIS.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link to={backHref} className="btn btn-primary text-xs">
              Kembali ke Hasil
            </Link>
            <Link to={`/preferensi?${filterQuery(active)}`} className="btn btn-ghost text-xs">
              Ubah Preferensi
            </Link>
          </div>
        </div>
      )}
    </Shell>
  );
}
