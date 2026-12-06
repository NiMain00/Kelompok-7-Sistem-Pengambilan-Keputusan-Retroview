import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow, Notice } from "../components/ui";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  FilmIcon,
  InfoIcon,
  ScaleIcon,
} from "../components/Icons";
import { buildQuery } from "../lib/api";
import { cx } from "../lib/cx";
import { fdec, fint } from "../lib/format";
import { filterQuery, readFilters } from "../lib/query";
import { useResource } from "../lib/useResource";
import {
  AHP_CRITERIA,
  AHP_PAIRS,
  DEFAULT_AHP_VALUES,
  computeAHP,
  describePairwise,
  formatPairwiseValue,
  isDefaultAHP,
  judgmentToValue,
  parseAHPParam,
  serializeAHP,
  valueToJudgment,
} from "../lib/ahp";

const DUEL_COUNT = AHP_PAIRS.length;
const INTENSITY_OPTIONS = [
  {
    value: 2,
    label: "Antara sama dan sedikit lebih penting",
    hint: 'antara "sama penting" dan "sedikit lebih penting"',
  },
  {
    value: 3,
    label: "Sedikit lebih penting",
    hint: '"sedikit lebih penting"',
  },
  {
    value: 4,
    label: "Antara sedikit dan lebih penting",
    hint: 'antara "sedikit lebih penting" dan "lebih penting"',
  },
  {
    value: 5,
    label: "Lebih penting",
    hint: '"lebih penting"',
  },
  {
    value: 6,
    label: "Antara lebih dan sangat penting",
    hint: 'antara "lebih penting" dan "sangat lebih penting"',
  },
  {
    value: 7,
    label: "Sangat lebih penting",
    hint: '"sangat lebih penting"',
  },
  {
    value: 8,
    label: "Antara sangat dan mutlak",
    hint: 'antara "sangat lebih penting" dan "mutlak lebih penting"',
  },
  {
    value: 9,
    label: "Mutlak lebih penting",
    hint: '"mutlak lebih penting"',
  },
];

function CriterionChoice({ criterion, selected, onSelect, id }) {
  return (
    <button
      id={id}
      type="button"
      data-selected={selected ? "true" : "false"}
      aria-pressed={selected}
      onClick={onSelect}
      className="choice group h-full min-h-[172px] flex-col items-stretch p-4 text-left transition-transform active:scale-[0.99]"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={cx(
            "inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
            selected
              ? "border-sand/50 bg-sand/15 text-sand"
              : "border-ink-line/80 bg-ink/40 text-clay group-hover:text-sand",
          )}
        >
          <FilmIcon className="h-5 w-5" />
        </span>
        <span
          aria-hidden="true"
          className={cx(
            "inline-flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
            selected
              ? "border-sand bg-sand text-ink-deep"
              : "border-ink-line/80 text-transparent",
          )}
        >
          <CheckIcon className="h-3 w-3" />
        </span>
      </div>

      <div className="mt-3">
        <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-sand">
          {criterion.code}
        </p>
        <p className="mt-1 text-[15px] font-semibold leading-tight text-cream">
          {criterion.name}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-cream/65">
          {criterion.desc}
        </p>
      </div>
    </button>
  );
}

function DuelProgress({ current, total }) {
  return (
    <div
      className="flex items-center gap-1"
      role="progressbar"
      aria-label="Kemajuan penilaian kriteria"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(current, total)}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cx(
            "h-1.5 w-4 rounded-full transition-colors duration-300 motion-reduce:transition-none sm:w-6",
            index < current ? "bg-sand" : "bg-ink-line",
          )}
        />
      ))}
    </div>
  );
}

