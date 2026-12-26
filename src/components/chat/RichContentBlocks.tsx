import React, { useState } from "react";
import { ExternalLink, Globe, MapPin, Play, X } from "lucide-react";
import type { RichContentPayload, RichImageItem } from "../../types/chat";

function safeHref(raw?: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export default function RichContentBlocks({
  richContent,
}: {
  richContent?: RichContentPayload;
}) {
  const [previewImage, setPreviewImage] = useState<RichImageItem | null>(null);

  if (!richContent) return null;

  const images = (richContent.images || []).filter((i) => safeHref(i.url));
  const videos = (richContent.videos || []).filter(
    (v) => safeHref(v.watchUrl) && safeHref(v.thumbnailUrl)
  );
  const locations = (richContent.locations || []).filter(
    (l) => safeHref(l.osmEmbedUrl) && safeHref(l.googleMapsUrl)
  );
  const sources = (richContent.sources || []).filter((s) => safeHref(s.url));

  if (
    images.length === 0 &&
    videos.length === 0 &&
    locations.length === 0 &&
    sources.length === 0
  ) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3.5 mt-3.5 w-full">
      {/* Inline Images Strip */}
      {images.length > 0 && (
        <div
          className={`grid gap-2 ${
            images.length === 1 ? "grid-cols-1 max-w-sm" : "grid-cols-2"
          }`}
        >
          {images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setPreviewImage(img)}
              className="group relative overflow-hidden rounded-2xl border border-[#31353D]/80 bg-[#141821] aspect-[4/3] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]"
            >
              <img
                src={img.url}
                alt={img.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 pt-5 pb-2">
                <p className="text-[11px] font-medium text-white/95 line-clamp-1">
                  {img.title}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Inline Clickable Videos */}
      {videos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {videos.map((vid) => (
            <a
              key={vid.id}
              href={vid.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#31353D]/80 bg-[#141821] hover:border-[#0A84FF]/60 transition-colors"
            >
              <div className="relative aspect-video bg-black overflow-hidden">
                <img
                  src={vid.thumbnailUrl}
                  alt={vid.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full bg-black/65 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white group-hover:bg-[#0A84FF] group-hover:border-[#0A84FF] transition-colors">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>
                {vid.duration && (
                  <span className="absolute right-2 bottom-2 px-1.5 py-0.5 rounded bg-black/80 text-[10.5px] font-mono text-white">
                    {vid.duration}
                  </span>
                )}
              </div>
              <div className="px-3 py-2.5 flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-[#E8EAF2] group-hover:text-white line-clamp-2 leading-snug">
                  {vid.title}
                </span>
                <span className="text-[11px] text-[#8B91A0] flex items-center justify-between gap-2 mt-0.5">
                  <span className="truncate">{vid.channel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Inline Interactive Map & Location Links */}
      {locations.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {locations.map((loc, idx) => (
            <div
              key={`${loc.lat}-${loc.lon}-${idx}`}
              className="overflow-hidden rounded-2xl border border-[#31353D]/80 bg-[#141821]"
            >
              <div className="aspect-[16/9] max-h-[260px] w-full bg-[#0B0E15]">
                <iframe
                  title={loc.name}
                  src={loc.osmEmbedUrl}
                  loading="lazy"
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
              <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <MapPin className="w-4 h-4 text-[#0A84FF] shrink-0 mt-0.5" />
                  <span className="text-xs text-[#E8EAF2] line-clamp-2 leading-snug">
                    {loc.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={loc.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 text-[#7CC4FF] text-[11px] font-medium transition-colors"
                  >
                    Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={loc.osmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-[#262A32] hover:bg-[#31353D] text-[#C0C6D6] text-[11px] font-medium transition-colors"
                  >
                    OSM
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Grounded Sources Row (only when web search cited URLs) */}
      {sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] text-[#8B91A0] mr-1">
            <Globe className="w-3 h-3" />
            Sources:
          </span>
          {sources.map((src, idx) => {
            let host = src.title;
            try {
              if (!host) host = new URL(src.url).hostname.replace(/^www\./, "");
            } catch {
              host = "Source";
            }
            return (
              <a
                key={`${src.url}-${idx}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1C2027] hover:bg-[#262A32] border border-[#31353D]/80 text-[11px] text-[#C0C6D6] hover:text-white transition-colors max-w-[200px]"
              >
                <span className="truncate">{host}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
              </a>
            );
          })}
        </div>
      )}

      {/* Image Lightbox Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Close image preview"
              className="absolute -top-11 right-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto rounded-2xl border border-white/15 object-contain"
            />
            <div className="flex items-center gap-3 text-xs text-white/85">
              <span>{previewImage.title}</span>
              {safeHref(previewImage.sourceUrl) && (
                <a
                  href={previewImage.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#7CC4FF] hover:underline"
                >
                  Source
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
