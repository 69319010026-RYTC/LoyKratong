import "@babylonjs/core/Culling/ray";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { Engine } from "./Engine";

export enum CameraViewMode {
  OVERVIEW = "OVERVIEW",
  BRIDGE = "BRIDGE",
  MARKET = "MARKET",
  PIER = "PIER",
  SKY = "SKY",
  FOLLOW_KRATHONG = "FOLLOW_KRATHONG",
}

export class SceneManager {
  private _engine: Engine;
  private _scene: Scene;
  private _camera: ArcRotateCamera;
  private _glowLayer: GlowLayer;
  private _moonLight: DirectionalLight;
  private _ambientLight: HemisphericLight;

  constructor(engine: Engine) {
    this._engine = engine;
    this._scene = new Scene(this._engine.raw);

    this._scene.clearColor = new Color4(0.02, 0.032, 0.08, 1.0);
    this._scene.fogMode = Scene.FOGMODE_EXP2;
    this._scene.fogDensity = 0.007;
    this._scene.fogColor = new Color3(0.02, 0.032, 0.08);

    this._camera = new ArcRotateCamera(
      "MainCamera",
      -Math.PI / 2.05,
      Math.PI / 2.75,
      44,
      new Vector3(6, 2.8, 12),
      this._scene
    );
    this._camera.attachControl(this._engine.canvas, true);
    this._camera.lowerRadiusLimit = 4;
    this._camera.upperRadiusLimit = 80;
    this._camera.upperBetaLimit = Math.PI / 2 - 0.05;
    this._camera.wheelPrecision = 20;
    this._camera.pinchPrecision = 20;

    this._ambientLight = new HemisphericLight(
      "SkyAmbientLight",
      new Vector3(0, 1, 0),
      this._scene
    );
    this._ambientLight.diffuse = new Color3(0.25, 0.3, 0.5);
    this._ambientLight.groundColor = new Color3(0.08, 0.1, 0.18);
    this._ambientLight.intensity = 0.65;

    this._moonLight = new DirectionalLight(
      "MoonLight",
      new Vector3(-0.35, -0.65, -0.7).normalize(),
      this._scene
    );
    this._moonLight.position = new Vector3(38, 52, 65);
    this._moonLight.diffuse = new Color3(0.85, 0.9, 1.0);
    this._moonLight.specular = new Color3(0.6, 0.65, 0.8);
    this._moonLight.intensity = 1.1;

    this._glowLayer = new GlowLayer("GlowLayer", this._scene, {
      mainTextureRatio: 0.5,
      blurKernelSize: 32,
    });
    this._glowLayer.intensity = 0.6;

    this._engine.run(() => {
      this._scene.render();
    });
  }

  public get scene(): Scene {
    return this._scene;
  }

  public get camera(): ArcRotateCamera {
    return this._camera;
  }

  public get glowLayer(): GlowLayer {
    return this._glowLayer;
  }

  public setCameraView(mode: CameraViewMode, targetPosition?: Vector3): void {
    switch (mode) {
      case CameraViewMode.OVERVIEW:
      default:
        this._camera.setTarget(new Vector3(6, 2.8, 12));
        this._camera.alpha = -Math.PI / 2.05;
        this._camera.beta = Math.PI / 2.75;
        this._camera.radius = 44;
        break;

      case CameraViewMode.BRIDGE:
        this._camera.setTarget(new Vector3(12, 6.8, 28));
        this._camera.alpha = -Math.PI / 2.0;
        this._camera.beta = Math.PI / 2.5;
        this._camera.radius = 16;
        break;

      case CameraViewMode.MARKET:
        this._camera.setTarget(new Vector3(-20, 1.8, -8));
        this._camera.alpha = -Math.PI / 2.3;
        this._camera.beta = Math.PI / 2.6;
        this._camera.radius = 15;
        break;

      case CameraViewMode.PIER:
        this._camera.setTarget(new Vector3(-6, 0.8, -8));
        this._camera.alpha = -Math.PI / 1.95;
        this._camera.beta = Math.PI / 2.6;
        this._camera.radius = 12;
        break;

      case CameraViewMode.SKY:
        this._camera.setTarget(new Vector3(18, 24, 30));
        this._camera.alpha = -Math.PI / 2.0;
        this._camera.beta = Math.PI / 3.8;
        this._camera.radius = 42;
        break;

      case CameraViewMode.FOLLOW_KRATHONG:
        if (targetPosition) {
          this._camera.setTarget(targetPosition.add(new Vector3(0, 0.4, 0)));
        } else {
          this._camera.setTarget(new Vector3(10, 0.5, 14));
        }
        this._camera.alpha = -Math.PI / 2.1;
        this._camera.beta = Math.PI / 2.8;
        this._camera.radius = 7;
        break;
    }
  }

  public dispose(): void {
    this._glowLayer.dispose();
    this._moonLight.dispose();
    this._ambientLight.dispose();
    this._camera.dispose();
    this._scene.dispose();
  }
}