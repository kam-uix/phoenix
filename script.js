import * as THREE from 'three';
import {
    GLTFLoader
} from 'three/addons/loaders/GLTFLoader.js';
import {
    EffectComposer
} from 'three/addons/postprocessing/EffectComposer.js';
import {
    RenderPass
} from 'three/addons/postprocessing/RenderPass.js';
import {
    UnrealBloomPass
} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
    OutputPass
} from 'three/addons/postprocessing/OutputPass.js';


const phone = matchMedia('(max-width: 860px)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FILES = {
    full: {
        url: 'phoenix.glb',
        bytes: 6497856
    },
    lite: {
        url: 'phoenix-lite.glb',
        bytes: 3368692
    },
    wire: {
        url: 'phoenix-wire.glb',
        bytes: 665012
    },
};
const MODEL = phone ? FILES.lite : FILES.full;
const ORANGE = new THREE.Color(1, .3, .015);

const LIGHTS = {
    studio: {
        env: 1,
        key: 2.4,
        rimL: 7,
        rimR: 6,
        warm: 1.4,
        cool: '#dfe8ff',
        hot: '#ffffff'
    },
    night: {
        env: .22,
        key: .3,
        rimL: 4.5,
        rimR: 4,
        warm: 1.6,
        cool: '#7f9dff',
        hot: '#8aa4ff'
    },
    ember: {
        env: .4,
        key: .5,
        rimL: 9,
        rimR: 9,
        warm: 5,
        cool: '#ff7a1a',
        hot: '#ff9a3d'
    },
};
const PARTS = {
    Helmet: ['Helmet', 0, .64, .05],
    Hood: ['Hood', 0, .46, 0],
    Jacket: ['Jacket', 0, .3, 0],
    Jacket_Trim: ['Trim', 0, .3, .34],
    Harness: ['Harness', 0, .32, -.3],
    Katanas: ['Katanas', 0, .42, -.62],
    Gloves: ['Gloves', 0, .22, .06, .26],
    Pants: ['Trousers', 0, .14, 0],
    Trousers_Gear: ['Gear', 0, .14, .32],
    Boots: ['Boots', 0, 0, 0, .03],
};
const STUFF = [
    {
        name: 'Coated helmet',
        of: ['M_HelmetGloss', 'M_HelmetShell'],
        c: ['#fff', '#1a1b20', '#000'],
        y: 1.6,
        h: .75,
        text: 'Glossy clear coat over a matte shell.'
    },
    {
        name: 'Fabric',
        of: ['M_Jacket', 'M_Pants', 'M_Hood', 'M_Fabric'],
        c: ['#5b5c63', '#2a2b30', '#0e0f12'],
        y: 1.15,
        h: 1.35,
        text: 'Heavy waterproof cloth with folds, seams and small drops of water.'
    },
    {
        name: 'Leather and rubber',
        of: ['M_Leather', 'M_Rubber'],
        c: ['#7a7b80', '#1d1e21', '#050506'],
        y: 1.2,
        h: 1.3,
        text: 'Straps, gloves, katana grips and soles.'
    },
    {
        name: 'Metal',
        of: ['M_Metal', 'M_DarkMetal'],
        c: ['#fff', '#9a9ca3', '#2b2c31'],
        y: .95,
        h: 1.9,
        text: 'Zips, rivets, knuckles and knee pads.'
    },
    {
        name: 'Orange accents',
        of: ['M_Orange', 'M_Patch'],
        c: ['#ffd9a8', '#ff7d0a', '#6b2a00'],
        y: .95,
        h: 2.0,
        text: 'Painted buckles, guards and boot stripes.'
    },
    {
        name: 'LED',
        of: ['M_LED'],
        c: ['#fff7e0', '#ffa21f', '#ff6a00'],
        y: 1.5,
        h: .95,
        text: 'The glowing line, the emblem and the back plate.'
    },
];

