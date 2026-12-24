/**
 * Opens the browser's print dialog with `fileName` as the suggested PDF name,
 * which browsers take from `document.title`. What gets printed is decided by
 * the print styles in `globals.css`.
 */
export function printAs(fileName: string) {
  const title = document.title;
  window.addEventListener("afterprint", () => (document.title = title), { once: true });
  document.title = fileName;
  window.print();
}

/**
 * Downloads `element` as `<fileName>.png` at 2x. Renders a copy in an
 * off-screen host of fixed width, so the image is the full desktop layout
 * however small or scrolled the visible one is.
 */
export async function savePng(element: HTMLElement, fileName: string) {
  const { toBlob } = await import("html-to-image");
  const host = document.createElement("div");
  host.className = "export-host";
  host.inert = true;
  const copy = element.cloneNode(true) as HTMLElement;
  host.append(copy);
  document.body.append(host);

  try {
    const blob = await toBlob(copy, { pixelRatio: 2, backgroundColor: "#ffffff" });
    if (!blob) throw new Error("The browser could not create the image.");
    download(blob, `${fileName}.png`);
  } finally {
    host.remove();
  }
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
