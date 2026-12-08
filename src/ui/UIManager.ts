import "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { SceneManager, CameraViewMode } from "../core/SceneManager";
import { KrathongManager } from "../entities/Krathong";
import { FireworkManager } from "../entities/FireworkManager";
import { AudioSynthesizer } from "../utils/AudioSynthesizer";

export class UIManager {
  private _sceneManager: SceneManager;
  private _krathongManager: KrathongManager;
  private _fireworkManager: FireworkManager;
  private _audio: AudioSynthesizer;

  private _blessings = [
    "ขอขมาพระแม่คงคา นำพาความสุข สงบ และร่มเย็นมาสู่ชีวิต",
    "ลอยทุกข์ โศก โรค ภัย ให้ไหลไปกับสายน้ำเจ้าพระยา",
    "ขอให้ชีวิตสว่างไสวดั่งแสงเทียนประทีปในคืนวันเพ็ญ",
    "ขอพรความสุข ความสำเร็จ และสุขภาพที่แข็งแรงแก่ครอบครัว",
    "ขอให้ความปรารถนาและสิ่งดีงามทั้งปวงสัมฤทธิ์ผล",
    "ลอยกระทงสุขใจ สุขกายสบายใจตลอดทั้งปี",
  ];

  constructor(
    sceneManager: SceneManager,
    krathongManager: KrathongManager,
    fireworkManager: FireworkManager,
    audio: AudioSynthesizer
  ) {
    this._sceneManager = sceneManager;
    this._krathongManager = krathongManager;
    this._fireworkManager = fireworkManager;
    this._audio = audio;

    this._createUI();
    this._setupScenePointerEvents();
  }

  private _createUI(): void {
    const container = document.createElement("div");
    container.id = "loy-kratong-ui";
    container.innerHTML = `
      <!-- Header Banner -->
      <header class="festival-header">
        <div class="header-content">
          <span class="festival-tag">🌕 เทศกาลลอยกระทง ริมแม่น้ำเจ้าพระยา</span>
          <h1 class="festival-title">Loy Krathong Festival 3D</h1>
          <p class="festival-subtitle">ประเพณีลอยประทีป บูชารอยพระพุทธบาทและขอขมาพระแม่คงคา</p>
        </div>
      </header>

      <!-- Blessings Toast Popup -->
      <div id="blessing-toast" class="blessing-toast">
        <div class="toast-icon">🪷</div>
        <div class="toast-body">
          <div class="toast-title">คำอธิษฐานวันเพ็ญเดือนสิบสอง</div>
          <div id="blessing-text" class="toast-desc">ขอขมาพระแม่คงคา นำพาความสุขและสิ่งดีๆ เข้ามาในชีวิต</div>
        </div>
      </div>

      <!-- Main Action Controls (Bottom Floating Bar) -->
      <nav class="action-bar" aria-label="Controls">
        <button id="btn-release" class="btn btn-primary" title="ลอยกระทงใบใหม่">
          <span class="btn-icon">🪷</span>
          <span class="btn-text">ลอยกระทง</span>
        </button>

        <button id="btn-firework" class="btn btn-secondary" title="จุดพลุขึ้นฟ้า">
          <span class="btn-icon">🎆</span>
          <span class="btn-text">จุดพลุ</span>
        </button>

        <button id="btn-grand-finale" class="btn btn-gold" title="จุดพลุชุดใหญ่ตระการตา">
          <span class="btn-icon">✨</span>
          <span class="btn-text">พลุชุดใหญ่</span>
        </button>

        <div class="action-divider"></div>

        <!-- Camera Views Dropdown/Toggles -->
        <div class="view-buttons">
          <button id="cam-overview" class="btn btn-icon-only active" title="มุมมองพานอรามาภาพรวม">
            🌊 <span>มุมกว้าง</span>
          </button>
          <button id="cam-bridge" class="btn btn-icon-only" title="มุมมองบนสะพานไม้โค้ง">
            🌉 <span>บนสะพาน</span>
          </button>
          <button id="cam-market" class="btn btn-icon-only" title="มุมมองตลาดงานวัดริมน้ำ">
            🏪 <span>ตลาดริมน้ำ</span>
          </button>
          <button id="cam-pier" class="btn btn-icon-only" title="มุมมองท่าน้ำสำหรับลอยกระทง">
            🏮 <span>ท่าน้ำ</span>
          </button>
          <button id="cam-sky" class="btn btn-icon-only" title="มุมมองแหงนมองพลุและโคมลอย">
            ✨ <span>ชมพลุ</span>
          </button>
          <button id="cam-follow" class="btn btn-icon-only" title="มุมมองติดตามกระทงลอยน้ำ">
            🪷 <span>ตามกระทง</span>
          </button>
        </div>

        <button id="btn-audio" class="btn btn-sound" title="เปิด/ปิดเสียงบรรยากาศ">
          <span id="audio-icon">🔇</span>
        </button>
      </nav>

      <!-- Interactive Instruction Hints -->
      <footer class="interaction-hint">
        <span>💡 <strong>คำแนะนำ:</strong> คลิกบนผิวน้ำเพื่อวางกระทง | คลิกบนท้องฟ้าเพื่อยิงพลุตรงจุดที่คลิก | ลากเมาส์เพื่อหมุนดูรอบทิศ 360°</span>
      </footer>
    `;

    document.body.appendChild(container);
    this._bindEvents();
  }

