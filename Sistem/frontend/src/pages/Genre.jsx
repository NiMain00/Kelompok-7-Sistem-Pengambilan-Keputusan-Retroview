import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow, ErrorPanel, Loading, Notice } from "../components/ui";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "../components/Icons";
import { buildQuery } from "../lib/api";
import { useResource } from "../lib/useResource";

export default function Genre() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: meta, error, loading, reload } = useResource("/api/meta");

  const chosen = searchParams.getAll("genre");
  const showNotice = searchParams.get("kosong") === "1";

  const names = useMemo(
    () => new Set(meta?.genres.map((genre) => genre.name) ?? []),
    [meta],
  );
  const selected = meta ? chosen.filter((genre) => names.has(genre)) : chosen;

  function toggleGenre(name) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        const current = next.getAll("genre");
        const updated = current.includes(name)
          ? current.filter((item) => item !== name)
          : [...current, name];

        next.delete("genre");
        next.delete("kosong");
        for (const item of updated) next.append("genre", item);
        return next;
      },
      { replace: true },
    );
  }

  function goNext() {
    if (!selected.length) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set("kosong", "1");
          return next;
        },
        { replace: true },
      );
      return;
    }
    navigate(
      `/prioritas?${buildQuery({ genre: selected, ahp: searchParams.get("ahp") })}`,
    );
  }

  return (
    <Shell className="flex flex-col justify-between py-1 sm:py-3">
      {/* Bagian Atas: Nav & Header */}
      <div className="shrink-0">
        <div className="flex items-center justify-between">
          <Link to="/" className="link-quiet rise">
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Kembali
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-wider text-clay">
            Langkah 1 dari 4
          </span>
        </div>

        <div className="rise mt-1 text-center">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-cream sm:text-[30px]">
            Pilih genre
          </h1>
          <p className="mt-1 text-[12.5px] text-cream/70">
            Pilih satu atau beberapa genre yang ingin kamu cari.
          </p>
        </div>

        {showNotice ? (
          <div className="mx-auto mt-2 max-w-[420px] rise">
            <Notice>Pilih minimal satu genre untuk melanjutkan.</Notice>
          </div>
        ) : null}
      </div>

      {loading && !meta ? <Loading label="Memuat genre…" className="py-12" /> : null}

      {error ? (
        <div className="my-auto">
          <ErrorPanel
            title="Daftar genre tidak bisa dimuat."
            message={error.message}
            onRetry={reload}
          />
        </div>
      ) : null}

      {/* Bagian Tengah: Grid 19 Genre (tanpa jumlah film).
          Di layar pendek grid ini jadi area scroll sendiri, jadi baris aksi di bawah tetap terlihat. */}
      {meta ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="my-auto w-full py-1">
            <div className="rise grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:gap-2.5">
              {meta.genres.map((genre) => {
                const checked = selected.includes(genre.name);

                return (
                  <label
                    key={genre.name}
                    className="choice relative flex h-[50px] cursor-pointer select-none items-center justify-center rounded-lg border border-ink-line/70 bg-ink-soft/80 px-3 text-center transition-all hover:border-clay/60 hover:bg-ink-hi"
                    data-selected={checked}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleGenre(genre.name)}
                    />
                    {checked ? (
                      <span className="absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full bg-sand text-ink-deep">
                        <CheckIcon className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    ) : null}
                    <span className="text-[13.5px] font-medium leading-none text-cream sm:text-[14px]">
                      {genre.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bagian Bawah: Baris Aksi */}
      <div className="shrink-0 border-t border-ink-line/60 pt-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-clay">
              {selected.length
                ? `${selected.length} genre dipilih`
                : "Belum ada genre dipilih"}
            </span>
            {selected.length > 0 ? (
              <span className="chip chip-sand chip-xs min-w-0 max-w-full">
                <span className="truncate">{selected.join(", ")}</span>
              </span>
            ) : null}
          </div>

          <button
            type="button"
            className="btn btn-primary w-full min-h-[42px] px-6 text-[14px] sm:w-auto sm:min-w-[200px]"
            disabled={selected.length === 0}
            onClick={goNext}
          >
            Lanjut atur prioritas
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Shell>
  );
}
