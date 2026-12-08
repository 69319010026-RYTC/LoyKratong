import "@babylonjs/core/Particles/particleSystemComponent";
import { Scene } from "@babylonjs/core/scene";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color4, Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Nullable } from "@babylonjs/core/types";
import { Observer } from "@babylonjs/core/Misc/observable";

export enum FireworkType {
  GOLDEN_WILLOW,
  COLORFUL_PEONY,
  CHRYSANTHEMUM,
  ROYAL_EMERALD,
  VIOLET_DREAM,
}

interface ActiveRocket {
  currentPos: Vector3;
  targetPos: Vector3;
  speed: number;
  trailSystem: ParticleSystem;
  type: FireworkType;
  color: Color3;
}

interface ActiveFlashLight {
  light: PointLight;
  age: number;
  maxAge: number;
  initialIntensity: number;
}

export class FireworkManager {
  private _scene: Scene;
  private _particleTexture: Texture;
  private _activeRockets: ActiveRocket[] = [];
  private _activeLights: ActiveFlashLight[] = [];
  private _renderObserver: Nullable<Observer<Scene>> = null;
  private _autoTimer: number = 0;
  private _autoInterval: number = 3.5;

  private _colorPalettes: { [key in FireworkType]: { primary: Color4; secondary: Color4; light: Color3 } } = {
    [FireworkType.GOLDEN_WILLOW]: {
      primary: new Color4(1.0, 0.85, 0.2, 1.0),
      secondary: new Color4(1.0, 0.6, 0.05, 0.2),
      light: new Color3(1.0, 0.82, 0.25),
    },
    [FireworkType.COLORFUL_PEONY]: {
      primary: new Color4(0.95, 0.15, 0.65, 1.0),
      secondary: new Color4(0.2, 0.85, 1.0, 0.3),
      light: new Color3(1.0, 0.3, 0.8),
    },
    [FireworkType.CHRYSANTHEMUM]: {
      primary: new Color4(1.0, 0.3, 0.1, 1.0),
      secondary: new Color4(1.0, 0.9, 0.2, 0.2),
      light: new Color3(1.0, 0.45, 0.15),
    },
    [FireworkType.ROYAL_EMERALD]: {
      primary: new Color4(0.15, 0.95, 0.45, 1.0),
      secondary: new Color4(0.1, 0.7, 0.9, 0.2),
      light: new Color3(0.2, 0.95, 0.5),
    },
    [FireworkType.VIOLET_DREAM]: {
      primary: new Color4(0.7, 0.2, 1.0, 1.0),
      secondary: new Color4(0.95, 0.5, 0.9, 0.2),
      light: new Color3(0.75, 0.25, 1.0),
    },
  };

  constructor(scene: Scene) {
    this._scene = scene;
    this._particleTexture = this._createParticleFlareTexture();
    this._initRenderLoop();
  }

  private _createParticleFlareTexture(): Texture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
    grad.addColorStop(0.35, "rgba(255, 240, 200, 0.9)");
    grad.addColorStop(0.65, "rgba(255, 180, 80, 0.4)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const dataUrl = canvas.toDataURL("image/png");
    return new Texture(dataUrl, this._scene, true, false);
  }

  public launchAt(targetPos: Vector3, type?: FireworkType): void {
    const chosenType = type ?? (Math.floor(Math.random() * 5) as FireworkType);
    const palette = this._colorPalettes[chosenType];

    const startX = targetPos.x + (Math.random() - 0.5) * 12;
    const startZ = 45 + Math.random() * 20;
    const startPos = new Vector3(startX, 1.5, startZ);

    const trail = new ParticleSystem(`Trail_${Date.now()}_${Math.random()}`, 150, this._scene);
    trail.particleTexture = this._particleTexture;
    trail.emitter = startPos.clone();
    trail.minEmitBox = new Vector3(-0.05, 0, -0.05);
    trail.maxEmitBox = new Vector3(0.05, 0, 0.05);

    trail.color1 = new Color4(1.0, 0.85, 0.3, 1.0);
    trail.color2 = new Color4(1.0, 0.4, 0.05, 0.8);
    trail.colorDead = new Color4(0.2, 0.1, 0.05, 0.0);

    trail.minSize = 0.25;
    trail.maxSize = 0.55;
    trail.minLifeTime = 0.3;
    trail.maxLifeTime = 0.55;
    trail.emitRate = 90;
    trail.blendMode = ParticleSystem.BLENDMODE_ADD;
    trail.gravity = new Vector3(0, -4.5, 0);
    trail.direction1 = new Vector3(-0.2, -1.0, -0.2);
    trail.direction2 = new Vector3(0.2, -1.0, 0.2);
    trail.minEmitPower = 1.0;
    trail.maxEmitPower = 2.5;
    trail.start();

    this._activeRockets.push({
      currentPos: startPos,
      targetPos: targetPos.clone(),
      speed: 26 + Math.random() * 8,
      trailSystem: trail,
      type: chosenType,
      color: palette.light,
    });
  }

