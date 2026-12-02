import * as THREE from 'three';
import {
  ALL_TERMINALS,
  BINDING_POSTS,
  BOARD_SURFACE_Y,
  getComponentPins,
  getTerminal,
} from '../data/breadboardLayout';
import { JumperWire, PlacedComponent, TerminalId } from '../types/lab';
import { createMeterDisplayTexture } from './proceduralTextures';

// ---------- Shared Material Cache & EIA Resistor Color Code Helper ----------

const EIA_COLORS = [
  0x171717, // 0 Black
  0x78350f, // 1 Brown
  0xdc2626, // 2 Red
  0xea580c, // 3 Orange
  0xeab308, // 4 Yellow
  0x16a34a, // 5 Green
  0x2563eb, // 6 Blue
  0x7c3aed, // 7 Violet
  0x6b7280, // 8 Gray
  0xf8fafc, // 9 White
];

function getResistorBands(ohms: number): [number, number, number, number] {
  const val = Math.max(10, Math.round(ohms));
  const str = String(val);
  const d1 = parseInt(str[0], 10) || 1;
  const d2 = parseInt(str[1] || '0', 10);
  const mult = Math.max(0, Math.min(6, str.length - 2));
  return [EIA_COLORS[d1], EIA_COLORS[d2], EIA_COLORS[mult], 0xd4af37]; // Gold 5% tolerance
}

export interface SharedMaterials {
  metalLead: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  resistorCeramic: THREE.MeshStandardMaterial;
  diodeEpoxy: THREE.MeshStandardMaterial;
  diodeSilverBand: THREE.MeshStandardMaterial;
  zenerGlass: THREE.MeshPhysicalMaterial;
  zenerCopperSlug: THREE.MeshStandardMaterial;
  zenerBlackBand: THREE.MeshStandardMaterial;
  capCeramicBody: THREE.MeshStandardMaterial;
  capElectroCan: THREE.MeshStandardMaterial;
  capElectroStripe: THREE.MeshStandardMaterial;
  capElectroTop: THREE.MeshStandardMaterial;
  bjtEpoxy: THREE.MeshStandardMaterial;
  chassisDark: THREE.MeshStandardMaterial;
  chassisBezel: THREE.MeshStandardMaterial;
  rubberFoot: THREE.MeshStandardMaterial;
  knobBody: THREE.MeshStandardMaterial;
}

export function createSharedMaterials(isSoftwareGl: boolean): SharedMaterials {
  return {
    metalLead: new THREE.MeshStandardMaterial({ color: 0xd8dee6, metalness: 0.92, roughness: 0.2 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd6a648, metalness: 0.88, roughness: 0.22 }),
    resistorCeramic: new THREE.MeshStandardMaterial({ color: 0xd9bc8c, metalness: 0.02, roughness: 0.52 }),
    diodeEpoxy: new THREE.MeshStandardMaterial({ color: 0x16191f, metalness: 0.08, roughness: 0.36 }),
    diodeSilverBand: new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.78, roughness: 0.24 }),
    zenerGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe8651a,
      metalness: 0.0,
      roughness: 0.12,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.8 : 0.96,
      ior: 1.52,
    }),
    zenerCopperSlug: new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: 0.86, roughness: 0.25 }),
    zenerBlackBand: new THREE.MeshStandardMaterial({ color: 0x111317, metalness: 0.1, roughness: 0.55 }),
    capCeramicBody: new THREE.MeshStandardMaterial({ color: 0xc86e34, metalness: 0.05, roughness: 0.28 }),
    capElectroCan: new THREE.MeshStandardMaterial({ color: 0x102a4c, metalness: 0.28, roughness: 0.32 }),
    capElectroStripe: new THREE.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.25, roughness: 0.42 }),
    capElectroTop: new THREE.MeshStandardMaterial({ color: 0xd1d7df, metalness: 0.9, roughness: 0.22 }),
    bjtEpoxy: new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.06, roughness: 0.44 }),
    chassisDark: new THREE.MeshStandardMaterial({ color: 0x1f2733, metalness: 0.35, roughness: 0.58 }),
    chassisBezel: new THREE.MeshStandardMaterial({ color: 0x10151e, metalness: 0.15, roughness: 0.45 }),
    rubberFoot: new THREE.MeshStandardMaterial({ color: 0x0c0e12, metalness: 0.0, roughness: 0.92 }),
    knobBody: new THREE.MeshStandardMaterial({ color: 0x2a3444, metalness: 0.35, roughness: 0.38 }),
  };
}

// ---------- Composite Bent Metallic Lead Helper ----------

