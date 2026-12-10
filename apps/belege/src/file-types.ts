// The file types of a receipt: a photo or a PDF file.

/** The media types and the extensions of the extra files. */
const FILE_TYPES = [
  { type: "application/pdf", extension: "pdf" },
  { type: "image/jpeg", extension: "jpg" },
  { type: "image/png", extension: "png" },
  { type: "image/gif", extension: "gif" },
  { type: "image/webp", extension: "webp" },
  { type: "image/heic", extension: "heic" },
] as const;

/** The extension of the extra file: from the media type, else from the name, else "bin". */
export function fileExtension(file: { name: string; type: string }): string {
  const known = FILE_TYPES.find((item) => item.type === file.type);
  if (known) return known.extension;
  const match = /\.([a-z0-9]{1,8})$/i.exec(file.name);
  return match?.[1]?.toLowerCase() ?? "bin";
}

/** The media type of a file: `type`, or else the type of the extension of `name`. "": unknown. */
export function mediaType(file: { name: string; type: string }): string {
  if (file.type !== "") return file.type;
  const extension = /\.([a-z0-9]+)$/.exec(file.name)?.[1];
  return FILE_TYPES.find((item) => item.extension === extension)?.type ?? "";
}
