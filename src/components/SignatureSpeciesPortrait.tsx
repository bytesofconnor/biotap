"use client";

import { useEffect, useRef, useState } from "react";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { disposeObject3D } from "@/components/specimen/disposeObject3D";
import { specimenDefaultAzimuth } from "@/components/specimen/specimenViewer";
import { safeModelSrc } from "@/lib/safeUrl";
import {
  SIGNATURE_PORTRAIT_FOV_DEG,
  signaturePortraitCameraDistance,
} from "@/lib/signaturePortraitFraming";

type Props = {
  speciesId: string;
  modelUrl: string;
  photoUrl: string;
  commonName: string;
};

export function SignatureSpeciesPortrait({ speciesId, modelUrl, photoUrl, commonName }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let raf = 0;
    let renderer: import("three").WebGLRenderer | null = null;
    let scene: import("three").Scene | null = null;
    let camera: import("three").PerspectiveCamera | null = null;
    let root: import("three").Object3D | null = null;
    let canvas: HTMLCanvasElement | null = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const dispose = () => {
      stop();
      if (root) disposeObject3D(root);
      root = null;
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer = null;
      if (canvas?.parentElement === host) host.removeChild(canvas);
      canvas = null;
      scene = null;
      camera = null;
    };

    const start = async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
        if (cancelled) return;
        const safeUrl = safeModelSrc(modelUrl);
        if (!safeUrl) throw new Error("model url rejected");
        const response = await fetch(safeUrl);
        if (!response.ok) throw new Error(`model ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        canvas = document.createElement("canvas");
        canvas.setAttribute("data-testid", "signature-species-canvas");
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.position = "absolute";
        canvas.style.inset = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        host.appendChild(canvas);

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
        });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NeutralToneMapping;
        renderer.toneMappingExposure = 1.32;
        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(SIGNATURE_PORTRAIT_FOV_DEG, 1, 0.1, 40);
        const key = new THREE.DirectionalLight(0xffe2bd, 2.8);
        key.position.set(-2.2, 3.2, 2.8);
        const fill = new THREE.HemisphereLight(0xcfdcea, 0x3a2f22, 1.05);
        scene.add(key, fill);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const parsed = await loader.parseAsync(buffer, "");
        if (cancelled || !scene || !camera || !renderer) return;
        root = parsed.scene;
        root.traverse((object) => {
          const mesh = object as import("three").Mesh;
          const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
          for (const material of materials) {
            const std = material as import("three").MeshStandardMaterial;
            if ("metalness" in std) std.metalness = 0;
            if ("roughness" in std) std.roughness = Math.max(std.roughness ?? 0.55, 0.55);
            std.needsUpdate = true;
          }
        });
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        root.position.sub(center);
        const radius = Math.max(size.x, size.y, size.z, 0.001) / 2;
        root.scale.setScalar(1 / radius);
        scene.add(root);

        const resize = () => {
          if (!renderer || !camera || !canvas) return;
          const width = host.clientWidth || 72;
          const height = host.clientHeight || 72;
          renderer.setSize(width, height, false);
          camera.aspect = width / Math.max(height, 1);
          camera.updateProjectionMatrix();
        };
        resize();

        const framed = new THREE.Box3().setFromObject(root);
        const sphere = framed.getBoundingSphere(new THREE.Sphere());
        const framedCenter = framed.getCenter(new THREE.Vector3());
        let distance = signaturePortraitCameraDistance(sphere.radius, SIGNATURE_PORTRAIT_FOV_DEG, camera.aspect);
        const azimuth = specimenDefaultAzimuth(speciesId);
        const polar = THREE.MathUtils.degToRad(78);
        const placeCamera = (theta: number) => {
          if (!camera) return;
          const spherical = new THREE.Spherical(distance, polar, theta);
          camera.position.copy(framedCenter).add(new THREE.Vector3().setFromSpherical(spherical));
          camera.lookAt(framedCenter);
        };
        placeCamera(azimuth);
        renderer.render(scene, camera);
        if (!cancelled) setLive(true);

        const observer = new ResizeObserver(() => {
          resize();
          if (!camera) return;
          distance = signaturePortraitCameraDistance(sphere.radius, SIGNATURE_PORTRAIT_FOV_DEG, camera.aspect);
          placeCamera(azimuth);
          if (renderer && scene) renderer.render(scene, camera);
        });
        observer.observe(host);

        if (!reducedMotion) {
          let last = performance.now();
          let leaving = false;
          const tick = (now: number) => {
            if (cancelled || leaving || !renderer || !scene || !camera || document.hidden) {
              raf = 0;
              return;
            }
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;
            placeCamera(azimuth + now / 14000);
            renderer.render(scene, camera);
            raf = requestAnimationFrame(tick);
            void dt;
          };
          const resume = () => {
            if (cancelled || leaving || document.hidden || raf !== 0) return;
            last = performance.now();
            raf = requestAnimationFrame(tick);
          };
          const onVisibility = () => {
            resume();
          };
          // Stop the portrait loop before a full navigation tears the page down.
          // Leaving the SwiftShader frame loop running can stall the next load.
          const onLeave = () => {
            leaving = true;
            stop();
          };
          const onShow = () => {
            leaving = false;
            resume();
          };
          document.addEventListener("visibilitychange", onVisibility);
          window.addEventListener("beforeunload", onLeave);
          window.addEventListener("pageshow", onShow);
          raf = requestAnimationFrame(tick);
          return () => {
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("beforeunload", onLeave);
            window.removeEventListener("pageshow", onShow);
            observer.disconnect();
          };
        }

        return () => observer.disconnect();
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLive(false);
        }
      }
      return undefined;
    };

    let cleanupInner: (() => void) | undefined;
    void start().then((cleanup) => {
      cleanupInner = cleanup;
    });

    return () => {
      cancelled = true;
      cleanupInner?.();
      dispose();
    };
  }, [commonName, modelUrl, speciesId]);

  return (
    <div ref={hostRef} className="absolute inset-0 overflow-hidden rounded-full bg-[#0D1512]">
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt=""
        variant="thumb"
        className={`absolute inset-0 h-full w-full transition-opacity duration-200 ${live && !failed ? "opacity-0" : "opacity-100"}`}
      />
    </div>
  );
}
