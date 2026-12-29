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
