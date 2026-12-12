declare module "JSCPP" {
  export interface JSCPPConfig {
    stdio?: {
      drain?: () => string | null;
      write?: (output: string) => void;
    };
    unsigned_overflow?: "error" | "warn" | "ignore";
    maxTimeout?: number;
    debug?: boolean;
    includes?: Record<string, unknown>;
  }

  const JSCPP: {
    includes: Record<string, unknown>;
    run: (code: string, input?: string, config?: JSCPPConfig) => number | unknown;
  };

  export default JSCPP;
}
