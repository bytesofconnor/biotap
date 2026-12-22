"use client";

import * as React from "react";
import * as THREE from "three";

export interface HeroGlobeThreeProps {
  /** Square or container-fit pixel size; defaults to filling its parent container. */
  className?: string;
  /** Optional equirectangular Earth texture URL; falls back to instant procedural biome Earth. */
  textureUrl?: string;
  /** Initial longitude facing camera in degrees (default: 15°E — Africa/Europe/Indian Ocean). */
  initialLongitudeDeg?: number;
  /** Initial axial tilt / latitude bias in degrees (default: 16°N). */
  initialLatitudeDeg?: number;
  /** Show subtle brass latitude/longitude graticule lines that shimmer on drag. */
  showGraticule?: boolean;
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** 0–1 drag inertia; higher values coast longer after a spin. */
  inertiaSensitivity?: number;
}

// ---------------------------------------------------------------------------
// Custom GLSL Shaders — Planet Surface & Fresnel Atmospheric Scattering Halo
// ---------------------------------------------------------------------------

const PLANET_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PLANET_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAlbedoMap;
  uniform sampler2D uOceanMask;
  uniform vec3 uSunDir;
  uniform float uGraticuleOpacity;
  uniform float uDragShimmer;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;
  varying vec3 vLocalPos;

  const float PI = 3.14159265359;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    vec3 L = normalize(uSunDir);

    vec3 albedo = texture2D(uAlbedoMap, vUv).rgb;
    float ocean = texture2D(uOceanMask, vUv).r;

    // Smooth day / twilight / night terminator
    float ndl = dot(N, L);
    float dayFactor = smoothstep(-0.18, 0.32, ndl);
    float diffuse = max(ndl, 0.0);

    // Subtle warm golden twilight scattering right along the terminator band
    float twilight = exp(-pow((ndl + 0.02) * 5.2, 2.0));
    vec3 twilightTint = vec3(0.94, 0.62, 0.32) * twilight * 0.24;

    // Deep-slate ambient on the night hemisphere so continents remain softly legible
    vec3 nightBase = albedo * vec3(0.11, 0.16, 0.24);
    vec3 dayColor = albedo * (0.26 + 0.88 * diffuse);
    vec3 color = mix(nightBase, dayColor, dayFactor) + twilightTint;

    // Blinn-Phong ocean specular sheen (strictly masked to ocean pixels)
    vec3 H = normalize(L + V);
    float specAngle = max(dot(N, H), 0.0);
    float spec = pow(specAngle, 42.0) * ocean * smoothstep(0.0, 0.25, ndl);
    color += vec3(0.68, 0.86, 1.0) * spec * 0.38;

    // Subtle brass latitude/longitude graticule (Equator, Tropics, Polar Circles + 30° meridians)
    if (uGraticuleOpacity > 0.001) {
      vec3 p = normalize(vLocalPos);
      float latDeg = degrees(asin(clamp(p.y, -1.0, 1.0)));
      float lonDeg = degrees(atan(p.z, p.x));

      float dLat = fwidth(latDeg);
      float dLon = fwidth(lonDeg);

      float eqLine = 1.0 - smoothstep(0.0, max(dLat * 1.35, 0.35), abs(latDeg));
      float tropicLine = 1.0 - smoothstep(0.0, max(dLat * 1.15, 0.30), abs(abs(latDeg) - 23.5));
      float aridLine = 1.0 - smoothstep(0.0, max(dLat * 1.05, 0.28), abs(abs(latDeg) - 30.0));
      float polarLine = 1.0 - smoothstep(0.0, max(dLat * 1.15, 0.30), abs(abs(latDeg) - 66.5));

      float lonMod = abs(mod(lonDeg + 15.0, 30.0) - 15.0);
      float lonLine = (1.0 - smoothstep(0.0, max(dLon * 1.1, 0.35), lonMod)) * smoothstep(82.0, 68.0, abs(latDeg));

      float grid = max(eqLine * 0.85, max(max(tropicLine * 0.55, aridLine * 0.32), max(polarLine * 0.45, lonLine * 0.28)));
      float fresnelShimmer = 0.55 + 0.45 * pow(1.0 - max(dot(N, V), 0.0), 1.6);
      vec3 brassColor = vec3(0.941, 0.702, 0.353); // #f0b35a
      color = mix(color, brassColor, grid * uGraticuleOpacity * fresnelShimmer * (1.0 + uDragShimmer * 0.65));
    }

    // Inner-limb Rayleigh atmospheric blue scattering
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
    float sunRim = 0.38 + 0.62 * smoothstep(-0.25, 0.45, ndl);
    color += vec3(0.373, 0.659, 0.902) * fresnel * sunRim * 0.52; // #5fa8e6

    gl_FragColor = vec4(color, 1.0);
  }
