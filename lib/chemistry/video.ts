export function parseLessonVideo(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (!/^[\w-]{6,20}$/.test(id)) return null;
    return { videoUrl: `https://youtu.be/${id}`, videoEmbedUrl: `https://www.youtube.com/embed/${id}` };
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop() || "";
    if (!/^[\w-]{6,20}$/.test(id)) return null;
    return { videoUrl: `https://www.youtube.com/watch?v=${id}`, videoEmbedUrl: `https://www.youtube.com/embed/${id}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).pop() ?? "";
    if (!/^\d{5,12}$/.test(id)) return null;
    return { videoUrl: `https://vimeo.com/${id}`, videoEmbedUrl: `https://player.vimeo.com/video/${id}` };
  }
  return null;
}
