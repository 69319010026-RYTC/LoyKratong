import { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Nullable } from "@babylonjs/core/types";
import { Observer } from "@babylonjs/core/Misc/observable";

interface LanternData {
  mesh: Mesh;
  speedY: number;
  swaySpeed: number;
  swayRadius: number;
  swayOffset: number;
  baseX: number;
  baseZ: number;
}

export class SkyLanterns {
  private _scene: Scene;
  private _lanterns: LanternData[] = [];
  private _lanternMat!: StandardMaterial;
  private _renderObserver: Nullable<Observer<Scene>> = null;
  private _time: number = 0;

  constructor(scene: Scene, count: number = 55) {
    this._scene = scene;
    this._initMaterial();
    this._spawnLanterns(count);
    this._initRenderLoop();
  }

  private _initMaterial(): void {
    this._lanternMat = new StandardMaterial("SkyLanternMat", this._scene);
    this._lanternMat.diffuseColor = new Color3(1.0, 0.9, 0.7);
    this._lanternMat.emissiveColor = new Color3(1.0, 0.75, 0.35);
    this._lanternMat.specularColor = new Color3(0.2, 0.2, 0.2);
    this._lanternMat.backFaceCulling = false;
  }

  private _spawnLanterns(count: number): void {
    const template = MeshBuilder.CreateCylinder(
      "LanternTemplate",
      { height: 1.4, diameterTop: 0.95, diameterBottom: 0.75, tessellation: 12 },
      this._scene
    );
    template.material = this._lanternMat;
    template.isVisible = false;

    const coreFlame = MeshBuilder.CreateSphere(
      "LanternCoreFlame",
      { diameter: 0.25 },
      this._scene
    );
    const flameMat = new StandardMaterial("LanternCoreMat", this._scene);
    flameMat.emissiveColor = new Color3(1.0, 0.95, 0.6);
    flameMat.disableLighting = true;
    coreFlame.material = flameMat;
    coreFlame.position.y = -0.4;
    coreFlame.parent = template;

    for (let i = 0; i < count; i++) {
      const instance = template.clone(`SkyLantern_${i}`, null);
      if (instance) {
        instance.setEnabled(true);
        instance.isVisible = true;

        const x = (Math.random() - 0.5) * 110;
        const z = -10 + Math.random() * 85;
        const y = 4 + Math.random() * 75;

        instance.position.set(x, y, z);

        const sc = 0.65 + Math.random() * 0.45;
        instance.scaling.set(sc, sc, sc);

        this._lanterns.push({
          mesh: instance,
          speedY: 1.2 + Math.random() * 1.5,
          swaySpeed: 0.6 + Math.random() * 0.8,
          swayRadius: 0.4 + Math.random() * 0.6,
          swayOffset: Math.random() * Math.PI * 2,
          baseX: x,
          baseZ: z,
        });
      }
    }

    template.setEnabled(false);
  }

  private _initRenderLoop(): void {
    this._renderObserver = this._scene.onBeforeRenderObservable.add(() => {
      const delta = this._scene.getEngine().getDeltaTime() * 0.001;
      this._time += delta;

      for (let i = 0; i < this._lanterns.length; i++) {
        const item = this._lanterns[i];
        item.mesh.position.y += item.speedY * delta;
        const sway = Math.sin(this._time * item.swaySpeed + item.swayOffset);
        item.mesh.position.x = item.baseX + sway * item.swayRadius;
        item.mesh.position.z = item.baseZ + Math.cos(this._time * item.swaySpeed * 0.8 + item.swayOffset) * (item.swayRadius * 0.6);
        item.mesh.rotation.z = sway * 0.06;
        item.mesh.rotation.x = Math.cos(this._time * item.swaySpeed) * 0.05;
        item.mesh.rotation.y += 0.08 * delta;

        if (item.mesh.position.y > 85) {
          item.mesh.position.y = 2 + Math.random() * 8;
          item.baseX = (Math.random() - 0.5) * 90;
          item.baseZ = -5 + Math.random() * 70;
        }
      }
    });
  }

  public dispose(): void {
    if (this._renderObserver) {
      this._scene.onBeforeRenderObservable.remove(this._renderObserver);
      this._renderObserver = null;
    }
    this._lanterns.forEach((l) => l.mesh.dispose(false, true));
    this._lanterns = [];
  }
}