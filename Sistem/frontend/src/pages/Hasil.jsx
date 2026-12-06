import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { ErrorPanel, Loading } from "../components/ui";
import { ArrowRightIcon, FilmIcon } from "../components/Icons";
import { buildQuery } from "../lib/api";
import { cx } from "../lib/cx";
import { fdec, fint, formatTitle } from "../lib/format";
import { filterQuery, modeLabel, readFilters, yearLabel } from "../lib/query";
import { useResource } from "../lib/useResource";

function MoviePoster({ src, title, className }) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div
        className={cx(
          "flex items-center justify-center rounded-lg border border-ink-line bg-ink/70 text-clay/50",
          className,
        )}
      >
        <FilmIcon className="h-6 w-6 stroke-1 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Poster film ${title}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
      className={cx(
        "rounded-lg object-cover shadow-md transition-transform duration-300 hover:scale-[1.02]",
        className,
      )}
    />
  );
}

function PodiumStep({ row, rank, filters, elevated = false }) {
  const href = `/film/${row.movie_id}?${filterQuery(filters, { withTop: true })}`;
  const isFirst = rank === 1;
  const isSecond = rank === 2;

  const badgeColor = isFirst
    ? "bg-sand text-ink-deep border-sand shadow-sand/20"
    : isSecond
      ? "bg-zinc-300 text-zinc-950 border-zinc-200"
      : "bg-amber-700/80 text-amber-100 border-amber-600";

  const cardBorder = isFirst
    ? "border-sand/70 bg-ink-soft/95 shadow-xl shadow-sand/15 ring-1 ring-sand/40"
    : "border-ink-line/80 bg-ink-soft/60";

  return (
    <div
      className={cx(
        "panel relative flex w-full flex-row items-stretch gap-3 overflow-hidden rounded-xl p-3 transition-all",
        cardBorder,
        isFirst && elevated ? "md:-translate-y-3.5 z-10" : "",
      )}
    >
      {/* Poster Gambar (Kiri) */}
      <div className="shrink-0 flex items-center justify-center">
        <Link to={href} className="block group">
          <MoviePoster
            src={row.poster}
            title={row.title}
            className={cx(
              "aspect-[2/3] object-cover rounded-lg border border-ink-line shadow-md",
              isFirst ? "w-24 sm:w-28" : "w-20 sm:w-24",
            )}
          />
        </Link>
      </div>

      {/* Info Film (Kanan) */}
      <div className="flex flex-1 flex-col justify-between min-w-0 text-left">
        <div>
          {/* Rank Badge & Year */}
          <div className="flex items-center justify-between gap-1.5">
            <span
              className={cx(
                "inline-flex items-center justify-center rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-sm whitespace-nowrap",
                badgeColor,
              )}
            >
              #{rank} PERINGKAT {rank}
            </span>
            <span className="font-mono text-[11px] text-cream/60 whitespace-nowrap">
              {row.year ?? "—"}
            </span>
          </div>

          <h3 className="mt-1 line-clamp-1 text-[13.5px] font-semibold text-cream leading-snug">
            <Link to={href} className="hover:text-sand hover:underline" title={formatTitle(row.title)}>
              {formatTitle(row.title)}
            </Link>
          </h3>
          <p className="mt-0.5 font-mono text-[10px] text-cream/55 truncate">
            {row.genres.slice(0, 3).join(", ")}
          </p>

          {/* Sinopsis Film */}
          {row.plot ? (
            <p className="mt-1.5 line-clamp-3 text-[11px] leading-[1.38] text-cream/75 italic">
              "{row.plot}"
            </p>
          ) : null}
        </div>

        {/* Skor Rekomendasi & Link Rincian */}
        <div className="mt-2.5 pt-1.5 border-t border-ink-line/50 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="font-mono text-[8.5px] uppercase tracking-wider text-sand whitespace-nowrap">
              Skor Rekomendasi
            </span>
            <span className="font-mono text-[13.5px] font-bold text-cream whitespace-nowrap">
              {fdec(row.cc, 4)}
            </span>
            <span className="font-mono text-[8.5px] text-clay truncate hidden xl:inline">
              ({fdec(row.cc * 100, 1)}% cocok)
            </span>
          </div>

          <Link
            to={href}
            className="inline-flex items-center gap-1 rounded border border-ink-line/70 bg-ink/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-sand hover:border-sand hover:text-cream hover:bg-sand/10 transition-colors shrink-0"
          >
            Rincian <ArrowRightIcon className="h-2.5 w-2.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function TopPickerCompact({ value, choices, onChange }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-[9px] uppercase tracking-wider text-clay">
        Tampilkan:
      </span>
      <div className="flex rounded-md border border-ink-line bg-ink/50 p-0.5">
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === value}
            onClick={() => onChange(choice)}
            className={cx(
              "px-2 py-0.5 font-mono text-[10px] rounded transition-colors",
              choice === value
                ? "bg-sand font-semibold text-ink-deep"
                : "text-cream/60 hover:text-cream",
            )}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Hasil() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);

  const { data, error, loading, reload } = useResource(
    `/api/rank?${filterQuery(filters, { withTop: true })}`,
  );

  const active = {
    ...filters,
    ...(data?.filters ?? {}),
    top: filters.top,
  };
  const prefHref = `/preferensi?${filterQuery(active)}`;
  const prioHref = `/prioritas?${filterQuery(active)}`;
  const genreHref = `/genre?${buildQuery({ genre: active.genres, ahp: active.ahp })}`;

  function changeTop(next) {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.set("top", String(next));
        return params;
      },
      { replace: true },
    );
  }

  const rows = data?.rows ?? [];

  // Urutan Podium 2 - 1 - 3
  const top1 = rows[0];
  const top2 = rows[1];
  const top3 = rows[2];
  const podiumCount = Math.min(rows.length, 3);
  const tableRows = rows.slice(podiumCount);

  return (
    <Shell scroll={true} top="pt-1.5 sm:pt-2" className="space-y-3 py-1 sm:py-2">
      {/* Strip Atas: Filter & Navigasi (Gap Rapat) */}
      <div className="rounded-xl border border-ink-line/60 bg-ink/30 px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sand">
              Hasil Peringkat TOPSIS
            </span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-clay">
              Langkah 4 dari 4
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {active.genres.length ? (
                active.genres.map((genre) => (
                  <span key={genre} className="chip chip-sand chip-xs">
                    {genre}
                  </span>
                ))
              ) : (
                <span className="chip chip-xs">Semua genre</span>
              )}
            </div>
            <span className="text-xs text-cream/70">
              ({modeLabel(active.mode)} · {yearLabel(active)})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to={prioHref}
              className="btn btn-ghost h-7 min-h-0 px-3 text-xs hover:border-sand"
            >
              Ubah prioritas
            </Link>
            <Link
              to={prefHref}
              className="btn btn-ghost h-7 min-h-0 px-3 text-xs hover:border-sand"
            >
              Ubah preferensi
            </Link>
          </div>
        </div>

        {data ? (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-ink-line/40 pt-1.5 text-xs">
            <p className="font-mono text-[10.5px] text-cream/70">
              <span className="font-semibold text-cream">{fint(data.n_candidates)}</span> film lolos
              dari total {fint(data.n_total)} · dihitung dalam {fdec(data.elapsed_ms, 1)} ms
            </p>

            <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-mono">
              <span className="text-clay">Bobot prioritas Anda:</span>
              {data.weights.map((w, idx) => (
                <span key={w.code} className="inline-flex items-center gap-1 text-cream/80">
                  <span className="text-sand">{w.code}</span> {w.pct}%
                  {idx < data.weights.length - 1 ? <span className="text-cream/30">·</span> : null}
                </span>
              ))}
              {data.ahp ? (
                <span
                  className={cx(
                    "ml-1 rounded-full border px-1.5 py-0.5",
                    data.ahp.consistent
                      ? "border-ink-line text-cream/60"
                      : "border-amber-400/40 text-amber-200",
                  )}
                  title={
                    data.ahp.consistent
                      ? "Consistency Ratio AHP di bawah 0,10"
                      : "Consistency Ratio AHP di atas batas 0,10"
                  }
                >
                  CR {fdec(data.ahp.cr, 3)}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {loading && !data ? (
        <Loading label="Menghitung peringkat TOPSIS…" className="py-20" />
      ) : null}

      {error && !data ? (
        <div className="my-6">
          <ErrorPanel
            title="Peringkat tidak bisa dimuat."
            message={error.message}
            onRetry={reload}
          >
            <Link to={prefHref} className="btn btn-ghost">
              Ubah preferensi
            </Link>
          </ErrorPanel>
        </div>
      ) : null}

      {data ? (
        rows.length === 0 ? (
          <div className="mx-auto my-8 max-w-lg rounded-xl border border-ink-line bg-ink/40 p-6 text-center">
            <FilmIcon className="mx-auto h-8 w-8 text-cream/40" />
            <h2 className="mt-3 text-base font-semibold text-cream">
              Tidak ada film yang cocok
            </h2>
            <p className="mt-1 text-xs text-cream/65">
              Kombinasi genre dan tahun ini menghasilkan 0 kandidat. Silakan ubah preferensi atau pilih genre lain.
            </p>
            <div className="mt-4 flex justify-center gap-2.5">
              <Link to={prefHref} className="btn btn-primary text-xs">
                Ubah Preferensi
              </Link>
              <Link to={genreHref} className="btn btn-ghost text-xs">
                Pilih Genre
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Bagian Podium Film Terbaik */}
            <section aria-labelledby="podium-heading">
              <div className="mb-1 text-center">
                <span id="podium-heading" className="eyebrow text-sand text-[10px]">
                  {podiumCount === 1 ? "Film Terbaik (TOPSIS)" : `Podium ${podiumCount} Film Terbaik (TOPSIS)`}
                </span>
              </div>

              {podiumCount === 1 ? (
                <div className="mx-auto max-w-md pt-1">
                  <PodiumStep row={top1} rank={1} filters={active} />
                </div>
              ) : podiumCount === 2 ? (
                <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 items-stretch pt-1">
                  <PodiumStep row={top1} rank={1} filters={active} elevated={true} />
                  <PodiumStep row={top2} rank={2} filters={active} />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3 items-stretch w-full max-w-6xl mx-auto pt-3">
                  {/* Posisi 2 (Kiri) */}
                  <div className="order-2 md:order-1 flex w-full">
                    <PodiumStep row={top2} rank={2} filters={active} />
                  </div>

                  {/* Posisi 1 (Tengah - Naik sedikit) */}
                  <div className="order-1 md:order-2 flex w-full">
                    <PodiumStep row={top1} rank={1} filters={active} elevated={true} />
                  </div>

                  {/* Posisi 3 (Kanan) */}
                  <div className="order-3 md:order-3 flex w-full">
                    <PodiumStep row={top3} rank={3} filters={active} />
                  </div>
                </div>
              )}
            </section>

            {/* Bagian Tabel List Lengkap Mulai Peringkat #4 */}
            {tableRows.length > 0 ? (
              <section aria-labelledby="table-heading" className="rounded-xl border border-ink-line/70 bg-ink/30 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-line/60 bg-ink/50 px-3.5 py-2">
                  <span id="table-heading" className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-cream">
                    Daftar Peringkat Selanjutnya (#{podiumCount + 1} s/d #{rows.length} dari {fint(data.n_candidates)} kandidat)
                  </span>
                  <TopPickerCompact
                    value={data.top}
                    choices={data.top_choices}
                    onChange={changeTop}
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <thead className="border-b border-ink-line bg-ink-soft/90">
                      <tr>
                        <th className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay w-16 text-center">
                          Rank
                        </th>
                        <th className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay w-14 text-center">
                          Poster
                        </th>
                        <th className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay">
                          Judul Film & Genre
                        </th>
                        <th className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay w-16 text-center">
                          Tahun
                        </th>
                        <th className="px-3 py-1.5 text-right font-mono text-[9px] uppercase tracking-wider text-clay w-28">
                          Skor Rekomendasi
                        </th>
                        <th className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay w-32">
                          Jarak Ideal (D⁺ / D⁻)
                        </th>
                        <th className="px-3 py-1.5 text-right font-mono text-[9px] uppercase tracking-wider text-clay w-24">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-line/40">
                      {tableRows.map((row) => {
                        const href = `/film/${row.movie_id}?${filterQuery(active, { withTop: true })}`;
                        return (
                          <tr
                            key={row.movie_id}
                            className="transition-colors hover:bg-ink-soft/50"
                          >
                            <td className="px-3 py-1.5 text-center font-mono text-xs font-bold text-cream/70">
                              #{row.rank}
                            </td>
                            <td className="px-3 py-1.5 text-center">
                              <Link to={href} className="inline-block">
                                <MoviePoster
                                  src={row.poster}
                                  title={row.title}
                                  className="h-11 w-8 rounded object-cover shadow-sm border border-ink-line/60"
                                />
                              </Link>
                            </td>
                            <td className="px-3 py-1.5 font-medium text-cream">
                              <Link to={href} className="hover:text-sand hover:underline font-semibold text-[13px]">
                                {formatTitle(row.title)}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap gap-1">
                                {row.genres.map((g) => (
                                  <span
                                    key={g}
                                    className={cx(
                                      "rounded px-1.5 py-0.2 text-[9.5px]",
                                      row.matched.includes(g)
                                        ? "bg-sand/15 text-sand font-medium"
                                        : "text-cream/50",
                                    )}
                                  >
                                    {g}
                                  </span>
                                ))}
                              </div>
                              {row.plot ? (
                                <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-tight text-cream/60 italic max-w-lg">
                                  "{row.plot}"
                                </p>
                              ) : null}
                            </td>
                            <td className="px-3 py-1.5 text-center font-mono text-cream/70">
                              {row.year ?? "—"}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono font-bold text-cream text-[13px]">
                              {fdec(row.cc, 4)}
                            </td>
                            <td className="px-3 py-1.5 font-mono text-[9.5px] text-cream/65">
                              <span>+{fdec(row.d_plus, 4)}</span>
                              <span className="mx-1 text-cream/30">/</span>
                              <span>−{fdec(row.d_minus, 4)}</span>
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <Link
                                to={href}
                                className="font-mono text-[10px] text-sand hover:text-cream inline-flex items-center gap-1"
                              >
                                Detail <ArrowRightIcon className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {/* Panel Penjelasan Kriteria & Statistik (Dipindahkan dari Landing ke Bawah Tabel Hasil) */}
            <section className="border-t border-ink-line/50 pt-3 mt-4" aria-labelledby="kriteria-heading">
              <div className="grid grid-cols-1 items-stretch gap-2.5 lg:grid-cols-12">
                {/* Bobot Kriteria TOPSIS */}
                <div className="panel border-ink-line/60 bg-ink/40 p-3 sm:p-3.5 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between border-b border-ink-line/50 pb-1.5 gap-2">
                    <span id="kriteria-heading" className="eyebrow text-sand text-[10.5px]">
                      Dasar Penentuan Peringkat Rekomendasi
                    </span>
                    <span className="font-mono text-[10px] text-cream/70">
                      Skor Rekomendasi: <span className="font-semibold text-sand">0 (Terendah) s/d 1 (Paling Ideal)</span>
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] text-cream/65 leading-relaxed">
                    Sistem mengukur seberapa dekat film dengan profil rekomendasi ideal berdasarkan 4 kriteria dengan bobot prioritas yang Anda tentukan:
                  </p>

                  <div className="mt-2.5 grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
                    {data.weights.map((criterion) => (
                      <div key={criterion.code} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-sand">
                              {criterion.code}
                            </span>
                            <span className="font-medium text-cream truncate text-[11.5px]">
                              {criterion.name}
                            </span>
                          </div>
                          <p className="text-[9.5px] leading-tight text-cream/55 truncate mt-0.5">
                            {criterion.desc}
                          </p>
                        </div>

                        <div className="w-22 shrink-0 text-right">
                          <div className="flex items-center justify-end gap-1 font-mono text-[10px] text-cream">
                            <span>{criterion.pct}%</span>
                            <span className="text-[8px] uppercase tracking-wider text-clay">
                              ({criterion.level})
                            </span>
                          </div>
                          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-line/60">
                            <div
                              className="h-full rounded-full bg-sand"
                              style={{ width: `${criterion.pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-ink-line/40 pt-2">
                    <p className="font-mono text-[9.5px] text-cream/55">
                      {data.weight_source === "default"
                        ? "Memakai standar rekomendasi sistem. Ubah bila prioritas Anda berbeda."
                        : "Bobot berasal dari empat prioritas AHP Anda."}
                    </p>
                    <Link to={prioHref} className="link-quiet text-[10.5px]">
                      Atur bobot prioritas
                    </Link>
                  </div>
                </div>

                {/* Statistik Strip */}
                <div className="grid grid-cols-3 gap-2 lg:col-span-4">
                  <div className="panel flex flex-col items-center justify-center p-2.5 text-center bg-ink/30">
                    <span className="font-mono text-[16px] font-bold text-cream">{fint(data?.n_total || 3662)}</span>
                    <span className="font-mono text-[8.5px] uppercase tracking-wider text-clay mt-0.5">Total Film</span>
                  </div>
                  <div className="panel flex flex-col items-center justify-center p-2.5 text-center bg-ink/30">
                    <span className="font-mono text-[16px] font-bold text-cream">19</span>
                    <span className="font-mono text-[8.5px] uppercase tracking-wider text-clay mt-0.5">Pilihan Genre</span>
                  </div>
                  <div className="panel flex flex-col items-center justify-center p-2.5 text-center bg-ink/30">
                    <span className="font-mono text-[16px] font-bold text-cream">1902–1999</span>
                    <span className="font-mono text-[8.5px] uppercase tracking-wider text-clay mt-0.5">Rentang Rilis</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )
      ) : null}
    </Shell>
  );
}
