// Small live effects: dust in the lamp light, chalk at the strike and a burst of light when a ball drops.
import * as THREE from "three";
import { glow } from "./paint.js";
const N = 160;
export class Fx {
  constructor(scene, quality) {
    this.on = true; const g = (this.g = new THREE.BufferGeometry()); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.m = new Float32Array(N).fill(1); this.k = new Float32Array(N * 3); this.w = 0; this.live = 0; this.p.fill(-9);
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.BufferAttribute(this.c, 3));
    this.map = glow("#ffffff"); this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.02, map: this.map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts);
    const M = quality.name === "low" ? 40 : 110, d = new Float32Array(M * 3); this.seed = []; for (let i = 0; i < M; i++) { this.seed.push([Math.random() * 6.3, 0.2 + Math.random() * 0.5]); d[i * 3] = (Math.random() - 0.5) * 2.5; d[i * 3 + 1] = 0.12 + Math.random() * 0.8; d[i * 3 + 2] = (Math.random() - 0.5) * 1.2; }
    this.d = d; this.dg = new THREE.BufferGeometry(); this.dg.setAttribute("position", new THREE.BufferAttribute(d, 3)); this.dust = new THREE.Points(this.dg, new THREE.PointsMaterial({ size: 0.0062, map: this.map, color: "#ffe2b0", transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); this.dust.frustumCulled = false; scene.add(this.dust);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.ring.visible = false; this.ring.renderOrder = 5; scene.add(this.ring); this.col = new THREE.Color(); this.t = 0;
  }
  spawn(n, x, y, z, color, f, life) { this.col.set(color); for (let i = 0; i < n; i++) { const j = this.w++ % N, q = f(); this.p.set([x, y, z], j * 3); this.v.set(q, j * 3); this.k.set([this.col.r, this.col.g, this.col.b], j * 3); this.l[j] = this.m[j] = life * (0.6 + Math.random() * 0.4); } this.live = Math.max(this.live, life); }
  pot(x, z, color, big = 1) { if (!this.on) return; const c = `#${this.col.set(color).lerp(new THREE.Color("#fff2cc"), 0.35).getHexString()}`; this.spawn(22 * big, x, 0.05, z, c, () => { const a = Math.random() * 6.283, s = 0.12 + Math.random() * 0.34; return [Math.cos(a) * s, 0.45 + Math.random() * 0.75, Math.sin(a) * s]; }, 0.85); this.ring.position.set(x, 0.052, z); this.ring.material.color.set(c).multiplyScalar(2); this.rt = 0; this.ring.visible = true; }
  chalk(x, y, z, angle, k) { if (!this.on || k < 0.25) return; this.spawn(Math.round(6 + 10 * k), x, y, z, "#5f9fd8", () => [-Math.cos(angle) * 0.1 + (Math.random() - 0.5) * 0.22, 0.05 + Math.random() * 0.14, -Math.sin(angle) * 0.1 + (Math.random() - 0.5) * 0.22], 0.5); }
  update(dt) {
    this.t += dt; if (this.dust.visible && this.on) { for (let i = 0; i < this.seed.length; i++) { const [a, s] = this.seed[i]; this.d[i * 3] += Math.sin(this.t * 0.21 * s + a) * 0.006 * dt; this.d[i * 3 + 1] += Math.sin(this.t * 0.4 * s + a * 2) * 0.012 * dt; this.d[i * 3 + 2] += Math.cos(this.t * 0.26 * s + a) * 0.006 * dt; } this.dg.attributes.position.needsUpdate = true; }
    if (this.ring.visible) { this.rt += dt; const t = this.rt / 0.55; if (t >= 1) this.ring.visible = false; else { this.ring.scale.setScalar(0.06 + 0.1 * (1 - Math.pow(1 - t, 3))); this.ring.material.opacity = (1 - t) * 0.9; } }
    if (this.live <= 0) return; this.live -= dt; for (let j = 0; j < N; j++) { if (this.l[j] <= 0) continue; this.l[j] -= dt; const i = j * 3, a = Math.max(0, this.l[j] / this.m[j]); this.v[i + 1] -= 1.7 * dt; for (let q = 0; q < 3; q++) { this.p[i + q] += this.v[i + q] * dt; this.c[i + q] = this.k[i + q] * a * 1.6; } if (a === 0) this.p[i + 1] = -9; } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
}
