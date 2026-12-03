import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BOARD_SURFACE_Y,
  findNearestTerminal,
  findValidAnchorHole,
  getComponentPins,
  getStripHoles,
  getTerminal,
  TerminalPoint,
} from '../data/breadboardLayout';
import {
  CameraPreset,
  ComponentPaletteItem,
  DmmProbeState,
  InstrumentState,
  InteractionTool,
  JumperWire,
  PlacedComponent,
  RotationDeg,
  SimulationResult,
  TerminalId,
} from '../types/lab';
import {
  buildBenchtopInstruments,
  buildComponentMesh,
  buildDmmProbeMesh,
  buildJumperWireMesh,
  buildTrainerBoardAssembly,
  createSharedMaterials,
  SharedMaterials,
} from './componentModels';
import {
  createBreadboardSilkscreenTexture,
  createContactShadowTexture,
  createEsdMatTexture,
  createTrainerDeckTexture,
  renderOscilloscopeScreenCanvas,
  renderPowerSupplyScreenCanvas,
} from './proceduralTextures';

interface LabViewport3DProps {
  components: PlacedComponent[];
  wires: JumperWire[];
  simulation: SimulationResult;
  instruments: InstrumentState;
  tool: InteractionTool;
  wireColor: string;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  draggingPaletteItem: ComponentPaletteItem | null;
  placementRotation: RotationDeg;
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;
  showStripHighlight: boolean;
  dmmProbes: DmmProbeState;
  nextProbeColor: 'red' | 'black';
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onDropPaletteComponent: (item: ComponentPaletteItem, anchorHole: string, rotation: RotationDeg) => void;
  onMoveComponent: (id: string, newAnchorHole: string) => void;
  onAddWire: (from: TerminalId, to: TerminalId, color: string) => void;
  onPlaceDmmProbe: (terminalId: TerminalId) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  workbench: { pos: [0, 11.2, 11.8], target: [0, 0.7, -1.2] },
  top: { pos: [0, 14.5, 2.2], target: [0, 0.5, 0.0] },
  closeup: { pos: [0.5, 6.2, 6.2], target: [0, 0.65, 0.35] },
  instruments: { pos: [0, 6.4, 2.8], target: [0, 1.8, -7.6] },
};

// Module-scope reusable scratch objects (zero GC in render/pointer loops)
const _mouseNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_SURFACE_Y);
const _planeHit = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetCtrlPos = new THREE.Vector3();

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m.userData?.disposeMap && 'map' in m) {
          const map = (m as THREE.MeshBasicMaterial).map;
          if (map) map.dispose();
        }
        if (m.userData?.disposable === true) {
          m.dispose();
        }
      });
    }
  });
}

