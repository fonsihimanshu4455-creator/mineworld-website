import { useEffect, useState } from "react";
import Container from "../common/Container";
import Reveal from "../common/Reveal";
import SectionTag from "../common/SectionTag";
import { theme } from "../../styles/theme";
import { clientBrands as defaultBrands } from "../../data/clientBrands";
import { useCollection } from "../../hooks/useSiteSettings";
import { useSiteList } from "../../hooks/useSiteList";
import useIsMobile from "../../utils/useIsMobile";

// Normalise a client-logo item from either the legacy `clientBrands`
// collection or the modern `logo_wall.client_logos` slot into a
// single { name, industry, logo } shape. Handles both the Cloudinary
// object and plain-string URL formats.
function normaliseBrand(b) {
  if (!b) return null;
  const logoObj = b.logo_image || b.logo;
  const logoUrl =
    (logoObj && typeof logoObj === "object"
      ? logoObj.cloudinary_url || logoObj.url || logoObj.src
      : null) ||
    (typeof logoObj === "string" ? logoObj : "");
  return {
    name: b.name || b.title || "",
    industry: b.industry || "",
    logo: logoUrl,
  };
}

function LogoChip({ brand }) {
  const hasLogo = Boolean(brand.logo);

  return (
    <div
      title={brand.name}
      className="mw-logo-chip"
      style={{
        flexShrink: 0,
        padding: "18px 24px 16px",
        marginRight: "18px",
        borderRadius: "20px",
        border: "1px solid var(--border-subtle)",
        background: "var(--bg-secondary)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        minWidth: "220px",
        height: "140px",
        transition: "all 0.3s ease",
      }}
    >
      {hasLogo ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            minHeight: 0,
          }}
        >
          <img
            src={brand.logo}
            alt={`${brand.name} logo`}
            loading="lazy"
            decoding="async"
            width="180"
            height="72"
            className="mw-logo-img"
            style={{
              maxHeight: "72px",
              maxWidth: "180px",
              width: "auto",
              height: "auto",
              objectFit: "contain",
              filter: "none",
              opacity: 0.85,
              transition: "all 0.3s ease",
              display: "block",
            }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: theme.colors.goldSoft,
            fontSize: "28px",
            fontWeight: 800,
            letterSpacing: "-0.8px",
            fontFamily:
              '"Playfair Display", Georgia, "Times New Roman", serif',
            opacity: 0.8,
          }}
        >
          {(brand.name || "").slice(0, 2).toUpperCase()}
        </div>
      )}

      <div
        style={{
          textAlign: "center",
          borderTop: "1px solid var(--border-subtle)",
          paddingTop: "8px",
          width: "100%",
        }}
      >
        <div
          style={{
            color: "var(--text-primary)",
            fontSize: "14px",
            fontWeight: 700,
            letterSpacing: "-0.1px",
            lineHeight: 1.15,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {brand.name}
        </div>
        {brand.industry ? (
          <div
            style={{
              color: "var(--accent-gold)",
              fontSize: "9.5px",
              fontWeight: 700,
              letterSpacing: "1.4px",
              textTransform: "uppercase",
              marginTop: "2px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {brand.industry}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ClientLogoWall() {
  const isMobile = useIsMobile(768);
  // Dual-read: modern CMS slot (`logo_wall.client_logos`) takes
  // priority; legacy `clientBrands` collection is the fallback. This
  // prevents "logo names look wrong on first paint" — until real
  // data arrives from Firestore we render nothing rather than flash
  // the bundled generic names.
  const cmsLogos = useSiteList("logo_wall.client_logos", null);
  const legacyLogos = useCollection("clientBrands", defaultBrands);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // One-frame delay lets the localStorage cache + Firestore snapshot
    // populate before we decide what to render. Removes the flash of
    // default "Lumen Skin Clinic / Kairon Coffee…" placeholders on
    // sites that have real admin-set brands.
    const t = setTimeout(() => setReady(true), 60);
    return () => clearTimeout(t);
  }, []);

  const raw = cmsLogos && cmsLogos.length > 0 ? cmsLogos : legacyLogos;
  const brands = (raw || [])
    .map(normaliseBrand)
    .filter((b) => b && b.name);
  const doubled = [...brands, ...brands];

  if (!ready) return null;
  if (brands.length === 0) return null;

  return (
    <section
      id="clients"
      style={{
        position: "relative",
        padding: isMobile ? "56px 0" : "72px 0",
        background: "var(--bg-secondary)",
        borderTop: "1px solid var(--border-cream)",
        borderBottom: "1px solid var(--border-cream)",
        overflow: "hidden",
        contentVisibility: "auto",
        containIntrinsicSize: "1px 260px",
      }}
    >
      <Container>
        <Reveal>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "28px",
            }}
          >
            <SectionTag style={{ marginBottom: 0 }}>Trusted By</SectionTag>
            <div
              style={{
                color: "var(--text-muted)",
                fontSize: "13px",
                letterSpacing: "0.3px",
              }}
            >
              Brands, clinics, creators, and businesses across Delhi NCR
            </div>
          </div>
        </Reveal>
      </Container>

      <div
        style={{
          position: "relative",
          overflow: "hidden",
          maskImage:
            "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
          WebkitMaskImage:
            "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
        }}
      >
        <div
          className="mw-logo-marquee"
          style={{
            display: "flex",
            width: "max-content",
            animation: "mw-marquee 40s linear infinite",
          }}
        >
          {doubled.map((brand, i) => (
            <LogoChip key={`${brand.name}-${i}`} brand={brand} />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes mw-marquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .mw-logo-marquee:hover {
          animation-play-state: paused;
        }
        .mw-logo-chip:hover .mw-logo-img {
          opacity: 1;
          transform: scale(1.05);
        }
        @media (prefers-reduced-motion: reduce) {
          .mw-logo-marquee {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}

export default ClientLogoWall;
