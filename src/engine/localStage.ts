import * as THREE from 'three';
import {
  LocalFeaturePoint,
  LocalLandmarkKind,
} from '../types/earth';
import { RAD_DEG } from './astronomy';
import { LOCAL_GRID_SIZE, LOCAL_RADIUS_KM, LoadedLocalTerrainPack } from './localTerrainLoader';

export const LOCAL_STAGE_SPAN = 180; // 18 km across -> 1 Three.js unit = 100 meters
export const LOCAL_M_PER_UNIT = (LOCAL_RADIUS_KM * 2 * 1000) / LOCAL_STAGE_SPAN; // 100 m/unit

export interface ProjectedLocalFeature {
  feature: LocalFeaturePoint;
  worldPos: THREE.Vector3;
}

export class LocalGroundStage {
  public readonly group = new THREE.Group();
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private terrainMesh: THREE.Mesh | null = null;
  private wireMesh: THREE.Mesh | null = null;
  private riverGroup = new THREE.Group();
  private markerGroup = new THREE.Group();
  private pack: LoadedLocalTerrainPack | null = null;
  private reliefScale = 1.35;
  private wireframeVisible = false;
  private riversVisible = true;
  private projectedFeatures: ProjectedLocalFeature[] = [];

  constructor() {
    this.group.visible = false;

    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x1e2b22, 0.72);
    this.sunLight = new THREE.DirectionalLight(0xfff4dd, 1.45);
    this.sunLight.position.set(120, 140, 80);