  public launchRandom(): void {
    const x = (Math.random() - 0.5) * 60;
    const y = 32 + Math.random() * 22;
    const z = 20 + Math.random() * 40;
    this.launchAt(new Vector3(x, y, z));
  }

  public launchGrandFinale(): void {
    const salvoCount = 12;
    for (let i = 0; i < salvoCount; i++) {
      setTimeout(() => {
        const x = (Math.random() - 0.5) * 75;
        const y = 30 + Math.random() * 28;
        const z = 15 + Math.random() * 45;
        const type = (i % 5) as FireworkType;
        this.launchAt(new Vector3(x, y, z), type);
      }, i * 320);
    }
  }

  private _detonateBurst(position: Vector3, type: FireworkType, color: Color3): void {
    const palette = this._colorPalettes[type];
    const isWillow = type === FireworkType.GOLDEN_WILLOW;
    const particleCount = isWillow ? 1100 : 750;

    const burst = new ParticleSystem(`Burst_${Date.now()}_${Math.random()}`, particleCount, this._scene);
    burst.particleTexture = this._particleTexture;
    burst.emitter = position.clone();
    burst.minEmitBox = Vector3.Zero();
    burst.maxEmitBox = Vector3.Zero();

    burst.color1 = palette.primary;
    burst.color2 = palette.secondary;
    burst.colorDead = new Color4(0.05, 0.05, 0.05, 0.0);

    burst.minSize = isWillow ? 0.35 : 0.45;
    burst.maxSize = isWillow ? 0.65 : 0.85;

    burst.minLifeTime = isWillow ? 1.8 : 1.3;
    burst.maxLifeTime = isWillow ? 2.6 : 1.9;

    burst.manualEmitCount = particleCount;
    burst.blendMode = ParticleSystem.BLENDMODE_ADD;
    burst.gravity = new Vector3(0, isWillow ? -7.5 : -9.5, 0);

    burst.createSphereEmitter(isWillow ? 1.6 : 2.2);
    burst.minEmitPower = isWillow ? 14 : 18;
    burst.maxEmitPower = isWillow ? 22 : 28;
    burst.minAngularSpeed = -2;
    burst.maxAngularSpeed = 2;

    burst.disposeOnStop = true;
    burst.start();

    const flashLight = new PointLight(`FireworkLight_${Date.now()}`, position, this._scene);
    flashLight.diffuse = color;
    flashLight.intensity = 4.2;
    flashLight.range = 75;

    this._activeLights.push({
      light: flashLight,
      age: 0,
      maxAge: 1.25,
      initialIntensity: 4.2,
    });
  }

  private _initRenderLoop(): void {
    this._renderObserver = this._scene.onBeforeRenderObservable.add(() => {
      const delta = this._scene.getEngine().getDeltaTime() * 0.001;

      for (let i = this._activeRockets.length - 1; i >= 0; i--) {
        const r = this._activeRockets[i];
        const dir = r.targetPos.subtract(r.currentPos);
        const dist = dir.length();

        if (dist < 1.8 || r.currentPos.y >= r.targetPos.y) {
          r.trailSystem.stop();
          setTimeout(() => r.trailSystem.dispose(), 600);

          this._detonateBurst(r.currentPos, r.type, r.color);
          this._activeRockets.splice(i, 1);
        } else {
          dir.normalize();
          r.currentPos.addInPlace(dir.scale(r.speed * delta));
          r.trailSystem.emitter = r.currentPos.clone();
        }
      }

      for (let i = this._activeLights.length - 1; i >= 0; i--) {
        const item = this._activeLights[i];
        item.age += delta;

        if (item.age >= item.maxAge) {
          item.light.dispose();
          this._activeLights.splice(i, 1);
        } else {
          const progress = item.age / item.maxAge;
          const decay = Math.pow(1 - progress, 2);
          item.light.intensity = item.initialIntensity * decay;
        }
      }

      this._autoTimer += delta;
      if (this._autoTimer >= this._autoInterval) {
        this._autoTimer = 0;
        this._autoInterval = 3.0 + Math.random() * 3.0;
        this.launchRandom();
      }
    });
  }

  public dispose(): void {
    if (this._renderObserver) {
      this._scene.onBeforeRenderObservable.remove(this._renderObserver);
      this._renderObserver = null;
    }
    this._activeRockets.forEach((r) => r.trailSystem.dispose());
    this._activeRockets = [];
    this._activeLights.forEach((l) => l.light.dispose());
    this._activeLights = [];
    this._particleTexture.dispose();
  }
}