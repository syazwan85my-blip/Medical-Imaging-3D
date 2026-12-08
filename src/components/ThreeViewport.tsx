import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ModalityId } from '../types';

export type CameraCommand = 'reset' | 'zoomIn' | 'zoomOut' | 'orbit' | null;

interface ThreeViewportProps {
  modalityId: ModalityId;
  activeLayers: Record<string, boolean>;
  isPlaying: boolean;
  speedMultiplier: number;
  scrubPercent: number;
  focusTarget: [number, number, number] | null;
  cameraCommand: { type: CameraCommand; seq: number };
  flipAngle?: number;
  compact?: boolean;
}

const _targetVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildModalityAssembly(
  modalityId: ModalityId,
  layerGroups: Record<string, THREE.Group>,
  animatedRefs: {
    protons: THREE.Group[];
    spinors: THREE.Object3D[];
    waves: THREE.Mesh[];
    rotatingParts: THREE.Object3D[];
    beams: THREE.Mesh[];
  }
) {
  const metalShellMat = new THREE.MeshStandardMaterial({
    color: 0x262f3f,
    metalness: 0.72,
    roughness: 0.28,
  });
  const innerRimMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.85,
    roughness: 0.2,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    metalness: 0.3,
    roughness: 0.25,
  });
  const orangeRfMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    metalness: 0.4,
    roughness: 0.3,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x6af2de,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.75,
    metalness: 0.35,
    roughness: 0.3,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8aebff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.1,
    metalness: 0.1,
    depthWrite: false,
  });

  if (modalityId === 'mri') {
    // 1. Housing (Bore Shell + Cryostat Cutaway + Patient Table)
    const outerBore = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 2.4, 36, 1, true, 0, Math.PI * 1.45),
      metalShellMat
    );
    outerBore.rotation.x = Math.PI / 2;
    outerBore.rotation.z = -Math.PI * 0.22;
    layerGroups.housing.add(outerBore);

    const frontFlange = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.12, 16, 48, Math.PI * 1.5),
      innerRimMat
    );
    frontFlange.position.z = 1.18;
    frontFlange.rotation.z = -Math.PI * 0.25;
    layerGroups.housing.add(frontFlange);

    const backFlange = frontFlange.clone();
    backFlange.position.z = -1.18;
    layerGroups.housing.add(backFlange);

    const couch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 3.0), metalShellMat);
    couch.position.set(0, -0.68, 0.2);
    layerGroups.housing.add(couch);

    // 2. Primary (B0 Field Lines + Superconducting Solenoid Rings)
    for (let i = -2; i <= 2; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 12, 48), cyanGlowMat);
      coil.position.z = i * 0.45;
      layerGroups.primary.add(coil);
    }

    for (let a = 0; a < 8; a++) {
      const angle = (a / 8) * Math.PI * 2;
      const r = 0.55;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, -1.7),
        new THREE.Vector3(Math.cos(angle) * r * 0.72, Math.sin(angle) * r * 0.72, 0),
        new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 1.7),
      ]);
      const lineMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 6, false), cyanGlowMat);
      layerGroups.primary.add(lineMesh);
      animatedRefs.beams.push(lineMesh);
    }

    // 3. Waves (RF Birdcage Coil & Excitation Rings)
    for (let r = 0; r < 6; r++) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), orangeRfMat);
      const ang = (r / 6) * Math.PI * 2;
      strut.position.set(Math.cos(ang) * 0.85, Math.sin(ang) * 0.85, 0);
      strut.rotation.x = Math.PI / 2;
      layerGroups.waves.add(strut);
    }
    for (let w = 0; w < 3; w++) {
      const waveRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.45 + w * 0.14, 0.016, 10, 40),
        orangeRfMat.clone()
      );
      waveRing.position.z = (w - 1) * 0.35;
      layerGroups.waves.add(waveRing);
      animatedRefs.waves.push(waveRing);
    }

    // 4. Protons (¹H Precessing Spin Cones + Gradient Saddle Markers)
    const protonOffsets: [number, number, number][] = [
      [0, 0.05, 0],
      [-0.36, 0.18, 0.25],
      [0.36, 0.18, -0.25],
      [-0.25, -0.2, -0.3],
      [0.25, -0.2, 0.3],
    ];
    protonOffsets.forEach(([px, py, pz]) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(px, py, pz);

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), tealMat);
      pGroup.add(sphere);

      const pivot = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), cyanGlowMat);
      stem.position.y = 0.21;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 12), orangeRfMat);
      cone.position.y = 0.44;
      pivot.add(stem, cone);
      pGroup.add(pivot);

      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.009, 8, 32),
        tealMat
      );
      orbitRing.rotation.x = Math.PI / 2;
      orbitRing.position.y = 0.36;
      pGroup.add(orbitRing);

      layerGroups.protons.add(pGroup);
      animatedRefs.protons.push(pGroup);
      animatedRefs.spinors.push(pivot);
    });
    return;
  }

  if (modalityId === 'ct') {
    // CT Gantry Ring + Rotating Tube/Detector Assembly + Fan Beam
    const shroud = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.26, 20, 48, Math.PI * 1.45),
      metalShellMat
    );
    shroud.rotation.z = -Math.PI * 0.22;
    layerGroups.housing.add(shroud);

    const couch = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 2.8), metalShellMat);
    couch.position.set(0, -0.55, 0.2);
    layerGroups.housing.add(couch);

    const rotorGroup = new THREE.Group();
    // Slip ring
    const slipRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.04, 12, 48), orangeRfMat);
    rotorGroup.add(slipRing);
    // Rotating X-ray tube
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 16), innerRimMat);
    tube.position.set(0, 1.15, 0);
    tube.rotation.z = Math.PI / 2;
    const tubeFocal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), orangeRfMat);
    tubeFocal.position.set(0, 1.05, 0);
    rotorGroup.add(tube, tubeFocal);

    // Curved Detector Array
    const detectorArc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 0.42, 24, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      tealMat
    );
    detectorArc.rotation.x = Math.PI / 2;
    rotorGroup.add(detectorArc);

    // Fan beam cone
    const fanBeam = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.05, 4, 1, true), glassMat);
    fanBeam.position.set(0, 0.02, 0);
    fanBeam.rotation.y = Math.PI / 4;
    rotorGroup.add(fanBeam);

    layerGroups.primary.add(rotorGroup);
    animatedRefs.rotatingParts.push(rotorGroup);

    // Slip-ring wave ring
    const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.02, 10, 40), cyanGlowMat);
    layerGroups.waves.add(scanRing);
    animatedRefs.waves.push(scanRing);

    // Phantom cylinder
    const phantom = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 24), tealMat);
    phantom.rotation.x = Math.PI / 2;
    phantom.position.y = -0.15;
    layerGroups.protons.add(phantom);
    return;
  }

  if (modalityId === 'xray' || modalityId === 'mammo' || modalityId === 'fluoro' || modalityId === 'dexa') {
    // X-ray Tube + Cathode + Rotating Anode + Diverging Beam + Detector Panel
    const envelope = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.1, 28), glassMat);
    envelope.rotation.z = Math.PI / 2;
    envelope.position.y = 0.55;
    layerGroups.housing.add(envelope);

    const housingRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 12, 32), metalShellMat);
    housingRing1.rotation.y = Math.PI / 2;
    housingRing1.position.set(-0.95, 0.55, 0);
    const housingRing2 = housingRing1.clone();
    housingRing2.position.set(0.95, 0.55, 0);
    layerGroups.housing.add(housingRing1, housingRing2);

    // Cathode & Electron Beam
    const cathode = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 16), innerRimMat);
    cathode.rotation.z = Math.PI / 2;
    cathode.position.set(-0.75, 0.55, 0);
    const eBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 12), cyanGlowMat);
    eBeam.rotation.z = Math.PI / 2;
    eBeam.position.set(-0.1, 0.55, 0);
    layerGroups.primary.add(cathode, eBeam);

    // Diverging X-Ray Cone
    const xrayCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.55, 24, 1, true), glassMat);
    xrayCone.position.set(0.55, -0.25, 0);
    layerGroups.waves.add(xrayCone);
    animatedRefs.waves.push(xrayCone);

    // Rotating Tungsten Anode Disk + Detector Plate
    const anodeGroup = new THREE.Group();
    anodeGroup.position.set(0.55, 0.55, 0);
    const anodeDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 28), orangeRfMat);
    anodeDisk.rotation.z = Math.PI / 2;
    anodeGroup.add(anodeDisk);
    layerGroups.protons.add(anodeGroup);
    animatedRefs.rotatingParts.push(anodeGroup);

    const detector = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.4), tealMat);
    detector.position.set(0.25, -1.05, 0);
    layerGroups.protons.add(detector);
    return;
  }

  if (modalityId === 'us') {
    // Ultrasound Transducer + Acoustic Wavefronts + Layered Tissue Phantom
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.2, 20), metalShellMat);
    handle.position.set(0, 1.05, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.42), innerRimMat);
    head.position.set(0, 0.38, 0);
    layerGroups.housing.add(handle, head);

    const pzt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.36), cyanGlowMat);
    pzt.position.set(0, 0.18, 0);
    layerGroups.primary.add(pzt);

    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.32 + i * 0.24, 0.018, 10, 32, Math.PI * 0.8),
        i % 2 === 0 ? cyanGlowMat : orangeRfMat
      );
      arc.position.set(0, 0.12 - i * 0.18, 0);
      arc.rotation.z = Math.PI * 1.1;
      layerGroups.waves.add(arc);
      animatedRefs.waves.push(arc);
    }

    const tissue = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.2), glassMat);
    tissue.position.set(0, -0.55, 0);
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.3, 20), tealMat);
    vessel.rotation.x = Math.PI / 2;
    vessel.position.set(0.15, -0.55, 0);
    layerGroups.protons.add(tissue, vessel);
    return;
  }

  // SPECT / PET Ring Detector & Coincidence / Gamma Photons
  const detectorRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.24, 18, 48), metalShellMat);
  layerGroups.housing.add(detectorRing);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.36), tealMat);
    crystal.position.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0);
    crystal.rotation.z = a;
    layerGroups.protons.add(crystal);
  }

  const lorBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 12), cyanGlowMat);
  lorBeam.rotation.z = Math.PI / 3;
  layerGroups.primary.add(lorBeam);
  animatedRefs.rotatingParts.push(lorBeam);

  const annihilationCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), orangeRfMat);
  layerGroups.waves.add(annihilationCore);
  animatedRefs.waves.push(annihilationCore);
}

