import { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Nullable } from "@babylonjs/core/types";
import { Observer } from "@babylonjs/core/Misc/observable";
import { WaterAndEnvironment } from "./WaterAndEnvironment";

interface KrathongInstance {
  root: Mesh;
  flameMesh: Mesh;
  flameLight: Nullable<PointLight>;
  speed: number;
  rotationSpeed: number;
  bobOffset: number;
  swayFrequency: number;
  baseY: number;
}

export class KrathongManager {
  private _scene: Scene;
  private _env: WaterAndEnvironment;
  private _krathongs: KrathongInstance[] = [];
  private _renderObserver: Nullable<Observer<Scene>> = null;
  private _time: number = 0;

  private _trunkMat!: StandardMaterial;
  private _leafMat!: StandardMaterial;
  private _yellowFlowerMat!: StandardMaterial;
  private _purpleFlowerMat!: StandardMaterial;
  private _whiteFlowerMat!: StandardMaterial;
  private _candleWaxMat!: StandardMaterial;
  private _flameMat!: StandardMaterial;
  private _incenseMat!: StandardMaterial;
  private _incenseTipMat!: StandardMaterial;

  private _latestUserKrathong: Nullable<Mesh> = null;

  constructor(scene: Scene, env: WaterAndEnvironment) {
    this._scene = scene;
    this._env = env;

    this._initMaterials();
    this._spawnInitialKrathongs(18);
    this._initRenderLoop();
  }

  public get latestKrathong(): Nullable<Mesh> {
    return this._latestUserKrathong;
  }

  private _initMaterials(): void {
    this._trunkMat = new StandardMaterial("TrunkMat", this._scene);
    this._trunkMat.diffuseColor = new Color3(0.42, 0.55, 0.28);
    this._trunkMat.emissiveColor = new Color3(0.12, 0.16, 0.08);

    this._leafMat = new StandardMaterial("LeafMat", this._scene);
    this._leafMat.diffuseColor = new Color3(0.16, 0.65, 0.22);
    this._leafMat.emissiveColor = new Color3(0.08, 0.26, 0.1);
    this._leafMat.specularColor = new Color3(0.3, 0.45, 0.2);

    this._yellowFlowerMat = new StandardMaterial("YellowFlowerMat", this._scene);
    this._yellowFlowerMat.diffuseColor = new Color3(1.0, 0.85, 0.1);
    this._yellowFlowerMat.emissiveColor = new Color3(0.7, 0.48, 0.08);

    this._purpleFlowerMat = new StandardMaterial("PurpleFlowerMat", this._scene);
    this._purpleFlowerMat.diffuseColor = new Color3(0.85, 0.18, 0.72);
    this._purpleFlowerMat.emissiveColor = new Color3(0.55, 0.12, 0.45);

    this._whiteFlowerMat = new StandardMaterial("WhiteFlowerMat", this._scene);
    this._whiteFlowerMat.diffuseColor = new Color3(0.98, 0.98, 0.95);
    this._whiteFlowerMat.emissiveColor = new Color3(0.35, 0.35, 0.35);

    this._candleWaxMat = new StandardMaterial("CandleWaxMat", this._scene);
    this._candleWaxMat.diffuseColor = new Color3(1.0, 0.9, 0.55);
    this._candleWaxMat.emissiveColor = new Color3(0.4, 0.3, 0.12);

    this._flameMat = new StandardMaterial("FlameMat", this._scene);
    this._flameMat.emissiveColor = new Color3(1.0, 0.75, 0.25);
    this._flameMat.diffuseColor = new Color3(1.0, 0.95, 0.6);
    this._flameMat.disableLighting = true;

    this._incenseMat = new StandardMaterial("IncenseMat", this._scene);
    this._incenseMat.diffuseColor = new Color3(0.55, 0.3, 0.18);

    this._incenseTipMat = new StandardMaterial("IncenseTipMat", this._scene);
    this._incenseTipMat.emissiveColor = new Color3(1.0, 0.25, 0.05);
    this._incenseTipMat.disableLighting = true;
  }