function buildBentLeads(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  bodyElevation: number,
  mat: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CurvePath<THREE.Vector3>();
  const leg0Bot = new THREE.Vector3(p0.x, p0.y - 0.18, p0.z);
  const leg0Top = new THREE.Vector3(p0.x, p0.y + bodyElevation, p0.z);
  const leg1Top = new THREE.Vector3(p1.x, p1.y + bodyElevation, p1.z);
  const leg1Bot = new THREE.Vector3(p1.x, p1.y - 0.18, p1.z);

  curve.add(new THREE.LineCurve3(leg0Bot, leg0Top));
  curve.add(new THREE.LineCurve3(leg0Top, leg1Top));
  curve.add(new THREE.LineCurve3(leg1Top, leg1Bot));

  const geo = new THREE.TubeGeometry(curve, 24, 0.032, 8, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// ---------- Composite 3–12 Part Electronic Component Builders ----------

export function buildComponentMesh(
  comp: PlacedComponent,
  mats: SharedMaterials,
  options: { isGhost?: boolean; isSelected?: boolean; ledGlow?: number; meterReadingText?: string } = {}
): THREE.Group | null {
  const pins = getComponentPins(comp);
  if (!pins) return null;

  const t0 = getTerminal(pins[0]);
  const t1 = getTerminal(pins[1]);
  if (!t0 || !t1) return null;

  const group = new THREE.Group();
  group.name = `comp_${comp.id}`;
  group.userData = { componentId: comp.id, kind: comp.kind };

  const p0 = new THREE.Vector3(t0.x, t0.y, t0.z);
  const p1 = new THREE.Vector3(t1.x, t1.y, t1.z);
  const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const dist = dir.length();
  const angleY = Math.atan2(dir.x, dir.z); // Rotates local +Z along p0 -> p1

  if (comp.kind === 'resistor') {
    const elev = 0.28;
    group.add(buildBentLeads(p0, p1, elev, mats.metalLead));

    // LatheGeometry classic dog-bone ceramic resistor body
    const bodyLen = Math.min(dist * 0.62, 0.88);
    const half = bodyLen / 2;
    const pts = [
      new THREE.Vector2(0.0, -half),
      new THREE.Vector2(0.145, -half),
      new THREE.Vector2(0.155, -half * 0.72),
      new THREE.Vector2(0.122, -half * 0.42),
      new THREE.Vector2(0.122, half * 0.42),
      new THREE.Vector2(0.155, half * 0.72),
      new THREE.Vector2(0.145, half),
      new THREE.Vector2(0.0, half),
    ];
    const bodyGeo = new THREE.LatheGeometry(pts, 20);
    bodyGeo.rotateX(Math.PI / 2); // Align along Z
    const bodyHolder = new THREE.Group();
    bodyHolder.position.set(mid.x, BOARD_SURFACE_Y + elev, mid.z);
    bodyHolder.rotation.y = angleY;

    const bodyMesh = new THREE.Mesh(bodyGeo, mats.resistorCeramic);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyHolder.add(bodyMesh);

    // 4 accurate EIA color code bands
    const bands = getResistorBands(comp.value);
    const bandZ = [-half * 0.56, -half * 0.22, half * 0.12, half * 0.54];
    const bandR = [0.144, 0.126, 0.126, 0.144];
    bands.forEach((hex, idx) => {
      const bandGeo = new THREE.CylinderGeometry(bandR[idx], bandR[idx], bodyLen * 0.095, 20, 1, true);
      bandGeo.rotateX(Math.PI / 2);
      const bandMat = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: idx === 3 ? 0.25 : 0.42,
        metalness: idx === 3 ? 0.82 : 0.04,
      });
      const bandMesh = new THREE.Mesh(bandGeo, bandMat);
      bandMesh.position.z = bandZ[idx];
      bodyHolder.add(bandMesh);
    });

    group.add(bodyHolder);
  } else if (comp.kind === 'diode_1n4007') {
    const elev = 0.28;
    group.add(buildBentLeads(p0, p1, elev, mats.metalLead));

    const bodyLen = Math.min(dist * 0.58, 0.82);
    const bodyHolder = new THREE.Group();
    bodyHolder.position.set(mid.x, BOARD_SURFACE_Y + elev, mid.z);
    bodyHolder.rotation.y = angleY;

    // Chamfered epoxy cylinder via LatheGeometry
    const half = bodyLen / 2;
    const pts = [
      new THREE.Vector2(0, -half),
      new THREE.Vector2(0.145, -half),
      new THREE.Vector2(0.165, -half + 0.04),
      new THREE.Vector2(0.165, half - 0.04),
      new THREE.Vector2(0.145, half),
      new THREE.Vector2(0, half),
    ];
    const bodyGeo = new THREE.LatheGeometry(pts, 20);
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, mats.diodeEpoxy);
    bodyMesh.castShadow = true;
    bodyHolder.add(bodyMesh);

    // Cathode silver band near +Z (pin1 = Cathode)
    const bandGeo = new THREE.CylinderGeometry(0.168, 0.168, bodyLen * 0.17, 20, 1, true);
    bandGeo.rotateX(Math.PI / 2);
    const bandMesh = new THREE.Mesh(bandGeo, mats.diodeSilverBand);
    bandMesh.position.z = half * 0.56;
    bodyHolder.add(bandMesh);

    // Subtle metallic lead ferrules at both ends
    for (const s of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), mats.chrome);
      collar.rotation.x = Math.PI / 2;
      collar.position.z = s * (half + 0.02);
      bodyHolder.add(collar);
    }

    group.add(bodyHolder);
  } else if (comp.kind === 'zener_6v') {
    const elev = 0.28;
    group.add(buildBentLeads(p0, p1, elev, mats.metalLead));

    const bodyLen = Math.min(dist * 0.56, 0.74);
    const half = bodyLen / 2;
    const bodyHolder = new THREE.Group();
    bodyHolder.position.set(mid.x, BOARD_SURFACE_Y + elev, mid.z);
    bodyHolder.rotation.y = angleY;

    // Internal copper diode slug (visible through amber glass)
    const slug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, bodyLen * 0.72, 16), mats.zenerCopperSlug);
    slug.rotation.x = Math.PI / 2;
    bodyHolder.add(slug);

    // Translucent DO-41 amber glass capsule
    const glassGeo = new THREE.CapsuleGeometry(0.135, bodyLen * 0.58, 8, 18);
    glassGeo.rotateX(Math.PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, mats.zenerGlass);
    glassMesh.castShadow = true;
    bodyHolder.add(glassMesh);

    // Black Cathode band near +Z (pin1 = Cathode)
    const bandGeo = new THREE.CylinderGeometry(0.139, 0.139, bodyLen * 0.19, 18, 1, true);
    bandGeo.rotateX(Math.PI / 2);
    const bandMesh = new THREE.Mesh(bandGeo, mats.zenerBlackBand);
    bandMesh.position.z = half * 0.45;
    bodyHolder.add(bandMesh);

    group.add(bodyHolder);
  } else if (comp.kind === 'led_red' || comp.kind === 'led_green') {
    const isRed = comp.kind === 'led_red';
    const glow = Math.max(0, Math.min(1, options.ledGlow ?? 0));

    // Radial vertical LED leads (Anode slightly longer inside housing, Cathode flat rim)
    for (const pt of [p0, p1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 8), mats.metalLead);
      leg.position.set(pt.x, BOARD_SURFACE_Y + 0.14, pt.z);
      leg.castShadow = true;
      group.add(leg);
    }

    const ledHolder = new THREE.Group();
    ledHolder.position.set(mid.x, BOARD_SURFACE_Y + 0.38, mid.z);
    ledHolder.rotation.y = angleY;

    const baseColor = isRed ? 0xdc2626 : 0x16a34a;
    const emissiveColor = isRed ? 0xff2a2a : 0x22ff66;

    // Base collar flange
    const flangeMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: emissiveColor,
      emissiveIntensity: glow * 1.4,
      roughness: 0.2,
      metalness: 0.05,
    });
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 20), flangeMat);
    flange.castShadow = true;
    ledHolder.add(flange);

    // 5mm rounded acrylic dome
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: baseColor,
      emissive: emissiveColor,
      emissiveIntensity: glow * 2.2,
      roughness: 0.1,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    });
    const domeCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.36, 20), domeMat);
    domeCyl.position.y = 0.22;
    domeCyl.castShadow = true;
    ledHolder.add(domeCyl);

    const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    domeCap.position.y = 0.4;
    ledHolder.add(domeCap);

    // Internal metal anvil / reflector cup
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), mats.chrome);
    anvil.position.set(0, 0.2, 0.04);
    ledHolder.add(anvil);

    group.add(ledHolder);
  } else if (comp.kind === 'capacitor_ceramic') {
    // Dipped ceramic/film disc capacitor with radial leads
    for (const pt of [p0, p1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8), mats.metalLead);
      leg.position.set(pt.x, BOARD_SURFACE_Y + 0.14, pt.z);
      leg.castShadow = true;
      group.add(leg);
    }

    const capHolder = new THREE.Group();
    capHolder.position.set(mid.x, BOARD_SURFACE_Y + 0.62, mid.z);
    capHolder.rotation.y = angleY;

    // Flattened ellipsoid ceramic disc
    const discGeo = new THREE.SphereGeometry(0.28, 20, 14);
    discGeo.scale(0.42, 1.0, 1.0);
    const disc = new THREE.Mesh(discGeo, mats.capCeramicBody);
    disc.castShadow = true;
    capHolder.add(disc);

    // Epoxy dip shoulders over leads
    for (const s of [-1, 1]) {
      const dip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.16, 10), mats.capCeramicBody);
      dip.position.set(0, -0.24, s * 0.15);
      capHolder.add(dip);
    }

    group.add(capHolder);
  } else if (comp.kind === 'capacitor_electrolytic') {
    // Polarized aluminum electrolytic radial canister
    for (const pt of [p0, p1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), mats.metalLead);
      leg.position.set(pt.x, BOARD_SURFACE_Y + 0.1, pt.z);
      leg.castShadow = true;
      group.add(leg);
    }

    const canHolder = new THREE.Group();
    canHolder.position.set(mid.x, BOARD_SURFACE_Y + 0.3, mid.z);
    canHolder.rotation.y = angleY;

    // Size scales gently with capacitance (1uF smaller than 47uF)
    const scaleFactor = comp.value >= 30e-6 ? 1.18 : comp.value >= 5e-6 ? 1.05 : 0.9;
    const rad = 0.28 * scaleFactor;
    const hgt = 0.72 * scaleFactor;

    // Rubber base bung
    const bung = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad * 0.96, 0.08, 20), mats.rubberFoot);
    bung.position.y = 0.04;
    canHolder.add(bung);

    // Main navy vinyl-wrapped aluminum cylinder
    const can = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hgt, 24), mats.capElectroCan);
    can.position.y = 0.08 + hgt / 2;
    can.castShadow = true;
    can.receiveShadow = true;
    canHolder.add(can);

    // Silver polarity stripe on the Negative (- / pin1 / +Z) side
    const stripeGeo = new THREE.CylinderGeometry(rad + 0.005, rad + 0.005, hgt * 0.94, 16, 1, true, -0.32, 0.64);
    const stripe = new THREE.Mesh(stripeGeo, mats.capElectroStripe);
    stripe.position.y = 0.08 + hgt / 2;
    canHolder.add(stripe);

    // Scored brushed aluminum pressure-vent cap
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.88, rad * 0.92, 0.04, 24), mats.capElectroTop);
    topCap.position.y = 0.08 + hgt + 0.015;
    canHolder.add(topCap);

    // Cross score lines on top vent
    const score1 = new THREE.Mesh(new THREE.BoxGeometry(rad * 1.3, 0.01, 0.018), mats.chassisDark);
    score1.position.y = 0.08 + hgt + 0.036;
    const score2 = score1.clone();
    score2.rotation.y = Math.PI / 2;
    canHolder.add(score1, score2);

    group.add(canHolder);
  } else if (comp.kind === 'npn_c829') {
    const t2 = getTerminal(pins[2]);
    if (!t2) return null;
    const p2 = new THREE.Vector3(t2.x, t2.y, t2.z);

    // Three splayed metallic leads (E, B, C) converging up into the TO-92 package
    const bodyCenter = new THREE.Vector3(p1.x, BOARD_SURFACE_Y + 0.62, p1.z);
    const leadAnchors = [p0, p1, p2];
    const topOffsets = [
      new THREE.Vector3().subVectors(p0, p1).multiplyScalar(0.42),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3().subVectors(p2, p1).multiplyScalar(0.42),
    ];

    leadAnchors.forEach((pinPt, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(pinPt.x, pinPt.y - 0.16, pinPt.z),
        new THREE.Vector3(pinPt.x, pinPt.y + 0.24, pinPt.z),
        new THREE.Vector3(
          bodyCenter.x + topOffsets[idx].x,
          BOARD_SURFACE_Y + 0.56,
          bodyCenter.z + topOffsets[idx].z
        ),
      ]);
      const leg = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 8, false), mats.metalLead);
      leg.castShadow = true;
      group.add(leg);
    });

    // Authentic D-shaped TO-92 black epoxy body via ExtrudeGeometry with bevel
    const shape = new THREE.Shape();
    const r = 0.26;
    shape.moveTo(-r, -0.1);
    shape.lineTo(r, -0.1);
    shape.absarc(0, -0.1, r, 0, Math.PI, false);
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    extrudeGeo.rotateX(-Math.PI / 2); // Extrude upwards (+Y)
    extrudeGeo.center();

    const pkgHolder = new THREE.Group();
    pkgHolder.position.set(bodyCenter.x, BOARD_SURFACE_Y + 0.78, bodyCenter.z);
    // Align width across p0 -> p2
    const spanDir = new THREE.Vector3().subVectors(p2, p0);
    pkgHolder.rotation.y = Math.atan2(spanDir.z, -spanDir.x) + Math.PI;

    const pkgMesh = new THREE.Mesh(extrudeGeo, mats.bjtEpoxy);
    pkgMesh.castShadow = true;
    pkgMesh.receiveShadow = true;
    pkgHolder.add(pkgMesh);

    // Laser-etched C829 & E B C marking plate on the flat face
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 192;
    const lctx = labelCanvas.getContext('2d')!;
    lctx.fillStyle = '#15181e';
    lctx.fillRect(0, 0, 256, 192);
    lctx.fillStyle = '#cbd5e1';
    lctx.font = 'bold 54px "IBM Plex Mono", monospace';
    lctx.textAlign = 'center';
    lctx.fillText('C829', 128, 78);
    lctx.fillStyle = '#38bdf8';
    lctx.font = 'bold 38px "IBM Plex Mono", monospace';
    lctx.fillText('E  B  C', 128, 152);

    const labelTex = new THREE.CanvasTexture(labelCanvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.36),
      new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.5,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    plate.position.set(0, 0, 0.145);
    pkgHolder.add(plate);

    group.add(pkgHolder);
  } else if (comp.kind === 'meter_ammeter' || comp.kind === 'meter_voltmeter') {
    const isAmmeter = comp.kind === 'meter_ammeter';
    const accentHex = isAmmeter ? '#f59e0b' : '#22d3ee';
    const accentNum = isAmmeter ? 0xf59e0b : 0x06b6d4;
    const elev = 0.24;

    // Bent metallic leads entering breadboard holes
    group.add(buildBentLeads(p0, p1, elev, mats.metalLead));

    // Red (+) collar on pin 0 and Black (-) collar on pin 1
    const posCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    posCollar.position.set(p0.x, BOARD_SURFACE_Y + 0.12, p0.z);
    group.add(posCollar);

    const negCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
    );
    negCollar.position.set(p1.x, BOARD_SURFACE_Y + 0.12, p1.z);
    group.add(negCollar);

    // Compact bench-grade digital meter pod centered over the leads
    const podHolder = new THREE.Group();
    podHolder.position.set(mid.x, BOARD_SURFACE_Y + 0.42, mid.z);

    // Keep LCD upright relative to the workbench camera even if component is rotated 180/270 deg
    const isVertical = comp.rotation === 90 || comp.rotation === 270;
    podHolder.rotation.y = isVertical ? Math.PI / 2 : 0;

    const podW = Math.max(0.92, Math.min(dist * 0.86, 1.32));
    const podD = 0.62;
    const podH = 0.32;

    // Outer molded dark charcoal meter enclosure
    const housing = new THREE.Mesh(new THREE.BoxGeometry(podW, podH, podD), mats.chassisDark);
    housing.castShadow = true;
    housing.receiveShadow = true;
    podHolder.add(housing);

    // Color-coded anodized trim bezel around top perimeter
    const trimMat = new THREE.MeshStandardMaterial({
      color: accentNum,
      roughness: 0.32,
      metalness: 0.35,
    });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(podW + 0.03, 0.05, podD + 0.03), trimMat);
    trim.position.y = podH / 2 - 0.015;
    podHolder.add(trim);

    // Live recessed digital LCD face on top of the pod
    const readingText = options.meterReadingText ?? (isAmmeter ? '0.00 mA' : '0.00 V');
    const lcdTex = createMeterDisplayTexture(comp.label, readingText, accentHex);
    const lcdMat = new THREE.MeshBasicMaterial({
      map: lcdTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    lcdMat.userData = { disposable: true, disposeMap: true };

    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(podW - 0.08, podD - 0.1), lcdMat);
    lcd.rotation.x = -Math.PI / 2;
    lcd.position.y = podH / 2 + 0.015;
    podHolder.add(lcd);

    group.add(podHolder);
  }

  // Selection highlight halo ring underneath anchor pins
  if (options.isSelected) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, side: THREE.DoubleSide });
    for (const pinId of pins) {
      const pt = getTerminal(pinId);
      if (!pt) continue;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pt.x, BOARD_SURFACE_Y + 0.025, pt.z);
      group.add(ring);
    }
  }

  // Ghost preview styling while dragging
  if (options.isGhost) {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.62,
          roughness: 0.3,
        });
      }
    });
  }

  return group;
}