`;

const ATMO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;

  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    // Back-face normals point outward; viewDir points from fragment toward camera
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    vec3 L = normalize(uSunDir);

    // For a BackSide sphere, dot(N, V) is negative; magnitude is 0 at outer limb and increases inward
    float edge = clamp(-dot(N, V), 0.0, 1.0);

    // Smooth bell-to-zero falloff so alpha reaches exact 0.0 well inside the outer silhouette (zero oval clip)
    float outerFade = smoothstep(0.04, 0.42, edge);
    float halo = pow(outerFade, 2.8) * 0.72;

    float sunSide = 0.42 + 0.58 * smoothstep(-0.35, 0.55, dot(N, L));
    vec3 skyColor = mix(vec3(0.24, 0.52, 0.84), vec3(0.45, 0.76, 0.96), sunSide);

    gl_FragColor = vec4(skyColor * halo * sunSide, halo * sunSide);
  }
`;

// ---------------------------------------------------------------------------
// Instant Procedural Biome-Accurate Earth Texture Generator (Zero Network I/O)
// Renders recognizable continental masses + latitude biome palette + ocean mask
// ---------------------------------------------------------------------------

interface ContinentPoly {
  pts: [number, number][]; // [lonDeg, latDeg]
}

// Compact simplified continental silhouettes (lon, lat) for crisp instant Earth rendering
const CONTINENTS: ContinentPoly[] = [
  // North America
  { pts: [[-166,65],[-148,70],[-124,70],[-96,68],[-82,63],[-64,60],[-56,52],[-66,44],[-76,35],[-81,25],[-88,21],[-97,22],[-105,20],[-112,28],[-122,38],[-126,49],[-138,59],[-156,58]] },
  // Greenland
  { pts: [[-52,60],[-42,65],[-22,72],[-18,80],[-42,83],[-64,76],[-54,67]] },
  // South America
  { pts: [[-78,9],[-68,11],[-50,2],[-35,-6],[-38,-15],[-42,-23],[-54,-34],[-65,-42],[-69,-55],[-74,-48],[-71,-30],[-80,-5],[-79,3]] },
  // Europe
  { pts: [[-9,37],[-9,43],[-2,48],[4,53],[10,56],[6,61],[18,69],[32,70],[48,67],[56,58],[46,48],[38,44],[26,41],[16,40],[12,44],[4,43],[-4,36]] },
  // Africa
  { pts: [[-17,15],[-12,28],[-5,35],[10,37],[25,31],[33,31],[42,12],[51,11],[41,-2],[40,-15],[34,-26],[20,-35],[15,-28],[12,-12],[9,4],[-6,5],[-15,10]] },
  // Madagascar
  { pts: [[44,-25],[47,-25],[50,-14],[48,-12],[44,-18]] },
  // Asia
  { pts: [[36,36],[46,48],[56,58],[62,68],[88,73],[118,73],[146,70],[170,66],[162,56],[142,52],[132,42],[122,38],[120,24],[108,18],[102,8],[98,16],[88,22],[78,8],[68,23],[58,25],[48,30],[36,32]] },
  // Japan
  { pts: [[130,31],[136,34],[141,38],[144,44],[141,44],[138,38],[131,34]] },
  // Maritime SE Asia (Sumatra, Borneo, New Guinea)
  { pts: [[96,5],[105,-6],[102,-5],[95,3]] },
  { pts: [[109,1],[118,5],[117,-3],[111,-3]] },
  { pts: [[132,-2],[141,-3],[150,-10],[142,-9],[134,-5]] },
  // Australia
  { pts: [[114,-22],[122,-17],[131,-12],[136,-12],[142,-11],[146,-19],[153,-28],[148,-38],[138,-35],[128,-32],[115,-34],[113,-26]] },
  // New Zealand
  { pts: [[167,-46],[174,-41],[178,-37],[175,-35],[171,-42]] },
  // Antarctica
  { pts: [[-180,-74],[-140,-75],[-95,-73],[-60,-64],[-40,-72],[0,-70],[45,-68],[95,-67],[145,-68],[180,-74],[180,-90],[-180,-90]] },
];

