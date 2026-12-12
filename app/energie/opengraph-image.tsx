import { ImageResponse } from "next/og";
import { ENERGY_HIGHLIGHT, ENERGY_PAGE } from "@/content/energy";
import { PROFILE } from "@/content/profile";
import { SITE_URL } from "@/lib/site";

// Generated at build time, with no data: the build must never depend on the RTE API.
// Same layout and light theme colors as the home page image.
export const alt = `${ENERGY_PAGE.title}, par ${PROFILE.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Shorter to read on the image: "nadegepelcat.com/energie".
const pageUrl = new URL(ENERGY_PAGE.href, SITE_URL);
const pageAddress = `${pageUrl.host.replace(/^www\./, "")}${pageUrl.pathname}`;

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#fafaf9",
        color: "#171717",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 28,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: "#1f5f4a",
        }}
      >
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            background: "#1f5f4a",
          }}
        />
        {ENERGY_HIGHLIGHT.badge}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", fontSize: 72, letterSpacing: -2 }}>
          {ENERGY_PAGE.title}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 34,
            lineHeight: 1.3,
            color: "#57534e",
          }}
        >
          <div>Consommation, production et intensité carbone</div>
          <div>Données RTE éCO2mix</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 64, height: 6, background: "#1f5f4a" }} />
        <div style={{ display: "flex", fontSize: 26, color: "#1f5f4a" }}>
          {`${pageAddress} · ${PROFILE.name}`}
        </div>
      </div>
    </div>,
    size,
  );
}