// ---------- Composite 3D Arched Jumper Wire Builder ----------

export function buildJumperWireMesh(
  wire: JumperWire,
  mats: SharedMaterials,
  isSelected = false
): THREE.Group | null {
  const t0 = getTerminal(wire.from);
  const t1 = getTerminal(wire.to);
  if (!t0 || !t1) return null;

  const group = new THREE.Group();
  group.name = `wire_${wire.id}`;
  group.userData = { wireId: wire.id };

  const p0 = new THREE.Vector3(t0.x, t0.y, t0.z);
  const p1 = new THREE.Vector3(t1.x, t1.y, t1.z);
  const dist = p0.distanceTo(p1);
  const archH = Math.min(2.3, 0.48 + dist * 0.16);

  // Smooth insulated PVC catenary arch
  const ctrl0 = new THREE.Vector3(p0.x, p0.y + archH * 0.72, p0.z);
  const mid = new THREE.Vector3((p0.x + p1.x) / 2, Math.max(p0.y, p1.y) + archH, (p0.z + p1.z) / 2);
  const ctrl1 = new THREE.Vector3(p1.x, p1.y + archH * 0.72, p1.z);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(p0.x, p0.y + 0.12, p0.z),
    ctrl0,
    mid,
    ctrl1,
    new THREE.Vector3(p1.x, p1.y + 0.12, p1.z),
  ]);

  const insulationMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wire.color),
    roughness: 0.36,
    metalness: 0.04,
    emissive: isSelected ? new THREE.Color(0x06b6d4) : new THREE.Color(0x000000),
    emissiveIntensity: isSelected ? 0.5 : 0,
  });

  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, isSelected ? 0.068 : 0.055, 10, false), insulationMat);
  tube.castShadow = true;
  tube.userData = { wireId: wire.id };
  group.add(tube);

  // Stripped metallic pin tips + black heat-shrink boots at both ends
  for (const pt of [p0, p1]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8), mats.metalLead);
    pin.position.set(pt.x, pt.y + 0.01, pt.z);
    group.add(pin);

    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 10), mats.rubberFoot);
    boot.position.set(pt.x, pt.y + 0.14, pt.z);
    group.add(boot);
  }

  return group;
}

