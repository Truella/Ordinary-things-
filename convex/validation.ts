export const types = ["image/jpeg", "image/png", "image/webp"];
export function photoError(
  file: { size: number; contentType?: string } | null,
) {
  if (
    !file ||
    !types.includes(file.contentType ?? "") ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  )
    return "Choose a JPEG, PNG or WebP photo up to 5 MB.";
}
export function textError(fields: {
  title: string;
  story: string;
  contributorName?: string;
  location?: string;
}) {
  const { title, story, contributorName, location } = fields;
  if (title.length < 3 || title.length > 80)
    return "Use 3–80 characters for the title.";
  if (story.length > 1500) return "Use up to 1,500 characters for your story.";
  if ((contributorName?.length ?? 0) > 60 || (location?.length ?? 0) > 60)
    return "Limit your name and location to 60 characters each.";
}

export function audioError(
  file: { size: number; contentType?: string } | null,
) {
  if (
    !file ||
    !["audio/mp4", "audio/webm", "audio/ogg"].includes(
      file.contentType ?? "",
    ) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  )
    return "Record a shorter voice memory (up to 5 MB).";
}

// Check the file container as well as the browser's declared MIME type.
export function mediaError(bytes: Uint8Array, contentType: string) {
  const meta = { size: bytes.length, contentType };
  const error = contentType.startsWith("image/")
    ? photoError(meta)
    : audioError(meta);
  if (error) return error;
  const ascii = (start: number, text: string) =>
    Array.from(text).every((ch, i) => bytes[start + i] === ch.charCodeAt(0));
  const starts = (...values: number[]) =>
    values.every((n, i) => bytes[i] === n);
  const valid =
    bytes.length >= 32 &&
    (contentType === "image/jpeg"
      ? starts(255, 216, 255) &&
        bytes[bytes.length - 2] === 255 &&
        bytes[bytes.length - 1] === 217
      : contentType === "image/png"
        ? starts(137, 80, 78, 71, 13, 10, 26, 10) &&
          ascii(12, "IHDR") &&
          ascii(bytes.length - 8, "IEND")
        : contentType === "image/webp"
          ? ascii(0, "RIFF") && ascii(8, "WEBPVP8")
          : contentType === "audio/mp4"
            ? ascii(4, "ftyp")
            : contentType === "audio/ogg"
              ? ascii(0, "OggS")
              : starts(26, 69, 223, 163) &&
                new TextDecoder().decode(bytes.slice(0, 64)).includes("webm"));
  if (!valid) return "The file contents do not match the selected format.";
}
