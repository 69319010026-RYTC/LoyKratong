import "@babylonjs/core/Meshes/thinInstanceMesh";
import { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3, Matrix } from "@babylonjs/core/Maths/math.vector";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Nullable } from "@babylonjs/core/types";
import { Observer } from "@babylonjs/core/Misc/observable";

export class WaterAndEnvironment {
  private _scene: Scene;
  private _waterMesh: Mesh;
  private _waterMaterial: StandardMaterial;
  private _moonMesh: Mesh;
  private _renderObserver: Nullable<Observer<Scene>> = null;
  private _time: number = 0;
  private _pierRoot: Mesh;

  constructor(scene: Scene) {
    this._scene = scene;

    // 1. Sky & Glowing Full Moon
    this._createSkyAndStars();
    this._moonMesh = this._createFullMoon();

    // 2. Wide Chao Phraya River Channel (Center to Right)
    const waterData = this._createAnimatedWater();
    this._waterMesh = waterData.mesh;
    this._waterMaterial = waterData.material;

    // 3. Left Riverbank (ตลิ่งฝั่งซ้าย: ทางเดินและลานดิน)
    this._createLeftRiverbank();

    // 4. Right Riverbank & Golden Temple Pagoda (ตลิ่งฝั่งขวาสุด: วัดและพระเจดีย์)
    this._createRightBankAndTemple();

    // 5. Thai Wooden Pier & Sala on the Left Bank (ท่าน้ำและศาลาฝั่งซ้าย)
    this._pierRoot = this._createThaiPierAndSala();

    // 6. Central Arched Wooden Bridge (สะพานไม้โค้งข้ามแม่น้ำตรงกลาง)
    this._createCentralArchedBridge();

    // 7. Riverside Night Market (ตลาดงานวัดริมตลิ่งฝั่งซ้าย)
    this._createRiversideNightMarket();

    // 8. Trees along left bank & right bank (ต้นไม้ริมฝั่ง)
    this._createRiverbankTrees();

    // 9. Animation Loop
    this._initAnimationLoop();
  }

  public get waterMesh(): Mesh {
    return this._waterMesh;
  }

  public get pierRoot(): Mesh {
    return this._pierRoot;
  }

  /**
   * Calculate wave height at any (x, z) coordinate for Krathong buoyancy
   */
  public getWaveHeight(x: number, z: number): number {
    const t = this._time * 1.5;
    const w1 = Math.sin(x * 0.15 + t) * 0.08;
    const w2 = Math.cos(z * 0.18 + t * 0.8) * 0.06;
    return w1 + w2;
  }

  private _createSkyAndStars(): void {
    const starBase = MeshBuilder.CreateSphere(
      "StarBase",
      { diameter: 0.45, segments: 4 },
      this._scene
    );
    const starMat = new StandardMaterial("StarMat", this._scene);
    starMat.emissiveColor = new Color3(1.0, 1.0, 1.0);
    starMat.disableLighting = true;
    starBase.material = starMat;
    starBase.isPickable = false;

    const starCount = 350;
    const starMatrix = Matrix.Identity();
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.42);
      const r = 135 + Math.random() * 10;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = Math.max(15, r * Math.cos(phi));
      const z = r * Math.sin(phi) * Math.sin(theta);