// ---------- Composite 3D Handheld Digital Multimeter (DMM) Test Probe ----------

export function buildDmmProbeMesh(
  terminalId: TerminalId,
  isRed: boolean,
  mats: SharedMaterials
): THREE.Group | null {
  const term = getTerminal(terminalId);
  if (!term) return null;

  const group = new THREE.Group();
  group.name = isRed ? 'dmm_probe_red' : 'dmm_probe_black';
  group.position.set(term.x, term.y, term.z);

  const accentHex = isRed ? 0xdc2626 : 0x1e293b;
  const ringHex = isRed ? 0xef4444 : 0x38bdf8;

  // Base terminal contact ring on breadboard surface
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.17, 20),
    new THREE.MeshBasicMaterial({ color: ringHex, side: THREE.DoubleSide })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.028;
  group.add(baseRing);

  // Tilted handheld probe assembly (angles opposite left/right so adjacent Red/Black probes never collide)
  const probeTilt = new THREE.Group();
  probeTilt.rotation.z = isRed ? -0.22 : 0.22;
  probeTilt.rotation.x = -0.18;

  // 1. Stainless needle tip seated directly into hole
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.016, 0.56, 10), mats.chrome);
  needle.position.y = 0.22;
  needle.castShadow = true;
  probeTilt.add(needle);

  // 2. Insulated finger guard flange & tapered ergonomic probe body
  const bodyMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.36,
    metalness: 0.06,
  });
  const bodyPts = [
    new THREE.Vector2(0.035, 0.48),
    new THREE.Vector2(0.072, 0.58),
    new THREE.Vector2(0.085, 0.85),
    new THREE.Vector2(0.145, 0.88), // Finger guard ridge
    new THREE.Vector2(0.145, 0.94),
    new THREE.Vector2(0.105, 0.98),
    new THREE.Vector2(0.112, 1.92),
    new THREE.Vector2(0.082, 2.02),
    new THREE.Vector2(0.0, 2.02),
  ];
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 18), bodyMat);
  bodyMesh.castShadow = true;
  probeTilt.add(bodyMesh);

  // 3. Polarity silver/colored accent ring on handle
  const gripBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.12, 18),
    new THREE.MeshStandardMaterial({
      color: isRed ? 0xfca5a5 : 0x64748b,
      roughness: 0.3,
      metalness: 0.4,
    })
  );
  gripBand.position.y = 1.65;
  probeTilt.add(gripBand);

  // 4. Flexible rubber strain relief boot
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.34, 12), mats.rubberFoot);
  boot.position.y = 2.18;
  probeTilt.add(boot);

  group.add(probeTilt);

  // 5. Curved test lead cable sweeping cleanly back toward the instrument station
  const tipTopLocal = new THREE.Vector3(0, 2.34, 0).applyEuler(probeTilt.rotation);
  const cableEnd = new THREE.Vector3(
    (isRed ? 1.8 : -1.8) - term.x * 0.25,
    1.1,
    -6.4 - term.z
  );
  const cableMid = new THREE.Vector3(
    (tipTopLocal.x + cableEnd.x) * 0.5 + (isRed ? 0.6 : -0.6),
    tipTopLocal.y + 0.65,
    (tipTopLocal.z + cableEnd.z) * 0.5
  );
  const cableCurve = new THREE.CatmullRomCurve3([tipTopLocal, cableMid, cableEnd]);
  const cableMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.48,
    metalness: 0.04,
  });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 22, 0.044, 8, false), cableMat);
  cable.castShadow = true;
  group.add(cable);

  return group;
}

