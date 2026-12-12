"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eraser,
  Loader2,
  Maximize2,
  Minimize2,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Play,
  RotateCcw,
  Square,
  Terminal,
  X,
} from "lucide-react";
import type { CourseEnrollment } from "@/lib/types";
import type { PlaygroundLanguage } from "@/lib/codingAccess";

interface CodePlaygroundProps {
  codingEnrollments: CourseEnrollment[];
  initialLanguage?: PlaygroundLanguage;
}

type TerminalDock = "bottom" | "left" | "right";
type TerminalSubTab = "output" | "stdin";
type WaitingMode = null | "line" | "key";

const CTRL_STATUS = 0;
const CTRL_LINE_LEN = 1;
const CTRL_KEY_WRITE = 2;

const STATUS_RUNNING = 0;
const STATUS_STOP = 3;

const STARTER_CODE: Record<PlaygroundLanguage, string> = {
  c: `#include <stdio.h>

int main() {
    printf("Hello, Wellfind Coder!\\n");

    int n = 5;
    int sum = 0;
    for (int i = 1; i <= n; i++) {
        sum += i;
    }
    printf("Sum of 1..%d = %d\\n", n, sum);
    return 0;
}
`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello from Wellfind C++ Playground!" << endl;

    int a = 12, b = 8;
    cout << "a + b = " << (a + b) << endl;
    return 0;
}
`,
  python: `# Wellfind Academic - Python Playground
def greet(name: str) -> str:
    return f"Hello, {name}! Ready to build logic."

print(greet("Coder"))