const $ = id => document.getElementById(id);
const body = document.body,
    canvas = $('scene'),
    load = $('load');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const MODES = [
  ['presentation', 'Present', 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9'],
  ['wireframe', 'Wireframe', 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 3v18M4 7.500l16 9M20 7.500l-16 9'],
  ['materials', 'Materials', 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 16.500l9 5 9-5'],
  ['animations', 'Animate', 'M14 4.500a1.500 1.500 0 1 0 .01 0M13 9l-4 3 3 3-1 6M13 9l3 3h3M9 12l-1-3 4-1.500M9.500 16L5 18'],
  ['parts', 'Parts', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
];
$('menu').innerHTML = MODES.map(([id, name, d]) => `<button type="button" data-mode="${id}" aria-pressed="false">${icon(d)}${name}</button>`).join('');
$('s-full').textContent = (FILES.full.bytes / 1e6).toFixed(1) + ' MB';
$('s-lite').textContent = (FILES.lite.bytes / 1e6).toFixed(1) + ' MB';


let renderer;
try {
    renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: 'high-performance'
    });
} catch (e) {
    load.textContent = 'Phoenix needs WebGL. Turn on hardware acceleration in your browser and reload.';
    throw e;
}
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#06070a');
scene.fog = new THREE.Fog('#06070a', 9, 17);
const camera = new THREE.PerspectiveCamera(26, 1, .1, 60);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: phone ? 2 : 4
}));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .5, .82);
composer.addPass(bloom);
composer.addPass(new OutputPass());


{
    const s = new THREE.Scene();
    s.background = new THREE.Color('#030406');
    const card = (w, h, x, y, z, c, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(k),
            side: THREE.DoubleSide
        }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
    };
    card(5, 3.2, -1.5, 5.5, 4, '#dfe6f5', 4.5);
    card(1.1, 7, -7, 1.5, 1, '#cfdcff', 7);
    card(1.1, 7, 7, 1.5, -1, '#ffffff', 7);
    card(8, 1, 0, 2, -7, '#b9c6e8', 3);
    card(6, 1, 0, -4, 4, '#ff7a14', 1.6);
    const p = new THREE.PMREMGenerator(renderer);
    scene.environment = p.fromScene(s, .02).texture;
}
const aim = new THREE.Object3D();
aim.position.set(0, 1, 0);
scene.add(aim);
const sun = (x, y, z) => {
    const l = new THREE.DirectionalLight('#fff', 0);
    l.position.set(x, y, z);
    l.target = aim;
    scene.add(l);
    return l;
};
const key = sun(-1.6, 3.6, 3.2),
    rimL = sun(-3.4, 2.4, -2.6),
    rimR = sun(3.4, 2.8, -2.4);
const warm = new THREE.PointLight('#ff7a14', 0, 6, 1.6);
warm.position.set(.9, .15, 1.5);
scene.add(warm);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, {
    left: -1.3,
    right: 1.3,
    top: 1.4,
    bottom: -1.3,
    near: 1,
    far: 9
});
key.shadow.bias = -.0006;
key.shadow.normalBias = .012;


const stageSet = new THREE.Group();
scene.add(stageSet);
const steel = new THREE.MeshStandardMaterial({
    color: '#17181c',
    metalness: .85,
    roughness: .34
});
const matte = new THREE.MeshStandardMaterial({
    color: '#0c0d10',
    metalness: .6,
    roughness: .55
});
const lathe = (p, m) => {
    const o = new THREE.Mesh(new THREE.LatheGeometry([...p].reverse().map(q => new THREE.Vector2(...q)), 128), m);
    o.receiveShadow = true;
    stageSet.add(o);
};
const deck = new THREE.MeshStandardMaterial({
    color: '#2c2e35',
    metalness: .25,
    roughness: .58
});
const flat = p => p.flatMap(q => [q, q]);
lathe(flat([[0, 0], [.5, 0], [.505, -.006], [.515, -.006], [.52, 0], [.7, 0], [.705, -.005], [.712, -.005], [.717, 0], [.742, 0], [.752, -.01], [.752, -.03]]), deck);
lathe(flat([[.75, -.026], [.8, -.026], [.8, -.05]]), matte);
lathe(flat([[.86, -.09], [1.03, -.12], [1.03, -.225], [0, -.225]]), matte);
for (let i = 0; i < 12; i++) {
    const a = Math.PI / 6 - .022,
        s = new THREE.Shape();
    s.absarc(0, 0, 1.0, -a / 2, a / 2, false);
    s.absarc(0, 0, .81, a / 2, -a / 2, true);
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {
        depth: .05,
        bevelThickness: .016,
        bevelSize: .014,
        bevelSegments: 3,
        curveSegments: 14
    }), steel);
    o.rotation.set(-Math.PI / 2, 0, (i + .5) * Math.PI / 6);
    o.position.y = -.108;
    o.receiveShadow = true;
    stageSet.add(o);
}
const leds = [];