// ---------- Composite CSE 216 Trainer Board + InstancedMesh Breadboard ----------

export function buildTrainerBoardAssembly(
  mats: SharedMaterials,
  deckTex: THREE.CanvasTexture,
  breadboardTex: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  powerLedMat: THREE.MeshStandardMaterial;
  postMeshes: THREE.Mesh[];
} {
  const group = new THREE.Group();

  // Contact shadow grounding plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16.4, 10.6),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.55, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.01;
  group.add(shadowPlane);

  // 4 rubber feet grounded at y = 0
  const footGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.12, 16);
  for (const [fx, fz] of [
    [-6.5, -3.7],
    [6.5, -3.7],
    [-6.5, 3.7],
    [6.5, 3.7],
  ]) {
    const foot = new THREE.Mesh(footGeo, mats.rubberFoot);
    foot.position.set(fx, 0.06, fz);
    group.add(foot);
  }

  // Main anodized aluminum trainer enclosure (beveled ExtrudeGeometry)
  const deckW = 14.4;
  const deckD = 8.8;
  const r = 0.35;
  const chassisShape = new THREE.Shape();
  chassisShape.moveTo(-deckW / 2 + r, -deckD / 2);
  chassisShape.lineTo(deckW / 2 - r, -deckD / 2);
  chassisShape.quadraticCurveTo(deckW / 2, -deckD / 2, deckW / 2, -deckD / 2 + r);
  chassisShape.lineTo(deckW / 2, deckD / 2 - r);
  chassisShape.quadraticCurveTo(deckW / 2, deckD / 2, deckW / 2 - r, deckD / 2);
  chassisShape.lineTo(-deckW / 2 + r, deckD / 2);
  chassisShape.quadraticCurveTo(-deckW / 2, deckD / 2, -deckW / 2, deckD / 2 - r);
  chassisShape.lineTo(-deckW / 2, -deckD / 2 + r);
  chassisShape.quadraticCurveTo(-deckW / 2, -deckD / 2, -deckW / 2 + r, -deckD / 2);

  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  chassisGeo.rotateX(Math.PI / 2);
  const chassis = new THREE.Mesh(chassisGeo, mats.chassisDark);
  chassis.position.y = 0.46;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Silkscreened top metal plate (offset +0.01 to avoid Z-fighting)
  const deckPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(deckW - 0.16, deckD - 0.16),
    new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.42,
      metalness: 0.48,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  deckPlate.rotation.x = -Math.PI / 2;
  deckPlate.position.y = 0.525;
  deckPlate.receiveShadow = true;
  group.add(deckPlate);

  // Power indicator LED bezel on top-right of trainer deck
  const ledBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 16), mats.chrome);
  ledBezel.position.set(6.55, 0.56, -3.5);
  group.add(ledBezel);

  const powerLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), powerLedMat);
  powerLed.position.set(6.55, 0.61, -3.5);
  group.add(powerLed);

  // Composite 3-part Binding Posts along top rail
  const postMeshes: THREE.Mesh[] = [];
  const capLathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.2, 0.34),
    new THREE.Vector2(0.12, 0.38),
    new THREE.Vector2(0.12, 0.24),
    new THREE.Vector2(0.0, 0.24),
  ];
  const capGeo = new THREE.LatheGeometry(capLathePts, 20);
  const collarGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.08, 20);
  const jackGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.42, 14);

  for (const post of BINDING_POSTS) {
    const pGroup = new THREE.Group();
    pGroup.position.set(post.x, 0.52, post.z);

    const collar = new THREE.Mesh(collarGeo, mats.chrome);
    collar.position.y = 0.04;
    pGroup.add(collar);

    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(post.color),
      roughness: 0.34,
      metalness: 0.06,
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 0.08;
    cap.castShadow = true;
    cap.userData = { terminalId: post.id };
    postMeshes.push(cap);
    pGroup.add(cap);

    const jack = new THREE.Mesh(jackGeo, mats.brass);
    jack.position.y = 0.22;
    pGroup.add(jack);

    group.add(pGroup);
  }

  // Molded Ivory ABS Solderless Breadboard Module (centered at z = 0.45)
  const bbW = 12.6;
  const bbD = 6.2;
  const bbBody = new THREE.Mesh(
    new THREE.BoxGeometry(bbW, 0.26, bbD),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d7, roughness: 0.54, metalness: 0.02 })
  );
  bbBody.position.set(0, BOARD_SURFACE_Y - 0.13, 0.45);
  bbBody.castShadow = true;
  bbBody.receiveShadow = true;
  group.add(bbBody);

  // Silkscreen top face of breadboard
  const bbTop = new THREE.Mesh(
    new THREE.PlaneGeometry(bbW, bbD),
    new THREE.MeshStandardMaterial({
      map: breadboardTex,
      roughness: 0.52,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  bbTop.rotation.x = -Math.PI / 2;
  bbTop.position.set(0, BOARD_SURFACE_Y + 0.004, 0.45);
  bbTop.receiveShadow = true;
  group.add(bbTop);

  // InstancedMesh for all 400 breadboard tie-point sockets (single draw call!)
  const holes = ALL_TERMINALS.filter((t) => t.kind !== 'post');
  const holeGeo = new THREE.BoxGeometry(0.14, 0.03, 0.14);
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.65, metalness: 0.25 });
  const holeInst = new THREE.InstancedMesh(holeGeo, holeMat, holes.length);

  // Recessed phosphor-bronze inner spring clip glint
  const clipGeo = new THREE.BoxGeometry(0.08, 0.015, 0.08);
  const clipInst = new THREE.InstancedMesh(clipGeo, mats.chrome, holes.length);

  const dummy = new THREE.Object3D();
  holes.forEach((h, idx) => {
    dummy.position.set(h.x, BOARD_SURFACE_Y - 0.005, h.z);
    dummy.updateMatrix();
    holeInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(h.x, BOARD_SURFACE_Y - 0.015, h.z);
    dummy.updateMatrix();
    clipInst.setMatrixAt(idx, dummy.matrix);
  });
  holeInst.instanceMatrix.needsUpdate = true;
  clipInst.instanceMatrix.needsUpdate = true;
  holeInst.computeBoundingSphere();
  clipInst.computeBoundingSphere();

  group.add(holeInst, clipInst);

  return { group, powerLedMat, postMeshes };
}