squares = [n * n for n in range(1, 6)]
print("Squares 1..5:", squares)
`,
};

const FILE_TABS: Array<{
  id: PlaygroundLanguage;
  filename: string;
  shortLabel: string;
  dotColor: string;
  cmd: string;
  runtimeLabel: string;
}> = [
  {
    id: "c",
    filename: "main.c",
    shortLabel: "C",
    dotColor: "bg-sky-400",
    cmd: "gcc main.c -o main && ./main",
    runtimeLabel: "JSCPP Worker (Live I/O)",
  },
  {
    id: "cpp",
    filename: "main.cpp",
    shortLabel: "C++",
    dotColor: "bg-indigo-400",
    cmd: "g++ main.cpp -o main && ./main",
    runtimeLabel: "JSCPP Worker (Live I/O)",
  },
  {
    id: "python",
    filename: "main.py",
    shortLabel: "Python",
    dotColor: "bg-amber-400",
    cmd: "python3 main.py",
    runtimeLabel: "Pyodide 3.12 Worker",
  },
];

/**
 * Appends terminal output chunk while honoring '\r' carriage returns
 * so in-place progress/frame lines overwrite cleanly like a real terminal.
 */
function applyTerminalChunk(prev: string, chunk: string): string {
  let out = prev;
  for (let i = 0; i < chunk.length; i++) {
    const ch = chunk[i];
    if (ch === "\r") {
      // If followed by \n, treat \r\n as normal newline
      if (chunk[i + 1] === "\n") continue;
      const lastNl = out.lastIndexOf("\n");
      out = lastNl >= 0 ? out.slice(0, lastNl + 1) : "";
    } else {
      out += ch;
    }
  }
  return out.length > 24000 ? out.slice(-24000) : out;
}

export function CodePlayground({
  codingEnrollments,
  initialLanguage = "c",
}: CodePlaygroundProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<PlaygroundLanguage | null>(null);
  const language = selectedLanguage ?? initialLanguage;
  const [codeByLang, setCodeByLang] = useState<Record<PlaygroundLanguage, string>>({
    c: STARTER_CODE.c,
    cpp: STARTER_CODE.cpp,
    python: STARTER_CODE.python,
  });
  const [stdinText, setStdinText] = useState("");
  const [output, setOutput] = useState("");
  const [errorOutput, setErrorOutput] = useState("");
  const [status, setStatus] = useState<"idle" | "loading_runtime" | "running" | "success" | "error">("idle");
  const [waitingMode, setWaitingMode] = useState<WaitingMode>(null);
  const [liveLineInput, setLiveLineInput] = useState("");
  const [execTimeMs, setExecTimeMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<number>(14);
  const [terminalDock, setTerminalDock] = useState<TerminalDock>("bottom");
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [terminalSubTab, setTerminalSubTab] = useState<TerminalSubTab>("output");
  const [terminalHeight, setTerminalHeight] = useState<number>(235);
  const [terminalWidth, setTerminalWidth] = useState<number>(380);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [memoryStats, setMemoryStats] = useState<{
    usedMb: number | null;
    totalMb: number | null;
    deltaMb: number | null;
  }>({ usedMb: null, totalMb: null, deltaMb: null });

  const workerRef = useRef<Worker | null>(null);
  const sabRef = useRef<{
    controlSab: SharedArrayBuffer;
    lineSab: SharedArrayBuffer;
    keySab: SharedArrayBuffer;
    ctrl: Int32Array;
    lineBytes: Uint8Array;
    keyBuf: Int32Array;
  } | null>(null);
  const memBeforeRef = useRef<{ usedMb: number; totalMb: number } | null>(null);
  const workbenchRef = useRef<HTMLDivElement>(null);
  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const liveInputRef = useRef<HTMLInputElement>(null);

  const currentCode = codeByLang[language];
  const activeMeta = FILE_TABS.find((t) => t.id === language) ?? FILE_TABS[0];
  const isRunning = status === "running" || status === "loading_runtime";

  const readBrowserMemoryMb = useCallback(() => {
    if (typeof performance === "undefined") return null;
    const perfWithMem = performance as Performance & {
      memory?: {
        usedJSHeapSize: number;
        totalJSHeapSize: number;
        jsHeapSizeLimit: number;
      };
    };
    if (!perfWithMem.memory) return null;
    return {
      usedMb: Number((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)),
      totalMb: Number((perfWithMem.memory.totalJSHeapSize / (1024 * 1024)).toFixed(1)),
    };
  }, []);

  useEffect(() => {
    const updateMem = () => {
      const m = readBrowserMemoryMb();
      if (m) {
        setMemoryStats((prev) => ({ ...prev, usedMb: m.usedMb, totalMb: m.totalMb }));
      }
    };
    updateMem();
    const timer = window.setInterval(updateMem, 2500);
    return () => window.clearInterval(timer);
  }, [readBrowserMemoryMb]);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (waitingMode === "line") {
      liveInputRef.current?.focus();
    } else if (waitingMode === "key") {
      terminalBodyRef.current?.focus();
    }
  }, [waitingMode]);

  useEffect(() => {
    if (terminalBodyRef.current) {
      terminalBodyRef.current.scrollTop = terminalBodyRef.current.scrollHeight;
    }
  }, [output, errorOutput, waitingMode]);

  const handleCodeChange = useCallback(
    (val: string) => {
      setCodeByLang((prev) => ({
        ...prev,
        [language]: val,
      }));
    },
    [language]
  );

  const ensureWorker = useCallback(() => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL("../lib/codeWorker.ts", import.meta.url),
        { type: "module" }
      );
    }
    return workerRef.current;
  }, []);

  const handleStop = useCallback(() => {
    if (sabRef.current) {
      Atomics.store(sabRef.current.ctrl, CTRL_STATUS, STATUS_STOP);
      Atomics.notify(sabRef.current.ctrl, CTRL_STATUS);
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setWaitingMode(null);
    setLiveLineInput("");
    setErrorOutput((prev) => (prev ? `${prev}\nStopped by user.` : "Execution stopped by user."));
    setStatus("error");
  }, []);

  const handleSubmitLineInput = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (waitingMode !== "line" || !sabRef.current) return;

      const text = liveLineInput;
      setLiveLineInput("");
      setWaitingMode(null);
      setOutput((prev) => applyTerminalChunk(prev, `${text}\n`));

      const encoded = new TextEncoder().encode(text);
      const copyLen = Math.min(encoded.length, sabRef.current.lineBytes.length);
      sabRef.current.lineBytes.set(encoded.subarray(0, copyLen), 0);
      Atomics.store(sabRef.current.ctrl, CTRL_LINE_LEN, copyLen);
      Atomics.store(sabRef.current.ctrl, CTRL_STATUS, STATUS_RUNNING);
      Atomics.notify(sabRef.current.ctrl, CTRL_STATUS);
    },
    [liveLineInput, waitingMode]
  );

  const pushKeyToBuffer = useCallback((charCode: number) => {
    if (!sabRef.current || charCode <= 0) return;
    const { ctrl, keyBuf } = sabRef.current;
    const w = Atomics.load(ctrl, CTRL_KEY_WRITE);
    Atomics.store(keyBuf, w % keyBuf.length, charCode);
    Atomics.store(ctrl, CTRL_KEY_WRITE, w + 1);

    if (Atomics.load(ctrl, CTRL_STATUS) === 2) {
      Atomics.store(ctrl, CTRL_STATUS, STATUS_RUNNING);
      Atomics.notify(ctrl, CTRL_STATUS);
      setWaitingMode(null);
    }
  }, []);

  const handleTerminalKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isRunning || waitingMode === "line") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "Enter") {
        e.preventDefault();
        pushKeyToBuffer(13);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        pushKeyToBuffer(8);
      } else if (e.key.length === 1) {
        e.preventDefault();
        pushKeyToBuffer(e.key.charCodeAt(0));
      }
    },
    [isRunning, pushKeyToBuffer, waitingMode]
  );

  const handleRun = useCallback(() => {
    if (isRunning) return;

    setTerminalOpen(true);
    setTerminalSubTab("output");
    setOutput("");
    setErrorOutput("");
    setExecTimeMs(null);
    setWaitingMode(null);
    setLiveLineInput("");
    setStatus("running");

    memBeforeRef.current = readBrowserMemoryMb();

    const canUseSab =
      typeof SharedArrayBuffer !== "undefined" &&
      typeof Atomics !== "undefined" &&
      typeof window !== "undefined" &&
      window.crossOriginIsolated;

    if (canUseSab) {
      const controlSab = new SharedArrayBuffer(16);
      const lineSab = new SharedArrayBuffer(4096);
      const keySab = new SharedArrayBuffer(256 * 4);
      sabRef.current = {
        controlSab,
        lineSab,
        keySab,
        ctrl: new Int32Array(controlSab),
        lineBytes: new Uint8Array(lineSab),
        keyBuf: new Int32Array(keySab),
      };
    } else {
      sabRef.current = null;
    }

    const worker = ensureWorker();
    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        type: string;
        status?: "loading_runtime" | "running";
        chunk?: string;
        mode?: "line" | "key";
        exitCode?: number;
        elapsed?: number;
        message?: string;
      };

      if (data.type === "status" && data.status) {
        setStatus(data.status);
      } else if (data.type === "stdout" && data.chunk !== undefined) {
        setOutput((prev) => applyTerminalChunk(prev, data.chunk!));
      } else if (data.type === "stderr" && data.chunk !== undefined) {
        setErrorOutput((prev) => prev + data.chunk!);
      } else if (data.type === "clear") {
        setOutput("");
      } else if (data.type === "waiting" && data.mode) {
        setWaitingMode(data.mode);
      } else if (data.type === "done") {
        setWaitingMode(null);
        setExecTimeMs(data.elapsed ?? 0);
        setStatus("success");
        setOutput((prev) =>
          prev || `(Process exited with code ${String(data.exitCode ?? 0)}, no output)`
        );
        const memAfter = readBrowserMemoryMb();
        if (memAfter) {
          const delta = memBeforeRef.current
            ? Number((memAfter.usedMb - memBeforeRef.current.usedMb).toFixed(2))
            : null;
          setMemoryStats({ usedMb: memAfter.usedMb, totalMb: memAfter.totalMb, deltaMb: delta });
        }
      } else if (data.type === "error") {
        setWaitingMode(null);
        setExecTimeMs(data.elapsed ?? 0);
        setErrorOutput((prev) => (prev ? `${prev}\n${data.message || "Error"}` : data.message || "Error"));
        setStatus("error");
        const memAfter = readBrowserMemoryMb();
        if (memAfter) {
          const delta = memBeforeRef.current
            ? Number((memAfter.usedMb - memBeforeRef.current.usedMb).toFixed(2))
            : null;
          setMemoryStats({ usedMb: memAfter.usedMb, totalMb: memAfter.totalMb, deltaMb: delta });
        }
      }
    };

    worker.onerror = (err) => {
      setWaitingMode(null);
      setErrorOutput(err.message || "Worker execution error.");
      setStatus("error");
    };

    worker.postMessage({
      type: "run",
      language,
      code: currentCode,
      initialStdin: stdinText,
      controlSab: sabRef.current?.controlSab ?? null,
      lineSab: sabRef.current?.lineSab ?? null,
      keySab: sabRef.current?.keySab ?? null,
    });
  }, [currentCode, ensureWorker, isRunning, language, readBrowserMemoryMb, stdinText]);

  const handleReset = () => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: STARTER_CODE[language],
    }));
    setOutput("");
    setErrorOutput("");
    setStatus("idle");
    setWaitingMode(null);
    setExecTimeMs(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRun();
    }
  };

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const container = workbenchRef.current;
      if (!container) return;

      setIsDraggingSplit(true);
      const rect = container.getBoundingClientRect();

      const onPointerMove = (moveEvent: PointerEvent) => {
        if (terminalDock === "bottom") {
          const rawHeight = rect.bottom - moveEvent.clientY;
          const maxH = Math.max(200, Math.round(rect.height * 0.78));
          setTerminalHeight(Math.min(maxH, Math.max(115, Math.round(rawHeight))));
        } else if (terminalDock === "left") {
          const rawWidth = moveEvent.clientX - rect.left;
          const maxW = Math.max(280, Math.round(rect.width * 0.7));
          setTerminalWidth(Math.min(maxW, Math.max(240, Math.round(rawWidth))));
        } else {
          const rawWidth = rect.right - moveEvent.clientX;
          const maxW = Math.max(280, Math.round(rect.width * 0.7));
          setTerminalWidth(Math.min(maxW, Math.max(240, Math.round(rawWidth))));
        }
      };

      const onPointerUp = () => {
        setIsDraggingSplit(false);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
    },
    [terminalDock]
  );

  const extensions = language === "python" ? [python()] : [cpp()];
  const primaryCourseTitle =
    codingEnrollments[0]?.course?.title ||
    codingEnrollments[0]?.courseTitle ||
    "Coding Course";

  const dockSwitcherButtons = (compact = false) => (
    <div className="flex items-center rounded border border-[#333333] bg-[#252526] p-0.5">
      <button
        type="button"
        onClick={() => {
          setTerminalDock("left");
          setTerminalOpen(true);
        }}
        title="Dock Terminal Left"
        aria-label="Dock Terminal Left"
        className={`rounded p-1 transition ${
          terminalOpen && terminalDock === "left"
            ? "bg-[#35D0BA] text-[#101D36]"
            : "text-slate-300 hover:text-white"
        }`}
      >
        <PanelLeft className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      </button>
      <button
        type="button"
        onClick={() => {
          setTerminalDock("bottom");
          setTerminalOpen(true);
        }}
        title="Dock Terminal Bottom"
        aria-label="Dock Terminal Bottom"
        className={`rounded p-1 transition ${
          terminalOpen && terminalDock === "bottom"
            ? "bg-[#35D0BA] text-[#101D36]"
            : "text-slate-300 hover:text-white"
        }`}
      >
        <PanelBottom className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      </button>
      <button
        type="button"
        onClick={() => {
          setTerminalDock("right");
          setTerminalOpen(true);
        }}
        title="Dock Terminal Right"
        aria-label="Dock Terminal Right"
        className={`rounded p-1 transition ${
          terminalOpen && terminalDock === "right"
            ? "bg-[#35D0BA] text-[#101D36]"
            : "text-slate-300 hover:text-white"
        }`}
      >
        <PanelRight className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      </button>
    </div>
  );

  const resizeHandle = (
    <div
      role="separator"
      aria-orientation={terminalDock === "bottom" ? "horizontal" : "vertical"}
      aria-label="Resize terminal"
      onPointerDown={startResize}
      title={
        terminalDock === "bottom"
          ? "Drag up or down to resize terminal"
          : "Drag left or right to resize terminal"
      }
      className={`group relative z-10 shrink-0 select-none touch-none transition-colors ${
        terminalDock === "bottom"
          ? "h-1.5 w-full cursor-row-resize border-t border-[#2B2B2B] bg-[#1E1E1E] hover:bg-[#35D0BA]/70"
          : "hidden lg:block w-1.5 h-full cursor-col-resize border-x border-[#2B2B2B] bg-[#1E1E1E] hover:bg-[#35D0BA]/70"
      } ${isDraggingSplit ? "bg-[#35D0BA]" : ""}`}
    >
      <span
        className={`pointer-events-none absolute rounded-full bg-slate-500/60 group-hover:bg-[#101D36] ${
          terminalDock === "bottom"
            ? "left-1/2 top-1/2 h-0.5 w-8 -translate-x-1/2 -translate-y-1/2"
            : "left-1/2 top-1/2 h-8 w-0.5 -translate-x-1/2 -translate-y-1/2"
        }`}
      />
    </div>
  );

  const terminalPanel = (
    <section
      aria-label="Code Terminal"
      style={
        terminalDock === "bottom"
          ? { height: `${terminalHeight}px` }
          : { width: `${terminalWidth}px` }
      }
      className={`flex flex-col bg-[#181818] text-slate-200 shrink-0 ${
        terminalDock === "bottom"
          ? "w-full"
          : "max-lg:!w-full max-lg:h-[230px] lg:h-full"
      }`}
    >
      {/* VS Code Terminal Header Bar */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[#2B2B2B] bg-[#1E1E1E] px-2.5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setTerminalSubTab("output")}
            className={`relative flex h-8 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
              terminalSubTab === "output"
                ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#35D0BA]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Terminal className="h-3 w-3 text-[#35D0BA]" />
            Terminal
            {status === "success" && (
              <span className="ml-0.5 inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-emerald-300">
                <CheckCircle2 className="h-2.5 w-2.5" />
                {execTimeMs !== null ? `${execTimeMs}ms` : "OK"}
              </span>
            )}
            {status === "error" && (
              <span className="ml-0.5 inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-rose-300">
                <AlertTriangle className="h-2.5 w-2.5" />
                Error
              </span>
            )}
            {waitingMode && (
              <span className="ml-0.5 inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-amber-300">
                {waitingMode === "key" ? "Press Key…" : "Waiting Input…"}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTerminalSubTab("stdin")}
            className={`relative flex h-8 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
              terminalSubTab === "stdin"
                ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#35D0BA]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Preset Input
            {stdinText.trim().length > 0 && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#35D0BA]" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1">
          {dockSwitcherButtons(true)}

          <button
            type="button"
            onClick={() => {
              if (terminalSubTab === "stdin") {
                setStdinText("");
              } else {
                setOutput("");
                setErrorOutput("");
                setStatus("idle");
                setWaitingMode(null);
                setExecTimeMs(null);
              }
            }}
            title="Clear"
            className="rounded p-1 text-slate-400 transition hover:bg-[#2A2D2E] hover:text-white"
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setTerminalOpen(false)}
            title="Hide Terminal"
            className="rounded p-1 text-slate-400 transition hover:bg-[#2A2D2E] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      <div
        ref={terminalBodyRef}
        tabIndex={0}
        onKeyDown={handleTerminalKeyDown}
        onClick={() => {
          if (waitingMode === "line") liveInputRef.current?.focus();
        }}
        className="flex-1 overflow-auto bg-[#141414] p-3.5 font-mono text-xs leading-relaxed outline-none focus:ring-1 focus:ring-inset focus:ring-[#35D0BA]/40"
      >
        {terminalSubTab === "stdin" ? (
          <div className="flex h-full flex-col gap-2">
            <p className="text-[11px] text-slate-400">
              Optional preset lines (you can also type live directly inside the{" "}
              <span className="text-slate-200">Terminal</span> tab after clicking Run!):
            </p>
            <textarea
              aria-label="Standard Input"
              value={stdinText}
              onChange={(e) => setStdinText(e.target.value)}
              placeholder="Optional pre-filled lines..."
              className="w-full flex-1 resize-none rounded border border-[#2B2B2B] bg-[#1E1E1E] p-2.5 font-mono text-xs text-slate-100 outline-none focus:border-[#35D0BA]"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-[#35D0BA]">wellfind@lab</span>
                <span>:</span>
                <span className="text-sky-400">~/workspace</span>
                <span>$</span>
                <span className="text-slate-200">{activeMeta.cmd}</span>
              </div>
              {isRunning && (
                <span className="text-[10px] text-slate-400">
                  Click terminal &amp; type keys for _kbhit/_getch
                </span>
              )}
            </div>

            {status === "idle" && !output && !errorOutput && (
              <p className="text-slate-500">
                Press <span className="text-slate-300">Run</span> or{" "}
                <span className="text-slate-300">Ctrl + Enter</span> to execute{" "}
                {activeMeta.filename}.
              </p>
            )}

            {status === "loading_runtime" && (
              <div className="flex items-center gap-2 text-[#35D0BA]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Downloading Python 3.12 WebAssembly runtime (first run only)…</span>
              </div>
            )}

            {output && (
              <pre className="whitespace-pre-wrap break-words text-[#4EC9B0]">
                {output}
              </pre>
            )}

            {waitingMode === "line" && (
              <form
                onSubmit={handleSubmitLineInput}
                className="flex items-center gap-2 rounded border border-[#35D0BA]/60 bg-[#1E1E1E] px-2.5 py-1.5"
              >
                <span className="font-bold text-[#35D0BA]">&gt;</span>
                <input
                  ref={liveInputRef}
                  type="text"
                  autoFocus
                  value={liveLineInput}
                  onChange={(e) => setLiveLineInput(e.target.value)}
                  placeholder="Type input and press Enter..."
                  className="flex-1 bg-transparent font-mono text-xs text-white outline-none"
                />
                <button
                  type="submit"
                  className="rounded bg-[#35D0BA] px-2 py-0.5 text-[10px] font-bold text-[#101D36]"
                >
                  Enter
                </button>
              </form>
            )}

            {waitingMode === "key" && (
              <div className="inline-flex items-center gap-2 rounded border border-amber-400/50 bg-amber-950/30 px-2.5 py-1 text-[11px] text-amber-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                Waiting for single key press (_getch)… Click here and press any key!
              </div>
            )}

            {errorOutput && (
              <pre className="whitespace-pre-wrap break-words rounded border border-rose-500/30 bg-rose-950/30 p-2.5 text-[#F48771]">
                {errorOutput}
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div
      onKeyDown={handleEditorKeyDown}
      className={`flex flex-col bg-[#1E1E1E] text-slate-200 ${
        isFullscreen ? "fixed inset-0 z-50 h-screen w-screen" : "h-full w-full min-h-0"
      }`}
    >
      {/* Top VS Code File Tabs & Controller Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B2B2B] bg-[#181818] pr-3">
        {/* File Tabs */}
        <div className="flex items-center overflow-x-auto">
          {FILE_TABS.map((tab) => {
            const active = language === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={isRunning}
                onClick={() => setSelectedLanguage(tab.id)}
                className={`flex items-center gap-2 border-r border-[#2B2B2B] px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60 ${
                  active
                    ? "border-t-2 border-t-[#35D0BA] bg-[#1E1E1E] text-white"
                    : "border-t-2 border-t-transparent bg-[#181818] text-slate-400 hover:bg-[#222222] hover:text-slate-200"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${tab.dotColor}`} />
                <span className="font-mono">{tab.filename}</span>
                <span className="hidden rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-slate-400 sm:inline">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Controllers */}
        <div className="flex flex-wrap items-center gap-1 py-1 pl-2">
          {dockSwitcherButtons(false)}

          <button
            type="button"
            onClick={() => setTerminalOpen((prev) => !prev)}
            title={terminalOpen ? "Hide Terminal" : "Show Terminal"}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition ${
              terminalOpen
                ? "border-[#35D0BA]/50 bg-[#252526] text-[#35D0BA]"
                : "border-[#333333] bg-[#252526] text-slate-300 hover:text-white"
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
          </button>

          <select
            aria-label="Editor font size"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="rounded border border-[#333333] bg-[#252526] px-1.5 py-1 text-[11px] font-semibold text-slate-200 outline-none"
          >
            <option value={12}>12px</option>
            <option value={13}>13px</option>
            <option value={14}>14px</option>
            <option value={16}>16px</option>
            <option value={18}>18px</option>
            <option value={20}>20px</option>
            <option value={22}>22px</option>
            <option value={24}>24px</option>
            <option value={28}>28px</option>
          </select>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="inline-flex items-center rounded border border-[#333333] bg-[#252526] p-1 text-slate-200 transition hover:bg-[#2F3133]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning}
            title="Reset code"
            className="inline-flex items-center rounded border border-[#333333] bg-[#252526] p-1 text-slate-200 transition hover:bg-[#2F3133] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Editor"}
            className="inline-flex items-center rounded border border-[#333333] bg-[#252526] p-1 text-slate-200 transition hover:bg-[#2F3133]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          {isRunning ? (
            <button
              type="button"
              onClick={handleStop}
              className="ml-0.5 inline-flex items-center gap-1 rounded bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-500"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRun}
              className="ml-0.5 inline-flex items-center gap-1 rounded bg-[#35D0BA] px-3 py-1 text-xs font-extrabold text-[#101D36] shadow-sm transition hover:bg-[#2EC2AD]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Run
            </button>
          )}
        </div>
      </div>

      {/* Main Split Area: Editor + Draggable Switchable Terminal (Left / Bottom / Right) */}
      <div
        ref={workbenchRef}
        className={`flex min-h-0 flex-1 overflow-hidden ${
          terminalDock === "bottom" ? "flex-col" : "flex-col lg:flex-row"
        }`}
      >
        {terminalOpen && terminalDock === "left" && (
          <>
            {terminalPanel}
            {resizeHandle}
          </>
        )}

        <div
          className="min-h-0 flex-1 overflow-auto bg-[#282C34]"
          style={{ fontSize: `${fontSize}px` }}
        >
          <CodeMirror
            value={currentCode}
            height="100%"
            theme={oneDark}
            extensions={extensions}
            onChange={handleCodeChange}
            className="h-full [&_.cm-editor]:h-full [&_.cm-editor]:!text-[length:inherit] [&_.cm-scroller]:min-h-full [&_.cm-scroller]:!text-[length:inherit]"
            basicSetup={{
              lineNumbers: true,
              highlightActiveLineGutter: true,
              highlightActiveLine: true,
              foldGutter: true,
              autocompletion: true,
              bracketMatching: true,
              closeBrackets: true,
              indentOnInput: true,
            }}
          />
        </div>

        {terminalOpen && (terminalDock === "bottom" || terminalDock === "right") && (
          <>
            {resizeHandle}
            {terminalPanel}
          </>
        )}
      </div>

      {/* VS Code Bottom Status Bar with Live Browser Metrics */}
      <footer className="flex min-h-6 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#2B2B2B] bg-[#101D36] px-3 py-1 text-[11px] text-slate-300">
        <div className="flex items-center gap-3 truncate">
          <span className="font-bold text-[#35D0BA]">Wellfind Coding Lab</span>
          <span className="hidden truncate text-slate-400 xl:inline">
            {primaryCourseTitle}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0 font-mono text-[10.5px]">
          <span title="Last program execution time">
            Run:{" "}
            <strong className="text-white">
              {isRunning
                ? "Running..."
                : execTimeMs !== null
                ? execTimeMs >= 1000
                  ? `${(execTimeMs / 1000).toFixed(2)}s`
                  : `${execTimeMs}ms`
                : "Ready"}
            </strong>
          </span>
          <span title="Browser CPU/Execution Load">
            Load:{" "}
            <strong
              className={
                isRunning
                  ? "text-amber-300"
                  : execTimeMs !== null && execTimeMs > 1200
                  ? "text-rose-300"
                  : execTimeMs !== null && execTimeMs > 250
                  ? "text-amber-300"
                  : "text-emerald-300"
              }
            >
              {isRunning
                ? "Active"
                : execTimeMs === null
                ? "Idle"
                : execTimeMs > 1200
                ? "Heavy"
                : execTimeMs > 250
                ? "Moderate"
                : "Light"}
            </strong>
          </span>
          <span title="Browser JS Heap Memory Usage">
            Mem:{" "}
            <strong className="text-sky-300">
              {memoryStats.usedMb !== null
                ? `${memoryStats.usedMb} MB${
                    memoryStats.totalMb ? ` / ${memoryStats.totalMb} MB` : ""
                  }${
                    memoryStats.deltaMb !== null && memoryStats.deltaMb > 0
                      ? ` (+${memoryStats.deltaMb} MB)`
                      : ""
                  }`
                : `${(new Blob([currentCode, output]).size / 1024).toFixed(1)} KB`}
            </strong>
          </span>
          <span className="hidden sm:inline font-sans text-slate-400">
            {activeMeta.runtimeLabel}
          </span>
          <span className="font-sans text-[#35D0BA] font-semibold">
            Terminal:{" "}
            {terminalOpen
              ? terminalDock === "left"
                ? "Left"
                : terminalDock === "right"
                ? "Right"
                : "Bottom"
              : "Hidden"}
          </span>
        </div>
      </footer>
    </div>
  );
}
