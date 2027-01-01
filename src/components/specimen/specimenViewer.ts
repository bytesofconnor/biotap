import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { disposeObject3D } from "@/components/specimen/disposeObject3D";

export type SpecimenViewerOptions = {
  reducedMotion: boolean;
  pixelRatioCap: number;
  onFirstFrame: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onInteract: () => void;
};

export type SpecimenViewer = {
  canvas: HTMLCanvasElement;
  load: (glb: ArrayBuffer, speciesId?: string) => Promise<void>;
  clear: () => void;
  setMode: (mode: "card" | "inspect", pageScroll?: boolean) => void;
  introSwivel: () => void;
  resetView: () => void;
  resize: () => void;
  renderOnce: () => void;
  dispose: () => void;
};

/** Shared card/inspect camera yaw. Species offsets are added on top of this. */
export const SPECIMEN_BASE_AZIMUTH = Math.PI * 0.72;

/**
 * Per-species yaw so a model's authored forward axis faces the camera.
 * Snow Leopard's GLB is authored ~130° off the shared default, which otherwise
 * opens on the tail / 3-quarter rear.
 */
const SPECIES_DEFAULT_AZIMUTH_OFFSET: Record<string, number> = {
  "snow-leopard": -Math.PI * 0.72,
  // Rest pose otherwise opens on the back of the head.
  "bornean-orangutan": Math.PI,
};

export function specimenDefaultAzimuth(speciesId?: string | null): number {
  if (!speciesId) return SPECIMEN_BASE_AZIMUTH;
  return SPECIMEN_BASE_AZIMUTH + (SPECIES_DEFAULT_AZIMUTH_OFFSET[speciesId] ?? 0);
}

/** Intro yaw. Snow Leopard completes a full turn so load and reset both settle front-facing. */
const SPECIES_INTRO_SWEEP: Record<string, number> = {
  "snow-leopard": Math.PI * 2,
  "bornean-orangutan": Math.PI * 2,
};

const DEFAULT_INTRO_SWEEP = THREE.MathUtils.degToRad(300);

export function specimenIntroSweep(speciesId?: string | null): number {
  if (!speciesId) return DEFAULT_INTRO_SWEEP;
  return SPECIES_INTRO_SWEEP[speciesId] ?? DEFAULT_INTRO_SWEEP;
}

function contactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 64, 8, 128, 64, 110);
    gradient.addColorStop(0, "rgba(0,0,0,0.42)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function sanitizeMaterials(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) {
      const std = material as THREE.MeshStandardMaterial;
      if ("metalness" in std) std.metalness = 0;
      if ("roughness" in std) std.roughness = Math.max(std.roughness ?? 0.55, 0.55);
      if ("clearcoat" in std) (std as THREE.MeshPhysicalMaterial).clearcoat = 0;
      std.needsUpdate = true;
    }
  });
}

function unavailableSpecimenViewer(canvas: HTMLCanvasElement, options: SpecimenViewerOptions): SpecimenViewer {
  queueMicrotask(() => options.onContextLost());
  return {
    canvas,
    load: async () => {},
    clear: () => {},
    setMode: () => {},
    introSwivel: () => {},
    resetView: () => {},
    resize: () => {},
    renderOnce: () => {},
    dispose: () => {},
  };
}

