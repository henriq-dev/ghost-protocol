// Âncora: mundo 3D (three.js) — só desenha o estado da simulação, sem regras de jogo
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { tamanhoReflexo } from './desempenho.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PLANTA, LARG, ALT, LASERS, PONTOS, CAMERAS, solido, raio, dist } from './mapa.js';
import { texParede, texParedeNeon, texPiso, texTeto, texRack, criarTelaConsole, texLetreiro, texBrilho, criarTelaDeck } from './texturas.js';
import { criarParticulas, criarFaiscas } from './efeitos.js';

export const ALTURA = 1.3;      // pé-direito
const NEVOA = 0.085;            // densidade da neblina
const COR = { ciano: '#22d3ee', magenta: '#ff2bd6', verde: '#39ff88', ambar: '#fb923c', vermelho: '#ff3048', roxo: '#c084fc', luz: '#bfefff' };

// Âncora: níveis de qualidade gráfica
export const QUALIDADE = {
  desempenho: { tex: 512, ao: 0, pr: 1, msaa: 0, luzes: 4, sombras: 0, mapa: 512, reflexo: 0, particulas: 600, feixes: false, luzGuarda: 0 },
  alta: { revezar: true, tex: 1024, ao: 8, pr: 1.5, msaa: 4, luzes: 5, sombras: 3, mapa: 1024, reflexo: 0.5, particulas: 1600, feixes: true, luzGuarda: 5 },
  ultra: { tex: 1024, ao: 16, pr: 2, msaa: 4, luzes: 6, sombras: 5, mapa: 1024, reflexo: 1, particulas: 3000, feixes: true, luzGuarda: 5 }
};

const hdr = (cor, f) => new THREE.Color(cor).multiplyScalar(f);
const suave = (atual, alvo, k, dt) => atual + (alvo - atual) * (1 - Math.exp(-k * dt));

// Feixe de luz "volumétrico": cone aditivo que some nas bordas e com a distância
function matFeixe(cor, opacidade) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uCor: { value: new THREE.Color(cor) }, uOp: { value: opacidade } },
    vertexShader: `
      varying float vH, vFace, vD;
      void main(){
        vH = uv.y;
        #ifdef USE_INSTANCING
          mat4 mm = modelMatrix * instanceMatrix;
        #else
          mat4 mm = modelMatrix;
        #endif
        vec4 w = mm * vec4(position, 1.0);
        vFace = abs(dot(normalize(mat3(mm) * normal), normalize(cameraPosition - w.xyz)));
        vec4 mv = viewMatrix * w; vD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uCor; uniform float uOp; varying float vH, vFace, vD;
      void main(){
        float a = vFace * vFace * (0.1 + 0.9 * vH * vH) * uOp * exp(-${(NEVOA * NEVOA).toFixed(5)} * vD * vD) * smoothstep(0.1, 0.7, vD);
        gl_FragColor = vec4(uCor, a);
      }`
  });
}

