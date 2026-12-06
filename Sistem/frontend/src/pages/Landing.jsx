import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow } from "../components/ui";
import {
  ArrowRightIcon,
  CheckIcon,
  FilmIcon,
  InfoIcon,
  PlayIcon,
  ScaleIcon,
} from "../components/Icons";
import { AHP_CRITERIA } from "../lib/ahp";
import { fint } from "../lib/format";

const N_MOVIES = 3662;
const N_GENRES = 19;
const YEAR_RANGE = "1902–1999";

const SHOWCASE_FILMS = [
  {
    id: 318,
    title: "The Shawshank Redemption",
    year: 1994,
    genre: "Drama, Crime",
    rank: 1,
    cc: "0,9920",
    poster:
      "https://m.media-amazon.com/images/M/MV5BMDAyY2FhYjctNDc5OS00MDNlLThiMGUtY2UxYWVkNGY2ZjljXkEyXkFqcGc@._V1_QL75_UX380_CR0,4,380,562_.jpg",
  },
  {
    id: 593,
    title: "The Silence of the Lambs",
    year: 1991,
    genre: "Crime, Horror, Thriller",
    rank: 2,
    cc: "0,9564",
    poster:
      "https://m.media-amazon.com/images/M/MV5BNDdhOGJhYzctYzYwZC00YmI2LWI0MjctYjg4ODdlMDExYjBlXkEyXkFqcGc@._V1_QL75_UY562_CR1,0,380,562_.jpg",
  },
  {
    id: 296,
    title: "Pulp Fiction",
    year: 1994,
    genre: "Crime, Drama",
    rank: 3,
    cc: "0,9477",
    poster:
      "https://m.media-amazon.com/images/M/MV5BYTViYTE3ZGQtNDBlMC00ZTAyLTkyODMtZGRiZDg0MjA2YThkXkEyXkFqcGc@._V1_QL75_UY562_CR3,0,380,562_.jpg",
  },
];

const FLOW_STEPS = [
  "Pilih genre",
  "Atur bobot AHP",
  "Atur preferensi",
  "Lihat hasil",
];

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-ink-line/60 bg-ink/35 px-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sand" />
      <div className="min-w-0">
        <p className="font-mono text-[9px] uppercase tracking-wider text-clay">
          {label}
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-cream/80">{value}</p>
      </div>
    </div>
  );
}

// `100svh` can be taller than the area actually visible on screen when the
// browser window extends behind the taskbar. Read the visible page height so
// the hero stays centered in what the user can see.
function readVisibleViewportHeight() {
  if (typeof window === "undefined") return null;

  const chromeHeight = Math.max(0, window.outerHeight - window.innerHeight);
  const visibleHeight = Math.min(
    window.innerHeight,
    window.screen.availHeight -
      Math.max(0, window.screenY || 0) -
      chromeHeight,
  );

  return Math.max(320, Math.round(visibleHeight));
}

