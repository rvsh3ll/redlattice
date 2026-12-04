import { toPng, toSvg } from "html-to-image";
import { jsPDF } from "jspdf";

export type PictureFormat = "png" | "svg" | "pdf";

function keepExportNode(node: HTMLElement): boolean {
  const className = node.classList;
  if (!className) return true;
  return !className.contains("react-flow__attribution") && !className.contains("react-flow__controls") && !className.contains("react-flow__minimap");
}

export async function captureDiagram(format: PictureFormat): Promise<{ bytes: Uint8Array; extension: string; mime: string }> {
  const element = document.querySelector(".react-flow");
  if (!(element instanceof HTMLElement)) {
    throw new Error("The canvas is not ready to export.");
  }
  if (format === "svg") {
    const dataUrl = await toSvg(element, { backgroundColor: "#0b0d11", filter: keepExportNode });
    const svg = decodeURIComponent(dataUrl.replace(/^data:image\/svg\+xml[^,]*,/, ""));
    return { bytes: new TextEncoder().encode(svg), extension: "svg", mime: "image/svg+xml" };
  }
  const dataUrl = await toPng(element, { backgroundColor: "#0b0d11", pixelRatio: 2, filter: keepExportNode });
  if (format === "png") {
    return { bytes: dataUrlToBytes(dataUrl), extension: "png", mime: "image/png" };
  }
  return { bytes: await pngToPdf(dataUrl), extension: "pdf", mime: "application/pdf" };
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function pngToPdf(dataUrl: string): Promise<Uint8Array> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const longSide = 1800;
  const scale = Math.min(1, longSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const pdf = new jsPDF({
    orientation: width >= height ? "landscape" : "portrait",
    unit: "pt",
    format: [width, height],
    compress: true,
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, width, height);
  return new Uint8Array(pdf.output("arraybuffer"));
}