      starMatrix.setTranslationFromFloats(x, y, z);
      starBase.thinInstanceAdd(starMatrix);
    }
  }

  private _createFullMoon(): Mesh {
    const moon = MeshBuilder.CreateSphere(
      "FullMoon",
      { diameter: 14, segments: 24 },
      this._scene
    );
    moon.position = new Vector3(38, 52, 65);

    const moonMat = new StandardMaterial("MoonMat", this._scene);
    moonMat.emissiveColor = new Color3(1.0, 0.96, 0.86);
    moonMat.diffuseColor = new Color3(0.95, 0.92, 0.85);
    moonMat.specularColor = new Color3(1, 1, 1);
    moonMat.disableLighting = true;
    moon.material = moonMat;

    const halo = MeshBuilder.CreateDisc(
      "MoonHalo",
      { radius: 11, tessellation: 32 },
      this._scene
    );
    halo.position = moon.position.clone();
    halo.position.z -= 0.5;
    halo.lookAt(new Vector3(0, 0, 0));
    const haloMat = new StandardMaterial("MoonHaloMat", this._scene);
    haloMat.emissiveColor = new Color3(0.35, 0.42, 0.6);
    haloMat.alpha = 0.28;
    haloMat.disableLighting = true;
    halo.material = haloMat;
    halo.isPickable = false;

    return moon;
  }

  private _createAnimatedWater(): {
    mesh: Mesh;
    material: StandardMaterial;
  } {
    const water = MeshBuilder.CreateGround(
      "WaterPlane",
      { width: 220, height: 220, subdivisions: 80 },
      this._scene
    );
    water.position.y = 0;
    water.isPickable = true;

    const waterMat = new StandardMaterial("WaterMat", this._scene);
    waterMat.diffuseColor = new Color3(0.03, 0.09, 0.18);
    waterMat.emissiveColor = new Color3(0.01, 0.025, 0.055);
    waterMat.specularColor = new Color3(0.75, 0.82, 1.0);
    waterMat.specularPower = 24;

    water.material = waterMat;

    const sparkleMat = new StandardMaterial("WaterSparkleMat", this._scene);
    sparkleMat.emissiveColor = new Color3(0.9, 0.95, 1.0);
    sparkleMat.alpha = 0.5;
    sparkleMat.disableLighting = true;

    const sparkleBase = MeshBuilder.CreateSphere("SparkleBase", { diameter: 0.18, segments: 4 }, this._scene);
    sparkleBase.material = sparkleMat;
    sparkleBase.isPickable = false;
    sparkleBase.setEnabled(false);

    const sparkleMatrix = Matrix.Identity();
    for (let i = 0; i < 120; i++) {
      const sx = 0 + Math.random() * 50;
      const sz = -30 + Math.random() * 90;
      sparkleMatrix.setTranslationFromFloats(sx, 0.05 + Math.random() * 0.08, sz);
      sparkleBase.thinInstanceAdd(sparkleMatrix);
    }
    sparkleBase.setEnabled(true);

    return { mesh: water, material: waterMat };
  }

  private _createLeftRiverbank(): void {
    const bankMat = new StandardMaterial("LeftBankMat", this._scene);
    bankMat.diffuseColor = new Color3(0.24, 0.22, 0.18);
    bankMat.emissiveColor = new Color3(0.06, 0.05, 0.04);
    bankMat.specularColor = new Color3(0.08, 0.08, 0.08);

    const leftBank = MeshBuilder.CreateBox(
      "LeftBankGround",
      { width: 42, depth: 140, height: 1.2 },
      this._scene
    );
    leftBank.position = new Vector3(-32, 0.4, 10);
    leftBank.material = bankMat;

    const stoneMat = new StandardMaterial("EmbankmentStoneMat", this._scene);
    stoneMat.diffuseColor = new Color3(0.38, 0.38, 0.4);
    stoneMat.emissiveColor = new Color3(0.08, 0.08, 0.09);

    const stoneWall = MeshBuilder.CreateBox(
      "LeftEmbankmentWall",
      { width: 1.4, depth: 140, height: 1.4 },
      this._scene
    );
    stoneWall.position = new Vector3(-11.5, 0.4, 10);
    stoneWall.material = stoneMat;
  }

  private _createRightBankAndTemple(): void {
    const bankMat = new StandardMaterial("RightBankMat", this._scene);
    bankMat.diffuseColor = new Color3(0.14, 0.22, 0.12);
    bankMat.emissiveColor = new Color3(0.04, 0.08, 0.04);
    const rightBank = MeshBuilder.CreateBox("RightBankGround", { width: 50, depth: 160, height: 1.2 }, this._scene);
    rightBank.position = new Vector3(61, 0.4, 10);
    rightBank.material = bankMat;

    const courtMat = new StandardMaterial("CourtMat", this._scene);
    courtMat.diffuseColor = new Color3(0.72, 0.68, 0.62);
    courtMat.emissiveColor = new Color3(0.1, 0.09, 0.07);
    courtMat.specularColor = new Color3(0.2, 0.2, 0.18);
    const courtyard = MeshBuilder.CreateBox("Courtyard", { width: 36, depth: 50, height: 0.3 }, this._scene);
    courtyard.position = new Vector3(55, 1.15, 10);
    courtyard.material = courtMat;

    const goldMat = new StandardMaterial("ChediGoldMat", this._scene);
    goldMat.diffuseColor = new Color3(0.95, 0.80, 0.28);
    goldMat.emissiveColor = new Color3(0.5, 0.35, 0.08);
    goldMat.specularColor = new Color3(0.6, 0.5, 0.25);
    goldMat.specularPower = 36;

    const whiteMat = new StandardMaterial("TempleWhiteMat", this._scene);
    whiteMat.diffuseColor = new Color3(0.92, 0.9, 0.86);
    whiteMat.emissiveColor = new Color3(0.18, 0.17, 0.14);
    whiteMat.specularColor = new Color3(0.3, 0.3, 0.28);

    const stoneMat = new StandardMaterial("TempleStoneMat", this._scene);
    stoneMat.diffuseColor = new Color3(0.5, 0.48, 0.44);
    stoneMat.emissiveColor = new Color3(0.08, 0.08, 0.07);

    const redRoofMat = new StandardMaterial("TempleRoofMat", this._scene);
    redRoofMat.diffuseColor = new Color3(0.72, 0.18, 0.12);
    redRoofMat.emissiveColor = new Color3(0.28, 0.06, 0.04);

    const orangeRoofMat = new StandardMaterial("TempleOrangeRoofMat", this._scene);
    orangeRoofMat.diffuseColor = new Color3(0.95, 0.52, 0.08);
    orangeRoofMat.emissiveColor = new Color3(0.38, 0.18, 0.03);

    const ubosotRoot = new Mesh("UbosotRoot", this._scene);
    ubosotRoot.position = new Vector3(55, 1.3, 8);

    const uPlatform = MeshBuilder.CreateBox("UPlatform", { width: 20, depth: 12, height: 1.2 }, this._scene);
    uPlatform.position = new Vector3(0, 0.6, 0);
    uPlatform.material = stoneMat;
    uPlatform.parent = ubosotRoot;

    const uWall = MeshBuilder.CreateBox("UWall", { width: 17, depth: 9, height: 5.5 }, this._scene);
    uWall.position = new Vector3(0, 4.0, 0);
    uWall.material = whiteMat;
    uWall.parent = ubosotRoot;

    const winMat = new StandardMaterial("WinMat", this._scene);
    winMat.diffuseColor = new Color3(0.12, 0.08, 0.04);
    winMat.emissiveColor = new Color3(0.06, 0.04, 0.02);
    const winPositions = [-5.5, -2, 1.5, 5];
    winPositions.forEach((wx, wi) => {
      const win = MeshBuilder.CreateBox(`UWin_${wi}`, { width: 1.4, depth: 0.2, height: 2.2 }, this._scene);
      win.position = new Vector3(wx, 4.0, -4.6);
      win.material = winMat;
      win.parent = ubosotRoot;
    });

    const colPositions = [-6.5, -4.0, -1.5, 1.5, 4.0, 6.5];
    colPositions.forEach((cx, ci) => {
      const col = MeshBuilder.CreateCylinder(`UCol_${ci}`, { height: 6.5, diameterTop: 0.55, diameterBottom: 0.68, tessellation: 10 }, this._scene);
      col.position = new Vector3(cx, 4.5, -4.8);
      col.material = whiteMat;
      col.parent = ubosotRoot;
      const cap = MeshBuilder.CreateCylinder(`UCap_${ci}`, { height: 0.4, diameterTop: 0.9, diameterBottom: 0.6, tessellation: 10 }, this._scene);
      cap.position = new Vector3(cx, 7.65, -4.8);
      cap.material = goldMat;
      cap.parent = ubosotRoot;
    });

    const roofTiers = [
      { w: 20, d: 11.5, h: 3.2, y: 7.4, mat: redRoofMat },
      { w: 16, d: 9.0,  h: 2.6, y: 9.6, mat: orangeRoofMat },
      { w: 12, d: 6.5,  h: 2.0, y: 11.5, mat: redRoofMat },
    ];
    roofTiers.forEach(({ w, d, h, y, mat }, ri) => {
      const roof = MeshBuilder.CreateCylinder(`URoof_${ri}`, { height: h, diameterTop: 0.3, diameterBottom: Math.max(w, d) * 0.95, tessellation: 4 }, this._scene);
      roof.position = new Vector3(0, y, 0);
      roof.rotation.y = Math.PI / 4;
      roof.scaling = new Vector3(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.material = mat;
      roof.parent = ubosotRoot;
    });

    const choFaPositions = [
      new Vector3(-9, 8.5, 0), new Vector3(9, 8.5, 0),
      new Vector3(0, 8.5, -5), new Vector3(0, 8.5, 5),
    ];
    choFaPositions.forEach((pos, cfi) => {
      const chofaBase = MeshBuilder.CreateCylinder(`ChoFaBase_${cfi}`, { height: 2.8, diameterTop: 0.05, diameterBottom: 0.28, tessellation: 8 }, this._scene);
      chofaBase.position = pos;
      chofaBase.material = goldMat;
      chofaBase.parent = ubosotRoot;
    });
    const naphasuun = MeshBuilder.CreateCylinder("Naphasun", { height: 3.2, diameterTop: 0.04, diameterBottom: 0.22, tessellation: 8 }, this._scene);
    naphasuun.position = new Vector3(0, 13.4, 0);
    naphasuun.material = goldMat;
    naphasuun.parent = ubosotRoot;

    [0.6, 0.35, 0.1].forEach((y, si) => {
      const step = MeshBuilder.CreateBox(`UStep_${si}`, { width: 7, depth: 1.2, height: 0.3 }, this._scene);
      step.position = new Vector3(0, y, -6.2 - si * 1.0);
      step.material = stoneMat;
      step.parent = ubosotRoot;
    });

    const chediRoot = new Mesh("MainChediRoot", this._scene);
    chediRoot.position = new Vector3(55, 1.3, 30);

    [[16, 1.8, 0.9], [13, 1.6, 2.5], [10, 1.4, 3.9], [7.5, 1.2, 5.1]].forEach(([w, h, y], i) => {
      const base = MeshBuilder.CreateBox(`ChBase_${i}`, { width: w, depth: w, height: h }, this._scene);
      base.position.y = y;
      base.material = i === 0 ? stoneMat : goldMat;
      base.parent = chediRoot;
    });

    const bellDome = MeshBuilder.CreateSphere("ChBell", { diameterX: 8.0, diameterZ: 8.0, diameterY: 7.0, segments: 20 }, this._scene);
    bellDome.position.y = 9.3;
    bellDome.material = goldMat;
    bellDome.parent = chediRoot;

    const harmika = MeshBuilder.CreateBox("ChHarmika", { width: 3.5, depth: 3.5, height: 1.4 }, this._scene);
    harmika.position.y = 13.0;
    harmika.material = goldMat;
    harmika.parent = chediRoot;

    for (let r = 0; r < 5; r++) {
      const ring = MeshBuilder.CreateCylinder(`ChRing_${r}`, { height: 0.4, diameterTop: 2.6 - r * 0.44, diameterBottom: 2.9 - r * 0.44, tessellation: 20 }, this._scene);
      ring.position.y = 14.5 + r * 1.0;
      ring.material = goldMat;
      ring.parent = chediRoot;
    }

    const chSpire = MeshBuilder.CreateCylinder("ChSpire", { height: 7.5, diameterTop: 0.08, diameterBottom: 1.6, tessellation: 16 }, this._scene);
    chSpire.position.y = 22.5;
    chSpire.material = goldMat;
    chSpire.parent = chediRoot;

    const chJewel = MeshBuilder.CreateSphere("ChJewel", { diameter: 0.9 }, this._scene);
    chJewel.position.y = 26.3;
    chJewel.material = goldMat;
    chJewel.parent = chediRoot;

    const subChediOffsets = [[-8, -8], [8, -8], [-8, 8], [8, 8]];
    subChediOffsets.forEach(([ox, oz], sci) => {
      const scRoot = new Mesh(`SubChedi_${sci}`, this._scene);
      scRoot.position = new Vector3(55 + ox, 1.3, 30 + oz);

      const scBase = MeshBuilder.CreateBox(`SCBase_${sci}`, { width: 6, depth: 6, height: 1.2 }, this._scene);
      scBase.position.y = 0.6; scBase.material = stoneMat; scBase.parent = scRoot;

      const scBell = MeshBuilder.CreateSphere(`SCBell_${sci}`, { diameterX: 3.5, diameterZ: 3.5, diameterY: 3.0, segments: 12 }, this._scene);
      scBell.position.y = 4.0; scBell.material = goldMat; scBell.parent = scRoot;

      const scSpire = MeshBuilder.CreateCylinder(`SCSpire_${sci}`, { height: 4.5, diameterTop: 0.05, diameterBottom: 1.0, tessellation: 12 }, this._scene);
      scSpire.position.y = 7.5; scSpire.material = goldMat; scSpire.parent = scRoot;
    });

    const bellTowerRoot = new Mesh("BellTowerRoot", this._scene);
    bellTowerRoot.position = new Vector3(44, 1.3, 20);

    const btPlatform = MeshBuilder.CreateBox("BTPlatform", { width: 7, depth: 7, height: 1.0 }, this._scene);
    btPlatform.position.y = 0.5; btPlatform.material = stoneMat; btPlatform.parent = bellTowerRoot;

    [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]].forEach(([cx, cz], bi) => {
      const bc = MeshBuilder.CreateCylinder(`BTC_${bi}`, { height: 8, diameterTop: 0.42, diameterBottom: 0.52, tessellation: 8 }, this._scene);
      bc.position = new Vector3(cx, 5, cz); bc.material = whiteMat; bc.parent = bellTowerRoot;
    });

    const btBody = MeshBuilder.CreateBox("BTBody", { width: 5.5, depth: 5.5, height: 4 }, this._scene);
    btBody.position.y = 3.0; btBody.material = whiteMat; btBody.parent = bellTowerRoot;

    const bellMat = new StandardMaterial("BellMat", this._scene);
    bellMat.diffuseColor = new Color3(0.8, 0.65, 0.2); bellMat.emissiveColor = new Color3(0.3, 0.22, 0.06);
    const bell = MeshBuilder.CreateCylinder("Bell", { height: 1.2, diameterTop: 0.2, diameterBottom: 1.4, tessellation: 16 }, this._scene);
    bell.position.y = 6.5; bell.material = bellMat; bell.parent = bellTowerRoot;

    const btRoof = MeshBuilder.CreateCylinder("BTRoof", { height: 2.5, diameterTop: 0.2, diameterBottom: 8, tessellation: 4 }, this._scene);
    btRoof.position.y = 8.5; btRoof.rotation.y = Math.PI / 4;
    btRoof.scaling = new Vector3(1, 0.5, 1); btRoof.material = redRoofMat; btRoof.parent = bellTowerRoot;

    const btFinial = MeshBuilder.CreateCylinder("BTFinial", { height: 2.0, diameterTop: 0.04, diameterBottom: 0.3, tessellation: 8 }, this._scene);
    btFinial.position.y = 10.3; btFinial.material = goldMat; btFinial.parent = bellTowerRoot;

    const wallMat = new StandardMaterial("WallMat", this._scene);
    wallMat.diffuseColor = new Color3(0.82, 0.78, 0.72);
    wallMat.emissiveColor = new Color3(0.14, 0.12, 0.1);

    const gateRoot = new Mesh("GateRoot", this._scene);
    gateRoot.position = new Vector3(40, 1.3, 8);

    [[-3.5, 0], [3.5, 0]].forEach(([gx, gz], gi) => {
      const pillar = MeshBuilder.CreateBox(`GatePillar_${gi}`, { width: 1.2, depth: 1.2, height: 7 }, this._scene);
      pillar.position = new Vector3(gx, 3.5, gz);
      pillar.material = whiteMat; pillar.parent = gateRoot;

      const cap = MeshBuilder.CreateCylinder(`GateCap_${gi}`, { height: 1.2, diameterTop: 0.3, diameterBottom: 1.5, tessellation: 4 }, this._scene);
      cap.position = new Vector3(gx, 7.6, gz);
      cap.material = goldMat; cap.parent = gateRoot;
    });

    const arch = MeshBuilder.CreateBox("GateArch", { width: 8.2, depth: 0.8, height: 1.6 }, this._scene);
    arch.position = new Vector3(0, 7.0, 0);
    arch.material = goldMat; arch.parent = gateRoot;

    const bannerMat = new StandardMaterial("BannerMat", this._scene);
    bannerMat.diffuseColor = new Color3(0.9, 0.7, 0.1);
    bannerMat.emissiveColor = new Color3(0.5, 0.35, 0.05);
    const banner = MeshBuilder.CreateBox("GateBanner", { width: 5.5, depth: 0.15, height: 0.9 }, this._scene);
    banner.position = new Vector3(0, 7.9, 0);
    banner.material = bannerMat; banner.parent = gateRoot;

    [[-12, 0], [12, 0]].forEach(([wx], wi) => {
      const wall = MeshBuilder.CreateBox(`BoundaryWall_${wi}`, { width: 15, depth: 0.8, height: 3.5 }, this._scene);
      wall.position = new Vector3(40 + wx, 2.75, 8);
      wall.material = wallMat;
      for (let m = 0; m < 5; m++) {
        const merlon = MeshBuilder.CreateBox(`Merlon_${wi}_${m}`, { width: 0.8, depth: 0.9, height: 0.9 }, this._scene);
        merlon.position = new Vector3(40 + wx - 6 + m * 3, 4.2, 8);
        merlon.material = wallMat;
      }
    });

    const nagaMat = new StandardMaterial("NagaMat", this._scene);
    nagaMat.diffuseColor = new Color3(0.2, 0.55, 0.3);
    nagaMat.emissiveColor = new Color3(0.08, 0.22, 0.1);
    const nagaGoldMat = new StandardMaterial("NagaGoldMat", this._scene);
    nagaGoldMat.emissiveColor = new Color3(0.9, 0.65, 0.1);
    nagaGoldMat.diffuseColor = new Color3(1.0, 0.82, 0.25);

    [-3.2, 3.2].forEach((nx, ni) => {
      const nagaRoot = new Mesh(`NagaRoot_${ni}`, this._scene);
      nagaRoot.position = new Vector3(55 + nx, 1.3, 8 - 7.0);

      for (let ns = 0; ns < 5; ns++) {
        const seg = MeshBuilder.CreateSphere(`NagaSeg_${ni}_${ns}`, { diameter: 0.65 - ns * 0.05, segments: 6 }, this._scene);
        seg.position = new Vector3(0, 0.3 + ns * 0.55, ns * 0.5);
        seg.material = nagaMat; seg.parent = nagaRoot;
      }
      const head = MeshBuilder.CreateSphere(`NagaHead_${ni}`, { diameter: 0.95, segments: 8 }, this._scene);
      head.position = new Vector3(0, 3.5, 2.8);
      head.scaling = new Vector3(0.8, 0.9, 1.1);
      head.material = nagaMat; head.parent = nagaRoot;
      const crown = MeshBuilder.CreateCylinder(`NagaCrown_${ni}`, { height: 1.2, diameterTop: 0.1, diameterBottom: 0.7, tessellation: 7 }, this._scene);
      crown.position = new Vector3(0, 4.5, 2.8);
      crown.material = nagaGoldMat; crown.parent = nagaRoot;
    });

    const lampPostMat = new StandardMaterial("LampPostMat", this._scene);
    lampPostMat.diffuseColor = new Color3(0.25, 0.22, 0.18);
    lampPostMat.emissiveColor = new Color3(0.06, 0.05, 0.04);

    const lampPositions = [
      [42, 2], [42, 14], [48, 2], [48, 14],
      [42, 25], [48, 25], [42, 36], [48, 36],
      [62, 2], [62, 14], [62, 25], [62, 36],
    ];
    lampPositions.forEach(([lx, lz], li) => {
      const post = MeshBuilder.CreateCylinder(`LampPost_${li}`, { height: 5.5, diameterTop: 0.1, diameterBottom: 0.22, tessellation: 8 }, this._scene);
      post.position = new Vector3(lx, 4.0, lz);
      post.material = lampPostMat;

      const lampMat = new StandardMaterial(`LampMat_${li}`, this._scene);
      lampMat.emissiveColor = new Color3(1.0, 0.88, 0.5);
      lampMat.diffuseColor = new Color3(1.0, 0.9, 0.6);
      const lamp = MeshBuilder.CreateSphere(`Lamp_${li}`, { diameter: 0.6, segments: 6 }, this._scene);
      lamp.position = new Vector3(lx, 6.9, lz);
      lamp.material = lampMat;
    });

    const chediSpot1 = new PointLight("ChediSpot1", new Vector3(55, 10, 24), this._scene);
    chediSpot1.diffuse = new Color3(1.0, 0.85, 0.35);
    chediSpot1.intensity = 2.5;
    chediSpot1.range = 38;

    const ubosotLight = new PointLight("UbosotLight", new Vector3(55, 7, 2), this._scene);
    ubosotLight.diffuse = new Color3(0.95, 0.95, 1.0);
    ubosotLight.intensity = 1.6;
    ubosotLight.range = 28;

    const bellLight = new PointLight("BellTowerLight", new Vector3(44, 6, 20), this._scene);
    bellLight.diffuse = new Color3(1.0, 0.82, 0.4);
    bellLight.intensity = 1.2;
    bellLight.range = 18;

    const groundFlood = new PointLight("TempleGroundFlood", new Vector3(42, 3, 10), this._scene);
    groundFlood.diffuse = new Color3(0.9, 0.95, 1.0);
    groundFlood.intensity = 1.0;
    groundFlood.range = 32;
  }

  private _createThaiPierAndSala(): Mesh {
    const pierRoot = new Mesh("ThaiPierRoot", this._scene);
    pierRoot.position = new Vector3(-14, 0, -8);

    const woodMat = new StandardMaterial("TeakWoodMat", this._scene);
    woodMat.diffuseColor = new Color3(0.55, 0.35, 0.2);
    woodMat.emissiveColor = new Color3(0.12, 0.08, 0.04);
    woodMat.specularColor = new Color3(0.15, 0.1, 0.05);

    const roofMat = new StandardMaterial("ThaiRoofMat", this._scene);
    roofMat.diffuseColor = new Color3(0.75, 0.24, 0.16);
    roofMat.emissiveColor = new Color3(0.25, 0.06, 0.04);

    const goldTrimMat = new StandardMaterial("GoldTrimMat", this._scene);
    goldTrimMat.emissiveColor = new Color3(0.95, 0.75, 0.25);
    goldTrimMat.diffuseColor = new Color3(1.0, 0.85, 0.35);

    const deck = MeshBuilder.CreateBox("PierDeck", { width: 9, depth: 12, height: 0.35 }, this._scene);
    deck.position = new Vector3(2.5, 1.0, 0);
    deck.material = woodMat;
    deck.parent = pierRoot;

    const step1 = MeshBuilder.CreateBox("Step1", { width: 2.2, depth: 8, height: 0.3 }, this._scene);
    step1.position = new Vector3(7.6, 0.65, 0);
    step1.material = woodMat;
    step1.parent = pierRoot;

    const step2 = MeshBuilder.CreateBox("Step2", { width: 2.2, depth: 8, height: 0.3 }, this._scene);
    step2.position = new Vector3(9.2, 0.3, 0);
    step2.material = woodMat;
    step2.parent = pierRoot;

    const pillarPositions = [
      [0, -4.5], [0, 4.5],
      [4, -4.5], [4, 4.5],
      [7.5, -3.5], [7.5, 3.5],
      [9.5, -3.5], [9.5, 3.5],
    ];
    pillarPositions.forEach(([px, pz], idx) => {
      const p = MeshBuilder.CreateCylinder(`PierPillar_${idx}`, { height: 3.5, diameter: 0.4 }, this._scene);
      p.position = new Vector3(px, -0.4, pz);
      p.material = woodMat;
      p.parent = pierRoot;
    });

    const salaRoot = new Mesh("SalaRoot", this._scene);
    salaRoot.position = new Vector3(-2.5, 1.0, 0);
    salaRoot.parent = pierRoot;

    const colCoords = [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]];
    colCoords.forEach(([cx, cz], i) => {
      const col = MeshBuilder.CreateCylinder(`SalaCol_${i}`, { height: 4.8, diameter: 0.38 }, this._scene);
      col.position = new Vector3(cx, 2.4, cz);
      col.material = woodMat;
      col.parent = salaRoot;
    });

    const roofBase = MeshBuilder.CreateCylinder(
      "SalaRoofTier1",
      { height: 8.5, diameterTop: 0.3, diameterBottom: 9.5, tessellation: 4 },
      this._scene
    );
    roofBase.position = new Vector3(0, 5.8, 0);
    roofBase.rotation.y = Math.PI / 4;
    roofBase.scaling = new Vector3(1, 0.45, 0.85);
    roofBase.material = roofMat;
    roofBase.parent = salaRoot;

    const roofTop = MeshBuilder.CreateCylinder(
      "SalaRoofTier2",
      { height: 6.2, diameterTop: 0.2, diameterBottom: 6.8, tessellation: 4 },
      this._scene
    );
    roofTop.position = new Vector3(0, 7.2, 0);
    roofTop.rotation.y = Math.PI / 4;
    roofTop.scaling = new Vector3(1, 0.45, 0.85);
    roofTop.material = roofMat;
    roofTop.parent = salaRoot;

    const finial = MeshBuilder.CreateCylinder("SalaFinial", { height: 2.2, diameterTop: 0.05, diameterBottom: 0.3 }, this._scene);
    finial.position = new Vector3(0, 8.8, 0);
    finial.material = goldTrimMat;
    finial.parent = salaRoot;

    this._createHangingLannaLanterns(salaRoot);

    const pierLamp = new PointLight("PierAtmosphereLight", new Vector3(-9, 3.2, -8), this._scene);
    pierLamp.diffuse = new Color3(1.0, 0.85, 0.55);
    pierLamp.intensity = 1.1;
    pierLamp.range = 16;

    return pierRoot;
  }

  private _createHangingLannaLanterns(parent: Mesh): void {
    const lanternColors = [
      new Color3(1.0, 0.3, 0.2),
      new Color3(1.0, 0.8, 0.1),
      new Color3(0.2, 0.85, 0.4),
      new Color3(0.95, 0.3, 0.7),
      new Color3(0.2, 0.7, 1.0),
      new Color3(1.0, 0.55, 0.1),
    ];

    const lanternPositions = [
      new Vector3(-3.2, 4.4, -3.2),
      new Vector3(3.2, 4.4, -3.2),
      new Vector3(-3.2, 4.4, 3.2),
      new Vector3(3.2, 4.4, 3.2),
      new Vector3(0, 4.4, 3.5),
      new Vector3(0, 4.4, -3.5),
    ];

    lanternPositions.forEach((pos, i) => {
      const color = lanternColors[i % lanternColors.length];
      const lanternMat = new StandardMaterial(`LannaLanternMat_${i}`, this._scene);
      lanternMat.emissiveColor = color;
      lanternMat.diffuseColor = color;

      const body = MeshBuilder.CreateCylinder(
        `LannaLanternBody_${i}`,
        { height: 1.1, diameterTop: 0.65, diameterBottom: 0.5, tessellation: 6 },
        this._scene
      );
      body.position = pos;
      body.material = lanternMat;
      body.parent = parent;

      const cord = MeshBuilder.CreateCylinder(`Cord_${i}`, { height: 0.6, diameter: 0.03 }, this._scene);
      cord.position = pos.add(new Vector3(0, 0.8, 0));
      cord.material = lanternMat;
      cord.parent = parent;

      const tail = MeshBuilder.CreateBox(`Tail_${i}`, { width: 0.35, depth: 0.05, height: 1.2 }, this._scene);
      tail.position = pos.add(new Vector3(0, -1.0, 0));
      tail.material = lanternMat;
      tail.parent = parent;
    });
  }

  private _createCentralArchedBridge(): void {
    const bridgeRoot = new Mesh("CentralBridgeRoot", this._scene);
    bridgeRoot.position = new Vector3(0, 0, 16);

    const woodMat = new StandardMaterial("BridgeWoodMat", this._scene);
    woodMat.diffuseColor = new Color3(0.5, 0.3, 0.16);
    woodMat.emissiveColor = new Color3(0.12, 0.07, 0.03);
    woodMat.specularColor = new Color3(0.1, 0.08, 0.05);

    const railWoodMat = new StandardMaterial("BridgeRailMat", this._scene);
    railWoodMat.diffuseColor = new Color3(0.65, 0.38, 0.2);
    railWoodMat.emissiveColor = new Color3(0.15, 0.08, 0.04);

    const goldMat = new StandardMaterial("BridgeGoldMat", this._scene);
    goldMat.emissiveColor = new Color3(0.95, 0.75, 0.25);
    goldMat.diffuseColor = new Color3(1.0, 0.85, 0.3);

    const startX = -12;
    const endX = 36;
    const span = endX - startX;
    const archPeakY = 7.2;
    const baseY = 1.0;
    const bridgeWidthZ = 5.2;
    const segments = 32;

    const getArchY = (x: number) => {
      const u = (x - startX) / span;
      return baseY + (archPeakY - baseY) * Math.sin(u * Math.PI);
    };

    for (let i = 0; i < segments; i++) {
      const u1 = i / segments;
      const u2 = (i + 1) / segments;
      const x1 = startX + u1 * span;
      const x2 = startX + u2 * span;
      const y1 = getArchY(x1);
      const y2 = getArchY(x2);

      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const segLen = Math.hypot(x2 - x1, y2 - y1);
      const angleZ = Math.atan2(y2 - y1, x2 - x1);

      const plank = MeshBuilder.CreateBox(
        `BridgePlank_${i}`,
        { width: segLen + 0.08, depth: bridgeWidthZ, height: 0.35 },
        this._scene
      );
      plank.position = new Vector3(midX, midY, 0);
      plank.rotation.z = angleZ;
      plank.material = woodMat;
      plank.parent = bridgeRoot;

      const beamZPositions = [-bridgeWidthZ * 0.45, bridgeWidthZ * 0.45];
      beamZPositions.forEach((bz, bidx) => {
        const beam = MeshBuilder.CreateBox(
          `BridgeBeam_${i}_${bidx}`,
          { width: segLen + 0.1, depth: 0.45, height: 0.6 },
          this._scene
        );
        beam.position = new Vector3(midX, midY - 0.45, bz);
        beam.rotation.z = angleZ;
        beam.material = woodMat;
        beam.parent = bridgeRoot;
      });
    }

    const railZOffsets = [-bridgeWidthZ / 2 + 0.2, bridgeWidthZ / 2 - 0.2];
    railZOffsets.forEach((rz, sideIdx) => {
      for (let i = 0; i < segments; i++) {
        const u1 = i / segments;
        const u2 = (i + 1) / segments;
        const x1 = startX + u1 * span;
        const x2 = startX + u2 * span;
        const y1 = getArchY(x1);
        const y2 = getArchY(x2);

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const segLen = Math.hypot(x2 - x1, y2 - y1);
        const angleZ = Math.atan2(y2 - y1, x2 - x1);

        const rail = MeshBuilder.CreateBox(
          `BridgeRail_${sideIdx}_${i}`,
          { width: segLen + 0.05, depth: 0.22, height: 0.2 },
          this._scene
        );
        rail.position = new Vector3(midX, midY + 1.15, rz);
        rail.rotation.z = angleZ;
        rail.material = railWoodMat;
        rail.parent = bridgeRoot;

        if (i % 2 === 0) {
          const bal = MeshBuilder.CreateCylinder(
            `Baluster_${sideIdx}_${i}`,
            { height: 0.95, diameter: 0.12 },
            this._scene
          );
          bal.position = new Vector3(midX, midY + 0.55, rz);
          bal.material = railWoodMat;
          bal.parent = bridgeRoot;
        }
      }

      const postCount = 6;
      for (let p = 0; p <= postCount; p++) {
        const u = p / postCount;
        const px = startX + u * span;
        const py = getArchY(px);

        const post = MeshBuilder.CreateBox(
          `NewelPost_${sideIdx}_${p}`,
          { width: 0.45, depth: 0.45, height: 1.6 },
          this._scene
        );
        post.position = new Vector3(px, py + 0.8, rz);
        post.material = woodMat;
        post.parent = bridgeRoot;

        const fin = MeshBuilder.CreateSphere(`PostFinial_${sideIdx}_${p}`, { diameter: 0.35 }, this._scene);
        fin.position = new Vector3(px, py + 1.7, rz);
        fin.material = goldMat;
        fin.parent = bridgeRoot;

        const lanternColors = [
          new Color3(1.0, 0.82, 0.2),
          new Color3(1.0, 0.35, 0.2),
          new Color3(0.95, 0.3, 0.7),
          new Color3(0.2, 0.85, 0.4),
        ];
        const lColor = lanternColors[(p + sideIdx) % lanternColors.length];
        const lMat = new StandardMaterial(`BridgeLanternMat_${sideIdx}_${p}`, this._scene);
        lMat.emissiveColor = lColor;
        lMat.diffuseColor = lColor;

        const lantern = MeshBuilder.CreateCylinder(
          `BridgeLantern_${sideIdx}_${p}`,
          { height: 0.85, diameterTop: 0.55, diameterBottom: 0.42, tessellation: 6 },
          this._scene
        );
        lantern.position = new Vector3(px, py + 2.2, rz + (sideIdx === 0 ? -0.4 : 0.4));
        lantern.material = lMat;
        lantern.parent = bridgeRoot;

        const tail = MeshBuilder.CreateBox(`BridgeLTail_${sideIdx}_${p}`, { width: 0.25, depth: 0.03, height: 0.8 }, this._scene);
        tail.position = lantern.position.add(new Vector3(0, -0.7, 0));
        tail.material = lMat;
        tail.parent = bridgeRoot;
      }
    });

    const trestleXCoords = [startX + span * 0.25, startX + span * 0.75];
    trestleXCoords.forEach((tx, idx) => {
      const ty = getArchY(tx);
      const pillarL = MeshBuilder.CreateCylinder(`BridgeTrestleL_${idx}`, { height: ty + 1, diameter: 0.6 }, this._scene);
      pillarL.position = new Vector3(tx, (ty - 1) / 2, -bridgeWidthZ * 0.4);
      pillarL.material = woodMat;
      pillarL.parent = bridgeRoot;

      const pillarR = MeshBuilder.CreateCylinder(`BridgeTrestleR_${idx}`, { height: ty + 1, diameter: 0.6 }, this._scene);
      pillarR.position = new Vector3(tx, (ty - 1) / 2, bridgeWidthZ * 0.4);
      pillarR.material = woodMat;
      pillarR.parent = bridgeRoot;
    });

    const bridgeUnderLight = new PointLight("BridgeUnderLight", new Vector3(12, 4.5, 16), this._scene);
    bridgeUnderLight.diffuse = new Color3(1.0, 0.78, 0.35);
    bridgeUnderLight.intensity = 1.0;
    bridgeUnderLight.range = 20;
  }

  private _createRiversideNightMarket(): void {
    const marketRoot = new Mesh("NightMarketRoot", this._scene);
    marketRoot.position = new Vector3(-20, 1.0, 0);

    const woodMat = new StandardMaterial("StallWoodMat", this._scene);
    woodMat.diffuseColor = new Color3(0.48, 0.3, 0.16);
    woodMat.emissiveColor = new Color3(0.14, 0.09, 0.05);

    const stalls = [
      { name: "kratong",   z: -26, canopyR: 0.9,  canopyG: 0.15, canopyB: 0.15, type: "KRATHONG" },
      { name: "dessert",   z: -20, canopyR: 0.15, canopyG: 0.7,  canopyB: 0.3,  type: "DESSERT"  },
      { name: "food",      z: -14, canopyR: 0.95, canopyG: 0.5,  canopyB: 0.1,  type: "FOOD"     },
      { name: "balloons",  z: -8,  canopyR: 0.2,  canopyG: 0.6,  canopyB: 0.95, type: "BALLOONS" },
      { name: "drinks",    z: -2,  canopyR: 0.85, canopyG: 0.2,  canopyB: 0.65, type: "DRINKS"   },
      { name: "lanterns",  z:  5,  canopyR: 1.0,  canopyG: 0.75, canopyB: 0.1,  type: "LANTERNS" },
      { name: "flowers",   z: 12,  canopyR: 0.95, canopyG: 0.3,  canopyB: 0.6,  type: "FLOWERS"  },
      { name: "shooting",  z: 19,  canopyR: 0.3,  canopyG: 0.85, canopyB: 0.4,  type: "SHOOTING" },
      { name: "mango",     z: 26,  canopyR: 0.95, canopyG: 0.85, canopyB: 0.2,  type: "MANGO"    },
    ];

    stalls.forEach((stall, idx) => {
      const stallMesh = new Mesh(`Stall_${idx}`, this._scene);
      stallMesh.position = new Vector3(0, 0, stall.z);
      stallMesh.parent = marketRoot;

      const counter = MeshBuilder.CreateBox(`Counter_${idx}`, { width: 3.6, depth: 2.2, height: 1.1 }, this._scene);
      counter.position = new Vector3(0, 0.55, 0);
      counter.material = woodMat;
      counter.parent = stallMesh;

      const postCoords: [number, number][] = [[-1.7, -1.0], [1.7, -1.0], [-1.7, 1.0], [1.7, 1.0]];
      postCoords.forEach(([px, pz], pidx) => {
        const post = MeshBuilder.CreateCylinder(`StallPost_${idx}_${pidx}`, { height: 3.5, diameter: 0.15 }, this._scene);
        post.position = new Vector3(px, 1.75, pz);
        post.material = woodMat;
        post.parent = stallMesh;
      });

      const canopyMat = new StandardMaterial(`CanopyMat_${idx}`, this._scene);
      const cColor = new Color3(stall.canopyR, stall.canopyG, stall.canopyB);
      canopyMat.diffuseColor = cColor;
      canopyMat.emissiveColor = cColor.scale(0.5);
      canopyMat.backFaceCulling = false;
      const canopy = MeshBuilder.CreateCylinder(`Canopy_${idx}`, { height: 3.8, diameterTop: 0.2, diameterBottom: 4.4, tessellation: 4 }, this._scene);
      canopy.position = new Vector3(0, 3.6, 0);
      canopy.rotation.y = Math.PI / 4;
      canopy.scaling = new Vector3(1, 0.4, 0.8);
      canopy.material = canopyMat;
      canopy.parent = stallMesh;

      const signMat = new StandardMaterial(`SignMat_${idx}`, this._scene);
      signMat.emissiveColor = cColor.scale(1.5);
      const signLantern = MeshBuilder.CreateCylinder(`SignLantern_${idx}`, { height: 0.6, diameterTop: 0.4, diameterBottom: 0.3, tessellation: 6 }, this._scene);
      signLantern.position = new Vector3(0, 3.0, -1.1);
      signLantern.material = signMat;
      signLantern.parent = stallMesh;

      if (stall.type === "BALLOONS") {
        const board = MeshBuilder.CreateBox(`DartBoard_${idx}`, { width: 3.2, depth: 0.1, height: 1.8 }, this._scene);
        board.position = new Vector3(-1.0, 1.8, 0);
        const boardMat = new StandardMaterial(`BoardMat_${idx}`, this._scene);
        boardMat.diffuseColor = new Color3(0.15, 0.15, 0.2);
        board.material = boardMat;
        board.parent = stallMesh;
        const balloonColors = [new Color3(1, 0.2, 0.2), new Color3(0.2, 0.8, 1), new Color3(1, 0.85, 0.1), new Color3(0.3, 0.9, 0.4), new Color3(0.9, 0.3, 0.8), new Color3(1, 0.5, 0.1)];
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 5; col++) {
            const bMat = new StandardMaterial(`BMat_${idx}_${row}_${col}`, this._scene);
            const bc = balloonColors[(row * 5 + col) % balloonColors.length];
            bMat.diffuseColor = bc; bMat.emissiveColor = bc.scale(0.5);
            const balloon = MeshBuilder.CreateSphere(`Balloon_${idx}_${row}_${col}`, { diameter: 0.3 }, this._scene);
            balloon.position = new Vector3(-0.9, 1.3 + row * 0.45, -0.9 + col * 0.45);
            balloon.material = bMat; balloon.parent = stallMesh;
          }
        }
      } else if (stall.type === "KRATHONG") {
        for (let k = 0; k < 4; k++) {
          const miniK = MeshBuilder.CreateCylinder(`VendorK_${idx}_${k}`, { height: 0.15, diameter: 0.55 }, this._scene);
          miniK.position = new Vector3(-0.6 + k * 0.42, 1.18, 0.0);
          const kMat = new StandardMaterial(`VendorKMat_${idx}_${k}`, this._scene);
          kMat.diffuseColor = new Color3(0.2, 0.7, 0.25); kMat.emissiveColor = new Color3(0.1, 0.35, 0.12);
          miniK.material = kMat; miniK.parent = stallMesh;
          const flame = MeshBuilder.CreateSphere(`VendorFlame_${idx}_${k}`, { diameter: 0.1 }, this._scene);
          flame.position = new Vector3(0, 0.18, 0);
          const fMat = new StandardMaterial(`VendorFMat_${idx}_${k}`, this._scene);
          fMat.emissiveColor = new Color3(1.0, 0.75, 0.2); fMat.disableLighting = true;
          flame.material = fMat; flame.parent = miniK;
        }
      } else if (stall.type === "FLOWERS") {
        const flowerColors = [new Color3(1, 0.3, 0.6), new Color3(1, 0.85, 0), new Color3(1, 0.4, 0.1), new Color3(0.9, 0.9, 1), new Color3(0.4, 0.9, 0.5)];
        for (let f = 0; f < 5; f++) {
          const potMat = new StandardMaterial(`PotMat_${idx}_${f}`, this._scene);
          potMat.diffuseColor = new Color3(0.6, 0.35, 0.2);
          const pot = MeshBuilder.CreateCylinder(`Pot_${idx}_${f}`, { height: 0.3, diameterTop: 0.3, diameterBottom: 0.22 }, this._scene);
          pot.position = new Vector3(-0.8 + f * 0.4, 1.17, 0.2); pot.material = potMat; pot.parent = stallMesh;
          const fMat2 = new StandardMaterial(`FlowerMat_${idx}_${f}`, this._scene);
          fMat2.diffuseColor = flowerColors[f % flowerColors.length];
          fMat2.emissiveColor = flowerColors[f % flowerColors.length].scale(0.5);
          const flower = MeshBuilder.CreateSphere(`Flower_${idx}_${f}`, { diameter: 0.28 }, this._scene);
          flower.position = new Vector3(0, 0.3, 0); flower.material = fMat2; flower.parent = pot;
        }
      } else if (stall.type === "LANTERNS") {
        const lColors = [new Color3(1, 0.8, 0.1), new Color3(1, 0.3, 0.2), new Color3(0.3, 0.9, 0.5), new Color3(0.95, 0.3, 0.7)];
        for (let l = 0; l < 4; l++) {
          const lMat = new StandardMaterial(`DLanternMat_${idx}_${l}`, this._scene);
          lMat.emissiveColor = lColors[l]; lMat.diffuseColor = lColors[l];
          const lanternD = MeshBuilder.CreateCylinder(`DLantern_${idx}_${l}`, { height: 0.9, diameterTop: 0.55, diameterBottom: 0.42, tessellation: 6 }, this._scene);
          lanternD.position = new Vector3(-0.6 + l * 0.4, 2.0, 0.3); lanternD.material = lMat; lanternD.parent = stallMesh;
        }
      } else if (stall.type === "MANGO") {
        const mangoMat = new StandardMaterial(`MangoMat_${idx}`, this._scene);
        mangoMat.diffuseColor = new Color3(1.0, 0.8, 0.1); mangoMat.emissiveColor = new Color3(0.4, 0.3, 0.02);
        for (let m = 0; m < 5; m++) {
          const mango = MeshBuilder.CreateSphere(`Mango_${idx}_${m}`, { diameter: 0.25 }, this._scene);
          mango.position = new Vector3(-0.8 + m * 0.4, 1.18, 0.1);
          mango.scaling = new Vector3(0.8, 1.2, 0.8); mango.material = mangoMat; mango.parent = stallMesh;
        }
      } else if (stall.type === "FOOD") {
        const stickerMat = new StandardMaterial(`SkewMat_${idx}`, this._scene);
        stickerMat.diffuseColor = new Color3(0.6, 0.35, 0.18); stickerMat.emissiveColor = new Color3(0.25, 0.14, 0.05);
        for (let s = 0; s < 5; s++) {
          const stick = MeshBuilder.CreateCylinder(`Skewer_${idx}_${s}`, { height: 1.2, diameter: 0.05 }, this._scene);
          stick.rotation.z = Math.PI / 2.5; stick.position = new Vector3(-0.6 + s * 0.3, 1.5, 0.1);
          stick.material = stickerMat; stick.parent = stallMesh;
          for (let b = 0; b < 3; b++) {
            const bMat = new StandardMaterial(`MeatMat_${idx}_${s}_${b}`, this._scene);
            bMat.diffuseColor = new Color3(0.55, 0.28, 0.1); bMat.emissiveColor = new Color3(0.2, 0.08, 0.02);
            const ball = MeshBuilder.CreateSphere(`Meatball_${idx}_${s}_${b}`, { diameter: 0.18 }, this._scene);
            ball.position = new Vector3(0, -0.3 + b * 0.3, 0); ball.material = bMat; ball.parent = stick;
          }
        }
      } else if (stall.type === "DRINKS") {
        const bottleColors = [new Color3(0.9, 0.3, 0.1), new Color3(0.3, 0.8, 0.3), new Color3(0.9, 0.85, 0.2), new Color3(0.3, 0.5, 0.95)];
        for (let d = 0; d < 4; d++) {
          const bottMat = new StandardMaterial(`BottleMat_${idx}_${d}`, this._scene);
          bottMat.diffuseColor = bottleColors[d]; bottMat.emissiveColor = bottleColors[d].scale(0.4); bottMat.alpha = 0.85;
          const bottle = MeshBuilder.CreateCylinder(`Bottle_${idx}_${d}`, { height: 0.55, diameterTop: 0.14, diameterBottom: 0.2 }, this._scene);
          bottle.position = new Vector3(-0.45 + d * 0.32, 1.38, 0.2); bottle.material = bottMat; bottle.parent = stallMesh;
        }
      } else if (stall.type === "SHOOTING") {
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 4; col++) {
            const canMat = new StandardMaterial(`CanMat_${idx}_${row}_${col}`, this._scene);
            canMat.diffuseColor = new Color3(0.75, 0.75, 0.8); canMat.emissiveColor = new Color3(0.1, 0.1, 0.12);
            const can = MeshBuilder.CreateCylinder(`Can_${idx}_${row}_${col}`, { height: 0.35, diameter: 0.22 }, this._scene);
            can.position = new Vector3(-0.65 + col * 0.44, 1.2 + row * 0.38, -0.3); can.material = canMat; can.parent = stallMesh;
          }
        }
      }

      if (idx % 3 === 0) {
        const stallLight = new PointLight(`StallLight_${idx}`, new Vector3(-20, 3.5, stall.z), this._scene);
        stallLight.diffuse = new Color3(1.0, 0.85, 0.5);
        stallLight.intensity = 0.8;
        stallLight.range = 12;
      }
    });

    const bulbMat = new StandardMaterial("MarketBulbMat", this._scene);
    bulbMat.emissiveColor = new Color3(1.0, 0.9, 0.5);
    bulbMat.disableLighting = true;
    for (let i = 0; i < 42; i++) {
      const bulb = MeshBuilder.CreateSphere(`MarketBulb_${i}`, { diameter: 0.22 }, this._scene);
      const ratio = i / 42;
      const z = -28 + ratio * 58;
      const sag = Math.sin(ratio * Math.PI * 7) * 0.4;
      bulb.position = new Vector3(0.8, 2.9 - sag, z);
      bulb.material = bulbMat;
      bulb.parent = marketRoot;
    }

    ([-16, -2, 14] as number[]).forEach((z: number, i: number) => {
      const ml = new PointLight(`MarketLight${i}`, new Vector3(-18, 4.2, z), this._scene);
      ml.diffuse = new Color3(1.0, 0.88, 0.55);
      ml.intensity = 1.3;
      ml.range = 18;
    });
  }

  private _createRiverbankTrees(): void {
    const trunkMat = new StandardMaterial("TreeTrunkMat", this._scene);
    trunkMat.diffuseColor = new Color3(0.42, 0.32, 0.18);
    trunkMat.emissiveColor = new Color3(0.08, 0.06, 0.03);

    const frondMat = new StandardMaterial("PalmFrondMat", this._scene);
    frondMat.diffuseColor = new Color3(0.18, 0.55, 0.2);
    frondMat.emissiveColor = new Color3(0.04, 0.14, 0.05);
    frondMat.backFaceCulling = false;

    const darkLeafMat = new StandardMaterial("DarkLeafMat", this._scene);
    darkLeafMat.diffuseColor = new Color3(0.14, 0.42, 0.18);
    darkLeafMat.emissiveColor = new Color3(0.03, 0.1, 0.04);
    darkLeafMat.backFaceCulling = false;

    const createPalmTree = (x: number, z: number, height: number, tiltX: number, tiltZ: number) => {
      const treeRoot = new Mesh(`PalmRoot_${x}_${z}`, this._scene);
      treeRoot.position = new Vector3(x, 1.0, z);
      const trunk = MeshBuilder.CreateCylinder(`Trunk_${x}_${z}`, { height, diameterBottom: 0.45, diameterTop: 0.22, tessellation: 8 }, this._scene);
      trunk.position = new Vector3(0, height / 2, 0);
      trunk.rotation.x = tiltX; trunk.rotation.z = tiltZ;
      trunk.material = trunkMat; trunk.parent = treeRoot;
      const topY = height - 0.5;
      [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].forEach((angle, fi) => {
        const frond = MeshBuilder.CreateDisc(`Frond_${x}_${z}_${fi}`, { radius: height * 0.38 + 0.2, tessellation: 6 }, this._scene);
        frond.position = new Vector3(Math.cos(angle) * height * 0.3, topY + 0.3, Math.sin(angle) * height * 0.3);
        frond.rotation.x = -Math.PI / 4; frond.rotation.y = angle;
        frond.material = fi % 2 === 0 ? frondMat : darkLeafMat;
        frond.parent = treeRoot;
      });
      for (let c = 0; c < 3; c++) {
        const angle = c * (Math.PI * 2 / 3) + Math.PI / 6;
        const cMat = new StandardMaterial(`CoconutMat_${x}_${z}_${c}`, this._scene);
        cMat.diffuseColor = new Color3(0.5, 0.7, 0.2); cMat.emissiveColor = new Color3(0.08, 0.14, 0.04);
        const coconut = MeshBuilder.CreateSphere(`Coconut_${x}_${z}_${c}`, { diameter: 0.38 }, this._scene);
        coconut.position = new Vector3(Math.cos(angle) * 0.4, topY - 0.4, Math.sin(angle) * 0.4);
        coconut.material = cMat; coconut.parent = treeRoot;
      }
    };

    const createRoundTree = (x: number, z: number, height: number) => {
      const treeRoot = new Mesh(`RoundTree_${x}_${z}`, this._scene);
      treeRoot.position = new Vector3(x, 1.0, z);
      const trunk = MeshBuilder.CreateCylinder(`RTrunk_${x}_${z}`, { height: height * 0.65, diameterBottom: 0.5, diameterTop: 0.3, tessellation: 8 }, this._scene);
      trunk.position = new Vector3(0, height * 0.325, 0); trunk.material = trunkMat; trunk.parent = treeRoot;
      const c1Mat = new StandardMaterial(`Can1_${x}_${z}`, this._scene);
      c1Mat.diffuseColor = new Color3(0.14, 0.45, 0.17); c1Mat.emissiveColor = new Color3(0.03, 0.1, 0.04);
      const c2Mat = new StandardMaterial(`Can2_${x}_${z}`, this._scene);
      c2Mat.diffuseColor = new Color3(0.18, 0.55, 0.2); c2Mat.emissiveColor = new Color3(0.04, 0.14, 0.05);
      const topY = height * 0.65;
      [{ y: topY, r: height * 0.5, mat: c1Mat }, { y: topY + height * 0.22, r: height * 0.38, mat: c2Mat }, { y: topY + height * 0.42, r: height * 0.26, mat: c1Mat }]
        .forEach(({ y, r, mat }, li) => {
          const canopy = MeshBuilder.CreateSphere(`Canopy_${x}_${z}_${li}`, { diameter: r * 2, segments: 6 }, this._scene);
          canopy.position = new Vector3(0, y, 0); canopy.material = mat; canopy.parent = treeRoot;
        });
    };

    createPalmTree(-38, -24, 7.5,  0.08,  0.05);
    createPalmTree(-34, -16, 8.2, -0.06,  0.09);
    createPalmTree(-40,  -6, 7.0,  0.04, -0.07);
    createPalmTree(-36,   4, 8.8,  0.07,  0.06);
    createPalmTree(-38,  14, 7.4, -0.05,  0.08);
    createPalmTree(-32,  24, 9.0,  0.09, -0.05);
    createPalmTree(-40,  32, 7.6,  0.05,  0.07);
    createPalmTree(-28, -18, 6.5,  0.1,   0.0 );
    createPalmTree(-26,  -4, 7.0,  0.0,   0.1 );
    createPalmTree(-28,   8, 6.0,  0.08, -0.06);
    createRoundTree(-44, -20, 5.5);
    createRoundTree(-46,  -4, 6.0);
    createRoundTree(-42,  12, 5.0);
    createRoundTree(-44,  28, 6.5);

    createPalmTree(60, -20, 8.0, -0.06,  0.08);
    createPalmTree(68, -10, 9.0,  0.07,  0.05);
    createPalmTree(62,   4, 7.5, -0.05, -0.07);
    createPalmTree(70,  16, 8.5,  0.08,  0.04);
    createPalmTree(60,  28, 7.0, -0.07,  0.09);
    createRoundTree(74, -16, 6.0);
    createRoundTree(72,  10, 7.0);
    createRoundTree(74,  24, 6.5);
  }

  private _initAnimationLoop(): void {
    const _tmpColor = new Color3(0, 0, 0);

    this._renderObserver = this._scene.onBeforeRenderObservable.add(() => {
      const delta = this._scene.getEngine().getDeltaTime() * 0.001;
      this._time += delta;
      const t = this._time;

      this._moonMesh.position.y = 52 + Math.sin(t * 0.5) * 0.2;

      const spec = 0.72 + Math.sin(t * 2.1) * 0.12 + Math.sin(t * 3.7 + 1.2) * 0.06;
      _tmpColor.r = spec * 0.78;
      _tmpColor.g = spec * 0.86;
      _tmpColor.b = spec * 1.0;
      this._waterMaterial.specularColor.copyFrom(_tmpColor);

      const emGlow = 0.012 + Math.abs(Math.sin(t * 1.3)) * 0.018;
      this._waterMaterial.emissiveColor.r = emGlow * 1.4;
      this._waterMaterial.emissiveColor.g = emGlow * 0.9;
      this._waterMaterial.emissiveColor.b = emGlow * 0.5;
    });
  }

  public dispose(): void {
    if (this._renderObserver) {
      this._scene.onBeforeRenderObservable.remove(this._renderObserver);
      this._renderObserver = null;
    }
    this._waterMaterial.dispose();
    this._waterMesh.dispose();
  }
}