// Reflexo do piso molhado: somado por cima do piso iluminado
const ShaderReflexo = {
  name: 'PisoMolhado',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uForca: { value: 0.32 }, uTempo: { value: 0 } },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vD;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
      vec4 mv = viewMatrix * w; vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 color; uniform float uForca, uTempo;
    varying vec4 vUv; varying vec3 vW; varying float vD;
    void main(){
      vec4 uvp = vUv;
      uvp.xy += vec2(sin(vW.z * 9.0 + vW.x * 3.0 + uTempo * .8), cos(vW.x * 8.0 - vW.z * 2.0 + uTempo * .6)) * 0.002 * uvp.w;   // ondulação
      vec3 r = min(texture2DProj(tDiffuse, uvp).rgb, vec3(6.0));
      float f = 1.0 - clamp(normalize(cameraPosition - vW).y, 0.0, 1.0);
      float fresnel = 0.1 + 0.9 * f * f * f;
      float poca = smoothstep(.2, .65, sin(vW.x * 2.3) * cos(vW.z * 1.7) * .5 + .5);
      gl_FragColor = vec4(r * color * uForca * poca * fresnel * exp(-${(NEVOA * NEVOA).toFixed(5)} * vD * vD), 1.0);
    }`
};

// Onde fixar algo na parede vizinha de uma célula
function fixarNaParede(p) {
  for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    if (solido(p.x + dx, p.y + dz)) return { x: p.x + dx * 0.47, z: p.y + dz * 0.47, rot: Math.atan2(-dx, -dz) };
  }
  return { x: p.x, z: p.y, rot: 0 };
}

export function criarCena(renderer, aj) {
  const q = QUALIDADE[aj.qualidade] || QUALIDADE.alta;
  renderer.shadowMap.enabled = q.sombras > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Âncora: no nível Alta, sombras e reflexo se atualizam quadro sim, quadro não
  renderer.shadowMap.autoUpdate = !q.revezar;
  renderer.shadowMap.needsUpdate = true;
  let quadroPar = true, reflexoPendente = true;

  const scene = new THREE.Scene();
  const corNevoa = new THREE.Color('#06101a'), corNevoaAlarme = new THREE.Color('#1c0508');
  scene.background = corNevoa.clone();
  scene.fog = new THREE.FogExp2(corNevoa.clone(), NEVOA);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const salaAmbiente = new RoomEnvironment();
  const ambiente = pmrem.fromScene(salaAmbiente, 0.04); salaAmbiente.dispose();
  scene.environment = ambiente.texture; scene.environmentIntensity = 0.12;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(aj.fov, 16 / 9, 0.03, 60);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const camPip = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 40);
  camPip.rotation.order = 'YXZ';
  scene.add(camPip);

  const hemi = new THREE.HemisphereLight('#7fa8e8', '#101822', 0.42);
  scene.add(hemi);

  // ---------- Âncora: materiais ----------
  // Paredes: uma variação por zona (0 corredores · 1 área técnica · 2 núcleo · 3 manutenção), cada uma com seu par de neons
  const zona = (x, y) => (y >= 15 ? 3 : x < 18 ? 0 : y < 6 ? 1 : 2);
  const neonAlarme = texParedeNeon(COR.vermelho, COR.vermelho);
  const neons = [[COR.ciano, COR.magenta], [COR.verde, COR.ciano], [COR.roxo, COR.magenta], [COR.ambar, '#ffd166']].map(([a, b]) => texParedeNeon(a, b));
  const matParedes = neons.map((neon, i) => {
    const t = texParede(i, q.tex);
    return new THREE.MeshStandardMaterial({ map: t.mapa, normalMap: t.normal, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.55, metalness: 0.65, emissive: '#ffffff', emissiveMap: neon, emissiveIntensity: 1.7 });
  });
  const tPiso = texPiso([LARG / 2, ALT / 2], q.tex);
  const matPiso = new THREE.MeshStandardMaterial({ map: tPiso.mapa, roughnessMap: tPiso.rugosidade, normalMap: tPiso.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 1, metalness: 0.6 });
  const matTeto = new THREE.MeshStandardMaterial({ map: texTeto([LARG / 2, ALT / 2]), roughness: 0.8, metalness: 0.4 });
  const tRack = texRack();
  const matRack = new THREE.MeshStandardMaterial({ map: tRack.mapa, normalMap: tRack.normal, roughness: 0.45, metalness: 0.8, emissive: '#ffffff', emissiveMap: tRack.neon, emissiveIntensity: 3 });
  const mats = {
    armadura: new THREE.MeshStandardMaterial({ color: '#3d4f6c', roughness: 0.35, metalness: 0.85 }),
    roupa: new THREE.MeshStandardMaterial({ color: '#161d2b', roughness: 0.8, metalness: 0.2 }),
    bota: new THREE.MeshStandardMaterial({ color: '#080b11', roughness: 0.5, metalness: 0.6 }),
    escuro: new THREE.MeshStandardMaterial({ color: '#111925', roughness: 0.4, metalness: 0.8 })
  };
  const brilho = texBrilho();

  // ---------- Âncora: arquitetura (paredes e racks instanciados) ----------
  const celulas = { '#': [], K: [] };
  PLANTA.forEach((linha, y) => [...linha].forEach((ch, x) => {
    if ((ch === '#' || ch === 'K') && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solido(x + dx, y + dy))) celulas[ch].push([x, y]);
  }));
  const geoBloco = new THREE.BoxGeometry(1, ALTURA, 1), mtx = new THREE.Matrix4(), tinta = new THREE.Color();
  const grupos = [...matParedes.map((mat, z) => [celulas['#'].filter(([x, y]) => zona(x, y) === z), mat]), [celulas.K, matRack]];
  for (const [lista, mat] of grupos) {
    if (!lista.length) continue;
    const inst = new THREE.InstancedMesh(geoBloco, mat, lista.length);
    lista.forEach(([x, y], i) => {
      inst.setMatrixAt(i, mtx.makeTranslation(x + 0.5, ALTURA / 2, y + 0.5));
      inst.setColorAt(i, tinta.setScalar(0.82 + ((x * 7 + y * 13) % 5) * 0.045));
    });
    inst.castShadow = inst.receiveShadow = true;
    scene.add(inst);
  }
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(LARG, ALT).rotateX(-Math.PI / 2), matPiso);
  piso.position.set(LARG / 2, 0, ALT / 2); piso.receiveShadow = true; scene.add(piso);
  const teto = new THREE.Mesh(new THREE.PlaneGeometry(LARG, ALT).rotateX(Math.PI / 2), matTeto);
  teto.position.set(LARG / 2, ALTURA, ALT / 2); scene.add(teto);

  let reflexo = null;
  if (q.reflexo) {
    reflexo = new Reflector(new THREE.PlaneGeometry(LARG, ALT), {
      shader: ShaderReflexo, color: 0xffffff, multisample: 0, clipBias: 0.003,
      textureWidth: Math.floor(innerWidth * q.reflexo), textureHeight: Math.floor(innerHeight * q.reflexo)
    });
    if (q.revezar) {
      const refletir = reflexo.onBeforeRender;
      reflexo.onBeforeRender = function (...args) {
        if (args[2] !== camera || !reflexoPendente) return;   // args[2] = câmera: o PiP reaproveita a imagem
        reflexoPendente = false; refletir.apply(this, args);
      };
    }
    reflexo.rotation.x = -Math.PI / 2; reflexo.position.set(LARG / 2, 0.004, ALT / 2);
    Object.assign(reflexo.material, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    scene.add(reflexo);
  }

  // ---------- Âncora: detalhes do teto (vigas, tubulação e eletrodutos junto às paredes) ----------
  const livre = (x, y) => !solido(x, y), molde = new THREE.Object3D(), vigas = [], canos = [];
  for (let y = 1; y < ALT - 1; y++) for (let x = 1; x < LARG - 1; x++) {
    if (!livre(x, y)) continue;
    const corredorX = livre(x - 1, y) || livre(x + 1, y), corredorZ = livre(x, y - 1) || livre(x, y + 1);
    if (x % 2 === 1 && ((x >> 1) + y) % 2 === 1) vigas.push([x + 0.5, y + 0.5, corredorX ? 0 : Math.PI / 2]);
    if (corredorX && solido(x, y + 1)) canos.push([x + 0.5, y + 0.88, 0], [x + 0.5, y + 0.79, 0]);
    if (corredorZ && solido(x + 1, y)) canos.push([x + 0.88, y + 0.5, Math.PI / 2], [x + 0.79, y + 0.5, Math.PI / 2]);
  }
  const matMetal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.38, metalness: 0.85 });
  const instVigas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.08, 1), mats.escuro, vigas.length);
  vigas.forEach(([x, z, r], i) => { molde.position.set(x, ALTURA - 0.04, z); molde.rotation.set(0, r, 0); molde.scale.setScalar(1); molde.updateMatrix(); instVigas.setMatrixAt(i, molde.matrix); });
  const instCanos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.026, 0.026, 1, 10).rotateZ(Math.PI / 2), matMetal, canos.length);
  canos.forEach(([x, z, r], i) => {
    const fino = i % 2 === 1;
    molde.position.set(x, ALTURA - (fino ? 0.03 : 0.045), z); molde.rotation.set(0, r, 0); molde.scale.set(1, fino ? 0.5 : 1, fino ? 0.5 : 1); molde.updateMatrix();
    instCanos.setMatrixAt(i, molde.matrix);
    instCanos.setColorAt(i, tinta.set(fino ? '#b4611a' : (i >> 1) % 7 === 0 ? '#8a2f35' : '#5b6b7d'));
  });
  instCanos.receiveShadow = true;
  scene.add(instVigas, instCanos);

  // Instanced service panels, framing and under-floor route lighting.
  const detalhes = [], guias = [];
  for (let y = 1; y < ALT - 1; y++) for (let x = 1; x < LARG - 1; x++) {
    if (solido(x, y)) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!solido(x + dx, y + dz)) continue;
      if ((x * 7 + y * 11) % 3 === 0) detalhes.push([x + .5 + dx * .48, y + .5 + dz * .48, Math.atan2(dx, dz)]);
    }
    if ((x + y) % 4 === 0) guias.push([x + .5, y + .5]);
  }
  const paineis = new THREE.InstancedMesh(new THREE.BoxGeometry(.08, ALTURA, .045), mats.escuro, detalhes.length);
  detalhes.forEach(([x,z,r],i) => { molde.position.set(x, ALTURA / 2, z); molde.rotation.set(0,r,0); molde.scale.setScalar(1); molde.updateMatrix(); paineis.setMatrixAt(i,molde.matrix); });
  paineis.castShadow = paineis.receiveShadow = true; scene.add(paineis);
  const matGuia = new THREE.MeshBasicMaterial({color: hdr(COR.ciano, 1.7)});
  const guiaPiso = new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.006,.012), matGuia, guias.length);
  guias.forEach(([x,z],i) => guiaPiso.setMatrixAt(i,mtx.makeTranslation(x,.008,z))); scene.add(guiaPiso);
  // Low-lying procedural vapor, only on high tiers, one draw call.
  let vapor = null;
  if (q.feixes) {
    const matVapor = new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, side:THREE.DoubleSide,
      uniforms:{uT:{value:0},uCor:{value:new THREE.Color('#5a9bab')}},
      vertexShader:'varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vD=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader:'uniform float uT; uniform vec3 uCor; varying vec2 vUv; varying float vD; void main(){ float n=sin(vUv.x*180.+uT*.25)*sin(vUv.y*120.-uT*.2); float a=(.015+.015*n)*exp(-vD*vD*.012)*smoothstep(.2,1.,vD); gl_FragColor=vec4(uCor,a); }'
    });
    vapor = new THREE.Mesh(new THREE.PlaneGeometry(LARG,ALT).rotateX(-Math.PI/2),matVapor);
    vapor.position.set(LARG/2,.09,ALT/2); scene.add(vapor);
  }

  // ---------- Âncora: luminárias, feixes e poças de luz ----------
  const luminarias = [];
  for (let y = 1; y < ALT - 1; y++) for (let x = 1; x < LARG - 1; x += 2) {
    if (!solido(x, y) && ((x >> 1) + y) % 2 === 0) luminarias.push({ x: x + 0.5, z: y + 0.5, d: 0 });
  }
  const matBarra = new THREE.MeshBasicMaterial({ color: hdr(COR.luz, 1.5) });
  const barras = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.04, 0.12), matBarra, luminarias.length);
  const matPoca = new THREE.MeshBasicMaterial({ map: brilho, color: COR.luz, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
  const pocas = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2), matPoca, luminarias.length);
  const matFeixes = matFeixe(COR.luz, 0.04);
  const feixes = q.feixes ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, ALTURA - 0.05, 20, 1, true), matFeixes, luminarias.length) : null;
  luminarias.forEach((l, i) => {
    barras.setMatrixAt(i, mtx.makeTranslation(l.x, ALTURA - 0.02, l.z));
    pocas.setMatrixAt(i, mtx.makeTranslation(l.x, 0.008, l.z));
    feixes?.setMatrixAt(i, mtx.makeTranslation(l.x, (ALTURA - 0.05) / 2, l.z));
  });
  scene.add(barras, pocas); if (feixes) scene.add(feixes);

  // Luzes reais: um conjunto fixo que acompanha as luminárias mais próximas da câmera
  const luzes = Array.from({ length: q.luzes }, (_, i) => {
    const l = new THREE.SpotLight(COR.luz, 0, 5.5, 1.08, 1, 1.5);
    if (i < q.sombras) {
      l.castShadow = true; l.shadow.mapSize.set(q.mapa, q.mapa);
      l.shadow.camera.near = 0.05; l.shadow.camera.far = 3; l.shadow.bias = -0.003; l.shadow.normalBias = 0.02;
    }
    scene.add(l, l.target);
    return l;
  });
  const LUZ_FORCA = 4.2;

  // ---------- Âncora: consoles, núcleo de dados, saída e letreiros ----------
  const letreiro = (texto, cor, w, moldura = true) => new THREE.Mesh(
    new THREE.PlaneGeometry(w, w / 4),
    new THREE.MeshBasicMaterial({ map: texLetreiro(texto, cor, moldura), color: hdr('#ffffff', 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  const caixa = (w, h, d, mat, x, y, z, pai) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); me.position.set(x, y, z); me.castShadow = true; pai.add(me); return me; };

  function criarConsole(ponto, cor, titulo) {
    const f = fixarNaParede(ponto), g = new THREE.Group();
    g.position.set(f.x, 0, f.z); g.rotation.y = f.rot;
    caixa(0.74, 0.54, 0.05, mats.escuro, 0, 0.68, 0, g);
    const ecra = criarTelaConsole(cor, titulo); ecra.desenhar(0, 'normal');
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), new THREE.MeshBasicMaterial({ map: ecra.textura, color: hdr('#ffffff', 1.5) }));
    tela.position.set(0, 0.7, 0.03); g.add(tela);
    caixa(0.5, 0.03, 0.16, mats.escuro, 0, 0.4, 0.1, g).rotation.x = 0.35;
    const neon = new THREE.MeshBasicMaterial({ color: hdr(cor, 2.5) });
    caixa(0.02, 0.54, 0.02, neon, -0.38, 0.68, 0.03, g).castShadow = false;
    caixa(0.02, 0.54, 0.02, neon, 0.38, 0.68, 0.03, g).castShadow = false;
    const rot = letreiro(titulo, cor, 0.7); rot.position.set(0, 1.1, 0.03); g.add(rot);
    const luz = new THREE.PointLight(cor, 1.6, 3.5, 1.8); luz.position.set(0, 0.8, 0.45); g.add(luz);
    scene.add(g);
    return { g, tela, ecra, neon, luz, cor: new THREE.Color(cor) };
  }
  const cTerminal = criarConsole(PONTOS.T, COR.ciano, 'SEGURANÇA');
  const cEnergia = criarConsole(PONTOS.P, COR.ambar, 'ENERGIA');
  const cManutencao = criarConsole(PONTOS.M, '#ffd166', 'MANUTENÇÃO');

  // Núcleo de dados: holograma flutuante sobre um emissor no piso
  const nucleo = new THREE.Group(); nucleo.position.set(PONTOS.D.x, 0, PONTOS.D.y); scene.add(nucleo);
  const matNucleo = new THREE.MeshBasicMaterial({ color: hdr(COR.roxo, 2.4), wireframe: true });
  const cristal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), matNucleo); cristal.position.y = 0.86; nucleo.add(cristal);
  const miolo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: hdr('#f5d0ff', 3) })); miolo.position.y = 0.86; nucleo.add(miolo);
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: hdr(COR.roxo, 2.5) })); anel.position.y = 0.014; nucleo.add(anel);
  const coluna = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.33, ALTURA - 0.02, 24, 1, true), matFeixe(COR.roxo, 0.22)); coluna.position.y = ALTURA / 2; nucleo.add(coluna);
  const rotNucleo = letreiro('ARQUIVO FANTASMA', COR.roxo, 0.8, false); rotNucleo.position.y = 1.14; nucleo.add(rotNucleo);
  const luzNucleo = new THREE.PointLight(COR.roxo, 2.2, 4.5, 1.8); luzNucleo.position.y = 0.8; nucleo.add(luzNucleo);

  // Saídas: a principal (X) e a de emergência (Z), esta liberada pelo terminal de manutenção
  function criarSaida(ponto, cor, titulo) {
    const f = fixarNaParede(ponto), g = new THREE.Group();
    g.position.set(f.x, 0, f.z); g.rotation.y = f.rot; scene.add(g);
    const mat = new THREE.MeshBasicMaterial({ color: hdr(cor, 2.6) });
    caixa(0.05, 1.04, 0.05, mat, -0.36, 0.52, 0.03, g); caixa(0.05, 1.04, 0.05, mat, 0.36, 0.52, 0.03, g); caixa(0.77, 0.05, 0.05, mat, 0, 1.04, 0.03, g);
    const veu = new THREE.Mesh(new THREE.PlaneGeometry(0.67, 1), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
    veu.position.set(0, 0.5, 0.025); g.add(veu);
    const rot = letreiro(titulo, cor, 0.6); rot.position.set(0, 1.19, 0.03); g.add(rot);
    const luz = new THREE.PointLight(cor, 1.6, 3.5, 1.8); luz.position.set(0, 0.7, 0.45); g.add(luz);
    return { g, mat, veu, rot, luz, cor: new THREE.Color(cor) };
  }
  const saidaX = criarSaida(PONTOS.X, COR.verde, 'SAÍDA');
  const saidaZ = criarSaida(PONTOS.Z, COR.ambar, 'EMERGÊNCIA');

  // Letreiros holográficos espalhados pelas paredes (posição determinística)
  const TEXTOS = [['NEXUS', COR.ciano], ['SETOR 07', COR.magenta], ['ACESSO RESTRITO', COR.vermelho], ['// VIGILÂNCIA ATIVA', COR.verde], ['NÚCLEO DE DADOS', COR.roxo], ['0x7F3A · NET', COR.verde], ['SERVIDORES', COR.ciano], ['NÍVEL 4', COR.magenta], ['MANUTENÇÃO', '#ffd166'], ['BOMBA 04', COR.ambar], ['DUTOS · NÃO ABRIR', COR.vermelho]];
  const letreiros = [];
  celulas['#'].forEach(([x, y]) => [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], d) => {
    if (solido(x + dx, y + dz) || (x * 73 + y * 151 + d * 31) % 9 !== 0) return;
    if ([PONTOS.T, PONTOS.P, PONTOS.X, PONTOS.M, PONTOS.Z].some((p) => Math.floor(p.x) === x + dx && Math.floor(p.y) === y + dz)) return;
    const [texto, cor] = TEXTOS[(x * 3 + y * 5 + d) % TEXTOS.length];
    const l = letreiro(texto, cor, 0.8);
    l.position.set(x + 0.5 + dx * 0.512, 0.86, y + 0.5 + dz * 0.512); l.rotation.y = Math.atan2(dx, dz);
    l.userData.base = 1.5; l.userData.fase = (x * 17 + y * 29) % 100;
    scene.add(l); letreiros.push(l);
  }));

  // ---------- Âncora: lasers ----------
  const matLaser = new THREE.MeshBasicMaterial({ color: hdr(COR.vermelho, 4) });
  const lasers = new THREE.Group(); scene.add(lasers);
  LASERS.forEach((l) => {
    [0.46, 0.64, 0.82].forEach((h) => {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6).rotateX(Math.PI / 2), matLaser);
      f.position.set(l.x, h, l.y + 0.5); lasers.add(f);
    });
  });
  const emissores = new THREE.Group(); scene.add(emissores);
  LASERS.forEach((l) => [0, 1].forEach((s) => caixa(0.06, 0.5, 0.03, mats.escuro, l.x, 0.64, l.y + s * 0.97 + 0.015, emissores)));

  // ---------- Âncora: guardas ----------
  const geoBarra = new THREE.PlaneGeometry(0.34, 0.035);
  const matHaloVisor = new THREE.SpriteMaterial({ map: brilho, color: '#ff4058', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const matBarraFundo = new THREE.MeshBasicMaterial({ color: '#05070d', transparent: true, opacity: 0.75, depthTest: false });
  function criarGuarda() {
    // Materiais próprios por guarda: o piscar de dano não pode contaminar os outros
    const mArm = mats.armadura.clone(), mRoupa = mats.roupa.clone();
    const g = new THREE.Group(), corpo = new THREE.Group(); corpo.scale.setScalar(0.86); g.add(corpo);
    const visor = new THREE.MeshBasicMaterial({ color: hdr('#ff5a6e', 3) });
    const pernas = [-1, 1].map((s) => {
      const p = new THREE.Group(); p.position.set(s * 0.068, 0.44, 0); corpo.add(p);
      caixa(0.1, 0.44, 0.12, mRoupa, 0, -0.22, 0, p); caixa(0.108, 0.12, 0.13, mArm, 0, -0.2, 0.006, p); caixa(0.11, 0.06, 0.18, mats.bota, 0, -0.41, 0.025, p);
      return p;
    });
    caixa(0.3, 0.3, 0.17, mRoupa, 0, 0.6, 0, corpo); caixa(0.32, 0.2, 0.2, mArm, 0, 0.65, 0, corpo);
    caixa(0.3, 0.05, 0.19, mats.bota, 0, 0.46, 0, corpo); caixa(0.2, 0.22, 0.08, mArm, 0, 0.62, -0.12, corpo);
    [-0.1, 0, 0.1].forEach((x) => caixa(0.07, 0.07, 0.04, mats.bota, x, 0.51, 0.1, corpo));
    const bracos = [-1, 1].map((s) => {
      const b = new THREE.Group(); b.position.set(s * 0.2, 0.73, 0); corpo.add(b);
      caixa(0.08, 0.3, 0.09, mRoupa, 0, -0.14, 0, b); caixa(0.13, 0.09, 0.14, mArm, 0, 0.005, 0, b);
      return b;
    });
    const cabeca = new THREE.Group(); cabeca.position.set(0, 0.86, 0); corpo.add(cabeca);
    const elmo = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), mArm); elmo.scale.set(1, 1.12, 1.12); elmo.castShadow = true; cabeca.add(elmo);
    caixa(0.15, 0.035, 0.03, visor, 0, 0.012, 0.097, cabeca).castShadow = false;
    const halo = new THREE.Sprite(matHaloVisor); halo.position.set(0, 0.012, 0.13); halo.scale.setScalar(0.32); cabeca.add(halo);
    caixa(0.09, 0.02, 0.02, visor, 0, 0.67, 0.105, corpo).castShadow = false;
    caixa(0.045, 0.06, 0.42, mats.bota, 0.1, 0.56, 0.17, corpo).rotation.y = -0.22;
    // Lanterna: luz real + cone visível
    const luz = new THREE.SpotLight('#ffe7c2', 5, 6.5, 0.52, 0.8, 1.4); luz.position.set(0, 0.6, 0.16);
    const alvo = new THREE.Object3D(); alvo.position.set(0, 0.2, 3); g.add(luz, alvo); luz.target = alvo;
    luz.visible = q.luzGuarda > 0;   // Desempenho: sem lanterna real (cada SpotLight pesa em todos os materiais)
    const matCone = matFeixe('#ffe7c2', 0.08);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3, 20, 1, true).translate(0, -1.5, 0).rotateX(-Math.PI / 2), matCone);
    cone.position.set(0, 0.6, 0.18); cone.rotation.x = 0.13; cone.visible = q.feixes; g.add(cone);
    // Contorno da Net-Vision (visível através das paredes)
    const contorno = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.46, 0.84, 0.46)), new THREE.LineBasicMaterial({ color: hdr(COR.vermelho, 2), depthTest: false, transparent: true }));
    contorno.position.y = 0.42; contorno.renderOrder = 10; g.add(contorno);
    // Barra de vida (aparece só depois do primeiro dano)
    const barra = new THREE.Group(); barra.position.y = 1.02; barra.visible = false; g.add(barra);
    const fundoBarra = new THREE.Mesh(geoBarra, matBarraFundo); fundoBarra.renderOrder = 11; barra.add(fundoBarra);
    const matVida = new THREE.MeshBasicMaterial({ color: hdr(COR.vermelho, 2), depthTest: false, transparent: true });
    const vida = new THREE.Mesh(geoBarra, matVida); vida.scale.set(0.96, 0.6, 1); vida.position.z = 0.001; vida.renderOrder = 12; barra.add(vida);
    scene.add(g);
    return { g, corpo, mArm, mRoupa, barra, vida, matVida, pernas, bracos, visor, luz, matCone, contorno, cone, fase: 0, px: 0, pz: 0, cor: new THREE.Color(), leque: criarLeque(COR.verde) };
  }
  // Os corpos são criados sob demanda: a quantidade vem da simulação, não daqui
  const guardas3d = [];

  // ---------- Âncora: câmeras de segurança e cones de visão ----------
  function criarLeque(cor) {
    const geo = new THREE.BufferGeometry(), N = 13;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3));
    const idx = []; for (let i = 1; i < N; i++) idx.push(0, i + 1, i);
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
    return m;
  }
  function atualizarLeque(m, o, meio, alcance, cor, opacidade) {
    const p = m.geometry.attributes.position;
    p.setXYZ(0, o.x, 0.014, o.y);
    for (let i = -6; i <= 6; i++) {
      const a = o.a + (meio * i) / 6, d = Math.min(alcance, raio(o.x, o.y, a).d - 0.02);
      p.setXYZ(i + 7, o.x + Math.cos(a) * d, 0.014, o.y + Math.sin(a) * d);
    }
    p.needsUpdate = true; m.material.color.set(cor); m.material.opacity = opacidade;
  }
  function criarCamera3d() {
    const g = new THREE.Group();
    caixa(0.05, 0.1, 0.05, mats.escuro, 0, 0.08, 0, g);
    const corpo = new THREE.Group(); corpo.rotation.x = 0.35; g.add(corpo);
    caixa(0.1, 0.09, 0.2, mats.armadura, 0, 0, 0.04, corpo);
    const lente = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.04, 14).rotateX(Math.PI / 2), mats.bota); lente.position.z = 0.16; corpo.add(lente);
    const led = new THREE.MeshBasicMaterial({ color: hdr(COR.vermelho, 4) });
    caixa(0.025, 0.025, 0.02, led, 0.03, 0.03, 0.145, corpo).castShadow = false;
    scene.add(g);
    return { g, led, leque: criarLeque(COR.ambar) };
  }
  const cameras3d = [];

  // Linhas de dados da Net-Vision (câmeras → terminal que as controla)
  const ptsRede = [];
  CAMERAS.forEach((k, i) => {
    const alvo = i < 2 ? PONTOS.T : PONTOS.P;
    if (dist(k, alvo) < 14) ptsRede.push(new THREE.Vector3(k.x, 0.98, k.y), new THREE.Vector3(alvo.x, 0.7, alvo.y));
  });
  const rede = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ptsRede), new THREE.LineDashedMaterial({ color: hdr(COR.ciano, 2), dashSize: 0.12, gapSize: 0.08, depthTest: false, transparent: true }));
  rede.computeLineDistances(); rede.renderOrder = 9; rede.visible = false; scene.add(rede);

  // ---------- Âncora: Ghost (visto pelo drone e pelas câmeras) ----------
  const ghost = new THREE.Group(); scene.add(ghost);
  const matGhost = new THREE.MeshStandardMaterial({ color: '#34436a', roughness: 0.7, metalness: 0.2, emissive: '#0a1430' });
  const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 6, 12), matGhost); tronco.position.y = 0.3; tronco.castShadow = true; ghost.add(tronco);
  const capuz = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), matGhost); capuz.position.set(0, 0.58, 0.01); capuz.castShadow = true; ghost.add(capuz);
  const matFio = new THREE.MeshBasicMaterial({ color: hdr(COR.ciano, 3) });
  caixa(0.012, 0.2, 0.012, matFio, -0.07, 0.34, -0.1, ghost).castShadow = false; caixa(0.012, 0.2, 0.012, matFio, 0.07, 0.34, -0.1, ghost).castShadow = false;
  caixa(0.11, 0.02, 0.02, matFio, 0, 0.585, 0.09, ghost).castShadow = false;

  // ---------- Âncora: cyberdeck em primeira pessoa ----------
  const deckTela = criarTelaDeck();
  const mao = new THREE.Group(); camera.add(mao);
  const deck = new THREE.Group(); deck.position.set(-0.125, -0.082, -0.2); deck.rotation.set(-0.42, 0.42, 0.06); deck.scale.setScalar(0.6); mao.add(deck);
  const semSombra = (o) => { o.castShadow = false; return o; };
  semSombra(caixa(0.118, 0.082, 0.012, mats.escuro, 0, 0, 0, deck));
  const visorDeck = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0625), new THREE.MeshBasicMaterial({ map: deckTela.textura, color: hdr('#ffffff', 0.85) }));
  visorDeck.position.z = 0.0066; deck.add(visorDeck);
  const matBorda = new THREE.MeshBasicMaterial({ color: hdr(COR.ciano, 1.1) });
  semSombra(caixa(0.118, 0.003, 0.014, matBorda, 0, -0.043, 0, deck)); semSombra(caixa(0.004, 0.03, 0.02, mats.armadura, 0.05, 0.055, 0, deck));
  // Antebraço saindo por baixo do cyberdeck (atrás da tela, para não cobri-la)
  semSombra(caixa(0.05, 0.2, 0.045, mats.roupa, -0.085, -0.12, -0.022, deck)).rotation.z = 0.55;
  semSombra(caixa(0.004, 0.16, 0.047, matBorda, -0.06, -0.125, -0.022, deck)).rotation.z = 0.55;
  [0, 1, 2, 3].forEach((i) => semSombra(caixa(0.03, 0.014, 0.016, mats.bota, -0.058, -0.03 + i * 0.017, 0.012, deck)));
  const luzDeck = new THREE.PointLight(COR.ciano, 0.12, 1.2, 2); luzDeck.position.set(-0.05, -0.02, -0.1); mao.add(luzDeck);

  // ---------- Âncora: bastão de choque em primeira pessoa e efeitos de golpe ----------
  const arma = new THREE.Group(); arma.position.set(0.13, -0.1, -0.24); arma.rotation.set(-0.5, -0.15, -0.2); mao.add(arma);
  const matPonta = new THREE.MeshBasicMaterial({ color: hdr(COR.ciano, 2.2) });
  // Âncora: bastão modelado com cilindros (eixo Z) — cabo, anéis de energia, bobinas e emissor
  const cil = (r1, r2, c, mat, z, pai = arma, seg = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, c, seg).rotateX(Math.PI / 2), mat);
    m.position.z = z; semSombra(m); pai.add(m); return m;
  };
  cil(0.014, 0.014, 0.1, mats.escuro, 0.075);                      // cabo
  [0.045, 0.075, 0.105].forEach((z) => cil(0.0155, 0.0155, 0.006, mats.armadura, z));   // aros do cabo
  cil(0.019, 0.016, 0.03, mats.armadura, 0.02);                    // guarda de mão
  cil(0.0085, 0.0085, 0.11, mats.armadura, -0.05);                 // haste
  [-0.03, -0.055, -0.08].forEach((z) => cil(0.0125, 0.0125, 0.007, matPonta, z, arma, 12));  // bobinas brilhantes
  const ponta = cil(0.0065, 0.0065, 0.13, matPonta, -0.07, arma, 8);   // núcleo de energia (referência do golpe)
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), matPonta); bulbo.position.z = -0.125; semSombra(bulbo); arma.add(bulbo);
  // Mão (luva) segurando o cabo e antebraço descendo para fora da tela
  semSombra(caixa(0.03, 0.026, 0.044, mats.roupa, 0, -0.004, 0.09, arma));
  [0, 1, 2, 3].forEach((i) => semSombra(caixa(0.007, 0.012, 0.034, mats.bota, -0.0105 + i * 0.007, 0.014, 0.075, arma)));
  semSombra(caixa(0.012, 0.012, 0.03, mats.armadura, 0.0, -0.004, 0.058, arma));
  semSombra(caixa(0.03, 0.026, 0.07, mats.roupa, 0.002, -0.014, 0.14, arma)).rotation.x = 0.35;   // antebraço curto, fora do campo de visão
  const luzArma = new THREE.PointLight(COR.ciano, 0.08, 0.9, 2); luzArma.position.set(0, 0, -0.1); arma.add(luzArma);
  // Rastro do golpe: arco aditivo preso à câmera (custo de 1 malha)
  const matArco = new THREE.MeshBasicMaterial({ color: hdr(COR.ciano, 2.4), transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const arco = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.225, 28, 1, -1.0, 2.0), matArco);
  arco.position.set(0, -0.03, -0.6); arco.renderOrder = 20; arco.visible = false; camera.add(arco);
  // Traçante do disparo de pulso e anel da onda EMP (reaproveitados)
  const matTraco = new THREE.LineBasicMaterial({ color: hdr(COR.ciano, 3), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const traco = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), matTraco);
  traco.frustumCulled = false; traco.visible = false; scene.add(traco);
  const matEmp = new THREE.MeshBasicMaterial({ color: hdr(COR.ciano, 2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const anelEmp = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), matEmp);
  anelEmp.visible = false; anelEmp.renderOrder = 3; scene.add(anelEmp);
  // Luz de impacto: uma só, fixa (só em Alta/Ultra) — o número de luzes nunca muda, então não há recompilação de shader
  const luzImpacto = q.sombras ? new THREE.PointLight(COR.ciano, 0, 2.6, 2) : null;
  if (luzImpacto) scene.add(luzImpacto);
  // Drops dos guardas: pool fixo de cristais com halo
  const geoDrop = new THREE.OctahedronGeometry(0.055);
  const drops3d = Array.from({ length: 8 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: hdr(COR.verde, 2.5) });
    const mesh = new THREE.Mesh(geoDrop, mat); mesh.visible = false;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: COR.verde, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(0.42); mesh.add(halo); scene.add(mesh);
    return { mesh, mat, halo };
  });
  const golpe = { tipo: '', t: 9, dur: 1, lado: 1, cor: new THREE.Color(COR.ciano) };
  const tracoFx = { t: 9 }, empFx = { t: 9, x: 0, y: 0 }, impactoFx = { t: 9 };
  const COR_ATAQUE = { rapido: COR.ciano, pesado: COR.ambar, disparo: '#7dd3fc', emp: COR.ciano };
  const DUR_ATAQUE = { rapido: 0.22, pesado: 0.42, disparo: 0.18, emp: 0.4 };
  const vTmp = new THREE.Vector3();

  // ---------- Âncora: partículas ----------
  const particulas = criarParticulas(q.particulas, ALTURA, NEVOA);
  const faiscas = criarFaiscas();
  scene.add(particulas.pontos, faiscas.pontos);

  // ---------- Âncora: atualização por quadro ----------
  const est = { alarme: 0, escuro: 0, roll: 0, fov: aj.fov, swayX: 0, swayY: 0, pulso: 0, tLuz: 0, tDeck: 0, tTela: 0 };
  const corTmp = new THREE.Color(), corLuz = new THREE.Color(COR.luz), corAlarme = new THREE.Color(COR.vermelho);

  function atualizar(m, dt, t, fx) {
    quadroPar = !quadroPar;
    if (q.revezar && quadroPar) { renderer.shadowMap.needsUpdate = true; reflexoPendente = true; }
    const { j, guardas, cameras } = m, quem = j.drone || j;
    if (reflexo) reflexo.material.uniforms.uTempo.value = t;
    if (vapor) vapor.material.uniforms.uT.value = t;
    est.alarme = suave(est.alarme, j.alarme ? 1 : 0, 4, dt);
    est.escuro = suave(est.escuro, j.escuro > 0 ? 1 : 0, 6, dt);
    const claro = 1 - est.escuro * 0.94, pulsoAlarme = j.alarme ? 0.65 + 0.35 * Math.sin(t * 8) : 1;

    // Câmera: resposta direta ao mouse; balanço, inclinação e FOV são suavizados
    const vLado = -Math.sin(quem.a) * quem.vx + Math.cos(quem.a) * quem.vy;
    est.roll = suave(est.roll, -vLado * (j.drone ? 0.03 : 0.012), 8, dt);
    const anda = Math.min(1, j.vel / 2), bob = j.drone ? 0 : aj.bob ? anda : 0;
    const altura = j.drone ? 0.85 + Math.sin(t * 2) * 0.012 : j.alturaOlho + Math.sin(j.bob) * 0.011 * bob;
    const tremor = fx.tremor * fx.tremor;
    camera.position.set(quem.x - Math.sin(quem.a) * Math.cos(j.bob * 0.5) * 0.006 * bob, altura, quem.y + Math.cos(quem.a) * Math.cos(j.bob * 0.5) * 0.006 * bob);
    camera.rotation.set(quem.p + Math.sin(t * 47) * 0.012 * tremor, -quem.a - Math.PI / 2 + Math.sin(t * 61) * 0.012 * tremor, est.roll + Math.sin(t * 53) * 0.008 * tremor);
    const fovAlvo = aj.fov + (j.corre ? 7 : 0) + (j.drone ? 10 : 0) - (j.alvoHack ? 5 : 0);
    est.fov = suave(est.fov, fovAlvo, 6, dt);
    if (Math.abs(camera.fov - est.fov) > 0.02) { camera.fov = est.fov; camera.updateProjectionMatrix(); }

    // Cyberdeck: atrasa em relação ao mouse, balança ao andar e "chuta" ao hackear
    mao.visible = !j.drone;
    est.swayX = suave(est.swayX, Math.max(-0.03, Math.min(0.03, fx.dGiro * 0.25)), 10, dt);
    est.swayY = suave(est.swayY, Math.max(-0.03, Math.min(0.03, fx.dPitch * 0.25)), 10, dt);
    est.pulso = suave(est.pulso, fx.pulso, 14, dt);
    mao.position.set(est.swayX + Math.cos(j.bob * 0.5) * 0.004 * anda, est.swayY + Math.abs(Math.sin(j.bob * 0.5)) * 0.005 * anda - (j.corre ? 0.012 : 0) + est.pulso * 0.012, est.pulso * 0.02);
    mao.rotation.set(est.pulso * -0.08, est.swayX * 1.5, est.roll * -0.6);
    if ((est.tDeck -= dt) <= 0) {
      est.tDeck = 0.2;
      deckTela.desenhar(['> NEXUS_NET', j.net ? 'NET-VISION: ON' : 'NET-VISION: OFF', j.hack ? 'SEG: INVADIDA' : 'SEG: ATIVA', `DADOS: ${Math.floor(j.dados)}%`], j.carga, j.alarme ? '#ff5468' : j.net ? '#7dd3fc' : '#34f5d0');
    }

    // Bastão: pose de repouso + animação do último ataque
    golpe.t += dt;
    const ga = Math.min(1, golpe.t / golpe.dur), viva = golpe.t < golpe.dur;
    let rx = -0.5, rz = -0.2, pz = -0.24, py = -0.1;
    if (viva) {
      const e = Math.sin(ga * Math.PI);
      if (golpe.tipo === 'rapido') { rz = -0.2 + golpe.lado * (1.1 - ga * 2.2); rx = -0.5 + e * 0.9; pz = -0.24 - e * 0.06; }
      else if (golpe.tipo === 'pesado') { rx = ga < 0.35 ? -0.5 - (ga / 0.35) * 0.9 : -1.4 + ((ga - 0.35) / 0.65) * 2.6 * (1 - (ga - 0.35) * 0.6); pz = -0.24 - e * 0.08; py = -0.1 + e * 0.03; }
      else if (golpe.tipo === 'disparo') { pz = -0.24 + e * 0.05; rx = -0.5 + e * 0.25; }
      else { py = -0.1 + e * 0.05; rx = -0.5 - e * 0.6; }
    }
    arma.visible = !j.drone;
    arma.rotation.set(rx, -0.15, rz); arma.position.set(0.13, py, pz);
    const carga = viva ? 1 - ga : 0;
    matPonta.color.copy(golpe.cor).multiplyScalar(2 + carga * 4 + Math.sin(t * 30) * 0.3 * carga);
    luzArma.intensity = 0.08 + carga * 0.5; luzArma.color.copy(golpe.cor);
    arco.visible = viva && (golpe.tipo === 'rapido' || golpe.tipo === 'pesado');
    if (arco.visible) {
      matArco.opacity = Math.sin(ga * Math.PI) * (golpe.tipo === "pesado" ? 0.75 : 0.5);
      matArco.color.copy(golpe.cor).multiplyScalar(2.4);
      arco.rotation.set(0, 0, golpe.tipo === 'pesado' ? -Math.PI / 2 + (1 - ga) * 0.6 : golpe.lado * (0.4 - ga * 0.8));
      arco.scale.setScalar(golpe.tipo === 'pesado' ? 1.25 : 1);
    }
    tracoFx.t += dt; traco.visible = tracoFx.t < 0.14; matTraco.opacity = 1 - tracoFx.t / 0.14;
    empFx.t += dt; anelEmp.visible = empFx.t < 0.55;
    if (anelEmp.visible) { const k = empFx.t / 0.55; anelEmp.position.set(empFx.x, 0.03, empFx.y); anelEmp.scale.setScalar(0.2 + k * 3); matEmp.opacity = (1 - k) * 0.9; }
    impactoFx.t += dt;
    if (luzImpacto) luzImpacto.intensity = Math.max(0, 1 - impactoFx.t / 0.15) * 3.5;
    // Drops
    drops3d.forEach((d, i) => {
      const o = m.drops[i]; d.mesh.visible = !!o;
      if (!o) return;
      const cor = o.tipo === 'isca' ? '#ffd60a' : COR.verde;
      d.mesh.position.set(o.x, 0.18 + Math.sin(t * 3 + i) * 0.03, o.y); d.mesh.rotation.y = t * 2;
      d.mat.color.set(cor).multiplyScalar(2.5); d.halo.material.color.set(cor);
      d.mesh.scale.setScalar(Math.min(1, o.t * 4));
    });

    if ((est.tTela -= dt) <= 0) {
      est.tTela = 0.1;
      cTerminal.ecra.desenhar(t, j.hack ? 'ok' : j.alarme ? 'alarme' : 'normal');
      cEnergia.ecra.desenhar(t, j.escuro > 0 ? 'apagado' : j.alarme ? 'alarme' : 'normal');
      cManutencao.ecra.desenhar(t, j.manutencao ? 'ok' : j.alarme ? 'alarme' : 'normal');
    }

    // Luzes reais nas luminárias mais próximas (as demais ficam com brilho, feixe e poça)
    if ((est.tLuz -= dt) <= 0) {
      est.tLuz = 0.1;
      luminarias.forEach((l) => { l.d = Math.hypot(l.x - quem.x, l.z - quem.y); });
      luminarias.sort((a, b) => a.d - b.d);
    }
    const corte = luminarias[luzes.length]?.d ?? 99;
    corTmp.copy(corLuz).lerp(corAlarme, est.alarme);
    luzes.forEach((l, i) => {
      const f = luminarias[i];
      l.position.set(f.x, ALTURA - 0.05, f.z); l.target.position.set(f.x, 0, f.z);
      const d = Math.hypot(f.x - quem.x, f.z - quem.y);
      l.intensity = LUZ_FORCA * (i === 1 && Math.sin(t * 17) > .98 ? .45 : 1) * Math.min(1, Math.max(0, (corte - d) / 1.2)) * claro * pulsoAlarme;
      l.color.copy(corTmp);
    });
    matGuia.color.set(COR.ciano).multiplyScalar(1.7 * (.08 + claro * .92));
    hemi.intensity = 0.42 * (0.3 + 0.7 * claro);
    scene.environmentIntensity = 0.12 * claro;
    matBarra.color.copy(corTmp).multiplyScalar(1.5 * (0.04 + 0.96 * claro) * pulsoAlarme);
    matPoca.color.copy(corTmp); matPoca.opacity = 0.1 * claro * pulsoAlarme;
    matFeixes.uniforms.uCor.value.copy(corTmp); matFeixes.uniforms.uOp.value = 0.04 * claro * pulsoAlarme;
    matParedes.forEach((mat, i) => {
      mat.emissiveMap = est.alarme > 0.5 ? neonAlarme : neons[i];
      mat.emissiveIntensity = 1.7 * (0.12 + 0.88 * claro) * pulsoAlarme;
    });
    matRack.emissiveIntensity = 3 * (0.5 + 0.5 * claro);
    tRack.neon.offset.x = (Math.floor(t * 4) % 16) / 16;
    scene.fog.color.copy(corNevoa).lerp(corNevoaAlarme, est.alarme * 0.8); scene.background.copy(scene.fog.color);
    letreiros.forEach((l) => { l.material.color.setScalar(l.userData.base * (0.1 + 0.9 * claro) * (Math.sin(t * 13 + l.userData.fase) > 0.96 ? 0.25 : 1)); });

    // Objetivos
    cTerminal.neon.color.copy(corTmp.set(j.hack ? COR.verde : COR.ciano)).multiplyScalar(2.5); cTerminal.luz.color.set(j.hack ? COR.verde : COR.ciano);
    cTerminal.tela.material.color.setScalar(1.3 + Math.sin(t * 5) * 0.2);
    cEnergia.luz.intensity = 1.6 * (0.6 + 0.4 * Math.sin(t * 3));
    cManutencao.neon.color.copy(corTmp.set(j.manutencao ? COR.verde : '#ffd166')).multiplyScalar(2.5);
    cManutencao.luz.color.set(j.manutencao ? COR.verde : '#ffd166');
    cristal.rotation.y = t * 0.7; cristal.rotation.x = t * 0.4; miolo.rotation.y = -t;
    const extraindo = j.hack && j.dados > 0 && j.dados < 100;
    cristal.scale.setScalar(1 + (extraindo ? Math.sin(t * 14) * 0.12 : Math.sin(t * 2) * 0.04));
    cristal.position.y = miolo.position.y = 0.86 + Math.sin(t * 1.3) * 0.02;
    luzNucleo.intensity = extraindo ? 4 : 2.2;
    rotNucleo.quaternion.copy(camera.quaternion);
    const abreVeu = j.dados >= 100 ? 0.25 + Math.sin(t * 6) * 0.1 : 0.1;
    saidaX.veu.material.opacity = abreVeu;
    saidaZ.veu.material.opacity = j.manutencao ? abreVeu : 0.03;
    saidaZ.mat.color.copy(saidaZ.cor.set(j.manutencao ? COR.verde : COR.vermelho)).multiplyScalar(2.6);
    saidaZ.luz.color.set(j.manutencao ? COR.verde : COR.vermelho);
    saidaZ.rot.material.color.setScalar(j.manutencao ? 1.5 : 0.45);
    lasers.visible = j.laser;

    // Guardas
    guardas.forEach((g, i) => {
      const o = guardas3d[i] || (guardas3d[i] = criarGuarda());
      // Abatido: tomba, apaga e afunda no piso depois de alguns segundos
      if (g.morto) {
        const k = Math.min(1, g.tMorto / 0.5);
        o.corpo.rotation.set(-k * k * 1.5, 0, 0);
        o.g.position.set(g.x, -Math.max(0, g.tMorto - 4) * 0.3, g.y);
        o.g.visible = g.tMorto < 6;
        o.visor.color.copy(o.cor.set(COR.vermelho)).multiplyScalar(g.tMorto < 0.6 ? (Math.sin(t * 60) > 0 ? 3 : 0.2) : 0.12);
        o.luz.intensity = 0; o.cone.visible = false; o.contorno.visible = false; o.leque.visible = false; o.barra.visible = false;
        const f = Math.max(0, 1 - g.tMorto * 2); o.mArm.emissive.setRGB(f * 1.5, f * 0.6, f * 0.3); o.mRoupa.emissive.setRGB(0, 0, 0);
        return;
      }
      o.g.visible = true; o.luz.intensity = q.luzGuarda; o.cone.visible = q.feixes;
      const choque = g.atordoado > 0;
      o.corpo.rotation.set(0, 0, choque ? Math.sin(t * 9) * 0.08 : 0);
      const fl = g.flash / 0.18;
      o.mArm.emissive.setRGB(fl * 2.4 + (choque ? 0 : 0), fl * 2.4 + (choque ? 0.15 * (Math.sin(t * 40) > 0) : 0), fl * 2.4 + (choque ? 0.35 * (Math.sin(t * 40) > 0) : 0));
      o.mRoupa.emissive.setScalar(fl * 1.2);
      o.barra.visible = g.hp < g.hpMax;
      if (o.barra.visible) {
        const v = g.hp / g.hpMax;
        o.vida.scale.x = 0.96 * v; o.vida.position.x = -0.17 * 0.96 * (1 - v);
        o.matVida.color.set(v > 0.5 ? COR.ambar : COR.vermelho).multiplyScalar(2);
        o.barra.quaternion.copy(o.g.quaternion).invert().multiply(camera.quaternion);
      }
      const andou = Math.hypot(g.x - o.px, g.y - o.pz); o.px = g.x; o.pz = g.y;
      o.fase += andou * 13;
      const amp = Math.min(1, andou / Math.max(dt, 0.001) / 0.8) * 0.55;
      o.g.position.set(g.x, Math.abs(Math.sin(o.fase)) * 0.012 * amp, g.y); o.g.rotation.y = Math.PI / 2 - g.a;
      o.pernas[0].rotation.x = Math.sin(o.fase) * amp; o.pernas[1].rotation.x = -Math.sin(o.fase) * amp;
      o.bracos[0].rotation.x = -Math.sin(o.fase) * amp * 0.5 - 0.5; o.bracos[1].rotation.x = -0.9;
      const cor = choque ? (Math.sin(t * 25) > 0 ? COR.ciano : '#223') : g.recuo > 0 ? COR.ambar : g.viu ? COR.vermelho : g.alvo ? '#fbbf24' : '#ff5a6e';
      o.visor.color.copy(o.cor.set(cor)).multiplyScalar(3);
      o.luz.color.set(g.viu ? '#ff5a5a' : g.alvo ? '#ffd27a' : '#ffe7c2');
      o.matCone.uniforms.uCor.value.copy(o.luz.color);
      const mostrar = j.net || g.marcado > 0;
      o.contorno.visible = mostrar;
      const verCone = !choque && (j.net || g.viu);
      o.leque.visible = verCone;
      if (verCone) atualizarLeque(o.leque, g, 0.6, 3.5, g.viu ? COR.vermelho : g.alvo ? '#fbbf24' : COR.verde, j.net ? 0.3 : 0.18);
    });

    // Câmeras de segurança
    cameras.forEach((k, i) => {
      const o = cameras3d[i] || (cameras3d[i] = criarCamera3d());
      o.g.position.set(k.x, 0.98, k.y); o.g.rotation.y = Math.PI / 2 - k.a;
      o.led.color.copy(corTmp.set(k.ligada ? (k.viu ? COR.vermelho : COR.ambar) : '#223')).multiplyScalar(k.ligada ? 4 : 0.5);
      o.leque.visible = k.ligada;
      if (k.ligada) atualizarLeque(o.leque, k, 0.38, 4.5, k.viu ? COR.vermelho : '#fbbf24', j.net ? 0.32 : 0.16);
    });
    rede.visible = j.net;

    // Ghost: só aparece quando a visão não é a dele
    ghost.visible = !!j.drone;
    ghost.position.set(j.x, 0, j.y); ghost.rotation.y = Math.PI / 2 - j.a; ghost.scale.y = j.agachado ? 0.62 : 1;

    particulas.u.uT.value = t; particulas.u.uCam.value.copy(camera.position); particulas.u.uForca.value = 0.35 + 0.65 * claro + (j.net ? 0.25 : 0);
    faiscas.atualizar(dt);
  }

  // Imagem da câmera sequestrada (HIJACK), desenhada direto num canto da tela
  function renderPip(k, area) {
    camPip.position.set(k.x, 0.95, k.y); camPip.rotation.set(-0.42, -k.a - Math.PI / 2, 0);
    camPip.aspect = area.w / area.h; camPip.updateProjectionMatrix();
    const maoVis = mao.visible, ghostVis = ghost.visible;
    mao.visible = false; ghost.visible = true;
    renderer.setRenderTarget(null);
    renderer.setViewport(area.x, area.y, area.w, area.h); renderer.setScissor(area.x, area.y, area.w, area.h); renderer.setScissorTest(true);
    renderer.render(scene, camPip);
    renderer.setScissorTest(false);
    mao.visible = maoVis; ghost.visible = ghostVis;
  }

  // Efeitos translúcidos e o reflexo não entram no cálculo da oclusão de ambiente
  const semAO = [];
  scene.traverse((o) => { if (o.isMesh && (o.isReflector || [].concat(o.material).some((mat) => mat.transparent))) semAO.push(o); });

  return {
    scene, camera, q, semAO, atualizar, renderPip,
    reset() {
      Object.assign(est, { alarme: 0, escuro: 0, roll: 0, fov: aj.fov, swayX: 0, swayY: 0, pulso: 0, tLuz: 0, tDeck: 0, tTela: 0 });
      faiscas.reset(); guardas3d.forEach((g) => { g.fase = 0; g.px = g.pz = 0; });
      golpe.t = tracoFx.t = empFx.t = impactoFx.t = 9;
    },
    faisca: (x, h, y, cor, n) => faiscas.rajada(x, h, y, cor, n),
    // Âncora: retorno visual de ataques (chamado pelo laço ao receber 'ataque' e 'golpe')
    golpe(d) {
      golpe.tipo = d.tipo; golpe.t = 0; golpe.dur = DUR_ATAQUE[d.tipo] || 0.3; golpe.cor.set(COR_ATAQUE[d.tipo] || COR.ciano);
      if (d.tipo === 'rapido') golpe.lado = d.combo % 2 ? 1 : -1;
      if (d.tipo === 'disparo' && d.ponto) {
        arma.updateWorldMatrix(true, false); ponta.getWorldPosition(vTmp);
        const p = traco.geometry.attributes.position; p.setXYZ(0, vTmp.x, vTmp.y, vTmp.z); p.setXYZ(1, d.ponto.x, 0.55, d.ponto.y); p.needsUpdate = true;
        tracoFx.t = 0;
        if (!d.acertos) faiscas.rajada(d.ponto.x, 0.55, d.ponto.y, '#7dd3fc', 10);
      }
      if (d.tipo === 'emp') { empFx.t = 0; empFx.x = d.x; empFx.y = d.y; faiscas.rajada(d.x, 0.4, d.y, COR.ciano, 40); }
    },
    impacto(d) {
      const cor = d.morto ? COR.vermelho : d.critico ? COR.magenta : d.tipo === 'pesado' ? COR.ambar : COR.ciano;
      faiscas.rajada(d.x, 0.6, d.y, cor, d.morto ? 46 : d.critico ? 30 : 18);
      if (luzImpacto) { luzImpacto.position.set(d.x, 0.7, d.y); luzImpacto.color.set(cor); impactoFx.t = 0; }
    },
    tamanho(w, h, escala = 1) {
      camera.aspect = w / h; camera.updateProjectionMatrix();
      particulas.u.uEscala.value = h * renderer.getPixelRatio();
      if (reflexo) { const t = tamanhoReflexo(w, h, q.reflexo, escala); reflexo.getRenderTarget().setSize(t.w, t.h); }
    },
    dispose() {
      const geometrias = new Set(), materiais = new Set(), texturas = new Set([...neons, neonAlarme, brilho]);
      scene.traverse((o) => {
        if (o.geometry) geometrias.add(o.geometry);
        for (const mat of [].concat(o.material || [])) {
          materiais.add(mat);
          for (const v of Object.values(mat)) if (v?.isTexture) texturas.add(v);
        }
        o.shadow?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      geometrias.forEach((g) => g.dispose()); materiais.forEach((m) => m.dispose()); texturas.forEach((t) => t.dispose());
      reflexo?.getRenderTarget().dispose(); ambiente.dispose(); scene.clear();
    }
  };
}
