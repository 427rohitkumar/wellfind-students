/// <reference lib="webworker" />

import JSCPP from "JSCPP";

const CTRL_STATUS = 0; // 0 = running, 1 = waiting_line, 2 = waiting_key, 3 = stop
const CTRL_LINE_LEN = 1;
const CTRL_KEY_WRITE = 2;
const CTRL_KEY_READ = 3;

const STATUS_RUNNING = 0;
const STATUS_WAIT_LINE = 1;
const STATUS_WAIT_KEY = 2;
const STATUS_STOP = 3;

const PYODIDE_MJS_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs";

interface PyodideWorkerInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: { set: (name: string, val: unknown) => void };
}

let cachedPyodide: PyodideWorkerInstance | null = null;

interface RunMessage {
  type: "run";
  language: "c" | "cpp" | "python";
  code: string;
  initialStdin: string;
  controlSab: SharedArrayBuffer | null;
  lineSab: SharedArrayBuffer | null;
  keySab: SharedArrayBuffer | null;
}

function makeBridge(msg: RunMessage) {
  const ctrl = msg.controlSab ? new Int32Array(msg.controlSab) : null;
  const lineBytes = msg.lineSab ? new Uint8Array(msg.lineSab) : null;
  const keyBuf = msg.keySab ? new Int32Array(msg.keySab) : null;
  const decoder = new TextDecoder();

  const initialLines = (msg.initialStdin || "").length > 0 ? [msg.initialStdin] : [];
  let liveInputBuf = initialLines.join("");

  const checkStop = () => {
    if (ctrl && Atomics.load(ctrl, CTRL_STATUS) === STATUS_STOP) {
      throw new Error("Execution stopped by user.");
    }
  };

  const waitForLine = (promptText = ""): string => {
    checkStop();
    if (!ctrl || !lineBytes) {
      // Non-SAB fallback: consume remaining initialStdin or return empty
      if (liveInputBuf.length > 0) {
        const idx = liveInputBuf.indexOf("\n");
        if (idx >= 0) {
          const line = liveInputBuf.slice(0, idx);
          liveInputBuf = liveInputBuf.slice(idx + 1);
          return line;
        }
        const line = liveInputBuf;
        liveInputBuf = "";
        return line;
      }
      return "";
    }

    Atomics.store(ctrl, CTRL_STATUS, STATUS_WAIT_LINE);
    self.postMessage({ type: "waiting", mode: "line", prompt: promptText });
    Atomics.wait(ctrl, CTRL_STATUS, STATUS_WAIT_LINE);
    checkStop();

    const len = Atomics.load(ctrl, CTRL_LINE_LEN);
    const slice = lineBytes.slice(0, Math.max(0, len));
    const line = decoder.decode(slice);
    return line;
  };

  const popKeyNonBlocking = (): number => {
    if (!ctrl || !keyBuf) return 0;
    const w = Atomics.load(ctrl, CTRL_KEY_WRITE);
    const r = Atomics.load(ctrl, CTRL_KEY_READ);
    if (w === r) return 0;
    const ch = Atomics.load(keyBuf, r % keyBuf.length);
    Atomics.store(ctrl, CTRL_KEY_READ, r + 1);
    return ch;
  };

  const hasKeyNonBlocking = (): number => {
    if (!ctrl || !keyBuf) return 0;
    return Atomics.load(ctrl, CTRL_KEY_WRITE) !== Atomics.load(ctrl, CTRL_KEY_READ) ? 1 : 0;
  };

  const waitForKey = (): number => {
    checkStop();
    const existing = popKeyNonBlocking();
    if (existing > 0) return existing;

    if (!ctrl || !keyBuf) {
      if (liveInputBuf.length > 0) {
        const c = liveInputBuf.charCodeAt(0);
        liveInputBuf = liveInputBuf.slice(1);
        return c;
      }
      return 0;
    }

    Atomics.store(ctrl, CTRL_STATUS, STATUS_WAIT_KEY);
    self.postMessage({ type: "waiting", mode: "key" });
    Atomics.wait(ctrl, CTRL_STATUS, STATUS_WAIT_KEY);
    checkStop();
    return popKeyNonBlocking();
  };

  const sleepMs = (ms: number) => {
    const total = Math.max(0, Math.min(ms, 30000));
    if (!ctrl) return;
    let remaining = total;
    while (remaining > 0) {
      checkStop();
      const chunk = Math.min(remaining, 50);
      Atomics.wait(ctrl, CTRL_STATUS, STATUS_RUNNING, chunk);
      remaining -= chunk;
    }
    checkStop();
  };

  const ensureLineData = () => {
    if (liveInputBuf.trim().length === 0) {
      const line = waitForLine();
      liveInputBuf += `${line}\n`;
    }
  };

  const consumeToken = (): string => {
    ensureLineData();
    liveInputBuf = liveInputBuf.replace(/^[ \t\r\n]+/, "");
    if (liveInputBuf.length === 0) {
      const line = waitForLine();
      liveInputBuf += `${line}\n`;
      liveInputBuf = liveInputBuf.replace(/^[ \t\r\n]+/, "");
    }
    const m = liveInputBuf.match(/^([^\s]+)/);
    if (!m) return "";
    liveInputBuf = liveInputBuf.slice(m[1].length);
    return m[1];
  };

  const consumeChar = (): string => {
    if (liveInputBuf.length === 0) {
      const line = waitForLine();
      liveInputBuf += `${line}\n`;
    }
    const ch = liveInputBuf[0] || "\0";
    liveInputBuf = liveInputBuf.slice(1);
    return ch;
  };

  const consumeRestOfLine = (): string => {
    if (liveInputBuf.length === 0) {
      return waitForLine();
    }
    const nl = liveInputBuf.indexOf("\n");
    if (nl >= 0) {
      const out = liveInputBuf.slice(0, nl);
      liveInputBuf = liveInputBuf.slice(nl + 1);
      return out;
    }
    const out = liveInputBuf;
    liveInputBuf = "";
    return out;
  };

  return {
    checkStop,
    waitForLine,
    waitForKey,
    hasKeyNonBlocking,
    sleepMs,
    consumeToken,
    consumeChar,
    consumeRestOfLine,
    getRemainingInput: () => liveInputBuf,
  };
}