  private _bindEvents(): void {
    const btnRelease = document.getElementById("btn-release");
    btnRelease?.addEventListener("click", () => {
      this._handleReleaseKrathong();
    });

    const btnFirework = document.getElementById("btn-firework");
    btnFirework?.addEventListener("click", () => {
      this._fireworkManager.launchRandom();
      this._audio.playExplosionSound();
    });

    const btnGrandFinale = document.getElementById("btn-grand-finale");
    btnGrandFinale?.addEventListener("click", () => {
      this._fireworkManager.launchGrandFinale();
      this._audio.playExplosionSound();
      this._showToast("🎆 ยิงพลุชุดใหญ่ฉลองวันเพ็ญเดือนสิบสอง!");
    });

    const camButtons = [
      { id: "cam-overview", mode: CameraViewMode.OVERVIEW },
      { id: "cam-bridge", mode: CameraViewMode.BRIDGE },
      { id: "cam-market", mode: CameraViewMode.MARKET },
      { id: "cam-pier", mode: CameraViewMode.PIER },
      { id: "cam-sky", mode: CameraViewMode.SKY },
      { id: "cam-follow", mode: CameraViewMode.FOLLOW_KRATHONG },
    ];

    camButtons.forEach(({ id, mode }) => {
      const btn = document.getElementById(id);
      btn?.addEventListener("click", () => {
        camButtons.forEach((b) => document.getElementById(b.id)?.classList.remove("active"));
        btn.classList.add("active");

        if (mode === CameraViewMode.FOLLOW_KRATHONG && this._krathongManager.latestKrathong) {
          this._sceneManager.setCameraView(mode, this._krathongManager.latestKrathong.position);
        } else {
          this._sceneManager.setCameraView(mode);
        }
      });
    });

    const btnAudio = document.getElementById("btn-audio");
    const audioIcon = document.getElementById("audio-icon");
    btnAudio?.addEventListener("click", () => {
      const active = this._audio.toggle();
      if (audioIcon) {
        audioIcon.textContent = active ? "🔊" : "🔇";
      }
      btnAudio.classList.toggle("playing", active);
    });
  }

  private _handleReleaseKrathong(spawnPos?: Vector3): void {
    const pos = spawnPos ?? new Vector3(
      -6.2,
      0.05,
      -8 + (Math.random() - 0.5) * 3
    );

    this._krathongManager.spawnKrathong(pos, true);

    const blessing = this._blessings[Math.floor(Math.random() * this._blessings.length)];
    this._showToast(blessing);

    this._audio.playChime(880, 0.2, 2.0);
  }

  private _showToast(text: string): void {
    const toast = document.getElementById("blessing-toast");
    const desc = document.getElementById("blessing-text");
    if (toast && desc) {
      desc.textContent = text;
      toast.classList.add("show");
      setTimeout(() => {
        toast.classList.remove("show");
      }, 5000);
    }
  }

  private _setupScenePointerEvents(): void {
    const scene = this._sceneManager.scene;

    scene.onPointerDown = (evt, pickResult) => {
      const target = evt.target as HTMLElement;
      if (target && target.tagName !== "CANVAS") return;

      if (pickResult && pickResult.hit && pickResult.pickedPoint) {
        const pt = pickResult.pickedPoint;

        if (pickResult.pickedMesh?.name.includes("WaterPlane") && pt.z < 15 && pt.z > -2) {
          this._handleReleaseKrathong(new Vector3(pt.x, 0.05, pt.z));
        } else if (pt.y > 6 || pt.z > 20) {
          const targetY = Math.max(22, pt.y);
          this._fireworkManager.launchAt(new Vector3(pt.x, targetY, pt.z));
          this._audio.playExplosionSound();
        }
      } else {
        const ray = scene.createPickingRay(scene.pointerX, scene.pointerY, null, this._sceneManager.camera);
        const targetPos = ray.origin.add(ray.direction.scale(45));
        targetPos.y = Math.max(25, targetPos.y);
        this._fireworkManager.launchAt(targetPos);
        this._audio.playExplosionSound();
      }
    };
  }
}