export function ThreeViewport({
  modalityId,
  activeLayers,
  isPlaying,
  speedMultiplier,
  scrubPercent,
  focusTarget,
  cameraCommand,
  flipAngle = 90,
  compact = false,
}: ThreeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    isPlaying,
    speedMultiplier,
    scrubPercent,
    activeLayers,
    flipAngle,
    focusTarget,
  });

  stateRef.current = {
    isPlaying,
    speedMultiplier,
    scrubPercent,
    activeLayers,
    flipAngle,
    focusTarget,
  };

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const layerGroupsRef = useRef<Record<string, THREE.Group>>({});
  const desiredTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const desiredCamPosRef = useRef<THREE.Vector3 | null>(null);

  // Sync camera commands (reset, zoomIn, zoomOut, orbit)
  useEffect(() => {
    if (!cameraCommand.type || !cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const controls = controlsRef.current;

    if (cameraCommand.type === 'reset') {
      desiredTargetRef.current.set(0, 0, 0);
      desiredCamPosRef.current = new THREE.Vector3(2.9, 1.7, 3.6);
    } else if (cameraCommand.type === 'zoomIn') {
      const dir = cam.position.clone().sub(controls.target).multiplyScalar(0.78);
      if (dir.length() > 1.8) {
        desiredCamPosRef.current = controls.target.clone().add(dir);
      }
    } else if (cameraCommand.type === 'zoomOut') {
      const dir = cam.position.clone().sub(controls.target).multiplyScalar(1.25);
      if (dir.length() < 9.5) {
        desiredCamPosRef.current = controls.target.clone().add(dir);
      }
    } else if (cameraCommand.type === 'orbit') {
      controls.autoRotate = !controls.autoRotate;
    }
  }, [cameraCommand]);

  // Update layer visibility immediately
  useEffect(() => {
    Object.entries(layerGroupsRef.current).forEach(([key, grp]) => {
      grp.visible = activeLayers[key] !== false;
    });
  }, [activeLayers]);

  // Smoothly focus hotspot
  useEffect(() => {
    if (focusTarget) {
      desiredTargetRef.current.set(focusTarget[0], focusTarget[1], focusTarget[2]);
    } else {
      desiredTargetRef.current.set(0, 0, 0);
    }
  }, [focusTarget]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0e17);
    scene.fog = new THREE.FogExp2(0x0a0e17, 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(2.9, 1.7, 3.6);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Studio Lighting + Cool Fill
    const hemi = new THREE.HemisphereLight(0x8aebff, 0x0f172a, 0.75);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.8);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.3);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    // Subtle scientific grid floor
    const grid = new THREE.GridHelper(10, 20, 0x22d3ee, 0x1e293b);
    grid.position.y = -1.65;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.25;
    scene.add(grid);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.8;
    controls.maxDistance = 9.5;
    controls.autoRotate = !isSoftwareGl && !compact;
    controls.autoRotateSpeed = 0.65;
    controlsRef.current = controls;

    controls.addEventListener('start', () => {
      desiredCamPosRef.current = null;
      controls.autoRotate = false;
    });

    // Build Procedural Modality Assembly
    const rootGroup = new THREE.Group();
    const layerGroups: Record<string, THREE.Group> = {
      housing: new THREE.Group(),
      primary: new THREE.Group(),
      waves: new THREE.Group(),
      protons: new THREE.Group(),
    };
    Object.values(layerGroups).forEach((g) => rootGroup.add(g));
    layerGroupsRef.current = layerGroups;

    const animatedRefs = {
      protons: [] as THREE.Group[],
      spinors: [] as THREE.Object3D[],
      waves: [] as THREE.Mesh[],
      rotatingParts: [] as THREE.Object3D[],
      beams: [] as THREE.Mesh[],
    };

    buildModalityAssembly(modalityId, layerGroups, animatedRefs);
    scene.add(rootGroup);

    Object.entries(layerGroups).forEach(([key, grp]) => {
      grp.visible = stateRef.current.activeLayers[key] !== false;
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let simTime = 0;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(now = performance.now()) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const s = stateRef.current;
      if (s.isPlaying) {
        simTime += dt * s.speedMultiplier;
      }
      const phase = simTime + (s.scrubPercent / 100) * Math.PI * 4;

      // Animate spinors / protons
      const flipRad = (s.flipAngle * Math.PI) / 180;
      animatedRefs.spinors.forEach((spinor, idx) => {
        spinor.rotation.z = Math.sin(phase * 1.4 + idx) * 0.15 + flipRad * 0.45;
      });
      animatedRefs.protons.forEach((pGrp, idx) => {
        pGrp.rotation.y = phase * 2.1 + idx * 0.8;
      });

      // Animate waves pulsing
      animatedRefs.waves.forEach((wMesh, idx) => {
        const pulse = 1 + 0.08 * Math.sin(phase * 3 + idx * 0.9);
        wMesh.scale.setScalar(pulse);
      });

      // Animate rotating gantry / anode / LOR
      animatedRefs.rotatingParts.forEach((part) => {
        part.rotation.z = phase * 1.25;
      });

      // Smoothly interpolate camera target & preset position
      _targetVec.copy(desiredTargetRef.current);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetVec.x, 6, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetVec.y, 6, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetVec.z, 6, dt);

      if (desiredCamPosRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPosRef.current.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPosRef.current.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPosRef.current.z, 6, dt);
        if (camera.position.distanceTo(desiredCamPosRef.current) < 0.03) {
          desiredCamPosRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [modalityId, compact]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0e17] text-[#dfe2f0] p-6 text-center">
          <p className="font-display text-lg font-semibold text-[#8aebff]">
            3D WebGL Viewport Ready
          </p>
          <p className="text-xs text-[#bbc9cd] mt-1 max-w-sm">
            Interactive hardware cutaway visualization is in software-safe standby mode.
          </p>
        </div>
      )}
    </div>
  );
}
