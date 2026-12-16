"use client";

// Renders the store logo (custom HTTPS image from admin settings, or fallback lightning icon) and store name.

import { Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettingsStore } from "@/store/useSettingsStore";

export function StoreBrand({ size = "md" }: { size?: "sm" | "md" }) {
  const settings = useSettingsStore((s) => s.settings);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [settings.logoUrl]);

  const boxClass = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const showImage = Boolean(settings.logoUrl) && !imgFailed;

  return (
    <span className="flex items-center gap-2.5">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={settings.logoUrl!}
          alt={settings.storeName}
          onError={() => setImgFailed(true)}
          className={
            boxClass +
            " rounded-xl object-cover ring-1 ring-white/25 shadow-lg shadow-blue-500/20"
          }
        />
      ) : (
        <span
          className={
            boxClass +
            " flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30 ring-1 ring-white/25"
          }
        >
          <Zap className="h-4 w-4" />
        </span>
      )}
      <span className="text-base font-extrabold tracking-[0.16em] text-white uppercase sm:text-lg">
        {settings.storeName}
      </span>
    </span>
  );
}