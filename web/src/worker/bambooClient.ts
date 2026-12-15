import type {
  CheckSyntaxResult,
  GameSnapshot,
  RunResult,
  SessionResult,
  TranspileResult,
} from "../types/bamboo";

interface PendingTask {
  resolve: (json: string) => void;
  reject: (err: Error) => void;
}

export class BambooWorkerClient {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, PendingTask>();

  constructor() {
    this.worker = this.spawnWorker();
  }

  private spawnWorker(): Worker {
    const w = new Worker(new URL("./bambooWorker.ts", import.meta.url), {
      type: "module",
    });
    w.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        id: number;
        type: string;
        json?: string;
        message?: string;
      };
      const task = this.pending.get(data.id);
      if (!task) return;
      this.pending.delete(data.id);
      if (data.type === "error") {
        task.reject(new Error(data.message ?? "Lỗi Web Worker"));
      } else {
        task.resolve(data.json ?? "{}");
      }
    };
    w.onerror = (err) => {
      for (const task of this.pending.values()) {
        task.reject(new Error(err.message || "Web Worker gặp sự cố"));
      }
      this.pending.clear();
    };
    return w;
  }

  private call(payload: Record<string, unknown>): Promise<string> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, ...payload });
    });
  }

  async run(
    source: string,
    inputs: string[],
    maxSteps = 100_000,
  ): Promise<RunResult> {
    const json = await this.call({ type: "run", source, inputs, maxSteps });
    return JSON.parse(json) as RunResult;
  }

  async runSession(
    source: string,
    inputs: string[],
    seed: number,
    maxSteps = 100_000,
    recordTrace = false,
  ): Promise<SessionResult> {
    const json = await this.call({
      type: "run_session",
      source,
      inputs,
      seed,
      maxSteps,
      recordTrace,
    });
    return JSON.parse(json) as SessionResult;
  }

  async gameInit(source: string, seed: number): Promise<GameSnapshot> {
    const json = await this.call({ type: "game_init", source, seed });
    return JSON.parse(json) as GameSnapshot;
  }

  async gameTick(
    pressedKeys: string[],
    maxStepsPerFrame = 20_000,
  ): Promise<GameSnapshot> {
    const json = await this.call({
      type: "game_tick",
      pressedKeys,
      maxStepsPerFrame,
    });
    return JSON.parse(json) as GameSnapshot;
  }

  async transpile(source: string): Promise<TranspileResult> {
    const json = await this.call({ type: "transpile", source });
    return JSON.parse(json) as TranspileResult;
  }

  async checkSyntax(source: string): Promise<CheckSyntaxResult> {
    const json = await this.call({ type: "check", source });
    return JSON.parse(json) as CheckSyntaxResult;
  }

  /** Dừng ngay lập tức chương trình đang chạy và khởi tạo lại Worker mới. */
  stopAndReset() {
    this.worker.terminate();
    for (const task of this.pending.values()) {
      task.reject(new Error("Đã dừng chương trình theo yêu cầu."));
    }
    this.pending.clear();
    this.worker = this.spawnWorker();
  }

  dispose() {
    this.worker.terminate();
    this.pending.clear();
  }
}
