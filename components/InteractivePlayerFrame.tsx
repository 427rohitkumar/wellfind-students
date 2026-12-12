"use client";

import { useMemo } from "react";
import { resolveMediaUrl } from "@/lib/lessonUtils";

function buildInteractivePlayerSrcDoc(scriptUrl: string): string {
  const safeUrl = JSON.stringify(scriptUrl);
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #090d16;
      font-family: system-ui, -apple-system, sans-serif;
    }
    motioncraft-player {
      width: 100%;
      height: 100%;
      display: block;
    }
    #wf-loading {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      color: #cbd5e1;
      font-size: 13px;
    }
    #wf-spinner {
      width: 28px;
      height: 28px;
      border: 3px solid rgba(53, 208, 186, 0.25);
      border-top-color: #35d0ba;
      border-radius: 50%;
      animation: wfspin 0.8s linear infinite;
    }
    @keyframes wfspin {
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div id="wf-loading">
    <div id="wf-spinner"></div>
    <span>Loading interactive video...</span>
  </div>
  <script>
    (function () {
      var s = document.createElement("script");
      s.src = ${safeUrl};
      s.onload = function () {
        var el = document.getElementById("wf-loading");
        if (el) el.remove();
        var player = document.createElement("motioncraft-player");
        player.setAttribute("controls", "true");
        document.body.appendChild(player);
      };
      s.onerror = function () {
        var el = document.getElementById("wf-loading");
        if (el) {
          el.innerHTML = '<span style="color:#f87171;">Could not load interactive video player.</span>';
        }
      };
      document.body.appendChild(s);
    })();
  </script>
</body>
</html>`;
}

export function InteractivePlayerFrame({
  playerUrl,
  title,
}: {
  playerUrl: string;
  title: string;
}) {
  const resolvedUrl = resolveMediaUrl(playerUrl);
  const srcDoc = useMemo(
    () => (resolvedUrl ? buildInteractivePlayerSrcDoc(resolvedUrl) : ""),
    [resolvedUrl]
  );

  if (!srcDoc) return null;

  return (
    <div className="wf-no-print mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-[#090d16] shadow-md aspect-video">
      <iframe
        key={resolvedUrl}
        srcDoc={srcDoc}
        title={title}
        className="h-full w-full border-0"
        allow="autoplay; fullscreen"
        allowFullScreen
      />
    </div>
  );
}