function IntensityPicker({
  pairIndex,
  direction,
  intensity,
  onChange,
  onCommit,
}) {
  const pair = AHP_PAIRS[pairIndex];
  const selected = AHP_CRITERIA[direction === "left" ? pair.left : pair.right];
  const other = AHP_CRITERIA[direction === "left" ? pair.right : pair.left];
  const option =
    INTENSITY_OPTIONS.find((item) => item.value === intensity) ??
    INTENSITY_OPTIONS[0];

  return (
    <div className="panel mt-1 border-sand/35 bg-sand/[0.04] p-3.5 rise">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <label
            htmlFor="ahp-intensity"
            className="eyebrow block text-sand"
          >
            Seberapa lebih penting?
          </label>
          <p className="mt-1 text-[12px] leading-snug text-cream/70">
            <span className="font-medium text-cream">{selected.name}</span>{" "}
            dibanding {other.name}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <select
              id="ahp-intensity"
              className="field h-11 min-h-[44px] appearance-none pr-10 text-[12px]"
              value={String(intensity)}
              onChange={(event) => onChange(Number(event.target.value))}
              aria-describedby="ahp-intensity-hint"
            >
              {INTENSITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value} — {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-clay" />
          </div>

          <button
            type="button"
            className="btn btn-primary h-11 min-h-0 w-full shrink-0 px-3 text-[12px] sm:w-auto"
            onClick={onCommit}
          >
            Lanjut
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p
        id="ahp-intensity-hint"
        className="mt-2 text-[11px] leading-relaxed text-sand"
      >
        Nilai {intensity}: {option.hint}
      </p>
    </div>
  );
}

function DuelStep({
  pairIndex,
  direction,
  intensity,
  editing,
  onDirection,
  onIntensity,
  onCommit,
  onBack,
  canBack,
  headingRef,
}) {
  const pair = AHP_PAIRS[pairIndex];
  const left = AHP_CRITERIA[pair.left];
  const right = AHP_CRITERIA[pair.right];
  const leftSelected = direction === "left";
  const rightSelected = direction === "right";
  const intensityRef = useRef(null);

  useEffect(() => {
    if (direction !== "left" && direction !== "right") return undefined;

    const timer = window.setTimeout(() => {
      const node = intensityRef.current;
      if (!node) return;

      const rect = node.getBoundingClientRect();
      if (rect.bottom <= window.innerHeight - 88) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      node.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }, 40);

    return () => window.clearTimeout(timer);
  }, [direction]);

  return (
    <div className="rise space-y-3">
      <div>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-[22px] font-semibold leading-[1.16] tracking-[-0.025em] text-cream focus:outline-none sm:text-[26px]"
        >
          Saat memilih film, mana yang lebih penting buatmu?
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-cream/55">
          Pilih satu, lalu tentukan seberapa penting. Jawaban bisa diubah nanti.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] sm:items-stretch sm:gap-0">
        <CriterionChoice
          id={`ahp-duel-${pairIndex}-left`}
          criterion={left}
          selected={leftSelected}
          onSelect={() => onDirection("left")}
        />

        <div
          aria-hidden="true"
          className="flex items-center justify-center py-0.5 sm:py-0"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-line bg-ink-deep font-mono text-[9px] font-bold uppercase tracking-wider text-clay shadow-sm">
            VS
          </span>
        </div>

        <CriterionChoice
          id={`ahp-duel-${pairIndex}-right`}
          criterion={right}
          selected={rightSelected}
          onSelect={() => onDirection("right")}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          className="btn btn-ghost h-11 min-h-0 px-3 text-[12px] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10"
          onClick={onBack}
          disabled={!canBack}
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {editing ? "Kembali ke ringkasan" : "Kembali"}
        </button>

        <button
          type="button"
          aria-pressed={direction === "same"}
          className={cx(
            "btn h-11 min-h-0 border px-3 text-[12px] transition-colors sm:h-10",
            direction === "same"
              ? "border-sand bg-sand/15 text-cream"
              : "border-ink-line bg-ink/30 text-cream/80 hover:border-sand/60 hover:text-cream",
          )}
          onClick={() => onDirection("same")}
        >
          <ScaleIcon className="h-4 w-4 text-sand" />
          Sama penting
        </button>
      </div>

      {direction === "same" ? (
        <p className="text-[10.5px] leading-relaxed text-cream/50">
          Kedua kriteria dianggap sama penting. Klik “Sama penting” untuk
          menyimpan jawaban ini.
        </p>
      ) : null}

      {direction === "left" || direction === "right" ? (
        <div ref={intensityRef}>
          <IntensityPicker
            pairIndex={pairIndex}
            direction={direction}
            intensity={intensity}
            onChange={onIntensity}
            onCommit={onCommit}
          />
        </div>
      ) : null}
    </div>
  );
}