type JscppValue = {
  v: unknown;
  t?: { targetType?: unknown };
};

type JscppPointer = {
  t: { targetType?: unknown };
  v: { target: { v: unknown } | unknown[]; buf?: string };
};

type JscppCin = {
  t?: unknown;
  v?: { buf?: string };
};

type JscppOperatorFn = (rt: RtLike, cin: JscppCin, t: JscppValue) => unknown;

type JscppHeader = { load: (rt: RtLike) => void };

// Capture original JSCPP header loaders once at module init because JSCPP.run's
// mergeConfig() mutates JSCPP.includes in-place on each run.
const ORIG_CSTDIO_LOAD = (JSCPP.includes as Record<string, JscppHeader>)?.cstdio?.load;
const ORIG_IOSTREAM_LOAD = (JSCPP.includes as Record<string, JscppHeader>)?.iostream?.load;

type RtLike = {
  intTypeLiteral: unknown;
  unsignedintTypeLiteral: unknown;
  charTypeLiteral: unknown;
  voidTypeLiteral: unknown;
  normalPointerType: (t: unknown) => unknown;
  isNormalPointerType: (v: unknown) => boolean;
  isNumericType: (t: unknown) => boolean;
  isArrayType: (v: unknown) => boolean;
  getStringFromCharArray: (v: unknown) => string;
  makeCharArrayFromString: (s: string) => { v: { target: unknown[] } };
  val: (t: unknown, v: unknown, cast?: boolean) => { v: unknown };
  regFunc: (
    fn: (...args: never[]) => unknown,
    scope: string,
    name: string,
    args: unknown[],
    ret: unknown
  ) => void;
  getTypeSignature: (t: unknown) => string;
  types: Record<string, Record<string, Record<string, Record<string, JscppOperatorFn>>>>;
  scope: Array<{ variables: Record<string, JscppCin> }>;
  raiseException: (msg: string) => never;
};

