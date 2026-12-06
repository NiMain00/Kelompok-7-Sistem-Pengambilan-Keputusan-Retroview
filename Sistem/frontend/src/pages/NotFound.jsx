import { Link } from "react-router-dom";
import Shell from "../components/Shell";
import { Eyebrow } from "../components/ui";

export default function NotFound({
  title = "Halaman tidak ditemukan",
  message = "Alamat yang kamu buka tidak ada di sistem ini.",
}) {
  return (
    <Shell className="flex flex-col items-center justify-center text-center">
      <div className="rise max-w-md">
        <Eyebrow rule center>Halaman 404</Eyebrow>
        <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.02em] text-cream sm:text-[32px]">
          {title}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-cream/70">
          {message}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/" className="btn btn-primary text-xs">
            Kembali ke awal
          </Link>
          <Link to="/genre" className="btn btn-ghost text-xs">
            Pilih genre
          </Link>
        </div>
      </div>
    </Shell>
  );
}
