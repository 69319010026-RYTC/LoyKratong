import { Engine as BabylonEngine } from "@babylonjs/core/Engines/engine";

export class Engine {
  private _engine: BabylonEngine;
  private _canvas: HTMLCanvasElement;
  private _resizeHandler: () => void;

  constructor(canvasId: string) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) {
      throw new Error(`Canvas element with id "${canvasId}" not found.`);
    }
    this._canvas = canvas;
    this._engine = new BabylonEngine(this._canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      antialias: true,
      powerPreference: "high-performance",
    });

    this._resizeHandler = () => {
      this._engine.resize();
    };

    window.addEventListener("resize", this._resizeHandler);
  }

  public get raw(): BabylonEngine {
    return this._engine;
  }

  public get canvas(): HTMLCanvasElement {
    return this._canvas;
  }

  public run(renderCallback: () => void): void {
    this._engine.runRenderLoop(renderCallback);
  }

  public dispose(): void {
    window.removeEventListener("resize", this._resizeHandler);
    this._engine.stopRenderLoop();
    this._engine.dispose();
  }
}