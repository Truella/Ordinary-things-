import { encode } from "uqr";
import type { Exhibit } from "./collection";

// Render locally so the exhibit photo and URL never go to a QR service.
export async function downloadCard(item: Exhibit, link: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = item.imageUrl || "/voice.svg";
  await Promise.all([image.decode(), document.fonts.load("60px Display")]);
  ctx.fillStyle = "#faf2de";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#956d36";
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, 1016, 1286);
  ctx.fillStyle = "#183d32";
  ctx.textAlign = "center";
  ctx.font = "52px Display, serif";
  ctx.fillText("The Museum of Ordinary Things", 540, 125);
  const bg = ctx.createRadialGradient(540, 170, 0, 540, 350, 720);
  bg.addColorStop(0, "#89754c");
  bg.addColorStop(1, "#102821");
  ctx.fillStyle = bg;
  ctx.fillRect(78, 175, 924, 684);
  const scale = Math.min(850 / image.naturalWidth, 610 / image.naturalHeight);
  const w = image.naturalWidth * scale,
    h = image.naturalHeight * scale;
  ctx.drawImage(image, 540 - w / 2, 517 - h / 2, w, h);
  ctx.fillStyle = "#183d32";
  if (item.photoCredit) {
    const { artist, license } = item.photoCredit;
    ctx.font = "24px Body,sans-serif";
    ctx.fillText(
      "Photo · " + artist + " · " + license + " · Scan for source and terms",
      540,
      897,
      925,
    );
  }
  ctx.textAlign = "left";
  ctx.font = "30px Body,sans-serif";
  ctx.fillText(
    (item.isDemo ? "FICTIONAL STORY  /  " : "EXHIBIT  /  ") +
      item._id.slice(-10).toUpperCase(),
    80,
    956,
  );
  ctx.font = "62px Display,serif";
  const chars = Array.from(item.title);
  const lines: string[] = [];
  let line = "";
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > 610 && lines.length < 2) {
      lines.push(line);
      line = "";
    }
    line += ch;
  }
  lines.push(line);
  lines.forEach((s, i) => ctx.fillText(s, 80, 1045 + i * 64, 610));
  ctx.font = "38px Display,serif";
  ctx.fillText(
    item.room + (item.vintage ? "  ·  " + item.vintage : ""),
    80,
    1250,
    610,
  );
  const code = encode(link);
  const cell = Math.floor(320 / (code.size + 8));
  const origin = Math.floor((code.size * cell) / 2);
  ctx.fillStyle = "#fff";
  ctx.fillRect(705, 910, 320, 320);
  ctx.fillStyle = "#101e18";
  code.data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark)
        ctx.fillRect(
          865 - origin + x * cell,
          1070 - origin + y * cell,
          cell,
          cell,
        );
    }),
  );
  ctx.font = "24px Body,sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Scan to visit", 865, 1265);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "museum-" + item._id + ".png";
  a.click();
}