  public spawnKrathong(spawnPos: Vector3, isUserKrathong: boolean = false): Mesh {
    const root = new Mesh(`Krathong_${Date.now()}_${Math.random()}`, this._scene);
    root.position.copyFrom(spawnPos);
    root.scaling.set(1.4, 1.4, 1.4);

    const base = MeshBuilder.CreateCylinder(
      "K_Base",
      { height: 0.22, diameter: 1.45, tessellation: 20 },
      this._scene
    );
    base.position.y = 0.11;
    base.material = this._trunkMat;
    base.parent = root;

    const outerPetalCount = 14;
    for (let i = 0; i < outerPetalCount; i++) {
      const angle = (i / outerPetalCount) * Math.PI * 2;
      const petal = MeshBuilder.CreateCylinder(
        `K_OuterPetal_${i}`,
        { height: 0.38, diameterTop: 0.02, diameterBottom: 0.36, tessellation: 3 },
        this._scene
      );
      petal.scaling = new Vector3(1, 1, 0.35);
      petal.position.x = Math.cos(angle) * 0.72;
      petal.position.z = Math.sin(angle) * 0.72;
      petal.position.y = 0.22;
      petal.rotation.y = -angle + Math.PI / 2;
      petal.rotation.x = 0.42;
      petal.material = this._leafMat;
      petal.parent = root;
    }

    const innerPetalCount = 12;
    for (let i = 0; i < innerPetalCount; i++) {
      const angle = ((i + 0.5) / innerPetalCount) * Math.PI * 2;
      const petal = MeshBuilder.CreateCylinder(
        `K_InnerPetal_${i}`,
        { height: 0.34, diameterTop: 0.02, diameterBottom: 0.32, tessellation: 3 },
        this._scene
      );
      petal.scaling = new Vector3(0.9, 1, 0.35);
      petal.position.x = Math.cos(angle) * 0.56;
      petal.position.z = Math.sin(angle) * 0.56;
      petal.position.y = 0.28;
      petal.rotation.y = -angle + Math.PI / 2;
      petal.rotation.x = 0.28;
      petal.material = this._leafMat;
      petal.parent = root;
    }

    const flowerCount = 10;
    for (let i = 0; i < flowerCount; i++) {
      const angle = (i / flowerCount) * Math.PI * 2;
      const isMarigold = i % 2 === 0;
      const flower = MeshBuilder.CreateSphere(
        `K_Flower_${i}`,
        { diameter: isMarigold ? 0.22 : 0.18, segments: 6 },
        this._scene
      );
      flower.position.x = Math.cos(angle) * 0.4;
      flower.position.z = Math.sin(angle) * 0.4;
      flower.position.y = 0.29;
      flower.material = isMarigold ? this._yellowFlowerMat : this._purpleFlowerMat;
      flower.parent = root;
    }

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const jasmine = MeshBuilder.CreateSphere(`K_Jasmine_${i}`, { diameter: 0.12, segments: 4 }, this._scene);
      jasmine.position.x = Math.cos(angle) * 0.22;
      jasmine.position.z = Math.sin(angle) * 0.22;
      jasmine.position.y = 0.31;
      jasmine.material = this._whiteFlowerMat;
      jasmine.parent = root;
    }

    const incenseAngles = [-0.1, 0, 0.1];
    incenseAngles.forEach((ang, idx) => {
      const stick = MeshBuilder.CreateCylinder(
        `K_Incense_${idx}`,
        { height: 0.75, diameter: 0.025 },
        this._scene
      );
      stick.position = new Vector3(-0.08 + idx * 0.08, 0.58, -0.06);
      stick.rotation.z = ang * 0.7;
      stick.rotation.x = -0.15;
      stick.material = this._incenseMat;
      stick.parent = root;

      const tip = MeshBuilder.CreateSphere(`K_IncenseTip_${idx}`, { diameter: 0.045 }, this._scene);
      tip.position = new Vector3(0, 0.38, 0);
      tip.material = this._incenseTipMat;
      tip.parent = stick;
    });

    const candle = MeshBuilder.CreateCylinder("K_Candle", { height: 0.52, diameter: 0.09 }, this._scene);
    candle.position = new Vector3(0, 0.46, 0.06);
    candle.material = this._candleWaxMat;
    candle.parent = root;

