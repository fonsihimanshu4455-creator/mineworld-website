import { Routes, Route } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import CaseStudyDetail from "./pages/CaseStudyDetail";
import IndustryPage from "./pages/IndustryPage";
import ServiceDetail from "./pages/ServiceDetail";
import PortfolioDetail from "./pages/PortfolioDetail";
import TeamRoleDetail from "./pages/TeamRoleDetail";
import InsightDetail from "./pages/InsightDetail";
import Insights from "./pages/Insights";
import Packages from "./pages/Packages";
import Reviews from "./pages/Reviews";
import About from "./pages/About";
import ProcessPage from "./pages/Process";
import FAQPage from "./pages/FAQPage";
import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section style={{ padding: "160px 24px 120px", textAlign: "center" }}>
      <h1 style={{ fontSize: "64px", margin: 0, color: "var(--accent-gold)" }}>
        404
      </h1>
      <p style={{ marginTop: "12px", color: "var(--text-secondary)" }}>
        This page doesn’t exist.
      </p>
      <Link
        to="/"
        style={{
          display: "inline-block",
          marginTop: "20px",
          color: "var(--accent-gold)",
          fontWeight: 700,
        }}
      >
        ← Back to home
      </Link>
    </section>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/case-studies/:slug" element={<CaseStudyDetail />} />
        <Route path="/services/:slug" element={<ServiceDetail />} />
        <Route path="/portfolio/:slug" element={<PortfolioDetail />} />
        <Route path="/team/:slug" element={<TeamRoleDetail />} />
        <Route path="/industries/:slug" element={<IndustryPage />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/insights/:slug" element={<InsightDetail />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/about" element={<About />} />
        <Route path="/process" element={<ProcessPage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
