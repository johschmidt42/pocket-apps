import { useEffect, useState } from "react";
import { ACTION_FONT_FAMILY } from "./action-font.ts";

/**
 * The box of the title in the units of the screen after a won level (the field is 160 wide): around the bow of its
 * letters, with room for the outlines and for the side of the letters.
 */
export const TITLE_BOX = { x: -112, y: -13, width: 224, height: 26 };

/** The most pixels of the picture in the width of the field. More pixels show no difference. */
const MOST_FIELD_PIXELS = 2880;

/** Replaces the signs that XML reads as markup. */
function escaped(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * The letters of the title as an SVG document of their own, on a flat bow, in the colors of fire, with a dark outline
 * and a dark side. It has no motion: `ClearedTitle` moves the picture of it.
 */
export function titleDocument(title: string): string {
  const { x, y, width, height } = TITLE_BOX;
  const words = `<textPath href="#bow" startOffset="50%" text-anchor="middle">${escaped(title.toUpperCase())}</textPath>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${String(x)} ${String(y)} ${String(width)} ${String(height)}">`,
    "<defs>",
    '<path id="bow" d="M -110 8 Q 0 -8.2 110 8"/>',
    '<linearGradient id="fire" gradientUnits="userSpaceOnUse" x1="0" y1="-9.4" x2="0" y2="1.6">',
    '<stop offset="0" stop-color="#fff9c9"/>',
    '<stop offset="0.35" stop-color="#ffd83a"/>',
    '<stop offset="0.68" stop-color="#ff7a1a"/>',
    '<stop offset="1" stop-color="#d0122a"/>',
    "</linearGradient>",
    "</defs>",
    `<g font-family="${ACTION_FONT_FAMILY}" font-size="11.8" font-style="italic" letter-spacing="0.4" stroke-linejoin="round" paint-order="stroke">`,
    // The side of the letters, then the letters.
    `<text fill="#5a0717" stroke="#1a0508" stroke-width="3" transform="translate(0 1)">${words}</text>`,
    `<text fill="url(#fire)" stroke="#1a0508" stroke-width="2.2">${words}</text>`,
    "</g>",
    "</svg>",
  ].join("");
}

/**
 * The title of the screen after a won level as a picture with pixels (a blob URL), or null until it is ready. WebKit
 * (Safari, all browsers on the iPad) paints letters with a color gradient very slowly, and it painted them again in each
 * frame of the show: the iPad showed the screen at 10 frames per second (2026-12-18). A picture with pixels costs
 * almost nothing to paint. The browser paints the letters into it once.
 */
export function useTitlePicture(title: string): string | null {
  const [picture, setPicture] = useState<{ title: string; url: string } | null>(null);
  // The picture comes from the browser: it loads the document as an image and paints it into a canvas.
  useEffect(() => {
    let gone = false;
    let url: string | null = null;
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(window.innerWidth * window.devicePixelRatio, MOST_FIELD_PIXELS) / 160;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(TITLE_BOX.width * scale);
      canvas.height = Math.round(TITLE_BOX.height * scale);
      const context = canvas.getContext("2d");
      if (context === null) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (gone || blob === null) return;
        url = URL.createObjectURL(blob);
        setPicture({ title, url });
      });
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(titleDocument(title))}`;
    return () => {
      gone = true;
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [title]);
  return picture?.title === title ? picture.url : null;
}