// ---------- Composite Benchtop 3D Oscilloscope & Power/Signal Station ----------

export function buildBenchtopInstruments(
  mats: SharedMaterials,
  scopeTex: THREE.CanvasTexture,
  psuTex: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();

  // ---- 1. Digital Storage Oscilloscope (back-right on workbench) ----
  const scope = new THREE.Group();
  scope.position.set(4.1, 0, -7.8);
  scope.rotation.y = -0.14;

  // Ground shadow
  const sShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 5.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.5, depthWrite: false })
  );
  sShadow.rotation.x = -Math.PI / 2;
  sShadow.position.y = 0.01;
  scope.add(sShadow);

  // Main housing + front recessed bezel + top carry handle
  const sHousing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 3.4), mats.chassisDark);
  sHousing.position.y = 1.92;
  sHousing.castShadow = true;
  sHousing.receiveShadow = true;
  scope.add(sHousing);

  const sBezel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.3, 0.2), mats.chassisBezel);
  sBezel.position.set(0, 1.92, 1.66);
  scope.add(sBezel);

  // Tilt feet
  for (const sx of [-2.8, 2.8]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 2.8), mats.rubberFoot);
    foot.position.set(sx, 0.08, 0);
    scope.add(foot);
  }

  // Live dynamic Oscilloscope screen (unlit emissive LCD panel)
  const screenMat = new THREE.MeshBasicMaterial({ map: scopeTex });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.6), screenMat);
  screenMesh.position.set(-0.95, 1.95, 1.775);
  scope.add(screenMesh);

  // Rotary dials on right side of oscilloscope (LatheGeometry knobs)
  const knobGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.24, 18);
  knobGeo.rotateX(Math.PI / 2);
  const knobPositions: [number, number][] = [
    [1.75, 2.75],
    [2.6, 2.75],
    [1.75, 1.95],
    [2.6, 1.95],
  ];
  for (const [kx, ky] of knobPositions) {
    const k = new THREE.Mesh(knobGeo, mats.knobBody);
    k.position.set(kx, ky, 1.84);
    k.castShadow = true;
    scope.add(k);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), mats.chrome);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(kx, ky, 1.96);
    scope.add(cap);
  }

  // Two BNC connectors (CH1 Yellow ring, CH2 Cyan ring)
  for (const [bx, ringColor] of [
    [1.75, 0xeab308],
    [2.6, 0x06b6d4],
  ] as [number, number][]) {
    const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 16), mats.chrome);
    bnc.rotation.x = Math.PI / 2;
    bnc.position.set(bx, 0.95, 1.84);
    scope.add(bnc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.03, 10, 18),
      new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.35 })
    );
    ring.position.set(bx, 0.95, 1.77);
    scope.add(ring);
  }

  group.add(scope);

  // ---- 2. Function Generator & Dual DC Supply Station (back-left on workbench) ----
  const psu = new THREE.Group();
  psu.position.set(-4.1, 0, -7.8);
  psu.rotation.y = 0.14;

  const pShadow = sShadow.clone();
  psu.add(pShadow);

  const pHousing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 3.4), mats.chassisDark);
  pHousing.position.y = 1.72;
  pHousing.castShadow = true;
  pHousing.receiveShadow = true;
  psu.add(pHousing);

  const pBezel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.9, 0.2), mats.chassisBezel);
  pBezel.position.set(0, 1.72, 1.66);
  psu.add(pBezel);

  for (const px of [-2.8, 2.8]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 2.8), mats.rubberFoot);
    foot.position.set(px, 0.08, 0);
    psu.add(foot);
  }

  // Live 7-segment LED display panel
  const psuScreen = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.35), new THREE.MeshBasicMaterial({ map: psuTex }));
  psuScreen.position.set(0, 2.32, 1.775);
  psu.add(psuScreen);

  // Three knurled control dials below the display
  for (const [kx, ringHex] of [
    [-2.0, 0xef4444],
    [0.0, 0xf59e0b],
    [2.0, 0x3b82f6],
  ] as [number, number][]) {
    const dial = new THREE.Mesh(knobGeo, mats.knobBody);
    dial.scale.set(1.2, 1.2, 1.1);
    dial.position.set(kx, 1.0, 1.86);
    dial.castShadow = true;
    psu.add(dial);

    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.028, 10, 22),
      new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.35 })
    );
    accentRing.position.set(kx, 1.0, 1.77);
    psu.add(accentRing);
  }

  group.add(psu);

  return group;
}
