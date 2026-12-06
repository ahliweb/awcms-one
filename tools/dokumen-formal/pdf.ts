/**
 * HTML -> PDF through the Chromium that Playwright provides (issue #538), and
 * the normalisation that makes the bytes reproducible.
 *
 * `normalizePdf` is pure and unit-tested. `renderPdf` imports Playwright only
 * when called, so `check` and the root test suite never need a browser.
 */
import { createHash } from "node:crypto";

/** `YYYY-MM-DD` -> a PDF date string with the same length as `original`. */
function pdfDate(stampDate: string, length: number): string {
  const base = `D:${stampDate.replace(/-/g, "")}000000Z`;
  if (base.length > length)
    throw new Error("PDF date field is shorter than expected");
  return base.padEnd(length, "0").slice(0, length);
}

/**
 * Replace what Chromium embeds that varies from run to run, with values of
 * the SAME LENGTH so every xref offset stays valid: the creation and
 * modification dates (set to the stamp date) and the trailer `/ID` pair
 * (derived from the stamp date and the normalised body). Works on a latin1
 * view of the bytes, so binary streams are untouched.
 */
export function normalizePdf(bytes: Uint8Array, stampDate: string): Uint8Array {
  let text = Buffer.from(bytes).toString("latin1");
  text = text.replace(
    /\/(CreationDate|ModDate) \((D:[^)]*)\)/g,
    (_m, key: string, value: string) =>
      `/${key} (${pdfDate(stampDate, value.length)})`,
  );
  const digest = (seed: string) =>
    createHash("sha256")
      .update(seed)
      .update(stampDate)
      .update(text.replace(/\/ID \[[^\]]*\]/g, ""))
      .digest("hex");
  text = text.replace(
    /\/ID \[\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\]/g,
    (_m, a: string, b: string) =>
      `/ID [<${digest("a").slice(0, a.length).padEnd(a.length, "0")}> <${digest("b").slice(0, b.length).padEnd(b.length, "0")}>]`,
  );
  return Uint8Array.from(Buffer.from(text, "latin1"));
}

export interface PdfRenderer {
  render(html: string, stampDate: string): Promise<Uint8Array>;
  close(): Promise<void>;
}

export async function openRenderer(): Promise<PdfRenderer> {
  let playwright: typeof import("@playwright/test");
  try {
    playwright = await import("@playwright/test");
  } catch (cause) {
    throw new Error(
      `Playwright is not installed (run "bun install" at the repository root): ${(cause as Error).message}`,
    );
  }
  let browser;
  try {
    browser = await playwright.chromium.launch({ headless: true });
  } catch (cause) {
    throw new Error(
      `Chromium could not start (install it with "bunx playwright install chromium"): ${(cause as Error).message}`,
    );
  }
  return {
    async render(html, stampDate) {
      const context = await browser.newContext({
        locale: "en-US",
        timezoneId: "UTC",
      });
      try {
        const page = await context.newPage();
        await page.setContent(html, { waitUntil: "load" });
        await page.emulateMedia({ media: "print" });
        const raw = await page.pdf({
          preferCSSPageSize: true,
          printBackground: true,
        });
        return normalizePdf(raw, stampDate);
      } finally {
        await context.close();
      }
    },
    close: () => browser.close(),
  };
}