function createProceduralEarthTextures(width: number, height: number): {
  albedo: THREE.CanvasTexture;
  oceanMask: THREE.CanvasTexture;
} {
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext("2d")!;

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mctx = maskCanvas.getContext("2d")!;

  // 1. Deep bathymetric ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0.0, "#10283d");
  oceanGrad.addColorStop(0.18, "#0b223a");
  oceanGrad.addColorStop(0.5, "#092944");
  oceanGrad.addColorStop(0.82, "#0b223a");
  oceanGrad.addColorStop(1.0, "#10283d");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle bathymetric shelf texture
  ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
  for (let i = 0; i < 42; i++) {
    const x = ((i * 197) % width);
    const y = ((i * 89) % height);
    const rx = 28 + (i % 5) * 18;
    const ry = 10 + (i % 4) * 9;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ocean mask starts fully ocean (white)
  mctx.fillStyle = "#ffffff";
  mctx.fillRect(0, 0, width, height);

  const lonToX = (lon: number) => ((lon + 180) / 360) * width;
  const latToY = (lat: number) => ((90 - lat) / 180) * height;

  // 2. Biome latitude gradient for land masses
  const biomeGrad = ctx.createLinearGradient(0, 0, 0, height);
  biomeGrad.addColorStop(0.0, "#dce8f5");  // Arctic ice
  biomeGrad.addColorStop(0.13, "#7fa390"); // Boreal tundra
  biomeGrad.addColorStop(0.24, "#2d5a42"); // Northern temperate forest
  biomeGrad.addColorStop(0.34, "#a68a57"); // 30°N arid desert belt
  biomeGrad.addColorStop(0.45, "#24663c"); // Equatorial rainforest
  biomeGrad.addColorStop(0.55, "#216138"); // Equatorial rainforest
  biomeGrad.addColorStop(0.66, "#9e8150"); // 30°S arid belt
  biomeGrad.addColorStop(0.78, "#355d47"); // Southern temperate
  biomeGrad.addColorStop(0.90, "#cddced"); // Antarctic shelf
  biomeGrad.addColorStop(1.0, "#e6eff8");  // South pole ice

  // Draw continents on both albedo and ocean mask
  for (const poly of CONTINENTS) {
    const drawPoly = (target: CanvasRenderingContext2D) => {
      target.beginPath();
      poly.pts.forEach(([lon, lat], idx) => {
        const x = lonToX(lon);
        const y = latToY(lat);
        if (idx === 0) target.moveTo(x, y);
        else target.lineTo(x, y);
      });
      target.closePath();
    };

    // Subtle shallow coastal shelf halo before land fill
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = Math.max(3, width * 0.0045);
    ctx.lineJoin = "round";
    drawPoly(ctx);
    ctx.stroke();

    ctx.fillStyle = biomeGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(240, 179, 90, 0.16)";
    ctx.lineWidth = Math.max(1, width * 0.0012);
    ctx.stroke();
    ctx.restore();

    // Mask out land on oceanMask (black = matte land)
    mctx.fillStyle = "#000000";
    drawPoly(mctx);
    mctx.fill();
  }

  // Soft polar sea-ice shimmer
  const northCap = ctx.createLinearGradient(0, 0, 0, height * 0.09);
  northCap.addColorStop(0, "rgba(226, 238, 252, 0.85)");
  northCap.addColorStop(1, "rgba(226, 238, 252, 0)");
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, width, height * 0.09);

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 4;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;

  const oceanMask = new THREE.CanvasTexture(maskCanvas);
  oceanMask.wrapS = THREE.RepeatWrapping;
  oceanMask.wrapT = THREE.ClampToEdgeWrapping;

  return { albedo, oceanMask };
}