function buildJscppIncludes(bridge: ReturnType<typeof makeBridge>) {
  const makeStdioHeader = () => ({
    load(rt: RtLike) {
      const charPtr = rt.normalPointerType(rt.charTypeLiteral);

      const writePointer = (pointer: JscppPointer, rawVal: string, isCharLiteral = false) => {
        if (rt.isNormalPointerType(pointer)) {
          if (rt.isNumericType(pointer.t.targetType) && !isCharLiteral) {
            const num = Number(rawVal);
            const nv = rt.val(pointer.t.targetType, Number.isFinite(num) ? num : 0, true);
            (pointer.v.target as { v: unknown }).v = nv.v;
          } else {
            const code = rawVal.length > 0 ? rawVal.charCodeAt(0) : 0;
            const nv = rt.val(pointer.t.targetType, code, true);
            (pointer.v.target as { v: unknown }).v = nv.v;
          }
        } else if (rt.isArrayType(pointer)) {
          const src = rt.makeCharArrayFromString(rawVal);
          const targetArr = pointer.v.target as unknown[];
          const limit = Math.min(src.v.target.length, targetArr.length);
          for (let i = 0; i < limit; i++) {
            targetArr[i] = src.v.target[i];
          }
        }
      };

      const interactiveScanf = (rtObj: RtLike, _this: unknown, pchar: unknown, ...args: unknown[]) => {
        const format = rtObj.getStringFromCharArray(pchar);
        const specs = format.match(/%[^\s%]*[diuoxXfFeEgGaAcspn]|%\[\^\\n\]/g) || [];
        let assigned = 0;

        for (let i = 0; i < specs.length && i < args.length; i++) {
          const spec = specs[i];
          const ptr = args[i] as JscppPointer;
          if (spec.endsWith("c")) {
            const ch = bridge.consumeChar();
            writePointer(ptr, ch, true);
            assigned++;
          } else if (spec === "%[^\\n]") {
            const line = bridge.consumeRestOfLine();
            writePointer(ptr, line, false);
            assigned++;
          } else if (spec.endsWith("s")) {
            const tok = bridge.consumeToken();
            writePointer(ptr, tok, false);
            assigned++;
          } else {
            const tok = bridge.consumeToken();
            const parsed = spec.endsWith("x") || spec.endsWith("X")
              ? parseInt(tok, 16)
              : spec.endsWith("o")
              ? parseInt(tok, 8)
              : parseFloat(tok);
            writePointer(ptr, String(Number.isFinite(parsed) ? parsed : 0), false);
            assigned++;
          }
        }
        return rtObj.val(rtObj.intTypeLiteral, assigned);
      };

      const interactiveGetchar = (rtObj: RtLike) => {
        const ch = bridge.consumeChar();
        return rtObj.val(rtObj.intTypeLiteral, ch.charCodeAt(0));
      };

      const interactiveGets = (rtObj: RtLike, _this: unknown, charPtrArg: JscppPointer) => {
        const line = bridge.consumeRestOfLine();
        const src = rtObj.makeCharArrayFromString(line);
        const dest = charPtrArg?.v?.target;
        if (Array.isArray(dest)) {
          const limit = Math.min(src.v.target.length, dest.length);
          for (let i = 0; i < limit; i++) dest[i] = src.v.target[i];
        }
        return charPtrArg;
      };

      const rtProxy = new Proxy(rt, {
        get(target, prop, receiver) {
          if (prop === "regFunc") {
            return (
              fn: (...args: never[]) => unknown,
              scope: string,
              name: string,
              args: unknown[],
              ret: unknown
            ) => {
              if (scope === "global" && name === "scanf") {
                return target.regFunc(interactiveScanf as (...a: never[]) => unknown, scope, name, [charPtr, "?"], ret);
              }
              if (scope === "global" && name === "getchar") {
                return target.regFunc(interactiveGetchar as (...a: never[]) => unknown, scope, name, args, ret);
              }
              if (scope === "global" && name === "gets") {
                return target.regFunc(interactiveGets as (...a: never[]) => unknown, scope, name, args, ret);
              }
              return target.regFunc(fn, scope, name, args, ret);
            };
          }
          const val = Reflect.get(target, prop, receiver);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });

      ORIG_CSTDIO_LOAD?.(rtProxy);
    },
  });

  const makeIostreamHeader = () => ({
    load(rt: RtLike) {
      ORIG_IOSTREAM_LOAD?.(rt);
      const cinVar = rt.scope?.[0]?.variables?.cin;
      if (cinVar?.t && rt.types) {
        const sig = rt.getTypeSignature(cinVar.t);
        const ops = rt.types[sig]?.o;
        const origRShift = ops?.[">>"]?.default;
        if (typeof origRShift === "function") {
          ops[">>"].default = function (rtObj: RtLike, _cin: JscppCin, t: JscppValue) {
            if (!String(_cin?.v?.buf || "").trim()) {
              const line = bridge.waitForLine();
              if (!_cin.v) _cin.v = {};
              _cin.v.buf = `${line}\n`;
            }
            return origRShift.call(this, rtObj, _cin, t);
          };
        }
      }
    },
  });

  return {
    cstdio: makeStdioHeader(),
    "stdio.h": makeStdioHeader(),
    iostream: makeIostreamHeader(),
    "conio.h": {
      load(rt: RtLike) {
        const readChar = () => rt.val(rt.intTypeLiteral, bridge.waitForKey());
        const readCharEcho = () => {
          const c = bridge.waitForKey();
          if (c > 0) self.postMessage({ type: "stdout", chunk: String.fromCharCode(c) });
          return rt.val(rt.intTypeLiteral, c);
        };
        const kbhit = () => rt.val(rt.intTypeLiteral, bridge.hasKeyNonBlocking());
        const clrscr = () => {
          self.postMessage({ type: "clear" });
          return rt.val(rt.voidTypeLiteral, 0);
        };
        rt.regFunc(readChar, "global", "_getch", [], rt.intTypeLiteral);
        rt.regFunc(readChar, "global", "getch", [], rt.intTypeLiteral);
        rt.regFunc(readCharEcho, "global", "_getche", [], rt.intTypeLiteral);
        rt.regFunc(readCharEcho, "global", "getche", [], rt.intTypeLiteral);
        rt.regFunc(kbhit, "global", "_kbhit", [], rt.intTypeLiteral);
        rt.regFunc(kbhit, "global", "kbhit", [], rt.intTypeLiteral);
        rt.regFunc(clrscr, "global", "clrscr", [], rt.voidTypeLiteral);
      },
    },
    "windows.h": {
      load(rt: RtLike) {
        const sleepFn = (_rt: RtLike, _this: unknown, msVal: { v: number }) => {
          bridge.sleepMs(Number(msVal?.v ?? 0));
          return rt.val(rt.voidTypeLiteral, 0);
        };
        rt.regFunc(sleepFn, "global", "Sleep", [rt.intTypeLiteral], rt.voidTypeLiteral);
      },
    },
    "unistd.h": {
      load(rt: RtLike) {
        const sleepSec = (_rt: RtLike, _this: unknown, secVal: { v: number }) => {
          bridge.sleepMs(Number(secVal?.v ?? 0) * 1000);
          return rt.val(rt.intTypeLiteral, 0);
        };
        const sleepUsec = (_rt: RtLike, _this: unknown, usecVal: { v: number }) => {
          bridge.sleepMs(Math.round(Number(usecVal?.v ?? 0) / 1000));
          return rt.val(rt.intTypeLiteral, 0);
        };
        rt.regFunc(sleepSec, "global", "sleep", [rt.intTypeLiteral], rt.intTypeLiteral);
        rt.regFunc(sleepUsec, "global", "usleep", [rt.intTypeLiteral], rt.intTypeLiteral);
      },
    },
  };
}

self.onmessage = async (event: MessageEvent<RunMessage>) => {
  const msg = event.data;
  if (!msg || msg.type !== "run") return;

  const bridge = makeBridge(msg);
  const start = performance.now();

  try {
    if (msg.language === "c" || msg.language === "cpp") {
      self.postMessage({ type: "status", status: "running" });

      const exitCode = JSCPP.run(msg.code, msg.initialStdin || "", {
        stdio: {
          write(chunk: string) {
            bridge.checkStop();
            self.postMessage({ type: "stdout", chunk });
          },
        },
        includes: buildJscppIncludes(bridge),
        unsigned_overflow: "warn",
        // Allow interactive & Sleep() loops when running in Worker with Stop button;
        // still guard non-SAB fallback at 3.5s.
        maxTimeout: msg.controlSab ? 120_000 : 3500,
      });

      const elapsed = Math.round(performance.now() - start);
      self.postMessage({
        type: "done",
        exitCode: Number(exitCode ?? 0),
        elapsed,
      });
    } else {
      if (!cachedPyodide) {
        self.postMessage({ type: "status", status: "loading_runtime" });
        const pyMod = (await import(
          /* webpackIgnore: true */ PYODIDE_MJS_URL
        )) as {
          loadPyodide: (opts: { indexURL: string }) => Promise<PyodideWorkerInstance>;
        };
        cachedPyodide = await pyMod.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
        });
      }

      self.postMessage({ type: "status", status: "running" });
      const execStart = performance.now();

      cachedPyodide.globals.set("__wf_user_code", msg.code);
      cachedPyodide.globals.set("__wf_emit_stdout", (s: string) => {
        bridge.checkStop();
        self.postMessage({ type: "stdout", chunk: String(s) });
      });
      cachedPyodide.globals.set("__wf_emit_stderr", (s: string) => {
        self.postMessage({ type: "stderr", chunk: String(s) });
      });
      cachedPyodide.globals.set("__wf_wait_line", (prompt: string) =>
        bridge.waitForLine(String(prompt || ""))
      );
      cachedPyodide.globals.set("__wf_sleep_sec", (sec: number) => {
        bridge.sleepMs(Math.round(Number(sec || 0) * 1000));
      });

      await cachedPyodide.runPythonAsync(`
import sys, builtins, traceback, time

class _WfStream:
    def __init__(self, fn):
        self.fn = fn
    def write(self, s):
        if s:
            self.fn(s)
    def flush(self):
        pass

def _wf_input(prompt=""):
    if prompt:
        __wf_emit_stdout(str(prompt))
    val = __wf_wait_line(str(prompt))
    __wf_emit_stdout(val + "\\n")
    return val

_old_out, _old_err, _old_in, _old_sleep = sys.stdout, sys.stderr, builtins.input, time.sleep
sys.stdout = _WfStream(__wf_emit_stdout)
sys.stderr = _WfStream(__wf_emit_stderr)
builtins.input = _wf_input
time.sleep = __wf_sleep_sec

try:
    exec(compile(__wf_user_code, "<main.py>", "exec"), {"__name__": "__main__"})
except Exception:
    traceback.print_exc(file=sys.stderr)
finally:
    sys.stdout = _old_out
    sys.stderr = _old_err
    builtins.input = _old_in
    time.sleep = _old_sleep
`);

      const elapsed = Math.round(performance.now() - execStart);
      self.postMessage({ type: "done", exitCode: 0, elapsed });
    }
  } catch (err) {
    const elapsed = Math.round(performance.now() - start);
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ type: "error", message, elapsed });
  }
};
