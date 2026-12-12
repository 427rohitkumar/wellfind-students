"use client";

import { useEffect, useRef, useState } from "react";
import hljs from "highlight.js/lib/common";
import { withApiImages } from "@/lib/lessonUtils";

interface AudioCueItem {
  start: number;
  end: number;
  text: string;
}

interface LessonHtmlBodyProps {
  html?: string | null;
  className?: string;
  activeCueText?: string | null;
  audioSync?: AudioCueItem[];
  onCueJump?: (startTime: number) => void;
}

interface CharPtr {
  node: Text;
  offset: number;
}

function clearAudioHighlights(root: HTMLElement) {
  const marks = root.querySelectorAll<HTMLElement>('mark[data-wf-audio-highlight="1"]');
  if (marks.length === 0) return;
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  });
}

function buildNormalizedTextIndex(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest("pre")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let flat = "";
  const ptrs: CharPtr[] = [];
  let prevSpace = true;

  let cur: Node | null;
  while ((cur = walker.nextNode()) !== null) {
    const textNode = cur as Text;
    const raw = textNode.nodeValue || "";
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (/\s/.test(ch)) {
        if (!prevSpace && flat.length > 0) {
          flat += " ";
          ptrs.push({ node: textNode, offset: i });
          prevSpace = true;
        }
      } else {
        flat += ch.toLowerCase();
        ptrs.push({ node: textNode, offset: i });
        prevSpace = false;
      }
    }
  }
  return { flat, ptrs };
}

function findCueRange(flat: string, cueText: string): { start: number; end: number } | null {
  const normCue = cueText.toLowerCase().replace(/\s+/g, " ").trim();
  if (!normCue) return null;

  const exactIdx = flat.indexOf(normCue);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + normCue.length - 1 };
  }

  // Fallback: treat all non-alphanumeric chars (spaces, &, ', ’, —, etc.) uniformly as word separators
  const stripMap: number[] = [];
  let strippedFlat = "";
  let prevSp = true;
  for (let i = 0; i < flat.length; i++) {
    const c = flat[i];
    if (/[a-z0-9]/.test(c)) {
      strippedFlat += c;
      stripMap.push(i);
      prevSp = false;
    } else if (!prevSp && strippedFlat.length > 0) {
      strippedFlat += " ";
      stripMap.push(i);
      prevSp = true;
    }
  }
  const strippedCue = normCue
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!strippedCue) return null;

  const fuzzyIdx = strippedFlat.indexOf(strippedCue);
  if (fuzzyIdx !== -1) {
    const start = stripMap[fuzzyIdx];
    const end = stripMap[Math.min(stripMap.length - 1, fuzzyIdx + strippedCue.length - 1)];
    return { start, end };
  }
  return null;
}

function wrapRangeInMarks(ptrs: CharPtr[], start: number, end: number): HTMLElement | null {
  const segments = new Map<Text, { min: number; max: number }>();
  for (let i = start; i <= end; i++) {
    const p = ptrs[i];
    if (!p) continue;
    const existing = segments.get(p.node);
    if (existing) {
      existing.min = Math.min(existing.min, p.offset);
      existing.max = Math.max(existing.max, p.offset);
    } else {
      segments.set(p.node, { min: p.offset, max: p.offset });
    }
  }

  let firstMark: HTMLElement | null = null;
  for (const [textNode, { min, max }] of segments.entries()) {
    const len = textNode.nodeValue?.length || 0;
    if (min >= len) continue;
    const safeEnd = Math.min(len, max + 1);
    const range = document.createRange();
    range.setStart(textNode, min);
    range.setEnd(textNode, safeEnd);

    const mark = document.createElement("mark");
    mark.setAttribute("data-wf-audio-highlight", "1");
    mark.style.backgroundColor = "#CCFBF1";
    mark.style.color = "#101D36";
    mark.style.borderRadius = "4px";
    mark.style.padding = "1px 2px";
    mark.style.boxShadow = "0 0 0 2px #CCFBF1";
    range.surroundContents(mark);
    if (!firstMark) firstMark = mark;
  }
  return firstMark;
}

