// Âncora: pós-processamento (bloom, aberração cromática, glitch, scanlines, grão) e partículas
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// Limita o brilho antes do bloom (evita quadros pretos por estouro em algumas GPUs)
const Limite = {
  uniforms: { tDiffuse: { value: null } }, vertexShader: VERT,
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c = vec3(c.r >= 0.0 ? min(c.r, 20.0) : 0.0, c.g >= 0.0 ? min(c.g, 20.0) : 0.0, c.b >= 0.0 ? min(c.b, 20.0) : 0.0); gl_FragColor = vec4(c, 1.0); }'
};

const Final = {
  uniforms: {
    tDiffuse: { value: null }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uAberr: { value: 0.002 }, uGrao: { value: 0.012 }, uScan: { value: 0.035 }, uGlitch: { value: 0 },
    uNet: { value: 0 }, uDrone: { value: 0 }, uDano: { value: 0 }, uAlarme: { value: 0 }, uImpacto: { value: 0 }
  },
  vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes;
    uniform float uT, uAberr, uGrao, uScan, uGlitch, uNet, uDrone, uDano, uAlarme, uImpacto;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      // Glitch: fatias horizontais deslocadas
      if (uGlitch > 0.001) {
        float fx = floor(uv.y * 26.0 + uT * 11.0);
        if (h(vec2(fx, floor(uT * 22.0))) > 1.0 - uGlitch * 0.22) uv.x += (h(vec2(fx * 1.7, floor(uT * 30.0))) - 0.5) * 0.045 * uGlitch;
      }
      vec2 d = uv - 0.5; float r2 = dot(d, d);
      vec2 off = d * (uAberr + uGlitch * 0.006 + uImpacto * 0.01) * (0.2 + r2 * 2.4);
      vec3 c = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      // Anamorphic streak: bounded bright-only samples, no extra render target.
      vec3 streak = vec3(0.0);
      for (int i = 1; i <= 3; i++) {
        vec2 o = vec2(float(i) * .008, 0.0);
        streak += max(texture2D(tDiffuse, uv + o).rgb - 1.0, 0.0) / float(i);
        streak += max(texture2D(tDiffuse, uv - o).rgb - 1.0, 0.0) / float(i);
      }
      c += streak * .065;
      c = mix(c * vec3(.94, 1.02, 1.07), c * vec3(1.05, .98, 1.02), smoothstep(.2, 1.5, max(c.r, max(c.g,c.b))));
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      float ln = l / (1.0 + l * 0.6);                                                          // compressão suave: brancos não estouram
      c = mix(c, vec3(ln * 0.2, ln * 0.82, ln * 1.05) + vec3(0.0, 0.01, 0.02), uNet * 0.78);   // Net-Vision
      c = mix(c, vec3(l * 0.85, l, l * 1.06), uDrone * 0.85);                                 // câmera do drone
      c *= 1.0 - (uScan + uDrone * 0.2 + uNet * 0.1) * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
      c *= 1.0 - smoothstep(0.12, 0.62, r2) * 0.8;                                            // vinheta
      c += vec3(0.9, 0.04, 0.1) * smoothstep(0.06, 0.5, r2) * (uDano * 0.6 + uAlarme * 0.16);
      c += vec3(0.55, 0.9, 1.0) * smoothstep(0.1, 0.55, r2) * uImpacto * 0.22;                 // pulso de impacto nas bordas
      c += (h(uv * uRes + uT * 61.0) - 0.5) * uGrao;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`
};

export function criarPos(renderer, scene, camera, q, semAO = []) {
  const alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa });
  const composer = new EffectComposer(renderer, alvo);
  composer.addPass(new RenderPass(scene, camera));
  // Oclusão de ambiente (GTAO): escurece cantos e encontros de parede com piso/teto
  let ao = null;
  if (q.ao) {
    ao = new GTAOPass(scene, camera, 4, 4, undefined, { radius: 0.22, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: q.ao, distanceFallOff: 1, screenSpaceRadius: false });
    ao.blendIntensity = 0.85;
    const base = ao.render.bind(ao);
    ao.render = (...args) => {
      const vis = semAO.filter((o) => o.visible);
      vis.forEach((o) => { o.visible = false; });
      try { base(...args); } finally { vis.forEach((o) => { o.visible = true; }); }
    };
    composer.addPass(ao);
  }
  composer.addPass(new ShaderPass(Limite));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.6, 0.55, 1.0);
  composer.addPass(bloom);
  const final = new ShaderPass(Final);
  composer.addPass(final);
  composer.addPass(new OutputPass());
  const u = final.uniforms;
  return {
    bloom, u,
    tamanho(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); u.uRes.value.set(w * pr, h * pr); },
    render(dt) { composer.render(dt); },
    dispose() { composer.passes.forEach((pass) => pass.dispose?.()); composer.dispose(); }
  };
}

// Âncora: partículas digitais flutuando — a caixa de partículas acompanha a câmera (custo fixo)
export function criarParticulas(n, altura, densNevoa) {
  const CAIXA = 14, pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), semente = new Float32Array(n);
  const paleta = [[0.13, 0.83, 0.93], [0.13, 0.83, 0.93], [1, 0.17, 0.84], [0.22, 1, 0.53]];
  for (let i = 0; i < n; i++) {
    pos.set([Math.random() * CAIXA, Math.random() * altura, Math.random() * CAIXA], i * 3);
    cor.set(paleta[Math.floor(Math.random() * paleta.length)], i * 3);
    semente[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 3));
  geo.setAttribute('aSemente', new THREE.BufferAttribute(semente, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uEscala: { value: 600 }, uForca: { value: 1 } },
    vertexShader: `
      uniform float uT, uEscala; uniform vec3 uCam;
      attribute vec3 aCor; attribute float aSemente;
      varying vec3 vCor; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uT * (0.02 + aSemente * 0.06), ${altura.toFixed(2)});
        p.x += sin(uT * 0.3 + aSemente * 40.0) * 0.25; p.z += cos(uT * 0.25 + aSemente * 31.0) * 0.25;
        p.xz = mod(p.xz - uCam.xz + ${(CAIXA / 2).toFixed(1)}, ${CAIXA.toFixed(1)}) - ${(CAIXA / 2).toFixed(1)} + uCam.xz;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        float pisca = 0.55 + 0.45 * sin(uT * (1.0 + aSemente * 3.0) + aSemente * 90.0);
        vA = pisca * exp(-${(densNevoa * densNevoa).toFixed(5)} * d * d) * smoothstep(0.15, 0.6, d) * smoothstep(7.0, 5.0, length(p.xz - uCam.xz));
        vCor = aCor;
        gl_PointSize = clamp(uEscala * (0.004 + aSemente * 0.006) / max(d, 0.1), 1.0, 6.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uForca; varying vec3 vCor; varying float vA;
      void main(){
        vec2 q = abs(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.3, max(q.x, q.y));   // "pixel" quadrado
        gl_FragColor = vec4(vCor * 1.2, a * vA * uForca * 0.8);
      }`
  });
  const pontos = new THREE.Points(geo, mat);
  pontos.frustumCulled = false;
  return { pontos, u: mat.uniforms };
}

// Âncora: faíscas (rajadas ao hackear, cortar energia, lançar isca)
export function criarFaiscas(max = 320) {
  const pos = new Float32Array(max * 3), cor = new Float32Array(max * 3), vel = new Float32Array(max * 3), base = new Float32Array(max * 3), vida = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const mat = new THREE.PointsMaterial({ size: 0.016, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pontos = new THREE.Points(geo, mat);
  pontos.frustumCulled = false;
  const tinta = new THREE.Color();
  let prox = 0;
  return {
    pontos,
    reset() { vida.fill(0); pos.fill(0); cor.fill(0); vel.fill(0); prox = 0; geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; },
    rajada(x, h, z, corHex, n = 20) {
      tinta.set(corHex);
      for (let i = 0; i < n; i++) {
        const p = prox; prox = (prox + 1) % max;
        pos.set([x, h, z], p * 3); base.set([tinta.r, tinta.g, tinta.b], p * 3);
        const a = Math.random() * Math.PI * 2, f = 0.4 + Math.random() * 1.6;
        vel.set([Math.cos(a) * f, Math.random() * 1.8, Math.sin(a) * f], p * 3);
        vida[p] = 0.5 + Math.random() * 0.6;
      }
    },
    atualizar(dt) {
      for (let p = 0; p < max; p++) {
        if (vida[p] <= 0) continue;
        vida[p] -= dt;
        const i = p * 3, b = vida[p] > 0 ? Math.min(1, vida[p] * 2) * 2.5 : 0;
        vel[i + 1] -= 3.2 * dt;
        pos[i] += vel[i] * dt; pos[i + 1] = Math.max(0.01, pos[i + 1] + vel[i + 1] * dt); pos[i + 2] += vel[i + 2] * dt;
        if (pos[i + 1] <= 0.011) { vel[i + 1] *= -0.4; vel[i] *= 0.6; vel[i + 2] *= 0.6; }
        cor[i] = base[i] * b; cor[i + 1] = base[i + 1] * b; cor[i + 2] = base[i + 2] * b;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    }
  };
}