export const LabViewport3D: React.FC<LabViewport3DProps> = ({
  components,
  wires,
  simulation,
  instruments,
  tool,
  wireColor,
  selectedComponentId,
  selectedWireId,
  draggingPaletteItem,
  placementRotation,
  cameraPreset,
  cameraPresetNonce,
  showStripHighlight,
  dmmProbes,
  nextProbeColor,
  onSelectComponent,
  onSelectWire,
  onDropPaletteComponent,
  onMoveComponent,
  onAddWire,
  onPlaceDmmProbe,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Hover & wire drawing HUD readout (lightweight corner coordinate probe)
  const [hoverInfo, setHoverInfo] = useState<{
    label: string;
    voltageText?: string;
    wireStartLabel?: string;
  } | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  // Mutable refs so the single WebGL lifecycle never tears down on React state updates
  const propsRef = useRef({
    components,
    wires,
    simulation,
    instruments,
    tool,
    wireColor,
    selectedComponentId,
    selectedWireId,
    draggingPaletteItem,
    placementRotation,
    showStripHighlight,
    dmmProbes,
    nextProbeColor,
    onSelectComponent,
    onSelectWire,
    onDropPaletteComponent,
    onMoveComponent,
    onAddWire,
    onPlaceDmmProbe,
  });
  propsRef.current = {
    components,
    wires,
    simulation,
    instruments,
    tool,
    wireColor,
    selectedComponentId,
    selectedWireId,
    draggingPaletteItem,
    placementRotation,
    showStripHighlight,
    dmmProbes,
    nextProbeColor,
    onSelectComponent,
    onSelectWire,
    onDropPaletteComponent,
    onMoveComponent,
    onAddWire,
    onPlaceDmmProbe,
  };

  // Three.js scene references
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    mats: SharedMaterials;
    componentsGroup: THREE.Group;
    wiresGroup: THREE.Group;
    probesGroup: THREE.Group;
    ghostGroup: THREE.Group;
    highlightGroup: THREE.Group;
    wirePreviewGroup: THREE.Group;
    postMeshes: THREE.Mesh[];
    powerLedMat: THREE.MeshStandardMaterial;
    scopeCanvas: HTMLCanvasElement;
    scopeTex: THREE.CanvasTexture;
    psuCanvas: HTMLCanvasElement;
    psuTex: THREE.CanvasTexture;
    requestRender: () => void;
    transitionActive: boolean;
    wireStartTerminal: TerminalId | null;
    draggingExistingId: string | null;
    draggingExistingMoved: boolean;
    pointerDownPos: { x: number; y: number };
    updateGhost: (item: ComponentPaletteItem | null, anchorHole: string | null, rot: RotationDeg) => void;
    updateStripHighlights: (term: TerminalPoint | null) => void;
    updateWirePreview: (fromId: TerminalId | null, toPos: THREE.Vector3 | null) => void;
  } | null>(null);

  // 1. Initialize WebGL Scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x0b1019;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.018);

    // Studio reflection environment via RoomEnvironment (all devices)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.position.set(...CAMERA_PRESETS.workbench.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.workbench.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = 0.08;

    // 3-Point Warm/Cool Studio Lab Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    keyLight.position.set(7.5, 14, 9.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-9, 8, -11);
    scene.add(rimLight);

    // Procedural textures & shared materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createSharedMaterials(isSoftwareGl);
    const { map: esdMap, bumpMap: esdBump } = createEsdMatTexture(maxAniso);
    const deckTex = createTrainerDeckTexture(maxAniso);
    const breadboardTex = createBreadboardSilkscreenTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    // Workbench Tabletop + ESD Anti-Static Mat
    const tableMesh = new THREE.Mesh(
      new THREE.BoxGeometry(46, 0.6, 34),
      new THREE.MeshStandardMaterial({ color: 0x131924, roughness: 0.78, metalness: 0.08 })
    );
    tableMesh.position.set(0, -0.35, -2.5);
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const esdMat = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.06, 17.5),
      new THREE.MeshStandardMaterial({
        map: esdMap,
        bumpMap: esdBump,
        bumpScale: 0.015,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    esdMat.position.set(0, -0.025, -2.6);
    esdMat.receiveShadow = true;
    scene.add(esdMat);

    // Dynamic Live 3D Instrument Screen Canvases
    const scopeCanvas = document.createElement('canvas');
    scopeCanvas.width = 512;
    scopeCanvas.height = 320;
    const scopeTex = new THREE.CanvasTexture(scopeCanvas);
    scopeTex.colorSpace = THREE.SRGBColorSpace;
    scopeTex.anisotropy = maxAniso;

    const psuCanvas = document.createElement('canvas');
    psuCanvas.width = 640;
    psuCanvas.height = 148;
    const psuTex = new THREE.CanvasTexture(psuCanvas);
    psuTex.colorSpace = THREE.SRGBColorSpace;
    psuTex.anisotropy = maxAniso;

    // Trainer Board + Solderless Breadboard Assembly
    const trainer = buildTrainerBoardAssembly(mats, deckTex, breadboardTex, contactShadowTex);
    scene.add(trainer.group);

    // Benchtop Oscilloscope & Power/Signal Unit
    const benchInstruments = buildBenchtopInstruments(mats, scopeTex, psuTex, contactShadowTex);
    scene.add(benchInstruments);

    // Dynamic scene layers
    const componentsGroup = new THREE.Group();
    const wiresGroup = new THREE.Group();
    const probesGroup = new THREE.Group();
    const ghostGroup = new THREE.Group();
    const highlightGroup = new THREE.Group();
    const wirePreviewGroup = new THREE.Group();
    scene.add(componentsGroup, wiresGroup, probesGroup, ghostGroup, highlightGroup, wirePreviewGroup);

    // Coalesced on-demand renderer with software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastClock = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastClock) / 1000));
        lastClock = now;

        const ctx = threeRef.current;
        let stillMoving = false;

        if (ctx && ctx.transitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetCtrlPos);
            ctx.transitionActive = false;
          } else {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCtrlPos.x, lambda, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCtrlPos.y, lambda, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCtrlPos.z, lambda, dt);

            if (
              camera.position.distanceTo(_targetCamPos) < 0.03 &&
              controls.target.distanceTo(_targetCtrlPos) < 0.03
            ) {
              ctx.transitionActive = false;
            } else {
              stillMoving = true;
            }
          }
        }

        if (controls.enableDamping) {
          const prevCam = camera.position.clone();
          controls.update();
          if (prevCam.distanceToSquared(camera.position) > 1e-6) {
            stillMoving = true;
          }
        } else {
          controls.update();
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel scripted camera transition when user interacts manually
    controls.addEventListener('start', () => {
      if (threeRef.current) threeRef.current.transitionActive = false;
    });
    controls.addEventListener('change', requestRender);

    // Helper: Update 3D Ghost Preview for drag/placement
    const updateGhost = (item: ComponentPaletteItem | null, anchorHole: string | null, rot: RotationDeg) => {
      while (ghostGroup.children.length > 0) {
        const c = ghostGroup.children.pop()!;
        disposeObject3D(c);
      }
      if (item && anchorHole) {
        const tempComp: PlacedComponent = {
          id: 'ghost',
          kind: item.kind,
          label: item.name,
          value: item.value,
          valueLabel: item.valueLabel,
          anchorHole,
          span: item.span,
          rotation: rot,
        };
        const ghostMesh = buildComponentMesh(tempComp, mats, { isGhost: true });
        if (ghostMesh) ghostGroup.add(ghostMesh);
      }
      requestRender();
    };

    // Helper: Highlight electrically connected breadboard strip holes on hover
    const highlightGeo = new THREE.RingGeometry(0.095, 0.138, 16);
    highlightGeo.rotateX(-Math.PI / 2);
    const highlightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    const highlightPrimaryMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });

    const updateStripHighlights = (term: TerminalPoint | null) => {
      while (highlightGroup.children.length > 0) {
        highlightGroup.children.pop();
      }
      if (term && propsRef.current.showStripHighlight) {
        const stripHoles = getStripHoles(term.stripId);
        for (const h of stripHoles) {
          const isPrimary = h.id === term.id;
          const m = new THREE.Mesh(highlightGeo, isPrimary ? highlightPrimaryMat : highlightMat);
          m.position.set(h.x, h.y + 0.022, h.z);
          highlightGroup.add(m);
        }
      }
      requestRender();
    };

    // Helper: Live 3D wire preview when drawing jumper wires
    const updateWirePreview = (fromId: TerminalId | null, toPos: THREE.Vector3 | null) => {
      while (wirePreviewGroup.children.length > 0) {
        const c = wirePreviewGroup.children.pop()!;
        disposeObject3D(c);
      }
      if (fromId && toPos) {
        const t0 = getTerminal(fromId);
        if (t0) {
          const p0 = new THREE.Vector3(t0.x, t0.y, t0.z);
          const dist = p0.distanceTo(toPos);
          const arch = Math.min(2.2, 0.55 + dist * 0.16);
          const mid = new THREE.Vector3((p0.x + toPos.x) / 2, Math.max(p0.y, toPos.y) + arch, (p0.z + toPos.z) / 2);
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(p0.x, p0.y + 0.12, p0.z),
            mid,
            new THREE.Vector3(toPos.x, toPos.y + 0.12, toPos.z),
          ]);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 22, 0.055, 8, false),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(propsRef.current.wireColor),
              transparent: true,
              opacity: 0.72,
              roughness: 0.35,
            })
          );
          wirePreviewGroup.add(tube);
        }
      }
      requestRender();
    };

    threeRef.current = {
      renderer,
      scene,
      camera,
      controls,
      mats,
      componentsGroup,
      wiresGroup,
      probesGroup,
      ghostGroup,
      highlightGroup,
      wirePreviewGroup,
      postMeshes: trainer.postMeshes,
      powerLedMat: trainer.powerLedMat,
      scopeCanvas,
      scopeTex,
      psuCanvas,
      psuTex,
      requestRender,
      transitionActive: false,
      wireStartTerminal: null,
      draggingExistingId: null,
      draggingExistingMoved: false,
      pointerDownPos: { x: 0, y: 0 },
      updateGhost,
      updateStripHighlights,
      updateWirePreview,
    };

    // Pre-warm shaders on real GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer + window resize listener
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // Helper to raycast client coordinates onto breadboard or binding posts
    const getHitTerminal = (clientX: number, clientY: number, mainOnly = false): { terminal: TerminalPoint | null; worldPoint: THREE.Vector3 | null } => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, camera);

      if (!mainOnly) {
        const postHits = _raycaster.intersectObjects(trainer.postMeshes, false);
        if (postHits.length > 0) {
          const tid = postHits[0].object.userData.terminalId as string;
          const term = getTerminal(tid) ?? null;
          return { terminal: term, worldPoint: postHits[0].point.clone() };
        }
      }

      if (_raycaster.ray.intersectPlane(_boardPlane, _planeHit)) {
        const nearest = findNearestTerminal(_planeHit.x, _planeHit.z, { mainOnly, maxDist: mainOnly ? 0.8 : 0.55 });
        return { terminal: nearest, worldPoint: _planeHit.clone() };
      }
      return { terminal: null, worldPoint: null };
    };

    // Throttled pointermove for hover, placement preview, existing-component dragging, and wire preview
    let lastMoveTs = 0;
    const onPointerMove = (e: PointerEvent) => {
      const ctx = threeRef.current;
      if (!ctx) return;
      const now = performance.now();
      if (now - lastMoveTs < 24) return;
      lastMoveTs = now;

      const p = propsRef.current;

      // 1. Dragging an already-placed component across breadboard holes
      if (ctx.draggingExistingId) {
        const dx = e.clientX - ctx.pointerDownPos.x;
        const dy = e.clientY - ctx.pointerDownPos.y;
        if (dx * dx + dy * dy > 25) ctx.draggingExistingMoved = true;

        const existing = p.components.find((c) => c.id === ctx.draggingExistingId);
        if (existing) {
          const hit = getHitTerminal(e.clientX, e.clientY, true);
          if (hit.worldPoint) {
            const anchor = findValidAnchorHole(hit.worldPoint.x, hit.worldPoint.z, existing.kind, existing.span, existing.rotation);
            if (anchor) {
              ctx.updateGhost(
                {
                  kind: existing.kind,
                  name: existing.label,
                  value: existing.value,
                  valueLabel: existing.valueLabel,
                  span: existing.span,
                  description: '',
                },
                anchor,
                existing.rotation
              );
              ctx.updateStripHighlights(getTerminal(anchor) ?? null);
            }
          }
        }
        return;
      }

      // 2. Click-to-place mode from sidebar
      if (p.draggingPaletteItem) {
        const hit = getHitTerminal(e.clientX, e.clientY, true);
        if (hit.worldPoint) {
          const anchor = findValidAnchorHole(
            hit.worldPoint.x,
            hit.worldPoint.z,
            p.draggingPaletteItem.kind,
            p.draggingPaletteItem.span,
            p.placementRotation
          );
          ctx.updateGhost(p.draggingPaletteItem, anchor, p.placementRotation);
          ctx.updateStripHighlights(anchor ? getTerminal(anchor) ?? null : null);
          if (anchor) {
            setHoverInfo({ label: `Place ${p.draggingPaletteItem.valueLabel} at ${anchor}` });
          } else {
            setHoverInfo(null);
          }
        }
        return;
      }

      // 3. Wire drawing mode preview
      if (p.tool === 'wire') {
        const hit = getHitTerminal(e.clientX, e.clientY, false);
        ctx.updateStripHighlights(hit.terminal);
        if (ctx.wireStartTerminal && (hit.terminal || hit.worldPoint)) {
          const targetPt = hit.terminal
            ? new THREE.Vector3(hit.terminal.x, hit.terminal.y, hit.terminal.z)
            : hit.worldPoint!;
          ctx.updateWirePreview(ctx.wireStartTerminal, targetPt);
        }
        if (hit.terminal) {
          const v = p.simulation.nodeVoltagesDc[hit.terminal.id];
          setHoverInfo({
            label: `${hit.terminal.id} (${hit.terminal.label})`,
            voltageText: v !== undefined ? `${v.toFixed(2)} V` : undefined,
            wireStartLabel: ctx.wireStartTerminal ? `From ${ctx.wireStartTerminal} → click destination` : 'Click terminal to start wire',
          });
        } else if (ctx.wireStartTerminal) {
          setHoverInfo({
            label: `Wire from ${ctx.wireStartTerminal}`,
            wireStartLabel: 'Click any breadboard hole or binding post',
          });
        } else {
          setHoverInfo(null);
        }
        return;
      }

      // 3b. DMM 2-Probe placement mode
      if (p.tool === 'probe') {
        const hit = getHitTerminal(e.clientX, e.clientY, false);
        ctx.updateStripHighlights(hit.terminal);
        const nextLabel = p.nextProbeColor === 'red' ? 'Click to place RED (+) Probe' : 'Click to place BLACK (−) COM Probe';
        if (hit.terminal) {
          const v = p.simulation.nodeVoltagesDc[hit.terminal.id];
          setHoverInfo({
            label: `DMM Probe · ${hit.terminal.id}`,
            voltageText: v !== undefined && p.instruments.powerOn ? `${v.toFixed(2)} V` : undefined,
            wireStartLabel: nextLabel,
          });
        } else {
          setHoverInfo({ label: 'DMM Probe Tool', wireStartLabel: nextLabel });
        }
        return;
      }

      // 4. Default inspection hover (show hole coordinates + live probed DC voltage)
      const hit = getHitTerminal(e.clientX, e.clientY, false);
      ctx.updateStripHighlights(hit.terminal);
      if (hit.terminal) {
        const v = p.simulation.nodeVoltagesDc[hit.terminal.id];
        setHoverInfo({
          label: `${hit.terminal.id} · ${hit.terminal.label}`,
          voltageText: v !== undefined && p.instruments.powerOn ? `${v.toFixed(2)} V` : undefined,
        });
      } else {
        setHoverInfo(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const ctx = threeRef.current;
      if (!ctx) return;
      const p = propsRef.current;
      ctx.pointerDownPos = { x: e.clientX, y: e.clientY };

      // Click-to-place active palette component
      if (p.draggingPaletteItem) {
        const hit = getHitTerminal(e.clientX, e.clientY, true);
        if (hit.worldPoint) {
          const anchor = findValidAnchorHole(
            hit.worldPoint.x,
            hit.worldPoint.z,
            p.draggingPaletteItem.kind,
            p.draggingPaletteItem.span,
            p.placementRotation
          );
          if (anchor) {
            p.onDropPaletteComponent(p.draggingPaletteItem, anchor, p.placementRotation);
            ctx.updateGhost(null, null, p.placementRotation);
          }
        }
        return;
      }

      // Wire tool mode: click two terminals to create jumper wire
      if (p.tool === 'wire') {
        const hit = getHitTerminal(e.clientX, e.clientY, false);
        if (hit.terminal) {
          if (!ctx.wireStartTerminal) {
            ctx.wireStartTerminal = hit.terminal.id;
            setHoverInfo({
              label: `Wire start: ${hit.terminal.id}`,
              wireStartLabel: 'Click destination hole or binding post',
            });
          } else if (ctx.wireStartTerminal !== hit.terminal.id) {
            p.onAddWire(ctx.wireStartTerminal, hit.terminal.id, p.wireColor);
            ctx.wireStartTerminal = null;
            ctx.updateWirePreview(null, null);
          } else {
            ctx.wireStartTerminal = null;
            ctx.updateWirePreview(null, null);
          }
        }
        return;
      }

      // DMM Probe tool mode: place Red (+) or Black (-) 3D test probe onto any terminal
      if (p.tool === 'probe') {
        const hit = getHitTerminal(e.clientX, e.clientY, false);
        if (hit.terminal) {
          p.onPlaceDmmProbe(hit.terminal.id);
        }
        return;
      }

      // Select mode: raycast placed components & jumper wires
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, camera);

      const compHits = _raycaster.intersectObjects(componentsGroup.children, true);
      if (compHits.length > 0) {
        let obj: THREE.Object3D | null = compHits[0].object;
        while (obj && !obj.userData.componentId) obj = obj.parent;
        if (obj?.userData.componentId) {
          const cid = obj.userData.componentId as string;
          p.onSelectComponent(cid);
          p.onSelectWire(null);
          // Begin drag-reposition of placed component
          ctx.draggingExistingId = cid;
          ctx.draggingExistingMoved = false;
          controls.enabled = false;
          return;
        }
      }

      const wireHits = _raycaster.intersectObjects(wiresGroup.children, true);
      if (wireHits.length > 0) {
        let obj: THREE.Object3D | null = wireHits[0].object;
        while (obj && !obj.userData.wireId) obj = obj.parent;
        if (obj?.userData.wireId) {
          p.onSelectWire(obj.userData.wireId as string);
          p.onSelectComponent(null);
          return;
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const ctx = threeRef.current;
      if (!ctx) return;
      const p = propsRef.current;

      if (ctx.draggingExistingId) {
        const cid = ctx.draggingExistingId;
        const moved = ctx.draggingExistingMoved;
        ctx.draggingExistingId = null;
        ctx.draggingExistingMoved = false;
        controls.enabled = true;
        ctx.updateGhost(null, null, 0);

        if (moved) {
          const existing = p.components.find((c) => c.id === cid);
          if (existing) {
            const hit = getHitTerminal(e.clientX, e.clientY, true);
            if (hit.worldPoint) {
              const anchor = findValidAnchorHole(
                hit.worldPoint.x,
                hit.worldPoint.z,
                existing.kind,
                existing.span,
                existing.rotation
              );
              if (anchor && anchor !== existing.anchorHole) {
                p.onMoveComponent(cid, anchor);
              }
            }
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envRT.dispose();
      esdMap.dispose();
      esdBump.dispose();
      deckTex.dispose();
      breadboardTex.dispose();
      contactShadowTex.dispose();
      scopeTex.dispose();
      psuTex.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // 2. Sync Placed Components & LED Glows into 3D Scene
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    while (ctx.componentsGroup.children.length > 0) {
      const child = ctx.componentsGroup.children.pop()!;
      disposeObject3D(child);
    }

    for (const comp of components) {
      let ledGlow = 0;
      let meterReadingText: string | undefined;
      const reading = simulation.componentReadings.find((r) => r.componentId === comp.id);

      if ((comp.kind === 'led_red' || comp.kind === 'led_green') && instruments.powerOn) {
        if (reading && reading.currentMa > 0.2) {
          ledGlow = Math.min(1, reading.currentMa / 12);
        }
      } else if (comp.kind === 'meter_ammeter') {
        if (!instruments.powerOn) {
          meterReadingText = 'OFF';
        } else {
          const ma = reading?.currentMa ?? 0;
          meterReadingText = Math.abs(ma) < 1 ? `${(ma * 1000).toFixed(1)} µA` : `${ma.toFixed(2)} mA`;
        }
      } else if (comp.kind === 'meter_voltmeter') {
        if (!instruments.powerOn) {
          meterReadingText = 'OFF';
        } else {
          const v = reading?.voltageAcross ?? 0;
          meterReadingText = `${v.toFixed(2)} V`;
        }
      }

      const mesh = buildComponentMesh(comp, ctx.mats, {
        isSelected: comp.id === selectedComponentId,
        ledGlow,
        meterReadingText,
      });
      if (mesh) ctx.componentsGroup.add(mesh);
    }
    ctx.requestRender();
  }, [components, selectedComponentId, simulation.componentReadings, instruments.powerOn]);

  // 3. Sync Jumper Wires into 3D Scene
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    while (ctx.wiresGroup.children.length > 0) {
      const child = ctx.wiresGroup.children.pop()!;
      disposeObject3D(child);
    }

    for (const wire of wires) {
      const mesh = buildJumperWireMesh(wire, ctx.mats, wire.id === selectedWireId);
      if (mesh) ctx.wiresGroup.add(mesh);
    }
    ctx.requestRender();
  }, [wires, selectedWireId]);

  // 3b. Sync 3D Red (+) and Black (-) DMM Test Probes into 3D Scene
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    while (ctx.probesGroup.children.length > 0) {
      const child = ctx.probesGroup.children.pop()!;
      disposeObject3D(child);
    }

    if (dmmProbes.red) {
      const redMesh = buildDmmProbeMesh(dmmProbes.red, true, ctx.mats);
      if (redMesh) ctx.probesGroup.add(redMesh);
    }
    if (dmmProbes.black) {
      const blackMesh = buildDmmProbeMesh(dmmProbes.black, false, ctx.mats);
      if (blackMesh) ctx.probesGroup.add(blackMesh);
    }
    ctx.requestRender();
  }, [dmmProbes.red, dmmProbes.black]);

  // 4. Sync Live 3D Oscilloscope, Function Generator/PSU Screens, and Trainer Power LED
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    renderOscilloscopeScreenCanvas(ctx.scopeCanvas, simulation, instruments);
    ctx.scopeTex.needsUpdate = true;

    renderPowerSupplyScreenCanvas(ctx.psuCanvas, instruments, simulation.shortCircuit);
    ctx.psuTex.needsUpdate = true;

    if (!instruments.powerOn) {
      ctx.powerLedMat.color.setHex(0x1f2937);
      ctx.powerLedMat.emissive.setHex(0x000000);
      ctx.powerLedMat.emissiveIntensity = 0;
    } else if (simulation.shortCircuit) {
      ctx.powerLedMat.color.setHex(0xf43f5e);
      ctx.powerLedMat.emissive.setHex(0xf43f5e);
      ctx.powerLedMat.emissiveIntensity = 2.2;
    } else {
      ctx.powerLedMat.color.setHex(0x22c55e);
      ctx.powerLedMat.emissive.setHex(0x22c55e);
      ctx.powerLedMat.emissiveIntensity = 1.5;
    }

    ctx.requestRender();
  }, [simulation, instruments]);

  // 5. Clear wire preview when switching away from wire tool
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (tool !== 'wire') {
      ctx.wireStartTerminal = null;
      ctx.updateWirePreview(null, null);
    }
  }, [tool]);

  // 6. Trigger smooth damped camera preset transitions
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const preset = CAMERA_PRESETS[cameraPreset];
    _targetCamPos.set(...preset.pos);
    _targetCtrlPos.set(...preset.target);
    ctx.transitionActive = true;
    ctx.requestRender();
  }, [cameraPreset, cameraPresetNonce]);

  // HTML5 Drag-and-Drop handlers directly on the 3D viewport wrapper!
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';

    const ctx = threeRef.current;
    if (!ctx || !draggingPaletteItem) return;

    const rect = ctx.renderer.domElement.getBoundingClientRect();
    _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_mouseNdc, ctx.camera);

    if (_raycaster.ray.intersectPlane(_boardPlane, _planeHit)) {
      const anchor = findValidAnchorHole(
        _planeHit.x,
        _planeHit.z,
        draggingPaletteItem.kind,
        draggingPaletteItem.span,
        placementRotation
      );
      ctx.updateGhost(draggingPaletteItem, anchor, placementRotation);
      ctx.updateStripHighlights(anchor ? getTerminal(anchor) ?? null : null);
      if (anchor) {
        const pins = getComponentPins({
          kind: draggingPaletteItem.kind,
          anchorHole: anchor,
          span: draggingPaletteItem.span,
          rotation: placementRotation,
        });
        setHoverInfo({
          label: `Drop ${draggingPaletteItem.valueLabel} → ${pins ? pins.join(' / ') : anchor}`,
        });
      }
    }
  };

  const handleDragLeave = () => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.updateGhost(null, null, placementRotation);
    ctx.updateStripHighlights(null);
    setHoverInfo(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const ctx = threeRef.current;
    if (!ctx) return;

    let item = draggingPaletteItem;
    const raw = e.dataTransfer.getData('application/x-cse216-component');
    if (!item && raw) {
      try {
        item = JSON.parse(raw) as ComponentPaletteItem;
      } catch {
        item = null;
      }
    }

    if (item) {
      const rect = ctx.renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, ctx.camera);

      if (_raycaster.ray.intersectPlane(_boardPlane, _planeHit)) {
        const anchor = findValidAnchorHole(_planeHit.x, _planeHit.z, item.kind, item.span, placementRotation);
        if (anchor) {
          onDropPaletteComponent(item, anchor, placementRotation);
        }
      }
    }

    ctx.updateGhost(null, null, placementRotation);
    ctx.updateStripHighlights(null);
    setHoverInfo(null);
  };

  return (
    <div
      className={`relative w-full h-full ${tool === 'wire' || tool === 'probe' || draggingPaletteItem ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Isolated empty mount ref for Three.js WebGL canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* WebGL context lost fallback */}
      {webglLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0F17]/95">
          <div className="max-w-sm p-6 rounded-lg border border-slate-700 bg-[#111827] text-center">
            <h3 className="text-base font-semibold text-slate-100 mb-2">3D Renderer Paused</h3>
            <p className="text-xs text-slate-400">
              WebGL context was interrupted. Restore hardware acceleration or reload the page to resume the 3D workbench.
            </p>
          </div>
        </div>
      )}

      {/* Subtle floating breadboard coordinate & live voltage probe badge (top-right corner, unobtrusive) */}
      {hoverInfo && (
        <div className="pointer-events-none fixed top-[64px] right-4 z-10 px-3 py-1.5 rounded-md bg-[#0D131F]/92 border border-slate-700/80 text-xs font-mono text-slate-200 flex items-center gap-2.5">
          <span>{hoverInfo.label}</span>
          {hoverInfo.voltageText && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300 font-semibold tabular-nums">{hoverInfo.voltageText}</span>
            </>
          )}
          {hoverInfo.wireStartLabel && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300">{hoverInfo.wireStartLabel}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