function useVisibleViewportHeight() {
  const [height, setHeight] = useState(readVisibleViewportHeight);

  useEffect(() => {
    const update = () => setHeight(readVisibleViewportHeight());

    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return height;
}

export default function Landing() {
  const mainHero = SHOWCASE_FILMS[0];
  const sideHero1 = SHOWCASE_FILMS[1];
  const sideHero2 = SHOWCASE_FILMS[2];
  const visibleViewportHeight = useVisibleViewportHeight();

  return (
    <Shell scroll={true} top="pt-0" className="pb-0">
      <div className="mx-auto w-full max-w-6xl">
        {/* Hero Section: 2 Kolom (Kiri Info & CTA, Kanan Showcase Visual Sinematik) */}
        <section
          className="flex min-h-[calc(100svh-3.5rem)] items-center pb-10 pt-5 sm:pt-8 lg:min-h-[calc(100svh-4rem)]"
          style={
            visibleViewportHeight
              ? { minHeight: `calc(${visibleViewportHeight}px - 6.625rem)` }
              : undefined
          }
        >
          <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Sisi Kiri: Headline, Penjelasan, & Tombol Mulai */}
          <div className="rise lg:col-span-7">
            <Eyebrow rule>Sistem Pendukung Keputusan</Eyebrow>
            <h1 className="mt-2 text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-cream sm:text-[38px] xl:text-[44px]">
              Temukan rekomendasi film lawas terbaik
            </h1>
            <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed text-cream/80 sm:text-[15px]">
              Retroview adalah Sistem Pendukung Keputusan (SPK) pemilihan film
              klasik dengan metode <strong className="font-semibold text-cream">AHP–TOPSIS</strong>.
              Pengguna memilih genre, mengatur bobot prioritas kriteria, lalu
              sistem merangking {fint(N_MOVIES)} film berdasarkan empat kriteria
              penilaian.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/genre"
                className="btn btn-primary px-7 py-3 text-[15px] font-medium shadow-lg shadow-sand/20"
              >
                <PlayIcon className="h-4 w-4 fill-current" />
                Mulai Pemilihan Film
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            {/* Micro Feature Highlights */}
            <div className="mt-6 flex flex-wrap items-center gap-2 pt-1 font-mono text-[10.5px] text-clay">
              <span className="flex items-center gap-1.5 rounded-md border border-ink-line/60 bg-ink/40 px-2.5 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sand"></span>
                Bobot dapat diubah
              </span>
              <span className="flex items-center gap-1.5 rounded-md border border-ink-line/60 bg-ink/40 px-2.5 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sand"></span>
                Alternatif terkunci
              </span>
              <span className="flex items-center gap-1.5 rounded-md border border-ink-line/60 bg-ink/40 px-2.5 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-sand"></span>
                {fint(N_MOVIES)} film
              </span>
            </div>
          </div>

          {/* Sisi Kanan: Showcase Kartu Film Sinematik */}
          <div className="rise relative lg:col-span-5 flex justify-center">
            {/* Ambient Spotlight di Belakang Kartu Showcase */}
            <div
              className="absolute -inset-4 rounded-3xl opacity-35 blur-2xl pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle, rgba(202, 170, 152, 0.45) 0%, rgba(75, 64, 56, 0.25) 60%, transparent 80%)",
              }}
            />

            {/* Showcase Multi-Poster Stack */}
            <div className="relative w-full max-w-md">
              {/* Kartu Utama (#1 Spotlight) */}
              <div className="relative z-20 flex items-stretch gap-3.5 rounded-xl border border-sand/60 bg-ink-soft/95 p-3.5 shadow-2xl shadow-black/80 ring-1 ring-sand/30 backdrop-blur-md">
                <img
                  src={mainHero.poster}
                  alt={mainHero.title}
                  className="aspect-[2/3] w-24 shrink-0 rounded-lg border border-ink-line object-cover shadow-lg"
                />
                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center rounded-full bg-sand px-2 py-0.5 font-mono text-[9.5px] font-bold text-ink-deep shadow-sm">
                        #1 Rekomendasi
                      </span>
                      <span className="font-mono text-[10px] text-cream/60">
                        {mainHero.year}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[14px] font-bold text-cream leading-snug line-clamp-2">
                      {mainHero.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-[10px] text-clay truncate">
                      {mainHero.genre}
                    </p>
                  </div>

                  {/* Skor Rekomendasi */}
                  <div className="mt-2 rounded-md border border-ink-line/60 bg-ink/60 px-2.5 py-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-sand">
                        Skor TOPSIS
                      </span>
                      <span className="font-mono text-[14px] font-bold text-cream">
                        {mainHero.cc}
                      </span>
                    </div>
                    <p className="text-[8.5px] text-cream/50 mt-0.5">
                      Peringkat 1 dari seluruh alternatif film
                    </p>
                  </div>
                </div>
              </div>

              {/* Kartu Pendamping #2 & #3 di Bawahnya (Compact Grid) */}
              <div className="relative z-10 mt-2.5 grid grid-cols-2 gap-2.5">
                {/* Kartu #2 */}
                <div className="flex items-center gap-2 rounded-lg border border-ink-line/70 bg-ink/80 p-2 shadow-md backdrop-blur-sm">
                  <img
                    src={sideHero1.poster}
                    alt={sideHero1.title}
                    className="aspect-[2/3] w-10 shrink-0 rounded object-cover border border-ink-line/60"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded bg-zinc-300 px-1 py-0.2 font-mono text-[8px] font-bold text-zinc-950">
                      #2
                    </span>
                    <h4 className="mt-0.5 text-[11px] font-semibold text-cream truncate">
                      {sideHero1.title}
                    </h4>
                    <span className="font-mono text-[9.5px] font-bold text-sand">
                      Skor {sideHero1.cc}
                    </span>
                  </div>
                </div>

                {/* Kartu #3 */}
                <div className="flex items-center gap-2 rounded-lg border border-ink-line/70 bg-ink/80 p-2 shadow-md backdrop-blur-sm">
                  <img
                    src={sideHero2.poster}
                    alt={sideHero2.title}
                    className="aspect-[2/3] w-10 shrink-0 rounded object-cover border border-ink-line/60"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded bg-amber-700/80 px-1 py-0.2 font-mono text-[8px] font-bold text-amber-100">
                      #3
                    </span>
                    <h4 className="mt-0.5 text-[11px] font-semibold text-cream truncate">
                      {sideHero2.title}
                    </h4>
                    <span className="font-mono text-[9.5px] font-bold text-sand">
                      Skor {sideHero2.cc}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Informasi SPK, Metode, Data, dan Teknologi */}
        <div className="border-t border-ink-line/60 pb-12 pt-8 sm:pt-12">
          <div className="space-y-6 sm:space-y-8">
        <section
          aria-labelledby="tentang-sistem"
          className="rise grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
        >
          <div className="panel p-4 sm:p-5">
            <Eyebrow>Tentang sistem</Eyebrow>
            <h2
              id="tentang-sistem"
              className="mt-1.5 text-[18px] font-semibold leading-snug text-cream sm:text-[20px]"
            >
              SPK pemilihan film klasik dengan AHP–TOPSIS
            </h2>
            <p className="mt-1.5 max-w-[70ch] text-[12px] leading-relaxed text-cream/70">
              Retroview adalah sistem pendukung keputusan tipe pemilihan
              alternatif. Bobot kriteria dapat diubah sesuai prioritas pengguna,
              sedangkan alternatif film dan nilai C1–C4 terkunci. AHP dipakai
              untuk menurunkan bobot dari empat prioritas kriteria, lalu TOPSIS
              menghitung kedekatan setiap film dengan solusi ideal.
            </p>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <InfoItem
                icon={InfoIcon}
                label="Jenis SPK"
                value="Pemilihan alternatif berbobot; bobot dapat diubah, alternatif terkunci."
              />
              <InfoItem
                icon={ScaleIcon}
                label="Metode"
                value="AHP (prioritas 1–9, rasio Saaty) untuk bobot + TOPSIS untuk peringkat."
              />
              <InfoItem
                icon={FilmIcon}
                label="Data film"
                value={`${fint(N_MOVIES)} film · ${N_GENRES} genre · rilis ${YEAR_RANGE}.`}
              />
              <InfoItem
                icon={CheckIcon}
                label="Kriteria"
                value="4 kriteria: C1 kualitas prediktif, C2 konsistensi, C3 apresiasi historis, C4 tag."
              />
            </div>

            <div className="mt-3 rounded-lg border border-ink-line/60 bg-ink/35 px-3 py-2.5">
              <p className="font-mono text-[9px] uppercase tracking-wider text-clay">
                Dikembangkan dengan
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-cream/75">
                <span className="font-medium text-cream">Frontend:</span> React
                19, Vite, Tailwind CSS 4.{" "}
                <span className="font-medium text-cream">Data &amp; model:</span>{" "}
                Python, pandas, NumPy, serta Random Forest untuk C1 kualitas
                prediktif.
              </p>
            </div>
          </div>

          <div className="panel p-4 sm:p-5">
            <Eyebrow>Kriteria penilaian</Eyebrow>
            <h2 className="mt-1.5 text-[18px] font-semibold leading-snug text-cream sm:text-[20px]">
              Empat kriteria AHP
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-cream/70">
              Semua kriteria bersifat benefit: makin besar nilainya, makin baik.
            </p>

            <ul className="mt-3 space-y-2.5">
              {AHP_CRITERIA.map((criterion) => (
                <li
                  key={criterion.code}
                  className="flex items-start gap-2.5 border-b border-ink-line/40 pb-2.5 last:border-0 last:pb-0"
                >
                  <span className="mt-0.5 inline-flex h-6 w-8 shrink-0 items-center justify-center rounded border border-sand/30 bg-sand/10 font-mono text-[10px] font-bold text-sand">
                    {criterion.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium leading-snug text-cream">
                      {criterion.name}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-cream/55">
                      {criterion.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Alur singkat */}
        <section aria-label="Alur penggunaan" className="rise">
          <div className="mb-2">
            <Eyebrow>Alur penggunaan</Eyebrow>
          </div>
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FLOW_STEPS.map((step, index) => (
              <li
                key={step}
                className="flex items-center gap-2.5 rounded-lg border border-ink-line/60 bg-ink/35 px-3 py-2.5"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sand/40 bg-sand/10 font-mono text-[10px] font-bold text-sand">
                  {index + 1}
                </span>
                <span className="text-[11px] font-medium leading-snug text-cream/80">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
