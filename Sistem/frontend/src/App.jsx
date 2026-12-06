import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import Genre from "./pages/Genre";
import Preferensi from "./pages/Preferensi";
import Prioritas from "./pages/Prioritas";
import Hasil from "./pages/Hasil";
import Detail from "./pages/Detail";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/genre" element={<Genre />} />
        <Route path="/preferensi" element={<Preferensi />} />
        <Route path="/prioritas" element={<Prioritas />} />
        <Route path="/hasil" element={<Hasil />} />
        <Route path="/film/:id" element={<Detail />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
