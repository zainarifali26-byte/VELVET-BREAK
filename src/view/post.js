// The camera's own look: soft bloom around lamps and neon, a filmic tone curve, a gentle vignette and a little grain.
import * as THREE from "three";
const quad = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: true });
export class Post {
  constructor(renderer, samples) {
    this.r = renderer; const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples }); this.mips = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, o)); this.ups = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(4, 4, o));
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    this.down = pass(/* glsl */ `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o) { vec3 c = clamp(texture2D(t, vUv + o * px).rgb, vec3(0.0), vec3(24.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.95, 2.1, l); c /= 1.0 + 0.1 * l; } return c; }
      void main() { gl_FragColor = vec4(s(vec2(0.0)) * 0.25 + (s(vec2(1.0, 1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, -1.0))) * 0.1875, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass(/* glsl */ `varying vec2 vUv; uniform sampler2D a, b; uniform vec2 px;
      void main() { vec3 c = vec3(0.0); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { float w = (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0) / 16.0; c += texture2D(a, vUv + vec2(i, j) * px).rgb * w; } gl_FragColor = vec4(c * 0.86 + texture2D(b, vUv).rgb, 1.0); }`, { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.last = pass(/* glsl */ `varying vec2 vUv; uniform sampler2D t, b; uniform float k, time; 
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k; vec2 q = vUv - 0.5; float v = 1.0 - smoothstep(0.34, 0.92, length(q * vec2(1.0, 0.86))) * 0.52; gl_FragColor = vec4(c * v, 1.0);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3.0 - 2.0 * gl_FragColor.rgb), 0.1);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h(vUv * 731.0 + time) - 0.5) * 0.014; }`, { t: { value: null }, b: { value: null }, k: { value: 0.16 }, time: { value: 0 } });
  }
  size(w, h) { this.main.setSize(w, h); let a = w >> 1, b = h >> 1; this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (i < 4) this.ups[i].setSize(a, b); }); }
  blit(m, target) { this.mesh.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); const auto = r.shadowMap.autoUpdate; let src = this.main;
    this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height).multiplyScalar(i ? 1 : 1.5); u.first.value = i ? 0 : 1; this.blit(this.down, m); src = m; });
    for (let i = 3; i >= 0; i--) { const u = this.up.uniforms; u.a.value = src.texture; u.b.value = this.mips[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.blit(this.up, this.ups[i]); src = this.ups[i]; }
    const u = this.last.uniforms; u.t.value = this.main.texture; u.b.value = src.texture; u.time.value = (u.time.value + 0.37) % 7; this.blit(this.last, null); r.shadowMap.autoUpdate = auto;
  }
  dispose() { for (const t of [this.main, ...this.mips, ...this.ups]) t.dispose(); for (const m of [this.down, this.up, this.last]) m.dispose(); this.mesh.geometry.dispose(); }
}