    this.group.add(this.hemiLight, this.sunLight, this.riverGroup, this.markerGroup);
  }

  public getPack(): LoadedLocalTerrainPack | null {
    return this.pack;
  }

  public getProjectedFeatures(): ProjectedLocalFeature[] {
    return this.projectedFeatures;
  }

  public setSunDirection(azDeg: number, altDeg: number, twilightMode = false) {
    const az = azDeg * RAD_DEG;
    const alt = Math.max(2, altDeg) * RAD_DEG;
    const ca = Math.cos(alt);
    // North = -Z, East = +X
    const dirX = Math.sin(az) * ca;
    const dirY = Math.sin(alt);
    const dirZ = -Math.cos(az) * ca;
    this.sunLight.position.set(dirX * 220, dirY * 220, dirZ * 220);

    // Golden hour / civil Dämmerung warmth around -6°..+12°
    const lowSunBand =
      THREE.MathUtils.smoothstep(altDeg, -11, 0) *
      (1 - THREE.MathUtils.smoothstep(altDeg, 3, 18));
    if (lowSunBand > 0.05) {
      this.sunLight.color.setRGB(
        THREE.MathUtils.lerp(1.0, 1.0, lowSunBand),
        THREE.MathUtils.lerp(0.95, 0.50, lowSunBand),
        THREE.MathUtils.lerp(0.86, 0.22, lowSunBand)
      );
    } else if (altDeg < -8) {
      // Cool dim starlight/moonlight tint at deep night
      this.sunLight.color.setRGB(0.45, 0.62, 0.96);
    } else {
      this.sunLight.color.setRGB(1.0, 0.96, 0.87);
    }

    const dayCurve = twilightMode
      ? THREE.MathUtils.smoothstep(altDeg, -14, 16)
      : THREE.MathUtils.smoothstep(altDeg, -16, 24);
    const hemiNight = twilightMode ? 0.09 : 0.16;
    const sunNight = twilightMode ? 0.03 : 0.08;

    this.sunLight.intensity = sunNight + (twilightMode ? 1.32 : 1.45) * dayCurve;
    this.hemiLight.intensity = hemiNight + (twilightMode ? 0.68 : 0.72) * dayCurve;

    // Shift sky/ground ambient bounce through twilight violet-cobalt into deep night
    const twiPeak =
      THREE.MathUtils.smoothstep(altDeg, -15, -4) *
      (1 - THREE.MathUtils.smoothstep(altDeg, 0, 14));
    const nightT = 1 - THREE.MathUtils.smoothstep(altDeg, -18, -2);
    const skyR = THREE.MathUtils.lerp(0.80, 0.24, twiPeak) * (1 - nightT * 0.75);
    const skyG = THREE.MathUtils.lerp(0.91, 0.34, twiPeak) * (1 - nightT * 0.70);
    const skyB = THREE.MathUtils.lerp(1.00, 0.68, twiPeak) * (1 - nightT * 0.45);
    this.hemiLight.color.setRGB(
      THREE.MathUtils.clamp(skyR, 0.05, 1),
      THREE.MathUtils.clamp(skyG, 0.08, 1),
      THREE.MathUtils.clamp(skyB, 0.18, 1)
    );
    this.hemiLight.groundColor.setRGB(
      THREE.MathUtils.lerp(0.12, 0.03, nightT),
      THREE.MathUtils.lerp(0.17, 0.04, nightT),
      THREE.MathUtils.lerp(0.13, 0.09, nightT)
    );
  }

  public latLonToLocalXZ(lat: number, lon: number): [number, number] {
    if (!this.pack) return [0, 0];
    const kmPerDegLat = 111.32;
    const kmPerDegLon = Math.max(12, 111.32 * Math.cos(this.pack.centerLat * RAD_DEG));
    const dLatKm = (lat - this.pack.centerLat) * kmPerDegLat;
    const dLonKm = (lon - this.pack.centerLon) * kmPerDegLon;
    // +X = East (+lon), -Z = North (+lat)
    const x = (dLonKm / LOCAL_RADIUS_KM) * (LOCAL_STAGE_SPAN * 0.5);
    const z = -(dLatKm / LOCAL_RADIUS_KM) * (LOCAL_STAGE_SPAN * 0.5);
    return [x, z];
  }

  public localXZToLatLon(x: number, z: number): { lat: number; lon: number } {
    if (!this.pack) return { lat: 0, lon: 0 };
    const kmPerDegLat = 111.32;
    const kmPerDegLon = Math.max(12, 111.32 * Math.cos(this.pack.centerLat * RAD_DEG));
    const dLonKm = (x / (LOCAL_STAGE_SPAN * 0.5)) * LOCAL_RADIUS_KM;
    const dLatKm = (-z / (LOCAL_STAGE_SPAN * 0.5)) * LOCAL_RADIUS_KM;
    return {
      lat: this.pack.centerLat + dLatKm / kmPerDegLat,
      lon: this.pack.centerLon + dLonKm / kmPerDegLon,
    };
  }

  public sampleGroundMetersAtXZ(x: number, z: number): number {
    if (!this.pack) return 0;
    const n = this.pack.gridSize;
    const u = THREE.MathUtils.clamp(x / LOCAL_STAGE_SPAN + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(z / LOCAL_STAGE_SPAN + 0.5, 0, 1);
    const fx = u * (n - 1);
    const fy = v * (n - 1);
    const x0 = Math.min(n - 2, Math.floor(fx));
    const y0 = Math.min(n - 2, Math.floor(fy));
    const tx = fx - x0;
    const ty = fy - y0;
    const h00 = this.pack.elev[y0 * n + x0];
    const h10 = this.pack.elev[y0 * n + x0 + 1];
    const h01 = this.pack.elev[(y0 + 1) * n + x0];
    const h11 = this.pack.elev[(y0 + 1) * n + x0 + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  }

  public sampleWorldYAtXZ(x: number, z: number): number {
    if (!this.pack) return 0;
    const meters = this.sampleGroundMetersAtXZ(x, z);
    return ((meters - this.pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale;
  }

  public setReliefScale(scale: number) {
    this.reliefScale = THREE.MathUtils.clamp(scale, 0.8, 3.2);
    if (this.pack) {
      this.rebuildGeometryHeights();
    }
  }

  public setWireframeVisible(vis: boolean) {
    this.wireframeVisible = vis;
    if (this.wireMesh) this.wireMesh.visible = vis;
  }

  public setRiversVisible(vis: boolean) {
    this.riversVisible = vis;
    this.riverGroup.visible = vis;
  }

  public loadPack(pack: LoadedLocalTerrainPack, reliefScale: number, wireframe: boolean, showRivers: boolean) {
    this.pack = pack;
    this.reliefScale = THREE.MathUtils.clamp(reliefScale, 0.8, 3.2);
    this.wireframeVisible = wireframe;
    this.riversVisible = showRivers;

    this.clearMeshes();

    const segs = pack.gridSize - 1;
    const geo = new THREE.PlaneGeometry(LOCAL_STAGE_SPAN, LOCAL_STAGE_SPAN, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const n = pack.gridSize;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const altSpan = Math.max(25, pack.maxAltM - pack.minAltM);
    const snowLineM = Math.max(pack.minAltM + altSpan * 0.78, 1950);

    for (let i = 0; i < pos.count; i++) {
      const col = i % n;
      const row = (i / n) | 0;
      const idx = row * n + col;
      const h = pack.elev[idx];
      const flow = pack.valleyFlow[idx] ?? 0;

      // Neighbor gradient for crisp rock cliff / steep ridge detection
      const hL = pack.elev[row * n + Math.max(0, col - 1)];
      const hR = pack.elev[row * n + Math.min(n - 1, col + 1)];
      const hU = pack.elev[Math.max(0, row - 1) * n + col];
      const hD = pack.elev[Math.min(n - 1, row + 1) * n + col];
      const slopeDeg = Math.atan(Math.hypot(hR - hL, hD - hU) / 160) * (180 / Math.PI);

      pos.setY(i, ((h - pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale);

      const relT = THREE.MathUtils.clamp((h - pack.minAltM) / altSpan, 0, 1);
      // Biome palette: valley green -> warm alpine pasture -> granite ridge -> snow cap
      let r = THREE.MathUtils.lerp(0.16, 0.34, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));
      let g = THREE.MathUtils.lerp(0.42, 0.50, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));
      let b = THREE.MathUtils.lerp(0.20, 0.22, THREE.MathUtils.smoothstep(relT, 0.0, 0.35));

      // Sub-alpine forest & high meadow
      const forestT = THREE.MathUtils.smoothstep(relT, 0.28, 0.65);
      r = THREE.MathUtils.lerp(r, 0.28, forestT);
      g = THREE.MathUtils.lerp(g, 0.36, forestT);
      b = THREE.MathUtils.lerp(b, 0.24, forestT);

      // Rocky ridges on steep slopes or high elevations
      const rockT = Math.max(
        THREE.MathUtils.smoothstep(slopeDeg, 18, 38),
        THREE.MathUtils.smoothstep(relT, 0.58, 0.85) * 0.8
      );
      r = THREE.MathUtils.lerp(r, 0.50, rockT);
      g = THREE.MathUtils.lerp(g, 0.49, rockT);
      b = THREE.MathUtils.lerp(b, 0.52, rockT);

      // Alpine snow peaks
      if (h > snowLineM && slopeDeg < 42) {
        const snowT = THREE.MathUtils.smoothstep(h, snowLineM, snowLineM + Math.max(120, altSpan * 0.2));
        r = THREE.MathUtils.lerp(r, 0.94, snowT);
        g = THREE.MathUtils.lerp(g, 0.96, snowT);
        b = THREE.MathUtils.lerp(b, 0.99, snowT);
      }

      // Ocean / sea-level water
      if (h <= 0.5) {
        r = 0.09;
        g = 0.34;
        b = 0.62;
      } else if (flow > 0.52 && slopeDeg < 14) {
        // Hydrological natural stream/riverbeds
        const riverT = THREE.MathUtils.smoothstep(flow, 0.52, 0.86) * 0.65;
        r = THREE.MathUtils.lerp(r, 0.14, riverT);
        g = THREE.MathUtils.lerp(g, 0.58, riverT);
        b = THREE.MathUtils.lerp(b, 0.86, riverT);
      }

      // Subtle 50m / 100m topographic elevation bands for instant depth perception
      const cStep = altSpan > 1200 ? 100 : altSpan > 350 ? 50 : 20;
      const bandPhase = Math.abs((((h / cStep) % 1) + 1) % 1 - 0.5);
      if (bandPhase > 0.45 && h > 1) {
        r *= 0.86;
        g *= 0.92;
        b *= 0.96;
      }

      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.terrainMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    this.wireMesh = new THREE.Mesh(geo, wireMat);
    this.wireMesh.position.y = 0.03;
    this.wireMesh.visible = this.wireframeVisible;
    this.group.add(this.wireMesh);

    this.rebuildWaterwaysAndMarkers();
  }

  private rebuildGeometryHeights() {
    if (!this.pack || !this.terrainMesh) return;
    const geo = this.terrainMesh.geometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const n = this.pack.gridSize;
    for (let i = 0; i < pos.count; i++) {
      const h = this.pack.elev[i];
      pos.setY(i, ((h - this.pack.minAltM) / LOCAL_M_PER_UNIT) * this.reliefScale);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    if (this.wireMesh) this.wireMesh.position.y = 0.03;
    if (n > 0) this.rebuildWaterwaysAndMarkers();
  }

  private rebuildWaterwaysAndMarkers() {
    this.clearWaterwaysAndMarkers();
    if (!this.pack) return;

    // Drape 3D rivers, streams, and lakes directly onto terrain elevation
    for (const ww of this.pack.waterways) {
      const pts: THREE.Vector3[] = [];
      for (const [lat, lon] of ww.points) {
        const [x, z] = this.latLonToLocalXZ(lat, lon);
        if (Math.abs(x) > LOCAL_STAGE_SPAN * 0.5 || Math.abs(z) > LOCAL_STAGE_SPAN * 0.5) continue;
        const y = this.sampleWorldYAtXZ(x, z) + 0.11;
        pts.push(new THREE.Vector3(x, y, z));
      }
      if (pts.length < 2) continue;

      if (ww.kind === 'river') {
        // Render 3D water ribbon width so major rivers stand out unmistakably in the valley
        const ribbonVerts: number[] = [];
        const halfW = 0.36;
        for (let i = 0; i < pts.length; i++) {
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(pts.length - 1, i + 1)];
          const dx = next.x - prev.x;
          const dz = next.z - prev.z;
          const len = Math.hypot(dx, dz) || 1;
          const nx = (-dz / len) * halfW;
          const nz = (dx / len) * halfW;
          const p = pts[i];
          ribbonVerts.push(p.x - nx, p.y, p.z - nz, p.x + nx, p.y, p.z + nz);
        }
        const indices: number[] = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, c, b, d, c);
        }
        const rGeo = new THREE.BufferGeometry();
        rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
        rGeo.setIndex(indices);
        const rMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        });
        const ribbon = new THREE.Mesh(rGeo, rMat);
        ribbon.frustumCulled = false;
        this.riverGroup.add(ribbon);
      } else {
        const lGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lMat = new THREE.LineBasicMaterial({
          color: ww.kind === 'lake' ? 0x22d3ee : 0x60a5fa,
          transparent: true,
          opacity: ww.kind === 'lake' ? 0.92 : 0.72,
        });
        const line = new THREE.Line(lGeo, lMat);
        line.frustumCulled = false;
        this.riverGroup.add(line);
      }
    }
    this.riverGroup.visible = this.riversVisible;

    // Create 3D landmark beacon pins + projected feature coordinates
    const colorByKind: Record<LocalLandmarkKind, number> = {
      peak: 0xf59e0b,
      hill: 0x34d399,
      river: 0x38bdf8,
      lake: 0x22d3ee,
      town: 0xf8fafc,
      landmark: 0xf472b6,
    };

    const coneGeo = new THREE.ConeGeometry(0.28, 0.95, 6);
    const stemGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6);

    for (const f of this.pack.features) {
      const [x, z] = this.latLonToLocalXZ(f.lat, f.lon);
      if (Math.abs(x) > LOCAL_STAGE_SPAN * 0.49 || Math.abs(z) > LOCAL_STAGE_SPAN * 0.49) continue;
      const demY = this.sampleWorldYAtXZ(x, z);
      const y = demY + 0.15;

      const pinMat = new THREE.MeshBasicMaterial({ color: colorByKind[f.kind] });
      const stem = new THREE.Mesh(stemGeo, pinMat);
      stem.position.set(x, y + 0.65, z);
      const head = new THREE.Mesh(coneGeo, pinMat);
      head.position.set(x, y + 1.45, z);
      this.markerGroup.add(stem, head);

      this.projectedFeatures.push({
        feature: f,
        worldPos: new THREE.Vector3(x, y + 2.15, z),
      });
    }
    coneGeo.dispose();
    stemGeo.dispose();
  }

  private clearWaterwaysAndMarkers() {
    this.projectedFeatures = [];
    for (const obj of this.riverGroup.children) {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    }
    this.riverGroup.clear();

    const disposedMats = new Set<THREE.Material>();
    for (const obj of this.markerGroup.children) {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (!disposedMats.has(obj.material as THREE.Material)) {
          (obj.material as THREE.Material).dispose();
          disposedMats.add(obj.material as THREE.Material);
        }
      }
    }
    this.markerGroup.clear();
  }

  private clearMeshes() {
    this.clearWaterwaysAndMarkers();
    if (this.terrainMesh) {
      this.group.remove(this.terrainMesh);
      this.terrainMesh.geometry.dispose();
      (this.terrainMesh.material as THREE.Material).dispose();
      this.terrainMesh = null;
    }
    if (this.wireMesh) {
      this.group.remove(this.wireMesh);
      (this.wireMesh.material as THREE.Material).dispose();
      this.wireMesh = null;
    }
  }

  public dispose() {
    this.clearMeshes();
    this.pack = null;
  }
}