export function LessonHtmlBody({
  html,
  className = "wf-lesson-prose mt-7",
  activeCueText,
  audioSync,
  onCueJump,
}: LessonHtmlBodyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const [frameHeight, setFrameHeight] = useState(420);
  const isRichDoc = /<style[\s>]|<script[\s>]|<!doctype\b|<html\b/i.test(html || "");

  const jumpToPoint = (targetNode: Node | null, targetOffset: number) => {
    const root = containerRef.current;
    if (!root || !onCueJump || !Array.isArray(audioSync) || audioSync.length === 0) return;

    const { flat, ptrs } = buildNormalizedTextIndex(root);
    if (ptrs.length === 0) return;

    let clickedFlatIdx = -1;
    if (targetNode) {
      if (targetNode.nodeType === Node.TEXT_NODE) {
        clickedFlatIdx = ptrs.findIndex(
          (p) => p.node === targetNode && p.offset >= targetOffset
        );
        if (clickedFlatIdx === -1) {
          for (let i = ptrs.length - 1; i >= 0; i--) {
            if (ptrs[i].node === targetNode) {
              clickedFlatIdx = i;
              break;
            }
          }
        }
      } else if (targetNode instanceof Element) {
        clickedFlatIdx = ptrs.findIndex((p) => targetNode.contains(p.node));
      }
    }

    if (clickedFlatIdx === -1) {
      const selText = window.getSelection()?.toString().trim();
      if (selText) {
        const rangeMatch = findCueRange(flat, selText);
        if (rangeMatch) clickedFlatIdx = rangeMatch.start;
      }
    }
    if (clickedFlatIdx === -1) return;

    // Map each cue sequentially onto flat text so repeated words/phrases resolve to the right cue
    let searchCursor = 0;
    let bestCue: AudioCueItem | null = null;
    let bestDistance = Infinity;

    for (const cue of audioSync) {
      const norm = cue.text.toLowerCase().replace(/\s+/g, " ").trim();
      let start = norm ? flat.indexOf(norm, searchCursor) : -1;
      let end = start !== -1 ? start + norm.length - 1 : -1;
      if (start === -1) {
        const fallback = findCueRange(flat.slice(searchCursor), cue.text);
        if (fallback) {
          start = searchCursor + fallback.start;
          end = searchCursor + fallback.end;
        }
      }
      if (start !== -1) {
        searchCursor = Math.max(searchCursor, start + 1);
        if (clickedFlatIdx >= start && clickedFlatIdx <= end) {
          bestCue = cue;
          bestDistance = 0;
          break;
        }
        const dist = Math.min(
          Math.abs(clickedFlatIdx - start),
          Math.abs(clickedFlatIdx - end)
        );
        if (dist < bestDistance) {
          bestDistance = dist;
          bestCue = cue;
        }
      }
    }

    if (bestCue) {
      onCueJump(bestCue.start);
    }
  };

  const handleDoubleClick = () => {
    if (!onCueJump || !audioSync?.length) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    jumpToPoint(range.startContainer, range.startOffset);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!onCueJump || !audioSync?.length || e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    const now = Date.now();
    const prev = lastTapRef.current;
    if (
      prev &&
      now - prev.time < 350 &&
      Math.hypot(touch.clientX - prev.x, touch.clientY - prev.y) < 28
    ) {
      lastTapRef.current = null;
      const docWithCaret = document as Document & {
        caretRangeFromPoint?: (x: number, y: number) => Range | null;
      };
      const range = docWithCaret.caretRangeFromPoint?.(touch.clientX, touch.clientY);
      if (range) {
        jumpToPoint(range.startContainer, range.startOffset);
      } else {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const r = sel.getRangeAt(0);
          jumpToPoint(r.startContainer, r.startOffset);
        }
      }
    } else {
      lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
    }
  };

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const codeBlocks = root.querySelectorAll<HTMLElement>("pre code, pre:not(:has(code))");
    codeBlocks.forEach((block) => {
      block.removeAttribute("data-highlighted");
      hljs.highlightElement(block);
    });
  }, [html]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    clearAudioHighlights(root);
    if (!activeCueText) return;

    const { flat, ptrs } = buildNormalizedTextIndex(root);
    const match = findCueRange(flat, activeCueText);
    if (!match) return;

    const firstMark = wrapRangeInMarks(ptrs, match.start, match.end);
    if (firstMark) {
      const rect = firstMark.getBoundingClientRect();
      const outOfView = rect.top < 110 || rect.bottom > window.innerHeight - 90;
      if (outOfView) {
        firstMark.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [html, activeCueText]);

  if (!html) return null;

  if (isRichDoc) {
    const resetStyle = `<style data-wf-frame-reset>html,body{max-width:100%!important;overflow-x:hidden!important;box-sizing:border-box;margin:0;padding:4px 0;}img,video,svg,canvas{max-width:100%!important;height:auto!important;}pre,table{max-width:100%!important;overflow-x:auto!important;}</style>`;
    const rawWithImgs = withApiImages(html);
    const srcDoc = /<\/head>/i.test(rawWithImgs)
      ? rawWithImgs.replace(/<\/head>/i, `${resetStyle}</head>`)
      : `${resetStyle}${rawWithImgs}`;

    const attachAutoResize = (el: HTMLIFrameElement | null) => {
      cleanupRef.current?.();
      try {
        const d = el?.contentDocument;
        if (!d) return;
        const measure = () => {
          const h = Math.max(d.documentElement?.scrollHeight || 0, d.body?.scrollHeight || 0, 200);
          setFrameHeight(h + 12);
        };
        measure();
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
        if (ro && d.body) ro.observe(d.body);
        if (ro && d.documentElement) ro.observe(d.documentElement);
        Array.from(d.images || []).forEach((img) => {
          if (!img.complete) img.addEventListener("load", measure, { once: true });
        });
        const t1 = setTimeout(measure, 200);
        const t2 = setTimeout(measure, 800);
        cleanupRef.current = () => {
          ro?.disconnect();
          clearTimeout(t1);
          clearTimeout(t2);
        };
      } catch {
        /* ignore */
      }
    };
    return (
      <iframe
        title="Lesson interactive HTML content"
        sandbox="allow-scripts allow-same-origin"
        scrolling="no"
        srcDoc={srcDoc}
        onLoad={(e) => attachAutoResize(e.currentTarget)}
        style={{ width: "100%", height: frameHeight, border: 0, display: "block", background: "#fff", borderRadius: 12, overflow: "hidden" }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={className}
      onDoubleClick={handleDoubleClick}
      onTouchEnd={handleTouchEnd}
      dangerouslySetInnerHTML={{ __html: withApiImages(html) }}
    />
  );
}
