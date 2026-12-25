import { ImageResponse } from "next/og";

export const alt = "Kaveri AI: your files already know the answer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#08402d", color: "#fff" }}>
        <div style={{ display: "flex", fontSize: 40 }}>Kaveri AI</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 104, lineHeight: 1.05, letterSpacing: -3 }}>
          <span>Your files already</span>
          <div style={{ display: "flex" }}><span>know&nbsp;</span><span style={{ background: "#ffc936", color: "#10211b", padding: "0 18px" }}>the answer</span></div>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#d9e8e0" }}>Answers for your customers, with the line they came from</div>
      </div>
    ),
    size,
  );
}