function strip(r, y, h, from, to) {
    const m = new THREE.MeshBasicMaterial({
        color: 0x000000
    });
    const g = new THREE.CylinderGeometry(r, r, h, 40, 1, true, from, to - from);
    const o = new THREE.Mesh(g, m);
    o.position.y = y;
    stageSet.add(o);
    leds.push(m);
}
for (let i = 0; i < 6; i++) strip(1.034, -.137, .016, i * Math.PI / 3 + .16 - .52, i * Math.PI / 3 + .88 - .52);
for (let i = 0; i < 6; i++) strip(1.034, -.196, .009, i * Math.PI / 3 + .02, i * Math.PI / 3 + .3);
for (let i = 0; i < 4; i++) {
    const m = new THREE.MeshBasicMaterial({
        color: 0x000000
    });
    const o = new THREE.Mesh(new THREE.RingGeometry(.772, .786, 60, 1, i * Math.PI / 2 + .3, .95), m);
    o.rotation.x = -Math.PI / 2;
    o.position.y = -.0245;
    stageSet.add(o);
    leds.push(m);
}

const paint = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillRect(0, 0, w, h);
    fn(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
};
const blob = paint(256, 256, (g, w) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, .9], [.25, .5], [.55, .15], [.8, .03], [1, 0]].forEach(([s, a]) => r.addColorStop(s, `rgba(255,255,255,${a})`));
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
});
const smokeTex = paint(256, 256, (g, w) => {
    let seed = 5;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
        const a = rnd() * 6.28,
            d = rnd() * 68,
            x = 128 + Math.cos(a) * d,
            y = 128 + Math.sin(a) * d,
            r = 18 + rnd() * 42;
        const q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, 'rgba(255,255,255,.09)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, w, w);
    }
});
const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshBasicMaterial({
    color: '#0d0f14'
}));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -.226;
scene.add(floor);
const glows = [];
const glow = (x, z, w, h, k) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
        map: blob,
        color: '#ff6a0a',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
        toneMapped: false
    }));
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, -.222, z);
    o.userData.k = k;
    stageSet.add(o);
    glows.push(o);
};
glow(0, .1, 3.7, 3.7, .2);
glow(-.62, 1.5, .42, 2.2, .6);
glow(.62, 1.5, .42, 2.2, .6);
glow(0, 1.45, .7, 1.2, .22);
glow(-1.35, .5, .9, .7, .3);
glow(1.35, .5, .9, .7, .3);

const haze = [];
const cloud = (map, x, y, z, w, h, c, o, rot = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
        map,
        color: c,
        transparent: true,
        opacity: o,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false
    }));
    m.position.set(x, y, z);
    m.rotation.z = rot;
    scene.add(m);
    haze.push({
        m,
        x,
        o,
        s: .1 + haze.length * .037
    });
};
cloud(blob, .2, 1.5, -5, 7, 6, '#272b36', .5);
cloud(smokeTex, -2, .7, -3, 5, 3.4, '#43485a', .55);
cloud(smokeTex, 2.2, .9, -3.4, 5.5, 3.6, '#43485a', .55);
cloud(smokeTex, .3, .1, -1.8, 5, 1.8, '#5a4230', .3);
cloud(blob, -2.9, 2.9, -4.5, .55, 5, '#8fa0c8', .32, -.42);
cloud(blob, 3.1, 2.8, -4.5, .5, 5, '#8fa0c8', .34, .42);
cloud(blob, 3.9, 2.4, -4.6, .3, 4.4, '#8fa0c8', .26, .42);


