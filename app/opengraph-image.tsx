/* eslint-disable @next/next/no-img-element -- ImageResponse requires native images. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Kembang Berseri — buket bunga segar untuk momen spesial";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const brandMark = await readFile(join(process.cwd(), "app/icon.png"));
  const brandMarkData = `data:image/png;base64,${brandMark.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: 44,
          background: "#fff8fa",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            borderRadius: 32,
            background: "#ffffff",
            border: "2px solid #ead4df",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              width: "65%",
              padding: "56px 62px",
              color: "#351626",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 36 }}>
              <img src={brandMarkData} alt="" width={76} height={76} />
              <span style={{ fontSize: 32, fontWeight: 700 }}>Kembang Berseri</span>
            </div>
            <div style={{ fontSize: 48, lineHeight: 1.16, fontWeight: 700, marginBottom: 22 }}>
              Buket bunga segar untuk momen spesial
            </div>
            <div style={{ fontSize: 24, lineHeight: 1.4, color: "#70435d" }}>
              Dirangkai dengan cermat di Bandung.
            </div>
            <div style={{ display: "flex", fontSize: 20, fontWeight: 600, color: "#6b2454", marginTop: 42 }}>
              www.kembangberseri.my.id
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "35%",
              background: "#f1dfdc",
            }}
          >
            <img src={brandMarkData} alt="" width={300} height={300} />
          </div>
        </div>
      </div>
    ),
    size
  );
}
