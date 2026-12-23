import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import Chat from "./pages/Chat";
import Safety from "./pages/Safety";
import MovementCheck from "./pages/MovementCheck";
import Plan from "./pages/Plan";
import Session from "./pages/Session";
import Checkin from "./pages/Checkin";
import Progress from "./pages/Progress";
import Evals from "./pages/Evals";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/safety" element={<Safety />} />
        <Route path="/check" element={<MovementCheck />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/session" element={<Session />} />
        <Route path="/checkin" element={<Checkin />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/evals" element={<Evals />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