const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .0032, 6, 200), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
        p: {
            value: 0
        },
        a: {
            value: .6
        },
        b: {
            value: 0
        }
    },
    vertexShader: 'varying float t;void main(){t=atan(position.y,position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float t;uniform float p,a,b;
    void main(){float k=pow(max(0.,cos(t-a)),5.)+b*pow(max(0.,cos(t-3.14159+a)),5.);gl_FragColor=vec4(vec3(1.,.36,.04)*(k*2.4+.05)*p,1.);}`,
}));
scene.add(ring);

const dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({
    map: blob,
    color: '#ff9a4a',
    size: .022,
    transparent: true,
    opacity: .7,
    depthWrite: false,
    blending: THREE.AdditiveBlending
})); {
    const n = phone ? 50 : 110,
        a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([(Math.random() - .5) * 5, Math.random() * 2.6 - .1, (Math.random() - .6) * 3], i * 3);
    dust.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3));
}
scene.add(dust);


const scan = {
    cut: {
        value: -.4
    },
    edge: {
        value: 0
    }
};

function patch(m, u, keep, shines) {
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u, {
            uCut: scan.cut,
            uEdge: scan.edge
        });
        s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nuniform vec4 uOff;varying float vWY;')
            .replace('#include <project_vertex>', 'transformed+=uOff.xyz;transformed.x+=uOff.w*sign(transformed.x);vWY=(modelMatrix*vec4(transformed,1.)).y;\n#include <project_vertex>');
        s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uCut,uEdge,uDim;varying float vWY;')
            .replace('#include <clipping_planes_fragment>', `if((vWY-uCut)*${keep}<0.)discard;\n#include <clipping_planes_fragment>`)
            .replace('#include <opaque_fragment>', `${shines ? '' : 'outgoingLight*=min(1.,.8/max(dot(outgoingLight,vec3(.2126,.7152,.0722)),1e-4));   // only the LED may bloom'}
        outgoingLight=mix(outgoingLight,vec3(.006,.007,.01)+outgoingLight*.07,uDim);
        outgoingLight+=vec3(1.,.32,.03)*2.*uEdge*exp(-abs(vWY-uCut)*70.);\n#include <opaque_fragment>`);
        if (keep === '-1.') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec2 q=min(vUv,1.-vUv)/max(fwidth(vUv),vec2(1e-5));vec2 fw=fwidth(vUv);float l=(1.-smoothstep(.15,1.15,min(q.x,q.y)))*clamp(.2/max(fw.x,fw.y),.3,1.);
      diffuseColor.rgb=mix(vec3(.006,.006,.009),vec3(1.,.34,.03)*1.25,l);`);
    };
    m.customProgramCacheKey = () => 'phx' + keep + !!shines;
    return m;
}


const pivot = new THREE.Group();
scene.add(pivot);
let view = 'home',
    mode = 'presentation',
    light = 'studio',
    swatch = -1,
    spinning = false,
    shot = 0,
    shotTime = 0;
let mixer, head, wire, actions = {},
    playing, clip = 'Idle',
    speed = 1,
    explode = 0,
    wantExplode = 0,
    ledMats = [];
const parts = {};
const skins = [];
const cam = {
    h: 1,
    y: 1.4,
    x: .6,
    el: .02,
    turn: -.62,
    cut: -.4,
    power: 0,
    stage: 0,
    led: 0
};
const user = {
    turn: 0,
    zoom: 1,
    el: 0
};
const mood = structuredClone(LIGHTS.studio);
const cool = new THREE.Color(mood.cool),
    hot = new THREE.Color(mood.hot);
const look = {
        x: 0,
        y: 0,
        tx: 0,
        ty: 0
    },
    headPose = new THREE.Quaternion();
const SHOTS = [
    {
        clip: 'Idle',
        turn: -.75,
        h: .72,
        y: 1.55
    }, {
        clip: 'Walk',
        turn: 1.0,
        h: 2.5,
        y: .86
    },
    {
        clip: 'Idle',
        turn: 2.7,
        h: 1.15,
        y: 1.35
    }, {
        clip: 'Wave',
        turn: -.1,
        h: 1.7,
        y: 1.2
    },
];

function wanted() {
    const wide = innerWidth > 860,
        asp = innerWidth / innerHeight;
    if (view === 'home') {
        const h = wide ? Math.max(1.0, 1.55 / asp) : Math.max(1.35, .8 / asp);
        return {
            h,
            y: 1.8 - h * (wide ? .36 : .385),
            x: wide ? .6 : .5,
            el: .03,
            turn: wide ? -.66 : -.5
        };
    }
    if (view === 'demo') {
        const s = SHOTS[shot];
        return {
            h: Math.max(s.h, s.h * .62 / asp),
            y: s.y,
            x: .5,
            el: .05,
            turn: s.turn + shotTime * .13
        };
    }
    let h = wide ? Math.max(2.62, 3.6 / asp) : Math.max(2.5, 1.45 / asp),
        y = .77;
    if (mode === 'parts') {
        h *= wide ? 1.28 : 1.4;
        y = 1;
    }
    if (mode === 'materials' && swatch >= 0) {
        h = Math.max(STUFF[swatch].h, STUFF[swatch].h * (wide ? 1.3 : .62) / asp);
        y = STUFF[swatch].y;
    }
    h *= user.zoom;
    y += (1.42 - y) * Math.max(0, Math.min(1, (1 - user.zoom) * 1.5));
    if (!wide) y -= h * (mode === 'parts' ? .13 : .1);
    return {
        h,
        y,
        x: .5,
        el: .1 + user.el,
        turn: user.turn
    };
}

function setView(v, m) {
    view = v;
    body.dataset.view = v;
    document.querySelectorAll('nav [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === v));
    body.classList.remove('clean');
    $('clean').setAttribute('aria-pressed', false);
    user.turn = Math.round(cam.turn / 6.2832) * 6.2832 - (v === 'explore' ? .35 : 0);
    if (v !== 'explore') cam.turn -= user.turn + (v === 'explore' ? .35 : 0);
    user.zoom = 1;
    user.el = 0;
    if (v === 'explore') {
        setMode(m || 'presentation');
        return;
    }
    wantExplode = 0;
    swatch = -1;
    spinning = false;
    dim();
    showSpin();
    shot = shotTime = 0;
    play(v === 'demo' ? SHOTS[0].clip : 'Idle');
    setTimeout(() => {
        if (view !== 'explore') mode = 'presentation';
    }, 0);
}

function setMode(m) {
    mode = m;
    body.dataset.mode = m;
    document.querySelectorAll('.menu [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    wantExplode = m === 'parts' ? .8 : 0;
    if (m !== 'materials') swatch = -1;
    if (m === 'materials' && swatch < 0) swatch = 0;
    if (m !== 'parts')
        for (const p of Object.values(parts)) p.meshes.forEach(o => o.visible = true);
    play(m === 'animations' ? 'Walk' : 'Idle');
    if (m !== 'animations') speed = 1;
    dim();
    drawTool();
}

function dim() {
    for (const s of skins) s.want = swatch < 0 || STUFF[swatch].of.includes(s.name) ? 0 : 1;
}


function drawTool() {
    const t = $('tool');
    if (mode === 'presentation' || mode === 'wireframe') {
        const on = mode === 'wireframe';
        t.innerHTML = `<img class="shot" src="img/wire.webp" alt=""><div class="row"><h3 id="wl">Wireframe</h3>
      <button class="switch" type="button" role="switch" aria-checked="${on}" aria-labelledby="wl"></button></div>`;
        t.querySelector('.switch').onclick = () => {
            setMode(on ? 'presentation' : 'wireframe');
            t.querySelector('.switch').focus();
        };
    } else if (mode === 'materials') {
        t.innerHTML = `<h3>Materials</h3><div class="balls">${STUFF.map((s, i) => `<button type="button" aria-label="${s.name}" aria-pressed="${i === swatch}"><i style="--hi:${s.c[0]};--mid:${s.c[1]};--lo:${s.c[2]}"></i></button>`).join('')}</div>
      <b>${STUFF[swatch].name}</b><p>${STUFF[swatch].text}</p>`;
        t.querySelectorAll('.balls button').forEach((b, i) => b.onclick = () => {
            swatch = i;
            user.zoom = 1;
            dim();
            drawTool();
            t.querySelectorAll('.balls button')[i].focus();
        });
    } else if (mode === 'animations') {
        t.innerHTML = `<h3>Animations</h3><div class="pick">${['Idle', 'Walk', 'Wave'].map(n => `<button type="button" aria-pressed="${n === clip}">${n}</button>`).join('')}</div>
      <label>Speed<input type="range" id="speed" min="0" max="2" step=".05" value="${speed}"></label>`;
        t.querySelectorAll('.pick button').forEach(b => b.onclick = () => {
            play(b.textContent);
            t.querySelectorAll('.pick button').forEach(x => x.setAttribute('aria-pressed', x === b));
        });
        $('speed').oninput = e => speed = +e.target.value;
    } else {
        t.innerHTML = `<h3>Parts</h3><label style="margin:0">Take apart<input type="range" id="boom" min="0" max="1" step=".01" value="${wantExplode}"></label>
      <div class="list">${Object.keys(PARTS).map(k => `<button type="button" data-part="${k}" aria-pressed="${parts[k] ? parts[k].meshes[0].visible : true}">${PARTS[k][0]}</button>`).join('')}</div>`;
        $('boom').oninput = e => wantExplode = +e.target.value;
        t.querySelectorAll('[data-part]').forEach(b => b.onclick = () => {
            const p = parts[b.dataset.part];
            if (!p) return;
            const on = !p.meshes[0].visible;
            p.meshes.forEach(o => o.visible = on);
            b.setAttribute('aria-pressed', on);
        });
    }
}
drawTool();

function play(name) {
    clip = name;
    const next = actions[name];
    if (!next || next === playing) return;
    next.reset().play();
    if (playing) next.crossFadeFrom(playing, .45);
    playing = next;
}

document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.go !== view) setView(b.dataset.go);
}));
document.querySelectorAll('.cards [data-mode]').forEach(b => b.onclick = () => setView('explore', b.dataset.mode));
document.querySelectorAll('.menu [data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('stop').onclick = () => setView('home');
addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (!$('files').hidden) return files(false);
        if (view !== 'home') setView('home');
    }
    if (view === 'explore' && !/INPUT/.test(e.target.tagName)) {
        if (e.key === 'ArrowLeft') user.turn -= .3;
        if (e.key === 'ArrowRight') user.turn += .3;
    }
});
const showSpin = () => $('spin').setAttribute('aria-pressed', spinning);
document.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => {
    spinning = false;
    showSpin();
    user.turn += b.dataset.turn * Math.PI / 4;
});
$('spin').onclick = () => {
    spinning = !spinning;
    showSpin();
};
$('reset').onclick = () => {
    user.turn = Math.round(cam.turn / 6.2832) * 6.2832;
    user.zoom = 1;
    user.el = 0;
    spinning = false;
    showSpin();
};
$('clean').onclick = () => $('clean').setAttribute('aria-pressed', body.classList.toggle('clean'));
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {});

function setLight(n) {
    light = n;
    document.querySelectorAll('[data-light]').forEach(b => b.setAttribute('aria-pressed', b.dataset.light === n));
}
document.querySelectorAll('[data-light]').forEach(b => b.onclick = () => setLight(b.dataset.light));
setLight('studio');

function files(open) {
    $('files').hidden = !open;
    $('more').setAttribute('aria-expanded', open);
}
$('more').onclick = () => files($('files').hidden);
addEventListener('pointerdown', e => {
    if (!e.target.closest('.get')) files(false);
});

const touches = new Map();
let pinch = 0;
canvas.addEventListener('pointerdown', e => {
    if (view !== 'explore') return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    pinch = 0;
});
canvas.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    if (touches.size === 1) {
        user.turn += (e.clientX - t[0]) * .009;
        user.el = Math.max(-.12, Math.min(.6, user.el + (e.clientY - t[1]) * .003));
        spinning = false;
        showSpin();
    }
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) {
        const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom(pinch / d);
        pinch = d;
    }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => {
    touches.delete(e.pointerId);
    pinch = 0;
});
const zoom = k => user.zoom = Math.max(.32, Math.min(1.35, user.zoom * k));
canvas.addEventListener('wheel', e => {
    if (view !== 'explore') return;
    e.preventDefault();
    zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022));
}, {
    passive: false
});
addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    look.tx = e.clientX / innerWidth * 2 - 1;
    look.ty = e.clientY / innerHeight * 2 - 1;
});

let quality = Math.min(devicePixelRatio, phone ? 1.5 : 1.75),
    slow = 0,
    frames = 0;

function resize() {
    const W = innerWidth,
        H = innerHeight;
    renderer.setPixelRatio(quality);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(quality);
    composer.setSize(W, H);
    camera.aspect = W / H;
}
addEventListener('resize', resize);
resize();

function watch(ms) {
    if (ms > 250) return;
    slow += ms;
    if (++frames < 45) return;
    if (slow / frames > 26 && quality > .75) {
        quality = Math.max(.75, quality * .8);
        resize();
    }
    slow = frames = 0;
}

const clock = new THREE.Clock();
let born = 0;

function frame() {
    const raw = clock.getDelta(),
        dt = Math.min(raw, .1),
        t = clock.elapsedTime,
        ease = k => 1 - Math.exp(-k * dt);
    watch(raw * 1000);
    if (mixer) born += dt;

    if (view === 'demo') {
        shotTime += dt;
        if (shotTime > 4) {
            shotTime = 0;
            shot = (shot + 1) % SHOTS.length;
            play(SHOTS[shot].clip);
        }
    }
    if (spinning) user.turn += dt * .6;
    const w = wanted(),
        k = ease(view === 'demo' ? 2.6 : 3.6);
    for (const n of ['h', 'y', 'x', 'el']) cam[n] += (w[n] - cam[n]) * k;
    cam.turn += (w.turn - cam.turn) * ease(spinning || touches.size ? 14 : 3.6);
    const shown = ((Math.round(cam.turn * 57.2958) % 360) + 360) % 360;
    if (view === 'explore') $('deg').textContent = shown + '°';

    const W = innerWidth,
        H = innerHeight,
        d = cam.h / (2 * Math.tan(camera.fov * Math.PI / 360));
    const px = view === 'home' && !calm ? look.x * .05 : 0;
    camera.position.set(px * d * .3, cam.y + Math.sin(cam.el) * d, Math.cos(cam.el) * d);
    camera.lookAt(0, cam.y, 0);
    camera.setViewOffset(W, H, (.5 - cam.x) * W, 0, W, H);
    pivot.rotation.y = cam.turn;

    const on = calm ? 1 : 0;
    cam.led = on || Math.min(1, born / .9) * (born < .5 && Math.sin(born * 60) < -.2 ? .3 : 1);
    cam.power = on || Math.max(0, Math.min(1, (born - .8) / 1.6));
    if (!mixer) cam.led = cam.power = 0;
    const L = LIGHTS[light],
        q = ease(4),
        p = cam.power * cam.power * (3 - 2 * cam.power);
    for (const n of ['env', 'key', 'rimL', 'rimR', 'warm']) mood[n] += (L[n] - mood[n]) * q;
    cool.lerp(new THREE.Color(L.cool), q);
    hot.lerp(new THREE.Color(L.hot), q);
    scene.environmentIntensity = mood.env * p * .62;
    key.intensity = mood.key * p;
    rimL.intensity = mood.rimL * p;
    rimL.color.copy(cool);
    rimR.intensity = mood.rimR * p;
    rimR.color.copy(hot);
    warm.intensity = mood.warm * p * (.6 + cam.stage);
    for (const m of ledMats) m.emissiveIntensity = cam.led * (2.7 + .2 * Math.sin(t * 2.2));
    body.classList.toggle('ready', p > .2);

    cam.stage += ((view === 'home' ? 0 : 1) - cam.stage) * ease(view === 'home' ? 5 : 1.5);
    leds.forEach((m, i) => {
        const a = Math.max(0, Math.min(1, cam.stage * 1.9 - (i % 6) * .15));
        m.color.copy(ORANGE).multiplyScalar(a * 2.3 * p);
    });
    glows.forEach(g => g.material.opacity = g.userData.k * cam.stage * p);
    haze.forEach(h => {
        h.m.position.x = h.x + Math.sin(t * h.s) * .25;
        h.m.material.opacity = h.o * p * (.7 + .3 * mood.env);
    });
    dust.position.y = calm ? 0 : (t * .02) % .4;
    dust.rotation.y = calm ? 0 : t * .01;
    dust.material.opacity = .7 * p;
    const home = view === 'home',
        rk = ease(3),
        R = ring.position,
        wideHome = home && W > 860;
    R.x += ((wideHome ? .2 : 0) - R.x) * rk;
    R.y += ((home ? 1.5 : 1.02) - R.y) * rk;
    R.z = -1.1;
    ring.scale.setScalar(ring.scale.x + ((home ? .4 : 1.06) - ring.scale.x) * rk);
    ring.material.uniforms.p.value += (p * (cam.h < 1.35 && view !== 'home' ? .15 : 1) - ring.material.uniforms.p.value) * ease(4);
    ring.material.uniforms.b.value += ((home ? 0 : 1) - ring.material.uniforms.b.value) * rk;

    if (mixer) {
        head.quaternion.copy(headPose);
        mixer.update(dt * speed);
        headPose.copy(head.quaternion);
        look.x += (look.tx - look.x) * ease(5);
        look.y += (look.ty - look.y) * ease(5);
        const face = Math.max(0, Math.cos(cam.turn)) * (view === 'demo' || clip === 'Walk' ? 0 : 1);
        head.rotateY((look.x + (home ? .1 : 0)) * .3 * face);
        head.rotateX(look.y * .1 * face);

        const goal = mode === 'wireframe' && view === 'explore' ? 2.05 : -.4;
        const step = Math.sign(goal - cam.cut) * dt * 1.5;
        cam.cut = Math.abs(goal - cam.cut) <= Math.abs(step) || calm ? goal : cam.cut + step;
        scan.cut.value = cam.cut;
        scan.edge.value += ((cam.cut === goal ? 0 : 1) - scan.edge.value) * ease(9);
        if (wire) wire.visible = cam.cut > -.35;

        explode += (wantExplode - explode) * ease(4.5);
        for (const [n, s] of Object.entries(parts)) {
            const [, x, y, z, side = 0] = PARTS[n] || ['', 0, 0, 0];
            s.off.value.set(x * explode, y * explode, z * explode, side * explode);
        }
        for (const s of skins) s.u.uDim.value += (s.want - s.u.uDim.value) * ease(6);
    }
    composer.render(dt);
}

const loader = new GLTFLoader();
loader.register(parser => {
    parser.textureLoader = new THREE.TextureLoader(parser.options.manager);
    return {
        name: 'image-textures'
    };
});
const get = (f, step) => new Promise((ok, no) => loader.load(f.url, ok, e => step?.(Math.min(.99, e.loaded / f.bytes)), no));

get(MODEL, k => load.textContent = `Loading Phoenix ${Math.round(k * 100)}%`).then(g => {
    const figure = g.scene,
        names = new Set();
    let tris = 0,
        points = 0,
        bones = 0;
    figure.traverse(o => {
        if (o.isBone) {
            bones++;
            if (/Head$/.test(o.name)) head = o;
        }
        if (!o.isMesh) return;
        let name = o.name;
        if (!PARTS[name]) name = Object.keys(PARTS).filter(k => o.name.startsWith(k) || o.parent?.name === k).sort((a, b) => b.length - a.length)[0] || o.name;
        if (!parts[name]) parts[name] = {
            meshes: [],
            off: {
                value: new THREE.Vector4(0, 0, 0, 0)
            }
        };
        const part = parts[name];
        part.meshes.push(o);
        o.frustumCulled = false;
        o.castShadow = o.receiveShadow = true;
        tris += o.geometry.index.count / 3;
        points += o.geometry.attributes.position.count;
        names.add(o.material.name);
        const m = o.material = o.material.clone(),
            u = {
                uOff: part.off,
                uDim: {
                    value: 0
                }
            };
        for (const x of [m.map, m.normalMap, m.roughnessMap])
            if (x) x.anisotropy = 8;
        if (m.name === 'M_LED') {
            m.emissive.setRGB(1, .27, .012);
            m.color.set('#200800');
            ledMats.push(m);
        }
        if (m.name === 'M_HelmetGloss') m.envMapIntensity = 1.7;
        skins.push({
            name: m.name,
            u,
            want: 0
        });
        patch(m, u, '1.', m.name === 'M_LED');
    });
    pivot.add(figure);
    mixer = new THREE.AnimationMixer(figure);
    for (const c of g.animations) actions[c.name] = mixer.clipAction(c);
    headPose.copy(head.quaternion);
    play(view === 'demo' ? SHOTS[shot].clip : clip);
    dim();
    $('info').innerHTML = [['Triangles', tris], ['Vertices', points], ['Parts', Object.keys(parts).length], ['Materials', names.size], ['Bones', bones], ['Animations', g.animations.length]]
        .map(([a, b]) => `<div><dt>${a}</dt><dd>${b.toLocaleString('en')}</dd></div>`).join('');
    load.textContent = '';


    return get(FILES.wire).then(x => {
        let mesh;
        x.scene.traverse(o => {
            if (o.isSkinnedMesh) mesh = o;
        });
        const own = {};
        figure.traverse(o => {
            if (o.isBone) own[o.name] = o;
        });
        const sk = new THREE.Skeleton(mesh.skeleton.bones.map(b => own[b.name]), mesh.skeleton.boneInverses);
        const m = new THREE.MeshBasicMaterial({
            toneMapped: true
        });
        m.defines = {
            USE_UV: ''
        };
        mesh.material = patch(m, {
            uOff: {
                value: new THREE.Vector4(0, 0, 0, 0)
            },
            uDim: {
                value: 0
            }
        }, '-1.');
        mesh.frustumCulled = false;
        mesh.visible = false;
        figure.add(mesh);
        mesh.bind(sk, mesh.bindMatrix);
        wire = mesh;
    }).catch(console.error);
}).catch(e => {
    console.error(e);
    load.textContent = `Phoenix did not load. Check that ${MODEL.url} is next to index.html, then reload.`;
});

document.querySelector('nav [data-go=home]').setAttribute('aria-current', true);
Object.assign(cam, wanted());
renderer.setAnimationLoop(frame);
