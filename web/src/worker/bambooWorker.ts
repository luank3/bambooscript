import init, {
  check_syntax,
  run_bamboo,
  transpile_to_python,
} from "../wasm/bamboo_wasm";

type WorkerRequest =
  | {
      id: number;
      type: "run";
      source: string;
      inputs: string[];
      maxSteps: number;
    }
  | { id: number; type: "transpile"; source: string }
  | { id: number; type: "check"; source: string };

let readyPromise: Promise<unknown> | null = null;

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = init();
  }
  await readyPromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    await ensureReady();
    if (req.type === "run") {
      const json = run_bamboo(
        req.source,
        JSON.stringify(req.inputs),
        req.maxSteps,
      );
      self.postMessage({ id: req.id, type: "run", json });
    } else if (req.type === "transpile") {
      const json = transpile_to_python(req.source);
      self.postMessage({ id: req.id, type: "transpile", json });
    } else if (req.type === "check") {
      const json = check_syntax(req.source);
      self.postMessage({ id: req.id, type: "check", json });
    }
  } catch (err) {
    self.postMessage({
      id: req.id,
      type: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