    const flame = MeshBuilder.CreateSphere(
      "K_Flame",
      { diameterX: 0.1, diameterZ: 0.1, diameterY: 0.2, segments: 8 },
      this._scene
    );
    flame.position = new Vector3(0, 0.32, 0);
    flame.material = this._flameMat;
    flame.parent = candle;

    let candleLight: Nullable<PointLight> = null;
    if (isUserKrathong) {
      candleLight = new PointLight(`K_UserLight_${Date.now()}`, Vector3.Zero(), this._scene);
      candleLight.parent = flame;
      candleLight.diffuse = new Color3(1.0, 0.7, 0.25);
      candleLight.intensity = 1.6;
      candleLight.range = 6.0;
    }

    this._krathongs.push({
      root,
      flameMesh: flame,
      flameLight: candleLight,
      speed: 0.45 + Math.random() * 0.3,
      rotationSpeed: (Math.random() - 0.5) * 0.15,
      bobOffset: Math.random() * Math.PI * 2,
      swayFrequency: 1.8 + Math.random() * 0.8,
      baseY: spawnPos.y,
    });

    if (isUserKrathong) {
      this._latestUserKrathong = root;
    }

    return root;
  }

  private _spawnInitialKrathongs(count: number): void {
    const initialPositions = [
      new Vector3(-5.5, 0, -8),
      new Vector3(-3.8, 0, -5.5),
      new Vector3(-1.5, 0, -3),
      new Vector3(2.0, 0, 0),
      new Vector3(6.5, 0, 3.5),
      new Vector3(10.0, 0, 7.0),
      new Vector3(5.5, 0, 11.5),
      new Vector3(9.0, 0, 13.5),
      new Vector3(13.0, 0, 16.0),
      new Vector3(17.5, 0, 17.0),
      new Vector3(10.5, 0, 20.0),
      new Vector3(15.0, 0, 25.0),
      new Vector3(20.0, 0, 30.0),
      new Vector3(24.0, 0, 36.0),
      new Vector3(17.0, 0, 42.0),
    ];
    initialPositions.forEach((pos) => this.spawnKrathong(pos, false));

    for (let i = 0; i < count; i++) {
      const x = -5 + Math.random() * 32;
      const z = -20 + Math.random() * 65;
      const pos = new Vector3(x, 0, z);
      this.spawnKrathong(pos, false);
    }
  }

  private _initRenderLoop(): void {
    this._renderObserver = this._scene.onBeforeRenderObservable.add(() => {
      const delta = this._scene.getEngine().getDeltaTime() * 0.001;
      this._time += delta;

      for (let i = 0; i < this._krathongs.length; i++) {
        const k = this._krathongs[i];
        k.root.position.z += k.speed * 1.2 * delta;
        k.root.position.x += Math.sin(this._time * 0.4 + k.bobOffset) * 0.08 * delta;
        k.root.rotation.y += k.rotationSpeed * delta;

        const waveY = this._env.getWaveHeight(k.root.position.x, k.root.position.z);
        k.root.position.y = waveY + 0.04;

        k.root.rotation.x = Math.sin(this._time * k.swayFrequency + k.bobOffset) * 0.05;
        k.root.rotation.z = Math.cos(this._time * k.swayFrequency * 0.9 + k.bobOffset) * 0.05;

        const flicker = Math.sin(this._time * 12 + k.bobOffset) * 0.15 + (Math.random() - 0.5) * 0.08;
        k.flameMesh.scaling.y = 1.0 + flicker;
        k.flameMesh.scaling.x = 1.0 - flicker * 0.5;
        if (k.flameLight) {
          k.flameLight.intensity = 1.2 + flicker * 0.4;
        }

        if (k.root.position.z > 58) {
          k.root.position.z = -25;
          k.root.position.x = -6 + Math.random() * 30;
        }
      }
    });
  }

  public dispose(): void {
    if (this._renderObserver) {
      this._scene.onBeforeRenderObservable.remove(this._renderObserver);
      this._renderObserver = null;
    }
    this._krathongs.forEach((k) => {
      k.flameLight?.dispose();
      k.root.dispose(false, true);
    });
    this._krathongs = [];
  }
}