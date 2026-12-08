import "@babylonjs/core/Culling/ray";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Particles/particleSystemComponent";
import { Engine } from "./core/Engine";
import { SceneManager } from "./core/SceneManager";
import { WaterAndEnvironment } from "./entities/WaterAndEnvironment";
import { KrathongManager } from "./entities/Krathong";
import { SkyLanterns } from "./entities/SkyLanterns";
import { FireworkManager } from "./entities/FireworkManager";
import { UIManager } from "./ui/UIManager";
import { AudioSynthesizer } from "./utils/AudioSynthesizer";

function startApp() {
  try {
    const engine = new Engine("renderCanvas");
    const sceneManager = new SceneManager(engine);
    const environment = new WaterAndEnvironment(sceneManager.scene);
    const krathongManager = new KrathongManager(sceneManager.scene, environment);
    new SkyLanterns(sceneManager.scene, 50);
    const fireworkManager = new FireworkManager(sceneManager.scene);
    const audio = new AudioSynthesizer();
    new UIManager(sceneManager, krathongManager, fireworkManager, audio);

    console.log("🌕 Loy Krathong 3D Scene initialized successfully!");
  } catch (error) {
    console.error("Critical error during 3D scene initialization:", error);
    const b = document.getElementById("error-banner");
    if (b) {
      b.style.display = "block";
      b.textContent = "Initialization error: " + (error instanceof Error ? error.stack : error);
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startApp);
} else {
  startApp();
}