// ---------------------------------------------------------------------------
// Graceful Fallback when WebGL is unavailable
// ---------------------------------------------------------------------------

function GlobeFallbackSvg({ ariaLabel }: { ariaLabel: string }) {
  return (
    <svg
      viewBox="0 0 220 220"
      className="h-full w-full"
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <radialGradient id="hg-fb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor="#5fa8e6" stopOpacity="0.28" />
          <stop offset="86%" stopColor="#5fa8e6" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#00000f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hg-fb-earth" cx="38%" cy="36%" r="65%">
          <stop offset="0%" stopColor="#1b4d6e" />
          <stop offset="62%" stopColor="#0c263b" />
          <stop offset="100%" stopColor="#06111c" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="110" r="106" fill="url(#hg-fb-halo)" />
      <circle cx="110" cy="110" r="82" fill="url(#hg-fb-earth)" stroke="#f0b35a" strokeOpacity="0.45" strokeWidth="1.2" />
      <ellipse cx="110" cy="110" rx="38" ry="81" fill="none" stroke="#f0b35a" strokeOpacity="0.22" strokeWidth="0.9" />
      <path d="M30 110H190" stroke="#4ade80" strokeOpacity="0.38" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M78 74C96 64 128 70 136 92C142 108 130 134 114 148C100 136 92 118 82 104C74 92 70 80 78 74Z" fill="#4ade80" fillOpacity="0.24" stroke="#4ade80" strokeOpacity="0.55" strokeWidth="1.2" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main Component — 60fps Three.js Interactive Hero Globe
// ---------------------------------------------------------------------------

export function HeroGlobeThree({
  className = "h-64 w-64",
  textureUrl,
  initialLongitudeDeg = 18,
  initialLatitudeDeg = 14,
  showGraticule = true,
  ariaLabel = "Interactive 3D Earth globe — drag or use arrow keys to spin",
  inertiaSensitivity = 0.7,
}: HeroGlobeThreeProps) {
  const inertiaRef = React.useRef(inertiaSensitivity);
  React.useEffect(() => {
    inertiaRef.current = inertiaSensitivity;
  }, [inertiaSensitivity]);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = React.useState(false);

  // Mutable interaction state kept outside React renders for strict 60fps
  const spinStateRef = React.useRef({
    rotY: THREE.MathUtils.degToRad(-initialLongitudeDeg - 90),
    rotX: THREE.MathUtils.degToRad(initialLatitudeDeg),
    velY: 0,
    velX: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dragShimmer: 0,
  });

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    while (container.firstChild) container.removeChild(container.firstChild);
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0, 3.85);

    const sunDir = new THREE.Vector3(-0.72, 0.34, 0.60).normalize();
    const isSmallScreen = window.innerWidth < 640;
    const { albedo, oceanMask } = createProceduralEarthTextures(
      isSmallScreen ? 1024 : 2048,
      isSmallScreen ? 512 : 1024
    );

    let customTexture: THREE.Texture | null = null;
    const planetGeo = new THREE.SphereGeometry(1, isSmallScreen ? 44 : 64, isSmallScreen ? 32 : 48);
    const planetUniforms = {
      uAlbedoMap: { value: albedo as THREE.Texture },
      uOceanMask: { value: oceanMask },
      uSunDir: { value: sunDir },
      uGraticuleOpacity: { value: showGraticule ? 0.34 : 0.0 },
      uDragShimmer: { value: 0.0 },
    };

    const planetMat = new THREE.ShaderMaterial({
      vertexShader: PLANET_VERTEX_SHADER,
      fragmentShader: PLANET_FRAGMENT_SHADER,
      uniforms: planetUniforms,
    });

    if (textureUrl) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        textureUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          customTexture = tex;
          planetUniforms.uAlbedoMap.value = tex;
        },
        undefined,
        () => {
          // Keep procedural Earth cleanly on network error
        }
      );
    }

    const globeGroup = new THREE.Group();
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);
    globeGroup.add(planetMesh);
    scene.add(globeGroup);

    // Outer Fresnel atmospheric scattering halo (BackSide shell, additive, zero hard clip)
    const atmoGeo = new THREE.SphereGeometry(1.16, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERTEX_SHADER,
      fragmentShader: ATMO_FRAGMENT_SHADER,
      uniforms: { uSunDir: { value: sunDir } },
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Visibility & reduced-motion gating
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isVisible = true;
    let isDocHidden = document.hidden;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !isDocHidden && rafId === null) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      if (!isDocHidden && isVisible && rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // WebGL context-loss recovery
    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    const onContextRestored = () => {
      lastTime = performance.now();
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    // Pointer-drag inertia
    const s = spinStateRef.current;
    const onPointerDown = (e: PointerEvent) => {
      s.dragging = true;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.velX = 0;
      s.velY = 0;
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!s.dragging) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      const sensitivity = 0.0068;
      s.rotY += dx * sensitivity;
      s.rotX = THREE.MathUtils.clamp(s.rotX + dy * sensitivity, -1.15, 1.15);
      s.velY = dx * sensitivity * 60;
      s.velX = dy * sensitivity * 60;
      s.dragShimmer = Math.min(1.0, s.dragShimmer + 0.14);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!s.dragging) return;
      s.dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    const tick = (now: number) => {
      if (!isVisible || isDocHidden) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!s.dragging) {
        // Frame-rate independent exponential damping
        const damping = Math.pow(0.012 + (1 - inertiaRef.current) * 0.08, dt);
        s.velY *= damping;
        s.velX *= damping;
        s.rotY += s.velY * dt + (reducedMotion ? 0 : 0.075 * dt);
        s.rotX = THREE.MathUtils.clamp(s.rotX + s.velX * dt, -1.15, 1.15);
        s.dragShimmer = Math.max(0, s.dragShimmer - dt * 1.8);
      }

      globeGroup.rotation.y = s.rotY;
      globeGroup.rotation.x = s.rotX;
      planetUniforms.uDragShimmer.value = s.dragShimmer;

      renderer.render(scene, camera);

      // If reduced-motion and settled, pause RAF until user interacts
      const settled = reducedMotion && !s.dragging && Math.abs(s.velY) < 0.002 && Math.abs(s.velX) < 0.002;
      if (!settled) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    rafId = requestAnimationFrame(tick);
    (container as HTMLDivElement & { __restartHero?: () => void }).__restartHero = () => {
      if (rafId === null && isVisible && !isDocHidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);

      planetGeo.dispose();
      planetMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      albedo.dispose();
      oceanMask.dispose();
      customTexture?.dispose();
      renderer.dispose();
    };
  }, [textureUrl, showGraticule]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const s = spinStateRef.current;
    const step = 0.22;
    const restart = (containerRef.current as HTMLDivElement & { __restartHero?: () => void } | null)?.__restartHero;
    restart?.();
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      s.velY -= step * 6;
      s.dragShimmer = 0.7;
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      s.velY += step * 6;
      s.dragShimmer = 0.7;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      s.velX -= step * 4;
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      s.velX += step * 4;
    }
  };

  return (
    <div
      ref={containerRef}
      role="img"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`relative select-none outline-none focus-visible:ring-2 focus-visible:ring-[#f0b35a]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#00000f] rounded-full ${className}`}
    >
      {webglFailed ? <GlobeFallbackSvg ariaLabel={ariaLabel} /> : null}
    </div>
  );
}

export default HeroGlobeThree;
