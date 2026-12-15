import init, {
  BambooGameSession,
  check_syntax,
  run_bamboo,
  run_bamboo_session,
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
  | {
      id: number;
      type: "run_session";
      source: string;
      inputs: string[];
      seed: number;
      maxSteps: number;
      recordTrace: boolean;
    }
  | {
      id: number;
      type: "game_init";
      source: string;
      seed: number;
    }
  | {
      id: number;
      type: "game_tick";
      pressedKeys: string[];
      maxStepsPerFrame: number;
    }
  | { id: number; type: "transpile"; source: string }
  | { id: number; type: "check"; source: string };

let readyPromise: Promise<unknown> | null = null;
let gameSession: BambooGameSession | null = null;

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
    } else if (req.type === "run_session") {
      const json = run_bamboo_session(
        req.source,
        JSON.stringify(req.inputs),
        BigInt(Math.max(1, Math.floor(req.seed))),
        req.maxSteps,
        req.recordTrace,
      );
      self.postMessage({ id: req.id, type: "run_session", json });
    } else if (req.type === "game_init") {
      if (gameSession) {
        gameSession.free();
        gameSession = null;
      }
      gameSession = new BambooGameSession(
        req.source,
        BigInt(Math.max(1, Math.floor(req.seed))),
      );
      const json = gameSession.initial_snapshot();
      self.postMessage({ id: req.id, type: "game_init", json });
    } else if (req.type === "game_tick") {
      if (!gameSession) {
        self.postMessage({
          id: req.id,
          type: "error",
          message: "Phiên TròChơi chưa được khởi tạo.",
        });
        return;
      }
      const json = gameSession.tick(
        JSON.stringify(req.pressedKeys),
        req.maxStepsPerFrame,
      );
      self.postMessage({ id: req.id, type: "game_tick", json });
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