function joinCriterionNames(names) {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} dan ${names[names.length - 1]}`;
}

function SummaryStep({ ahp, values, onEdit, onReset, headingRef }) {
  const topWeight = Math.max(...ahp.weights);
  const topIndices = ahp.weights.reduce((indices, weight, index) => {
    if (Math.abs(weight - topWeight) < 1e-9) indices.push(index);
    return indices;
  }, []);
  const topNames = topIndices.map((index) => AHP_CRITERIA[index].name);
  const allTied = topIndices.length === AHP_CRITERIA.length;
  const topPct = Math.round(topWeight * 100);

  return (
    <div className="rise space-y-3">
      <div className="panel overflow-hidden">
        <div className="border-b border-ink-line/50 bg-gradient-to-br from-sand/15 via-sand/[0.06] to-transparent p-4 sm:p-5">
          <p className="eyebrow text-sand">Selesai filmmu</p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 text-[22px] font-semibold leading-[1.16] tracking-[-0.025em] text-cream focus:outline-none sm:text-[26px]"
          >
            {allTied ? (
              <>
                Semua kriteria sama penting{" "}
                <span className="whitespace-nowrap font-mono text-[0.78em] text-cream/75">
                  ({topPct}%)
                </span>
              </>
            ) : topIndices.length > 1 ? (
              <>
                <span className="text-sand">
                  {joinCriterionNames(topNames)}
                </span>{" "}
                sama-sama paling penting{" "}
                <span className="whitespace-nowrap font-mono text-[0.78em] text-cream/75">
                  ({topPct}%)
                </span>
              </>
            ) : (
              <>
                Kamu paling mengutamakan{" "}
                <span className="text-sand">{topNames[0]}</span>{" "}
                <span className="whitespace-nowrap font-mono text-[0.78em] text-cream/75">
                  ({topPct}%)
                </span>
              </>
            )}
          </h2>
          <p className="mt-1.5 max-w-[52ch] text-[12px] leading-relaxed text-cream/60">
            Bobot ini menjadi dasar peringkat TOPSIS. Semua jawaban di bawah
            bisa diklik untuk diubah.
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {AHP_CRITERIA.map((criterion, index) => (
              <span
                key={criterion.code}
                className={cx(
                  "chip",
                  topIndices.includes(index) && "chip-sand",
                )}
              >
                {criterion.code} {Math.round(ahp.weights[index] * 100)}%
              </span>
            ))}
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-cream">Jawabanmu</p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-clay/75">
              Klik untuk mengubah
            </p>
          </div>

          <ul className="mt-1 divide-y divide-ink-line/40">
            {AHP_PAIRS.map((pair, index) => {
              const left = AHP_CRITERIA[pair.left];
              const right = AHP_CRITERIA[pair.right];
              return (
                <li key={`${pair.left}-${pair.right}`}>
                  <button
                    type="button"
                    onClick={() => onEdit(index)}
                    className="group flex min-h-[44px] w-full items-center gap-2.5 py-2.5 text-left transition-colors"
                    aria-label={`Ubah perbandingan ${left.code} dan ${right.code}: ${describePairwise(
                      index,
                      values[index],
                    )}`}
                  >
                    <span className="flex w-[74px] shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-clay">
                      <span className="font-bold text-sand">{left.code}</span>
                      <span className="text-clay/50">vs</span>
                      <span className="font-bold text-sand">{right.code}</span>
                    </span>
                    <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-cream/75 transition-colors group-hover:text-cream">
                      {describePairwise(index, values[index])}
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] font-semibold text-sand">
                      {formatPairwiseValue(values[index])}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-clay transition-colors group-hover:text-sand">
                      <span className="hidden sm:inline">Ubah</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-line/40 pt-3">
            <button
              type="button"
              className="btn btn-ghost h-11 min-h-0 px-3 text-[11px] sm:h-9"
              onClick={onReset}
            >
              Ulangi dari awal
            </button>
            <span className="text-[10px] leading-snug text-cream/50">
              Jawabanmu tersimpan di tautan halaman ini.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function WeightBars({ ahp }) {
  return (
    <div className="space-y-2.5">
      {AHP_CRITERIA.map((criterion, index) => {
        const weight = ahp.weights[index];
        const pct = Math.round(weight * 100);
        return (
          <div key={criterion.code}>
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-bold text-sand">
                  {criterion.code}
                </span>
                <span className="ml-1.5 text-[10.5px] text-cream/80">
                  {criterion.name}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[11px] font-semibold text-cream">
                {pct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-line/60">
              <div
                className="h-full rounded-full bg-sand transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.max(2, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConsistencyBadge({ ahp }) {
  const gauge = Math.min(100, (ahp.cr / 0.2) * 100);

  return (
    <div
      className={cx(
        "rounded-lg border px-3 py-2",
        ahp.consistent
          ? "border-sand/30 bg-sand/[0.06]"
          : "border-amber-400/40 bg-amber-400/[0.08]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cx(
            "flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider",
            ahp.consistent ? "text-sand" : "text-amber-200",
          )}
        >
          {ahp.consistent ? (
            <CheckIcon className="h-3 w-3" />
          ) : (
            <InfoIcon className="h-3 w-3" />
          )}
          {ahp.consistent ? "Penilaian konsisten" : "Belum konsisten"}
        </span>
        <span className="font-mono text-[10px] text-cream/80">
          CR {fdec(ahp.cr, 3)}
        </span>
      </div>

      <div className="relative mt-1.5 h-1 overflow-hidden rounded-full bg-ink-line/60">
        <div
          className={cx(
            "h-full rounded-full",
            ahp.consistent ? "bg-sand" : "bg-amber-400",
          )}
          style={{ width: `${gauge}%` }}
        />
        <span
          className="absolute top-0 h-full w-px bg-cream/45"
          style={{ left: "50%" }}
          title="Batas CR 0,10"
        />
      </div>

      <p className="mt-1 text-[9.5px] leading-snug text-cream/55">
        {ahp.consistent
          ? `Jawabanmu konsisten (CR ${fdec(ahp.cr, 3)}, batas 0,10).`
          : `Jawabanmu belum konsisten (CR ${fdec(ahp.cr, 3)}, batas 0,10) — sesuaikan perbandingan yang terlalu ekstrem.`}
      </p>
    </div>
  );
}

function ConsistencyWarning({ ahp, onReset }) {
  if (ahp.consistent) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-400/50 bg-amber-400/[0.08] p-3.5"
    >
      <div className="flex items-start gap-2.5">
        <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-amber-100">
            Penilaian belum konsisten — CR {fdec(ahp.cr, 3)} ≥ 0,10
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream/70">
            Sesuaikan perbandingan yang terlalu ekstrem atau pakai standar
            rekomendasi sistem.
          </p>
          <button
            type="button"
            className="btn btn-ghost mt-2 h-11 min-h-0 px-3 text-[11px] sm:h-8"
            onClick={onReset}
          >
            Kembalikan ke standar rekomendasi sistem
          </button>
        </div>
      </div>
    </div>
  );
}

function InvalidCRModal({ open, ahp, onClose, onFix, onReset }) {
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      document.getElementById("invalid-cr-fix")?.focus();
    }, 40);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-deep/85 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invalid-cr-title"
        aria-describedby="invalid-cr-desc"
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-amber-400/40 bg-ink-soft shadow-2xl shadow-black/70"
      >
        <div className="h-1 w-full bg-gradient-to-r from-amber-500/30 via-amber-300 to-amber-500/30" />

        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-amber-400/10 text-amber-200">
              <InfoIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-amber-200">
                CR {fdec(ahp.cr, 3)} ≥ 0,10
              </p>
              <h2
                id="invalid-cr-title"
                className="mt-1 text-[18px] font-semibold leading-snug text-cream"
              >
                Prioritas belum konsisten
              </h2>
            </div>
            <button
              type="button"
              aria-label="Tutup popup"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-line text-[18px] leading-none text-clay transition-colors hover:border-sand/50 hover:text-cream"
              onClick={onClose}
            >
              ×
            </button>
          </div>

          <p
            id="invalid-cr-desc"
            className="mt-3 text-[12px] leading-relaxed text-cream/70"
          >
            CR harus di bawah 0,10. Sesuaikan perbandingan yang terlalu
            ekstrem atau pakai standar rekomendasi sistem.
          </p>

          <div className="mt-3 rounded-lg border border-ink-line/60 bg-ink/40 p-2.5">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {AHP_PAIRS.map((pair, index) => (
                <div
                  key={`${pair.left}-${pair.right}`}
                  className="rounded-md border border-ink-line/40 bg-ink-deep/40 px-1.5 py-1.5 text-center"
                >
                  <p className="font-mono text-[8.5px] uppercase tracking-wider text-clay">
                    {AHP_CRITERIA[pair.left].code} vs{" "}
                    {AHP_CRITERIA[pair.right].code}
                  </p>
                  <p className="mt-0.5 font-mono text-[12px] font-semibold text-cream">
                    {formatPairwiseValue(ahp.values[index])}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              id="invalid-cr-fix"
              type="button"
              className="btn btn-primary"
              onClick={onFix}
            >
              Atur ulang
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onReset}
            >
              Pakai standar rekomendasi sistem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function WeightPanel({
  ahp,
  isDefault,
  isSummary,
  nCandidates,
  onSubmit,
  onShowSummary,
  onReset,
}) {
  return (
    <div className="panel p-3.5 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-sand">Bobot prioritas Anda</p>
          <p className="mt-1 text-[10.5px] text-cream/55">
            Dihitung otomatis dari 6 perbandingan.
          </p>
        </div>
        <span className="self-start whitespace-nowrap rounded-full border border-ink-line bg-ink/50 px-2 py-0.5 font-mono text-[8px] uppercase tracking-wide text-clay">
          {isDefault ? "Standar rekomendasi sistem" : "Personal"}
        </span>
      </div>

      <div className="mt-3">
        <WeightBars ahp={ahp} />
      </div>

      <div className="mt-3">
        <ConsistencyBadge ahp={ahp} />
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-cream/55">
        Data film tidak berubah. Hanya bobot kriterianya.
      </p>

      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          className="btn btn-primary hidden w-full lg:flex"
          onClick={isSummary ? onSubmit : onShowSummary}
        >
          {isSummary ? "Lanjut ke preferensi" : "Lihat ringkasan"}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="btn btn-ghost w-full text-[12px]"
          onClick={onReset}
        >
          Kembalikan ke standar rekomendasi sistem
        </button>
      </div>

      <p className="mt-2 text-center font-mono text-[9px] text-clay/70">
        {nCandidates != null
          ? `${fint(nCandidates)} film akan diranking`
          : "Menghitung kandidat…"}
      </p>
    </div>
  );
}

function MobileActionBar({
  ahp,
  isSummary,
  onSubmit,
  onShowSummary,
  onReset,
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-line/70 bg-ink-deep/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[9.5px] text-cream/70">
            {ahp.weights
              .map(
                (weight, index) =>
                  `${AHP_CRITERIA[index].code} ${Math.round(weight * 100)}%`,
              )
              .join(" · ")}
          </p>
          <p
            className={cx(
              "mt-0.5 font-mono text-[9px] uppercase tracking-wider",
              ahp.consistent ? "text-sand" : "text-amber-200",
            )}
          >
            {ahp.consistent
              ? `Konsisten · CR ${fdec(ahp.cr, 3)}`
              : `Belum konsisten · CR ${fdec(ahp.cr, 3)}`}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost h-11 min-h-0 shrink-0 px-2.5 text-[10px]"
          onClick={onReset}
        >
          Reset
        </button>
        <button
          type="button"
          className="btn btn-primary h-11 min-h-0 shrink-0 px-3 text-[12px]"
          onClick={isSummary ? onSubmit : onShowSummary}
        >
          {isSummary ? "Preferensi" : "Ringkasan"}
        </button>
      </div>
    </div>
  );
}

function AhpMatrix({ ahp }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[440px] border-collapse text-center text-[11px]">
          <thead>
            <tr>
              <th className="px-2 py-1.5 text-left font-mono text-[9px] uppercase tracking-wider text-clay">
                Kriteria
              </th>
              {AHP_CRITERIA.map((criterion) => (
                <th
                  key={criterion.code}
                  className="px-2 py-1.5 font-mono text-[9px] uppercase tracking-wider text-clay"
                >
                  {criterion.code}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-line/40">
            {ahp.matrix.map((row, rowIndex) => (
              <tr key={AHP_CRITERIA[rowIndex].code}>
                <th className="px-2 py-1.5 text-left font-mono text-[10px] font-bold text-sand">
                  {AHP_CRITERIA[rowIndex].code}
                </th>
                {row.map((value, columnIndex) => (
                  <td
                    key={`${rowIndex}-${columnIndex}`}
                    className={cx(
                      "px-2 py-1.5 font-mono tabular-nums",
                      rowIndex === columnIndex && "text-clay",
                      rowIndex > columnIndex && "bg-sand/[0.06] text-cream",
                      rowIndex < columnIndex && "text-cream/45",
                    )}
                  >
                    {formatPairwiseValue(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-cream/55">
        Nilai 3 = baris 3× lebih penting dari kolom. Sel di atas diagonal adalah
        kebalikannya.
      </p>
    </div>
  );
}

function MethodDetails({ ahp }) {
  return (
    <div className="space-y-2">
      <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-cream/65">
        <li>Enam penilaian disusun menjadi matriks perbandingan 4×4.</li>
        <li>
          Bobot prioritas dihitung sebagai eigenvector utama matriks
          perbandingan.
        </li>
        <li>
          Konsistensi diuji memakai λmax, Consistency Index (CI), dan
          Consistency Ratio (CR). Penilaian valid bila CR &lt; 0,10.
        </li>
      </ol>
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-ink-line/60 bg-ink/30 px-3 py-2 font-mono text-[10px] text-cream/70 sm:grid-cols-4">
        <span>λmax {fdec(ahp.lambdaMax, 4)}</span>
        <span>CI {fdec(ahp.ci, 4)}</span>
        <span>RI {fdec(ahp.ri, 2)}</span>
        <span className={ahp.consistent ? "text-sand" : "text-amber-200"}>
          CR {fdec(ahp.cr, 4)}
        </span>
      </div>
    </div>
  );
}

function areValuesEqual(left, right) {
  return (
    left.length === right.length &&
    left.every(
      (value, index) => Math.abs(value - right[index]) < 1e-6,
    )
  );
}

export default function Prioritas() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const filters = readFilters(searchParams);

  const initialValues = parseAHPParam(filters.ahp) ?? DEFAULT_AHP_VALUES;
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState(() =>
    parseAHPParam(filters.ahp) ? DUEL_COUNT : 0,
  );
  const [direction, setDirection] = useState(null);
  const [intensity, setIntensity] = useState(2);
  const [editingFromSummary, setEditingFromSummary] = useState(false);
  const [invalidOpen, setInvalidOpen] = useState(false);
  const headingRef = useRef(null);
  const previousStepRef = useRef(step);
  const focusCardRef = useRef(false);
  const ahp = useMemo(() => computeAHP(values), [values]);
  const isDefault = isDefaultAHP(values);
  const ahpParam = isDefault ? null : serializeAHP(values);
  const isSummary = step >= DUEL_COUNT;

  useEffect(() => {
    const parsed = parseAHPParam(filters.ahp) ?? DEFAULT_AHP_VALUES;
    setValues((current) =>
      areValuesEqual(current, parsed) ? current : parsed,
    );
    setInvalidOpen(false);
  }, [filters.ahp]);

  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;

    if (focusCardRef.current) {
      focusCardRef.current = false;
      window.requestAnimationFrame(() => {
        document
          .getElementById(`ahp-duel-0-left`)
          ?.focus({ preventScroll: true });
      });
      return;
    }

    const heading = headingRef.current;
    if (!heading) return;

    heading.focus({ preventScroll: true });
    const rect = heading.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      heading.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [step]);

  const prefPath = `/api/preferences?${buildQuery({
    genre: filters.genres,
    mode: filters.mode,
    ymin: filters.ymin,
    ymax: filters.ymax,
  })}`;
  const { data: prefs } = useResource(prefPath);
  const nCandidates = prefs
    ? filters.mode === "all"
      ? prefs.n_all
      : filters.mode === "exact"
        ? prefs.n_exact
        : prefs.n_any
    : null;

  const backHref = `/genre?${buildQuery({
    genre: filters.genres,
    ahp: ahpParam,
  })}`;

  function persistValues(next) {
    setValues(next);
    setInvalidOpen(false);
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        if (isDefaultAHP(next)) params.delete("ahp");
        else params.set("ahp", serializeAHP(next));
        return params;
      },
      { replace: true },
    );

    if (editingFromSummary) {
      setEditingFromSummary(false);
      setDirection(null);
      setStep(DUEL_COUNT);
      return;
    }

    setDirection(null);
    setIntensity(2);
    setStep((current) => Math.min(DUEL_COUNT, current + 1));
  }

  function chooseDirection(nextDirection) {
    if (nextDirection === "same") {
      const next = values.slice();
      next[step] = 1;
      persistValues(next);
      return;
    }

    setDirection(nextDirection);
    setIntensity(2);
  }

  function changeIntensity(nextIntensity) {
    if (direction !== "left" && direction !== "right") return;
    setIntensity(nextIntensity);

    const next = values.slice();
    next[step] = judgmentToValue(direction, nextIntensity);
    persistValues(next);
  }

  function commitJudgment() {
    if (direction !== "left" && direction !== "right") return;

    const next = values.slice();
    next[step] = judgmentToValue(direction, intensity);
    persistValues(next);
  }

  function resetAHP() {
    setValues(DEFAULT_AHP_VALUES);
    setStep(0);
    setDirection(null);
    setIntensity(2);
    setEditingFromSummary(false);
    setInvalidOpen(false);
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.delete("ahp");
        return params;
      },
      { replace: true },
    );
  }

  function resetToDefault() {
    const keepSummary = isSummary;
    setValues(DEFAULT_AHP_VALUES);
    setDirection(null);
    setIntensity(2);
    setEditingFromSummary(false);
    setInvalidOpen(false);
    setStep(keepSummary ? DUEL_COUNT : 0);
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        if (keepSummary) params.set("ahp", serializeAHP(DEFAULT_AHP_VALUES));
        else params.delete("ahp");
        return params;
      },
      { replace: true },
    );
  }

  function showSummary() {
    setDirection(null);
    setIntensity(2);
    setEditingFromSummary(false);
    setStep(DUEL_COUNT);
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.set("ahp", serializeAHP(values));
        return params;
      },
      { replace: true },
    );
  }

  const closeInvalid = useCallback(() => {
    setInvalidOpen(false);
  }, []);

  function fixInvalid() {
    setInvalidOpen(false);
    setDirection(null);
    setIntensity(2);
    setEditingFromSummary(false);

    if (step === 0) {
      focusCardRef.current = false;
      window.requestAnimationFrame(() => {
        document
          .getElementById("ahp-duel-0-left")
          ?.focus({ preventScroll: true });
      });
      return;
    }

    focusCardRef.current = true;
    setStep(0);
  }

  function startEdit(pairIndex) {
    const judgment = valueToJudgment(values[pairIndex]);
    setEditingFromSummary(true);
    setDirection(judgment.direction);
    setIntensity(judgment.intensity ?? 2);
    setStep(pairIndex);
  }

  function goBack() {
    if (editingFromSummary) {
      setEditingFromSummary(false);
      setDirection(null);
      setStep(DUEL_COUNT);
      return;
    }

    if (step <= 0) return;

    const previous = step - 1;
    const judgment = valueToJudgment(values[previous]);
    setDirection(judgment.direction);
    setIntensity(judgment.intensity ?? 2);
    setStep(previous);
  }

  function submit() {
    if (!ahp.consistent) {
      setInvalidOpen(true);
      return;
    }

    navigate(
      `/preferensi?${filterQuery(
        { ...filters, ahp: ahpParam },
        { withTop: true },
      )}`,
    );
  }

  return (
    <Shell
      scroll={true}
      top="pt-1 sm:pt-2"
      className="space-y-2 pb-24 lg:pb-4"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-2">
          <Link to={backHref} className="link-quiet rise">
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Kembali ke genre
          </Link>
          <span className="whitespace-nowrap font-mono text-[9.5px] uppercase tracking-wider text-clay">
            Langkah 2 dari 4 · Bobot AHP
          </span>
        </div>

        {nCandidates === 0 ? (
          <div className="mx-auto mt-2 max-w-xl">
            <Notice>
              Tidak ada film yang lolos filter ini. Kembali ke genre &amp;
              tahun untuk mengubah pilihan sebelum menghitung ranking.
            </Notice>
          </div>
        ) : null}

        <div className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <section className="order-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Eyebrow>
                {isSummary ? "Ringkasan prioritas" : "Prioritas kriteria"}
              </Eyebrow>
              <div className="flex items-center gap-2">
                <DuelProgress current={step} total={DUEL_COUNT} />
                <span className="rounded-full border border-ink-line bg-ink/40 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-cream/70">
                  {isSummary
                    ? "Selesai"
                    : editingFromSummary
                      ? `Ubah duel ${step + 1}`
                      : `Duel ${step + 1} dari ${DUEL_COUNT}`}
                </span>
              </div>
            </div>

            {isSummary ? (
              <SummaryStep
                ahp={ahp}
                values={values}
                onEdit={startEdit}
                onReset={resetAHP}
                headingRef={headingRef}
              />
            ) : (
              <DuelStep
                key={`duel-${step}-${editingFromSummary ? "edit" : "baru"}`}
                pairIndex={step}
                direction={direction}
                intensity={intensity}
                editing={editingFromSummary}
                onDirection={chooseDirection}
                onIntensity={changeIntensity}
                onCommit={commitJudgment}
                onBack={goBack}
                canBack={step > 0 || editingFromSummary}
                headingRef={headingRef}
              />
            )}

            <ConsistencyWarning ahp={ahp} onReset={resetToDefault} />
          </section>

          <aside className="order-2 lg:sticky lg:top-3">
            <WeightPanel
              ahp={ahp}
              isDefault={isDefault}
              isSummary={isSummary}
              nCandidates={nCandidates}
              onSubmit={submit}
              onShowSummary={showSummary}
              onReset={resetToDefault}
            />
          </aside>
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <details className="group panel overflow-hidden">
            <summary className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[11.5px] font-medium text-cream">
              <span className="flex items-center gap-2">
                <ScaleIcon className="h-4 w-4 text-sand" />
                Lihat matriks AHP
              </span>
              <ChevronDownIcon className="h-4 w-4 text-clay transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-ink-line/50 px-3.5 py-3">
              <AhpMatrix ahp={ahp} />
            </div>
          </details>

          <details className="group panel overflow-hidden">
            <summary className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[11.5px] font-medium text-cream">
              <span className="flex items-center gap-2">
                <InfoIcon className="h-4 w-4 text-sand" />
                Cara menghitung bobot AHP
              </span>
              <ChevronDownIcon className="h-4 w-4 text-clay transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-ink-line/50 px-3.5 py-3">
              <MethodDetails ahp={ahp} />
            </div>
          </details>
        </div>
      </div>

      <MobileActionBar
        ahp={ahp}
        isSummary={isSummary}
        onSubmit={submit}
        onShowSummary={showSummary}
        onReset={resetToDefault}
      />

      <InvalidCRModal
        open={invalidOpen}
        ahp={ahp}
        onClose={closeInvalid}
        onFix={fixInvalid}
        onReset={resetToDefault}
      />
    </Shell>
  );
}
