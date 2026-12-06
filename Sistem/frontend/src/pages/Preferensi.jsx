import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow, Notice } from "../components/ui";
import { ArrowLeftIcon, ArrowRightIcon } from "../components/Icons";
import { buildQuery } from "../lib/api";
import { cx } from "../lib/cx";
import { fint } from "../lib/format";
import { filterQuery, parseYear, readFilters } from "../lib/query";
import { useDebouncedValue } from "../lib/useDebouncedValue";
import { useResource } from "../lib/useResource";

const PRESETS = [
  { label: "Semua tahun", ymin: "", ymax: "" },
  { label: "Klasik (1920–1960)", ymin: "1920", ymax: "1960" },
  { label: "Modern (1960–1999)", ymin: "1960", ymax: "1999" },
];

export default function Preferensi() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const filters = readFilters(searchParams);

  const [draft, setDraft] = useState({
    ymin: filters.ymin === null ? "" : String(filters.ymin),
    ymax: filters.ymax === null ? "" : String(filters.ymax),
  });
  const debounced = useDebouncedValue(draft, 300);

  const { data: meta } = useResource("/api/meta");

  const prefPath = `/api/preferences?${buildQuery({
    genre: filters.genres,
    mode: filters.mode,
    ymin: parseYear(debounced.ymin),
    ymax: parseYear(debounced.ymax),
  })}`;
  const { data: prefs, error: prefsError, reload: reloadPrefs } =
    useResource(prefPath);

  useEffect(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        const ymin = parseYear(debounced.ymin);
        const ymax = parseYear(debounced.ymax);

        if (ymin === null) next.delete("ymin");
        else next.set("ymin", String(ymin));

        if (ymax === null) next.delete("ymax");
        else next.set("ymax", String(ymax));

        return next;
      },
      { replace: true },
    );
  }, [debounced.ymin, debounced.ymax, setSearchParams]);

  function setMode(mode) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set("mode", mode);
        return next;
      },
      { replace: true },
    );
  }

  function setYears(ymin, ymax) {
    setDraft({ ymin, ymax });
  }

  function updateYear(key, value) {
    setDraft((current) => ({ ...current, [key]: value.slice(0, 4) }));
  }

  function submit() {
    navigate(
      `/hasil?${filterQuery(
        {
          ...filters,
          ymin: parseYear(draft.ymin),
          ymax: parseYear(draft.ymax),
        },
        { withTop: true },
      )}`,
    );
  }

  const presetsActive = (preset) =>
    draft.ymin === preset.ymin && draft.ymax === preset.ymax;

  return (
    <Shell className="flex flex-col justify-between py-1 sm:py-3">
      {/* Bagian Atas: Nav & Judul */}
      <div className="shrink-0">
        <div className="flex items-center justify-between">
          <Link
            to={`/prioritas?${filterQuery(filters)}`}
            className="link-quiet rise"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Kembali ke bobot AHP
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-wider text-clay">
            Langkah 3 dari 4
          </span>
        </div>

        <div className="rise mt-1 text-center">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-cream sm:text-[30px]">
            Atur pencocokan dan tahun
          </h1>
          <div className="mt-1 flex flex-wrap justify-center items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase text-clay">Genre terpilih:</span>
            {filters.genres.length ? (
              filters.genres.map((genre) => (
                <span key={genre} className="chip chip-sand chip-xs">
                  {genre}
                </span>
              ))
            ) : (
              <span className="chip chip-xs text-cream/65">
                Semua genre (tanpa filter genre)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bagian Tengah: Form Preferensi.
          Di layar pendek hanya bagian isian yang scroll, jadi tombol hitung selalu terlihat. */}
      <div className="my-auto flex min-h-0 w-full flex-1 flex-col sm:flex-none">
        <form
          id="form-preferensi"
          className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 sm:flex-none"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
              event.preventDefault();
              submit();
            }
          }}
        >
          {/* Pilihan Mode Pencocokan: Bentuk Segitiga Terbalik (2 di atas, 1 di bawah tengah) */}
          <div>
            <span className="eyebrow block mb-1.5">Cara mencocokkan genre</span>
            <div className="space-y-2.5">
              {/* Baris Atas: 2 Pilihan */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className="choice flex cursor-pointer items-center justify-between rounded-xl border border-ink-line/70 bg-ink-soft/70 p-3.5 transition-all hover:border-clay/60 hover:bg-ink-hi"
                  data-selected={filters.mode === "any"}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="mode"
                      value="any"
                      className="sr-only"
                      checked={filters.mode === "any"}
                      onChange={() => setMode("any")}
                    />
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                        filters.mode === "any" ? "border-sand bg-sand/20" : "border-clay/60",
                      )}
                    >
                      {filters.mode === "any" ? (
                        <span className="h-2 w-2 rounded-full bg-sand" />
                      ) : null}
                    </span>
                    <div>
                      <span className="block text-[13.5px] font-medium text-cream">
                        Cukup salah satu genre
                      </span>
                      <span className="block text-[11px] text-cream/65">
                        Lolos bila punya minimal 1 genre pilihan
                      </span>
                    </div>
                  </div>
                  <div className="text-right pl-2 shrink-0">
                    <span className="block font-mono text-[14px] font-semibold text-cream">
                      {prefs ? fint(prefs.n_any) : "…"}
                    </span>
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-clay">
                      film
                    </span>
                  </div>
                </label>

                <label
                  className="choice flex cursor-pointer items-center justify-between rounded-xl border border-ink-line/70 bg-ink-soft/70 p-3.5 transition-all hover:border-clay/60 hover:bg-ink-hi"
                  data-selected={filters.mode === "all"}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="mode"
                      value="all"
                      className="sr-only"
                      checked={filters.mode === "all"}
                      onChange={() => setMode("all")}
                    />
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                        filters.mode === "all" ? "border-sand bg-sand/20" : "border-clay/60",
                      )}
                    >
                      {filters.mode === "all" ? (
                        <span className="h-2 w-2 rounded-full bg-sand" />
                      ) : null}
                    </span>
                    <div>
                      <span className="block text-[13.5px] font-medium text-cream">
                        Harus memuat semua genre
                      </span>
                      <span className="block text-[11px] text-cream/65">
                        Lolos bila memuat semua (boleh ada tambahan)
                      </span>
                    </div>
                  </div>
                  <div className="text-right pl-2 shrink-0">
                    <span className="block font-mono text-[14px] font-semibold text-cream">
                      {prefs ? fint(prefs.n_all) : "…"}
                    </span>
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-clay">
                      film
                    </span>
                  </div>
                </label>
              </div>

              {/* Baris Bawah: 1 Pilihan di Tengah (Bentuk Segitiga Terbalik) */}
              <div className="flex justify-center">
                <label
                  className="choice w-full sm:w-[calc(50%-5px)] flex cursor-pointer items-center justify-between rounded-xl border border-ink-line/70 bg-ink-soft/70 p-3.5 transition-all hover:border-clay/60 hover:bg-ink-hi"
                  data-selected={filters.mode === "exact"}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="mode"
                      value="exact"
                      className="sr-only"
                      checked={filters.mode === "exact"}
                      onChange={() => setMode("exact")}
                    />
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                        filters.mode === "exact" ? "border-sand bg-sand/20" : "border-clay/60",
                      )}
                    >
                      {filters.mode === "exact" ? (
                        <span className="h-2 w-2 rounded-full bg-sand" />
                      ) : null}
                    </span>
                    <div>
                      <span className="block text-[13.5px] font-medium text-cream">
                        Hanya genre terpilih
                      </span>
                      <span className="block text-[11px] text-cream/65">
                        Tepat sama, tanpa tambahan genre lain
                      </span>
                    </div>
                  </div>
                  <div className="text-right pl-2 shrink-0">
                    <span className="block font-mono text-[14px] font-semibold text-cream">
                      {prefs ? fint(prefs.n_exact) : "…"}
                    </span>
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-clay">
                      film
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Rentang Tahun & Preset dalam Satu Panel Sejajar */}
          <div className="rounded-xl border border-ink-line/60 bg-ink/30 p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="eyebrow">Rentang tahun</span>
                <span className="text-[11px] text-cream/50">(1902–1999)</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase text-clay mr-1">Preset:</span>
                {PRESETS.map((preset) => {
                  const active = presetsActive(preset);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setYears(preset.ymin, preset.ymax)}
                      className={cx(
                        "rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors",
                        active
                          ? "border-sand bg-sand/15 text-cream"
                          : "border-ink-line text-cream/65 hover:border-clay hover:text-cream",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:max-w-md">
              <div>
                <label htmlFor="year-min" className="block font-mono text-[9px] uppercase tracking-wider text-clay">
                  Tahun Mulai
                </label>
                <input
                  id="year-min"
                  type="number"
                  inputMode="numeric"
                  className="field mt-1 h-9 min-h-[36px] text-xs"
                  placeholder={meta ? String(meta.year_min) : "1902"}
                  min={meta?.year_min}
                  max={meta?.year_max}
                  value={draft.ymin}
                  onChange={(event) => updateYear("ymin", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="year-max" className="block font-mono text-[9px] uppercase tracking-wider text-clay">
                  Tahun Akhir
                </label>
                <input
                  id="year-max"
                  type="number"
                  inputMode="numeric"
                  className="field mt-1 h-9 min-h-[36px] text-xs"
                  placeholder={meta ? String(meta.year_max) : "1999"}
                  min={meta?.year_min}
                  max={meta?.year_max}
                  value={draft.ymax}
                  onChange={(event) => updateYear("ymax", event.target.value)}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Tombol Hitung Ranking: tetap di layar, isian di atasnya yang menyesuaikan */}
        <div className="shrink-0 pt-2 pb-2">
          <button
            type="submit"
            form="form-preferensi"
            className="btn btn-primary w-full min-h-[44px] text-[15px] font-semibold shadow-md shadow-sand/10"
          >
            Lihat rekomendasi
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bagian Bawah: Info Footer Singkat */}
      <div className="shrink-0 text-center font-mono text-[10px] text-clay/80 pt-1">
        Langkah berikutnya: lihat hasil peringkat TOPSIS dengan bobot AHP pilihanmu.
      </div>
    </Shell>
  );
}
