import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cx } from "../lib/cx";
import { POSTER_POOL } from "../lib/posters";
import { BrandMark } from "./Icons";

// Konfigurasi dinding poster sinematik menyeluruh (7 kolom x 4 baris = 28 poster)
const NUM_COLS = 7;
const POSTERS_PER_COL = 4;

export default function Shell({
  children,
  className,
  top = "pt-2 sm:pt-4",
  scroll = false,
}) {
  const location = useLocation();
  const [index, setIndex] = useState(0);

  // Ubah kumpulan poster HANYA ketika user berpindah halaman (pathname berubah)
  // BUKAN saat klik filter/select/genre/searchParams di dalam halaman yang sama
  useEffect(() => {
    let hash = 0;
    for (let i = 0; i < location.pathname.length; i++) {
      hash = (hash << 5) - hash + location.pathname.charCodeAt(i);
      hash |= 0;
    }
    const seed = Math.abs(hash) % POSTER_POOL.length;
    setIndex(seed);
  }, [location.pathname]);

  // Siapkan 7 kolom x 4 baris poster untuk mencakup seluruh layar tanpa celah
  const columns = Array.from({ length: NUM_COLS }, (_, colIdx) =>
    Array.from({ length: POSTERS_PER_COL }, (_, pIdx) => {
      const pIndex = (index + colIdx * 7 + pIdx * 19) % POSTER_POOL.length;
      return POSTER_POOL[pIndex];
    })
  );

  return (
    <div
      className={cx(
        "relative flex w-full flex-col bg-ink-deep text-cream",
        scroll
          ? "min-h-screen"
          : "h-screen max-h-screen supports-[height:100dvh]:h-dvh supports-[height:100dvh]:max-h-dvh overflow-hidden",
      )}
    >
      {/* Latar Belakang Sinematik Menyeluruh ke Seluruh Tampilan (Edge-to-Edge) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Kolase Poster Film Full-Bleed (Melebihi batas layar agar tidak ada sudut kosong) */}
        <div className="animate-backdrop-drift absolute -inset-16 flex justify-between gap-3 sm:gap-4 md:gap-5 opacity-[0.28] overflow-hidden">
          {columns.map((colPosters, colIdx) => (
            <div
              key={`col-${colIdx}`}
              className={cx(
                "flex flex-1 flex-col gap-3 sm:gap-4 shrink-0",
                colIdx % 2 === 1 ? "-translate-y-12" : "translate-y-2",
              )}
            >
              {colPosters.map((poster, pIdx) => (
                <img
                  key={`p-${colIdx}-${pIdx}-${index}`}
                  src={poster}
                  alt=""
                  className="w-full aspect-[2/3] rounded-xl object-cover shadow-2xl brightness-95 transition-opacity duration-700"
                  loading="eager"
                />
              ))}
            </div>
          ))}
        </div>

        {/* Lapisan Tint Gelap Sinematik Seimbang */}
        <div className="absolute inset-0 bg-ink-deep/68" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/85 via-transparent to-ink-deep/50" />

        {/* Ambient Sand Spotlight */}
        <div
          className="absolute -top-32 left-1/2 h-[550px] w-[950px] -translate-x-1/2 rounded-full opacity-20 blur-[120px]"
          style={{
            background: "radial-gradient(circle, rgba(202, 170, 152, 0.4) 0%, rgba(75, 64, 56, 0.2) 60%, transparent 80%)",
          }}
        />

        {/* Pola Kisi Halus Sinematik */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle, #caaa98 1px, transparent 1px)`,
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <header className="relative z-10 shrink-0 border-b border-ink-line/45 bg-ink/50 backdrop-blur-md px-4 py-2 sm:px-8">
        <div className="flex w-full items-center justify-between">
          <Link
            to="/"
            className="group -m-1 inline-flex items-center rounded-lg p-1 transition-opacity hover:opacity-90"
            aria-label="Retroview, kembali ke awal"
          >
            <img
              src="/logo.png"
              alt="Retroview"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </Link>
        </div>
      </header>

      <main
        className={cx(
          "relative z-10 flex-1 min-h-0 w-full px-4 pb-4 sm:px-8 sm:pb-6",
          scroll ? "overflow-y-auto" : "overflow-hidden",
          top,
          className,
        )}
      >
        {children}
      </main>
    </div>
  );
}