export function createSpecimenViewer(canvas: HTMLCanvasElement, options: SpecimenViewerOptions): SpecimenViewer {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "default",
    });
  } catch {
    return unavailableSpecimenViewer(canvas, options);
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.38;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.pixelRatioCap, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(0, 0.55, 3.1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.95;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xffe2bd, 3.1);
  key.position.set(-2.5, 3.5, 3.0);
  const fill = new THREE.HemisphereLight(0xcfdcea, 0x3a2f22, 0.95);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.45);
  rim.position.set(2.0, 2.2, -3.5);
  scene.add(key, fill, rim);

  const shadowTexture = contactShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.2),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0;
  scene.add(shadow);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.8;
  controls.minPolarAngle = THREE.MathUtils.degToRad(60);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(105);
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.minDistance = 1.2;
  controls.maxDistance = 8;
  controls.target.set(0, 0.45, 0);
  controls.update();

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  let model: THREE.Object3D | null = null;
  let raf: number | null = null;
  let last = performance.now();
  let intro = 0;
  let introActive = false;
  let lost = false;
  let disposed = false;
  let defaultAzimuth = SPECIMEN_BASE_AZIMUTH;
  let introSweep = DEFAULT_INTRO_SWEEP;
  const defaultPolar = THREE.MathUtils.degToRad(74);

  const invalidate = () => {
    if (disposed || lost || raf !== null || document.hidden) return;
    raf = requestAnimationFrame(tick);
  };

  const tick = (now: number) => {
    raf = null;
    if (disposed || lost) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const damping = controls.update();
    let swivel = false;
    if (introActive) {
      intro += dt / 2.2;
      const t = Math.min(1, intro);
      const eased = 1 - (1 - t) ** 3;
      const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      spherical.theta = defaultAzimuth + introSweep * eased;
      spherical.phi = defaultPolar;
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      camera.lookAt(controls.target);
      swivel = t < 1;
      if (!swivel) introActive = false;
    }
    renderer.render(scene, camera);
    if (damping || swivel) invalidate();
  };

  const resetView = () => {
    introActive = false;
    const distance = camera.position.distanceTo(controls.target) || 3.15;
    const spherical = new THREE.Spherical(distance, defaultPolar, defaultAzimuth);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
    controls.update();
    invalidate();
  };

  const resize = () => {
    const parent = canvas.parentElement;
    const width = parent?.clientWidth || canvas.clientWidth || 320;
    const height = parent?.clientHeight || canvas.clientHeight || 240;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.pixelRatioCap, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
    invalidate();
  };

  controls.addEventListener("change", invalidate);
  controls.addEventListener("start", () => {
    introActive = false;
    options.onInteract();
  });

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    options.onContextLost();
  };
  const onRestored = () => {
    lost = false;
    options.onContextRestored();
    invalidate();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const onVisibility = () => {
    if (!document.hidden) invalidate();
  };
  document.addEventListener("visibilitychange", onVisibility);

  resetView();

  return {
    canvas,
    async load(glb: ArrayBuffer, speciesId?: string) {
      defaultAzimuth = specimenDefaultAzimuth(speciesId);
      introSweep = specimenIntroSweep(speciesId);
      const parsed = await loader.parseAsync(glb, "");
      if (model) {
        disposeObject3D(model);
        model = null;
      }
      const root = parsed.scene;
      sanitizeMaterials(root);
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      root.position.sub(center);
      const radius = Math.max(size.x, size.y, size.z, 0.001) / 2;
      root.scale.setScalar(1 / radius);
      root.updateMatrixWorld(true);
      const grounded = new THREE.Box3().setFromObject(root);
      if (!grounded.isEmpty()) root.position.y -= grounded.min.y;
      scene.add(root);
      model = root;
      resize();
      const framed = new THREE.Box3().setFromObject(root);
      const framedSize = framed.getSize(new THREE.Vector3());
      const framedCenter = framed.getCenter(new THREE.Vector3());
      const sphere = framed.getBoundingSphere(new THREE.Sphere());
      controls.target.copy(framedCenter);
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect, 0.6));
      const paddedRadius = Math.max(sphere.radius, 0.6) * 1.2;
      const pad = 1.2;
      const rotationSafeWidth = Math.hypot(framedSize.x, framedSize.z);
      const distance = Math.max(
        ((framedSize.y * pad) / 2) / Math.tan(vFov / 2),
        ((rotationSafeWidth * pad) / 2) / Math.tan(hFov / 2),
        paddedRadius / Math.sin(Math.min(vFov, hFov) / 2) * 0.72,
        framedSize.z + paddedRadius * 0.35,
        2.2,
      );
      controls.minDistance = distance * 0.55;
      controls.maxDistance = distance * 1.8;
      camera.near = Math.max(0.05, distance / 40);
      camera.far = Math.max(40, distance * 16);
      camera.updateProjectionMatrix();
      camera.position.set(framedCenter.x, framedCenter.y + framedSize.y * 0.04, framedCenter.z + distance);
      resetView();
      renderer.render(scene, camera);
      options.onFirstFrame();
      if (!options.reducedMotion) {
        intro = 0;
        introActive = true;
        invalidate();
      }
    },
    clear() {
      introActive = false;
      if (model) {
        disposeObject3D(model);
        model = null;
      }
    },
    setMode(mode, pageScroll = false) {
      controls.enableZoom = mode === "inspect";
      controls.minPolarAngle = THREE.MathUtils.degToRad(mode === "inspect" ? 50 : 60);
      controls.maxPolarAngle = THREE.MathUtils.degToRad(mode === "inspect" ? 115 : 105);
      // pan-y lets a parent sheet scroll vertically while horizontal drags still rotate.
      canvas.style.touchAction = mode === "inspect" && !pageScroll ? "none" : "pan-y";
      resize();
    },
    introSwivel() {
      if (options.reducedMotion) return;
      intro = 0;
      introActive = true;
      invalidate();
    },
    resetView,
    resize,
    renderOnce() {
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      if (raf !== null) cancelAnimationFrame(raf);
      if (model) disposeObject3D(model);
      controls.dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      shadowTexture.dispose();
      environment.texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
