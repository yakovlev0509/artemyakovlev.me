/* Career drive: a small night city where every stop is a chapter of the CV.
   Scrolling moves the car. Loaded on demand by cv.js; the page is complete without it. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, PointLight,
  Mesh, InstancedMesh, Group, Object3D, LineSegments, Points,
  BoxGeometry, PlaneGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, CircleGeometry,
  ExtrudeGeometry, EdgesGeometry, BufferGeometry, Float32BufferAttribute, Shape,
  MeshLambertMaterial, MeshBasicMaterial, LineBasicMaterial, PointsMaterial,
  CatmullRomCurve3, Vector3, CanvasTexture, SRGBColorSpace, NearestFilter, DoubleSide, AdditiveBlending
} from './vendor/three.min.js';

var C = { bg: 0x0A0B0D, teal: 0x56BBAC, amber: 0xE5B350, red: 0xE4574B, pink: 0xF27BA5, white: 0xE9EDF2, stone: 0xAEB6C1, slate: 0x1C222B, slate2: 0x2A323D, dark: 0x11151A, green: 0x3E9B67 };

/* The stops, oldest first. `id` is the anchor of the matching entry further down the page. */
var STOPS = [
  { key: 'spire', id: 'spire', year: 2012, years: '2012 — 2014', title: 'Spire LLC', role: 'Junior iOS Developer / Sales and Project Manager', line: 'Where it started: iOS development alongside sales and project management.' },
  { key: 'skyhigh', id: 'skyhigh', year: 2014, years: '2014 — today', title: 'Sky-High', role: 'Co-founder', line: 'Started a mobile development studio. It has been the base for everything since.' },
  { key: 'fastrecorder', id: 'products', year: 2016, years: '2016', title: 'FastRecorder', role: 'First own app on the App Store', line: 'A voice note in one tap, from the phone or the wrist. Still live today.' },
  { key: 'bogza', id: 'bogza', year: 2018, years: '2018 — 2020', title: 'BOGZA', role: 'iOS Developer', line: '3D scenes of real-estate projects on iOS with SceneKit, with AirPlay output to a second screen.' },
  { key: 'vlogeasy', id: 'vlogeasy', year: 2019, years: '2019 — 2022', title: 'VlogEasy', role: 'iOS Developer', line: 'A video editor whose Jumpcut feature uses AI to cut videos automatically.' },
  { key: 'alua', id: 'alua', year: 2021, years: '2021 — 2023', title: 'Alua Messenger', role: 'Senior iOS Developer', line: 'A platform where creators run paid fan clubs. Architecture, Firebase data and UIKit development.' },
  { key: 'reach', id: 'reach', year: 2021.8, years: '2021 — 2023', title: 'Reach Financial', role: 'Senior Mobile Engineer', line: 'Fintech for debt consolidation and personal loans. Swift, automated tests and release pipelines.' },
  { key: 'simsaw', id: 'simsaw', year: 2023.2, years: '2023', title: 'Simsaw · Status', role: 'Senior iOS Developer', line: 'A personal dashboard for tracking daily results. Architecture and task breakdown for the team.' },
  { key: 'unreserved', id: 'unreserved', year: 2023.5, years: '2023 — 2025', title: 'Unreserved', role: 'Senior iOS Architect', line: 'Real-estate auctions in Canada. Main iOS developer and architect; built real-time bidding.' },
  { key: 'arena', id: 'arena', year: 2024.8, years: '2024 — 2025', title: 'Arena', role: 'Senior iOS Developer', line: 'A sports super app: fantasy pick’em contests, live player updates and third-party payments.' },
  { key: 'wavy', id: 'wavy', year: 2025.6, years: '2025', title: 'Wavy Health', role: 'Senior iOS Engineer', line: 'A heart-health companion that learns from smartwatch data. Architecture and SwiftUI.' },
  { key: 'apps', id: 'products', year: 2026.5, years: '2026', title: 'Four own apps', role: 'NoSpoil · RecMyStory · Ur · Vetto', line: 'Four apps of my own shipped to the App Store in a single year.' }
];
var N = STOPS.length;
var T0 = 0.05, T1 = 0.89, FIN = 0.965;                 // scroll positions of the first stop, the last stop and the finale
STOPS.forEach(function (s, i) { s.t = T0 + i * (T1 - T0) / (N - 1); });
var uOf = function (t) { return 0.02 + t * 0.96; };     // scroll position → position on the road

function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var smooth = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export function start(section) {
  var canvas = section.querySelector('canvas');
  var stick = section.querySelector('.driveStick');
  var renderer;
  try { renderer = new WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { section.classList.add('failed'); return; }
  var small = matchMedia('(max-width: 760px)');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small.matches ? 1.5 : 2));
  renderer.setClearColor(C.bg);

  var scene = new Scene();
  scene.fog = new Fog(C.bg, 50, 250);
  var camera = new PerspectiveCamera(52, 1, 0.5, 600);
  scene.add(new HemisphereLight(0x9CC4FF, 0x07080A, 0.75));
  var moon = new DirectionalLight(0xA9DDF5, 0.9); moon.position.set(-60, 90, 40); scene.add(moon);

  /* ---------- materials and small helpers ---------- */
  var mats = {};
  function lam(color, emissive, k) {
    var id = color + ':' + (emissive || 0) + ':' + (k || 0);
    return mats[id] || (mats[id] = new MeshLambertMaterial({ color: color, emissive: emissive || 0, emissiveIntensity: k == null ? 1 : k }));
  }
  var glow = function (color, k) { return lam(color, color, k == null ? 0.9 : k); };
  function at(mesh, x, y, z, parent) { mesh.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(mesh); return mesh; }
  // A box that stands on y.
  function box(parent, w, h, d, m, x, y, z) { return at(new Mesh(new BoxGeometry(w, h, d), m), x, (y || 0) + h / 2, z, parent); }
  function cyl(parent, r, h, m, x, y, z, seg) { return at(new Mesh(new CylinderGeometry(r, r, h, seg || 16), m), x, (y || 0) + h / 2, z, parent); }
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
  }
  var hex = function (n) { return '#' + ('000000' + n.toString(16)).slice(-6); };

  /* ---------- the road ---------- */
  var pts = [];
  for (var i = 0; i <= 16; i++) pts.push(new Vector3(i ? Math.sin(i * 0.9) * 22 : 0, 0, -i * 62));
  var curve = new CatmullRomCurve3(pts);
  curve.arcLengthDivisions = 1200;
  var P = new Vector3(), TG = new Vector3(), R = new Vector3();
  function frame(u) {                       // point, direction of travel and the right-hand side at u
    u = clamp(u, 0, 1);
    curve.getPointAt(u, P); curve.getTangentAt(u, TG); TG.y = 0; TG.normalize();
    R.set(-TG.z, 0, TG.x);
  }
  var heading = function () { return Math.atan2(-TG.x, -TG.z); };

  function ribbon(offset, width, y, material) {
    var M = 700, pos = [], idx = [];
    for (var j = 0; j <= M; j++) {
      frame(j / M);
      pos.push(P.x + R.x * (offset - width / 2), y, P.z + R.z * (offset - width / 2), P.x + R.x * (offset + width / 2), y, P.z + R.z * (offset + width / 2));
      if (j < M) { var a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    var m = new Mesh(g, material); scene.add(m); return m;
  }
  ribbon(0, 10, 0.02, lam(0x15191F));
  var edge = new MeshBasicMaterial({ color: C.teal });
  ribbon(-5, 0.22, 0.05, edge); ribbon(5, 0.22, 0.05, edge);
  (function dashes() {
    var n = 210, im = new InstancedMesh(new BoxGeometry(0.2, 0.02, 2), new MeshBasicMaterial({ color: 0x8E97A3 }), n), o = new Object3D();
    for (var j = 0; j < n; j++) { frame((j + 0.5) / n); o.position.set(P.x, 0.05, P.z); o.rotation.y = heading(); o.updateMatrix(); im.setMatrixAt(j, o.matrix); }
    scene.add(im);
  })();

  /* ---------- ground and sky ---------- */
  var ground = new Mesh(new PlaneGeometry(900, 1500), lam(0x0C0E11)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -500); scene.add(ground);
  (function grid() {
    var pos = [], s = 20;
    for (var x = -440; x <= 440; x += s) pos.push(x, 0.01, 250, x, 0.01, -1250);
    for (var z = 250; z >= -1250; z -= s) pos.push(-440, 0.01, z, 440, 0.01, z);
    var g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    scene.add(new LineSegments(g, new LineBasicMaterial({ color: 0x1B2027 })));
  })();
  var stars = (function () {
    var r = rng(7), pos = [];
    for (var j = 0; j < 420; j++) { var a = r() * Math.PI * 2, e = 0.08 + r() * 1.1, d = 420; pos.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
    var g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    var p = new Points(g, new PointsMaterial({ color: 0xBFD3E6, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
    scene.add(p); return p;
  })();

  /* ---------- signs ---------- */
  var FONT = "'Archivo', system-ui, sans-serif", MONO = "'JetBrains Mono', ui-monospace, monospace";
  function sign(parent, title, sub, color, x, z, w) {
    w = w || 12;
    var tex = canvasTex(768, 256, function (c, W, H) {
      c.fillStyle = '#0D1014'; c.fillRect(0, 0, W, H);
      c.strokeStyle = hex(color); c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
      c.fillStyle = hex(color); c.font = "500 44px " + MONO; c.textBaseline = 'alphabetic';
      c.fillText(sub.toUpperCase(), 44, 84);
      c.fillStyle = '#F2F4F7';
      var size = 112; do { c.font = "700 " + size + "px " + FONT; size -= 6; } while (c.measureText(title).width > W - 88 && size > 40);
      c.fillText(title, 42, 204);
    });
    var g = new Group(); g.position.set(x, 0, z); g.rotation.y = -0.5;
    cyl(g, 0.14, 3.2, lam(C.slate2), -w / 2 + 0.8, 0, 0, 8); cyl(g, 0.14, 3.2, lam(C.slate2), w / 2 - 0.8, 0, 0, 8);
    var m = new Mesh(new PlaneGeometry(w, w / 3), new MeshBasicMaterial({ map: tex })); m.position.set(0, 3.2 + w / 6 - 0.3, 0.2); g.add(m);
    box(g, w + 0.3, w / 3 + 0.3, 0.25, lam(C.dark), 0, 3.2 - 0.45, 0);
    parent.add(g); return g;
  }

  /* ---------- landmarks: one small sculpture per chapter ---------- */
  var ticks = [];                                   // things that move on their own: fn(time in seconds)
  function windowTex(seed) {
    return canvasTex(64, 128, function (c) {
      var r = rng(seed); c.fillStyle = '#000'; c.fillRect(0, 0, 64, 128);
      for (var y = 0; y < 10; y++) for (var x = 0; x < 4; x++) {
        if (r() > 0.34) continue;
        c.globalAlpha = 0.35 + r() * 0.65; c.fillStyle = r() > 0.3 ? '#F2C46B' : '#7FD6C8';
        c.fillRect(4 + x * 15, 5 + y * 12.3, 9, 7);
      }
    });
  }
  var winTex = windowTex(3); winTex.magFilter = NearestFilter;
  var wall = new MeshLambertMaterial({ color: 0x1A1F27, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.85 });
  var roof = lam(0x101318);
  var tower = [wall, wall, roof, roof, wall, wall];
  function prism(parent, w, h, d, m, x, y, z) {     // a roof: triangle across x, extruded along z
    var s = new Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    var g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return at(new Mesh(g, m), x, y, z, parent);
  }

  var build = {
    spire: function (g) {
      box(g, 9, 4.6, 8, lam(C.slate2)); box(g, 6, 3.4, 6, lam(C.slate), -1, 4.6, 0);
      box(g, 9.3, 0.3, 8.3, glow(C.teal, 0.7), 0, 4.5, 0);
      box(g, 1.6, 2.7, 0.2, glow(C.amber, 0.8), -2, 0, 4.05); box(g, 2.6, 1.5, 0.2, glow(C.amber, 0.5), 2, 1.6, 4.05);
    },
    skyhigh: function (g) {
      box(g, 9, 26, 9, tower); box(g, 6.5, 16, 6.5, tower, 0, 26, 0); box(g, 3.6, 10, 3.6, tower, 0, 42, 0);
      [8, 17, 25.8].forEach(function (y) { box(g, 9.3, 0.3, 9.3, glow(C.teal, 0.8), 0, y, 0); });
      box(g, 6.8, 0.3, 6.8, glow(C.teal, 0.8), 0, 41.8, 0);
      cyl(g, 0.12, 10, lam(C.stone), 0, 52, 0, 6);
      var beacon = at(new Mesh(new SphereGeometry(0.9, 16, 12), new MeshBasicMaterial({ color: C.teal, fog: false })), 0, 62.6, 0, g);
      ticks.push(function (t) { beacon.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 1.6))); });
    },
    fastrecorder: function (g) {
      cyl(g, 2.2, 0.5, lam(C.slate2)); cyl(g, 0.3, 6.5, lam(C.stone), 0, 0.5, 0, 10);
      cyl(g, 1.9, 4.2, glow(C.red, 0.35), 0, 7, 0, 24);
      at(new Mesh(new SphereGeometry(1.9, 24, 16), glow(C.red, 0.35)), 0, 11.2, 0, g);
      at(new Mesh(new SphereGeometry(1.9, 24, 16), glow(C.red, 0.35)), 0, 7, 0, g);
      var ring = at(new Mesh(new TorusGeometry(2.6, 0.12, 8, 40), new MeshBasicMaterial({ color: C.white, transparent: true })), 0, 9.2, 0, g); ring.rotation.x = Math.PI / 2;
      ticks.push(function (t) { var k = (t * 0.6) % 1; ring.scale.setScalar(1 + k * 1.6); ring.material.opacity = 1 - k; });
    },
    bogza: function (g) {
      var line = new LineBasicMaterial({ color: C.teal });
      var house = new Group(); g.add(house);
      at(new LineSegments(new EdgesGeometry(new BoxGeometry(9, 5.5, 8)), line), 0, 2.75, 0, house);
      var rf = at(new LineSegments(new EdgesGeometry(new ConeGeometry(6.6, 3.6, 4)), line), 0, 7.3, 0, house); rf.rotation.y = Math.PI / 4;
      box(house, 8.9, 5.4, 7.9, new MeshLambertMaterial({ color: 0x16323A, transparent: true, opacity: 0.55 }));
      var cube = at(new LineSegments(new EdgesGeometry(new BoxGeometry(2, 2, 2)), new LineBasicMaterial({ color: C.amber })), -6.5, 8.5, 2, g);
      ticks.push(function (t) { cube.rotation.set(t * 0.7, t * 0.9, 0); cube.position.y = 8.5 + Math.sin(t * 1.3) * 0.6; });
    },
    vlogeasy: function (g) {
      cyl(g, 0.2, 2.4, lam(C.slate2), -3.6, 0, 0, 8); cyl(g, 0.2, 2.4, lam(C.slate2), 3.6, 0, 0, 8);
      box(g, 11, 6.6, 0.7, lam(C.dark), 0, 2.4, 0);
      var screen = canvasTex(512, 300, function (c, W, H) {
        var gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#173B44'); gr.addColorStop(1, '#0E1C22'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#E5B350'; c.beginPath(); c.moveTo(W / 2 - 34, H / 2 - 46); c.lineTo(W / 2 + 48, H / 2); c.lineTo(W / 2 - 34, H / 2 + 46); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(34, H - 40, W - 68, 6); c.fillStyle = '#56BBAC'; c.fillRect(34, H - 40, (W - 68) * 0.42, 6);
      });
      at(new Mesh(new PlaneGeometry(10.2, 5.9), new MeshBasicMaterial({ map: screen })), 0, 5.7, 0.37, g);
      var bar = new Group(); bar.position.set(-5.5, 9.2, 0); g.add(bar);
      var stripes = canvasTex(256, 32, function (c) { c.fillStyle = '#E9EDF2'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#11151A'; for (var x = -32; x < 256; x += 48) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 24, 32); c.lineTo(x + 48, 0); c.lineTo(x + 24, 0); c.fill(); } });
      at(new Mesh(new BoxGeometry(11, 1.2, 0.8), new MeshBasicMaterial({ map: stripes })), 5.5, 0.6, 0, bar);
      ticks.push(function (t) { var k = (t * 0.5) % 1; bar.rotation.z = k < 0.12 ? 0.32 * (1 - k / 0.12) : 0.32 * smooth((k - 0.12) / 0.5); });
    },
    alua: function (g) {
      cyl(g, 3.4, 1, lam(C.slate2), 0, 0, 0, 32); cyl(g, 3.5, 0.15, glow(C.pink, 0.8), 0, 1, 0, 32);
      var s = new Shape(); s.moveTo(0, -1.6); s.bezierCurveTo(-3.4, 0.6, -1.9, 3, 0, 1.4); s.bezierCurveTo(1.9, 3, 3.4, 0.6, 0, -1.6);
      var geo = new ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2 }); geo.translate(0, 0, -0.45);
      var heart = at(new Mesh(geo, glow(C.pink, 0.55)), 0, 6, 0, g); heart.scale.setScalar(1.7);
      ticks.push(function (t) { heart.rotation.y = Math.sin(t * 0.8) * 0.7; heart.position.y = 6 + Math.sin(t * 1.6) * 0.35; });
    },
    reach: function (g) {
      var st = lam(C.stone);
      box(g, 13, 1, 9, st); box(g, 13, 1, 9, st, 0, 7, 0);
      for (var x = -5; x <= 5; x += 2.5) { cyl(g, 0.5, 6, st, x, 1, 3.4, 12); cyl(g, 0.5, 6, st, x, 1, -3.4, 12); }
      box(g, 10.5, 6, 5.6, lam(C.slate), 0, 1, 0);
      prism(g, 13, 2.6, 9, st, 0, 8, 0);
      var coin = at(new Mesh(new CylinderGeometry(1.5, 1.5, 0.3, 28), glow(C.amber, 0.7)), 0, 13, 0, g); coin.rotation.x = Math.PI / 2;
      ticks.push(function (t) { coin.rotation.z = t * 1.4; });
    },
    simsaw: function (g) {
      box(g, 13, 0.5, 4.5, lam(C.slate2)); box(g, 13, 9.5, 0.4, lam(C.dark), 0, 0.5, -1.8);
      var hs = [3, 5.5, 4, 7.8, 6.2], bars = hs.map(function (h, i) { var b = new Mesh(new BoxGeometry(1.5, 1, 1.5), glow(i === 3 ? C.amber : C.teal, 0.7)); b.position.set(-4.6 + i * 2.3, 0.5, 0); g.add(b); return b; });
      ticks.push(function (t) { bars.forEach(function (b, i) { var h = hs[i] * (0.78 + 0.22 * Math.sin(t * 1.2 + i * 1.3)); b.scale.y = h; b.position.y = 0.5 + h / 2; }); });
    },
    unreserved: function (g) {
      box(g, 8.5, 5, 7, lam(C.slate2)); prism(g, 9.6, 3.4, 7.8, lam(0x39424F), 0, 5, 0);
      box(g, 1.5, 2.7, 0.2, glow(C.amber, 0.8), -1.8, 0, 3.55); box(g, 2.2, 1.6, 0.2, glow(C.amber, 0.5), 1.8, 1.8, 3.55);
      var gavel = new Group(); gavel.position.set(6.2, 8.4, 1.5); g.add(gavel);
      var hd = at(new Mesh(new CylinderGeometry(0.85, 0.85, 2.6, 16), glow(C.teal, 0.5)), 0, 3.4, 0, gavel); hd.rotation.x = Math.PI / 2;
      at(new Mesh(new CylinderGeometry(0.22, 0.22, 3.6, 10), lam(C.stone)), 0, 1.7, 0, gavel);
      cyl(g, 1.5, 0.5, lam(C.stone), 9.6, 7.4, 1.5, 20);
      ticks.push(function (t) { var k = (t * 0.9) % 1; gavel.rotation.z = -(k < 0.15 ? 1.45 : 1.45 - 1.1 * smooth((k - 0.15) / 0.6)); });
    },
    arena: function (g) {
      at(new Mesh(new CylinderGeometry(10, 7.5, 4.2, 32, 1, true), new MeshLambertMaterial({ color: C.slate2, side: DoubleSide })), 0, 2.1, 0, g);
      var pitch = at(new Mesh(new CircleGeometry(7.4, 32), glow(C.green, 0.45)), 0, 0.3, 0, g); pitch.rotation.x = -Math.PI / 2;
      var ring = at(new Mesh(new TorusGeometry(10, 0.16, 8, 48), new MeshBasicMaterial({ color: C.teal })), 0, 4.3, 0, g); ring.rotation.x = Math.PI / 2;
      [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (p) { cyl(g, 0.18, 10, lam(C.stone), p[0], 0, p[1], 8); var l = box(g, 2, 1.1, 0.5, new MeshBasicMaterial({ color: 0xFFF6DC }), p[0], 10, p[1]); l.lookAt(g.position.x, 0, g.position.z); l.rotation.set(0.5, Math.atan2(-p[0], -p[1]), 0); });
    },
    wavy: function (g) {
      box(g, 3.2, 13, 0.5, lam(C.dark), 0, 0.2, 0);
      box(g, 6, 7, 1.1, lam(C.slate2), 0, 3.4, 0);
      var face = document.createElement('canvas'); face.width = 384; face.height = 448; var c = face.getContext('2d'), tex = new CanvasTexture(face); tex.colorSpace = SRGBColorSpace;
      function draw(t) {
        c.fillStyle = '#06090B'; c.fillRect(0, 0, 384, 448);
        var beat = Math.pow(Math.max(0, Math.sin(t * 5.2)), 12);
        c.save(); c.translate(192, 132); c.scale(1 + beat * 0.18, 1 + beat * 0.18); c.fillStyle = '#F27BA5';
        c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-92, -16, -50, -78, 0, -34); c.bezierCurveTo(50, -78, 92, -16, 0, 44); c.fill(); c.restore();
        c.strokeStyle = '#56BBAC'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath();
        var off = (t * 150) % 128;
        for (var x = -128; x < 512; x += 128) { var x0 = x - off; c.moveTo(x0, 300); c.lineTo(x0 + 44, 300); c.lineTo(x0 + 58, 262); c.lineTo(x0 + 74, 352); c.lineTo(x0 + 88, 286); c.lineTo(x0 + 100, 300); c.lineTo(x0 + 128, 300); }
        c.stroke();
        c.fillStyle = '#E9EDF2'; c.font = "700 64px " + FONT; c.textAlign = 'center'; c.fillText('72 bpm', 192, 420);
        tex.needsUpdate = true;
      }
      draw(0);
      at(new Mesh(new PlaneGeometry(5.2, 6.1), new MeshBasicMaterial({ map: tex })), 0, 6.9, 0.57, g);
      var last = 0; ticks.push(function (t) { if (t - last > 0.05) { last = t; draw(t); } });
    },
    apps: function (g) {
      ['nospoil', 'recmystory', 'ur', 'vetto'].forEach(function (name, i) {
        var z = 9 - i * 7, x = i % 2 ? 4 : 0, h = 5 + (i % 2) * 2.2;
        cyl(g, 0.15, h, lam(C.slate2), x, 0, z, 8);
        var cv = document.createElement('canvas'); cv.width = cv.height = 256; var c = cv.getContext('2d'), tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace;
        c.fillStyle = '#1C222B'; c.beginPath(); c.roundRect(0, 0, 256, 256, 56); c.fill();
        var img = new Image(); img.onload = function () { c.save(); c.beginPath(); c.roundRect(0, 0, 256, 256, 56); c.clip(); c.drawImage(img, 0, 0, 256, 256); c.restore(); tex.needsUpdate = true; }; img.src = 'assets/apps/' + name + '.png';
        var m = at(new Mesh(new PlaneGeometry(5.2, 5.2), new MeshBasicMaterial({ map: tex, transparent: true })), x, h + 2.6, z, g); m.rotation.y = -0.6;
        ticks.push(function (t) { m.position.y = h + 2.6 + Math.sin(t * 1.4 + i * 1.7) * 0.3; });
      });
    }
  };

  var places = [];                                  // world positions of landmarks, so filler buildings keep clear
  STOPS.forEach(function (s, i) {
    frame(uOf(s.t) + 0.026);
    var g = new Group(), inner = new Group();
    g.position.set(P.x + R.x * 19, 0, P.z + R.z * 19); g.rotation.y = heading();
    inner.position.set(5, 0, -5); inner.rotation.y = -0.35; g.add(inner);
    build[s.key](inner);
    var color = [C.teal, C.teal, C.red, C.teal, C.amber, C.pink, C.amber, C.teal, C.teal, C.green, C.pink, C.amber][i];
    sign(g, s.title, s.years, color, -10.5, 13, s.title.length > 13 ? 11 : 9);
    var pad = new Mesh(new CircleGeometry(15, 40), lam(0x10141A)); pad.rotation.x = -Math.PI / 2; pad.position.set(3, 0.03, -2); g.add(pad);
    scene.add(g); places.push(g.position.clone()); s.pos = inner.localToWorld(new Vector3(0, s.key === 'skyhigh' ? 20 : 6, 0)); g.updateMatrixWorld(true); s.pos = inner.localToWorld(new Vector3(0, s.key === 'skyhigh' ? 20 : 6, 0));
  });

  /* ---------- the start and finish gates ---------- */
  function gate(u, title, sub, color) {
    frame(u);
    var g = new Group(); g.position.copy(P); g.rotation.y = heading();
    box(g, 0.7, 9, 0.7, lam(C.slate2), -6.4, 0, 0); box(g, 0.7, 9, 0.7, lam(C.slate2), 6.4, 0, 0);
    var tex = canvasTex(1024, 192, function (c, W, H) {
      c.fillStyle = '#0D1014'; c.fillRect(0, 0, W, H); c.fillStyle = hex(color); c.fillRect(0, H - 14, W, 14);
      c.font = "500 40px " + MONO; c.fillText(sub.toUpperCase(), 40, 62);
      c.fillStyle = '#F2F4F7'; c.font = "700 92px " + FONT; c.fillText(title, 38, 150);
    });
    box(g, 13.5, 2.6, 0.5, lam(C.dark), 0, 8, 0);
    at(new Mesh(new PlaneGeometry(13.3, 2.5), new MeshBasicMaterial({ map: tex })), 0, 9.3, 0.27, g);
    scene.add(g); places.push(g.position.clone());
  }
  gate(uOf(0.012), 'Career drive', '2012 · start', C.teal);
  gate(uOf(0.985), 'Your product?', 'Next stop', C.amber);

  /* ---------- the rest of the city ---------- */
  (function city() {
    var r = rng(21), n = 560, im = new InstancedMesh(new BoxGeometry(1, 1, 1), tower, n), o = new Object3D(), col = new Color(), k = 0, tries = 0;
    while (k < n && tries++ < 6000) {
      frame(r());
      var side = r() > 0.5 ? 1 : -1, d = 16 + Math.pow(r(), 1.6) * 150;
      var x = P.x + R.x * side * d, z = P.z + R.z * side * d;
      if (places.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 27; })) continue;
      var w = 6 + r() * 9, dp = 6 + r() * 9, h = 5 + r() * 14 + (d > 40 ? r() * 34 : 0);
      o.position.set(x, h / 2, z); o.scale.set(w, h, dp); o.rotation.y = heading() + (r() - 0.5) * 0.3; o.updateMatrix();
      im.setMatrixAt(k, o.matrix); col.setHSL(0.58 + r() * 0.06, 0.18, 0.5 + r() * 0.5); im.setColorAt(k, col); k++;
    }
    im.count = k; scene.add(im);
  })();

  /* ---------- the car ---------- */
  var car = new Group(), body = new Group(); car.add(body); scene.add(car);
  box(body, 2.1, 0.62, 4.5, lam(C.white), 0, 0.42, 0);
  box(body, 1.8, 0.58, 2.2, lam(0x0E1318, C.teal, 0.12), 0, 1.04, 0.25);
  box(body, 2.14, 0.1, 4.54, glow(C.teal, 0.9), 0, 0.38, 0);
  [[-0.7, -2.26], [0.7, -2.26]].forEach(function (p) { box(body, 0.46, 0.2, 0.08, new MeshBasicMaterial({ color: 0xFFF1CF }), p[0], 0.68, p[1]); });
  [[-0.7, 2.26], [0.7, 2.26]].forEach(function (p) { box(body, 0.5, 0.16, 0.08, new MeshBasicMaterial({ color: C.red }), p[0], 0.7, p[1]); });
  var wheels = [[-1.05, -1.4], [1.05, -1.4], [-1.05, 1.4], [1.05, 1.4]].map(function (p) {
    var w = new Mesh(new CylinderGeometry(0.44, 0.44, 0.34, 14), lam(0x07090B)); w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.44, p[1]); car.add(w); return w;
  });
  var beamTex = canvasTex(64, 128, function (c) { var g = c.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,236,196,.55)'); g.addColorStop(1, 'rgba(255,236,196,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(22, 128); c.lineTo(42, 128); c.lineTo(64, 0); c.lineTo(0, 0); c.fill(); });
  var beam = new Mesh(new PlaneGeometry(9, 20), new MeshBasicMaterial({ map: beamTex, transparent: true, blending: AdditiveBlending, depthWrite: false })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.07, -12.3); car.add(beam);
  var under = new Mesh(new CircleGeometry(3.2, 24), new MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.scale.set(0.8, 1.3, 1); under.position.y = 0.06; car.add(under);
  var lamp = new PointLight(0xFFE7BD, 260, 60, 1.7); lamp.position.set(0, 3, -9); car.add(lamp);

  /* ---------- heads-up display ---------- */
  var $ = function (s) { return section.querySelector(s); };
  var hud = { year: $('#hudYear'), card: $('#hudCard'), kick: $('#hudKick'), title: $('#hudTitle'), role: $('#hudRole'), line: $('#hudLine'), link: $('#hudLink'), done: $('#hudDone'), ticks: $('#hudTicks'), radar: $('#radarMap'), hint: $('#hudHint') };
  (function radar() {
    var d = '', dots = '';
    for (var j = 0; j <= 240; j++) { frame(j / 240); d += (j ? 'L' : 'M') + P.x.toFixed(1) + ' ' + P.z.toFixed(1); }
    STOPS.forEach(function (s) { dots += '<circle cx="' + s.pos.x.toFixed(1) + '" cy="' + s.pos.z.toFixed(1) + '" r="5" class="rd"/>'; });
    hud.radar.innerHTML = '<path d="' + d + '" class="rr"/>' + dots;
  })();
  var scrollToT = function (t) { var top = section.getBoundingClientRect().top + window.scrollY; window.scrollTo({ top: top + t * (section.offsetHeight - window.innerHeight), behavior: 'smooth' }); };
  STOPS.forEach(function (s, i) {
    var b = document.createElement('button'); b.type = 'button'; b.style.left = ((s.t - T0) / (T1 - T0) * 100) + '%';
    b.setAttribute('aria-label', 'Go to ' + s.title + ', ' + s.years); b.title = s.title + ' · ' + s.years;
    b.addEventListener('click', function () { scrollToT(s.t); }); hud.ticks.appendChild(b); s.tick = b;
  });
  var shown = -2;
  function show(i) {                                // -1 hides the card, N is the finale
    if (i === shown) return; shown = i;
    STOPS.forEach(function (s, j) { s.tick.classList.toggle('cur', j === i); });
    if (i < 0) { hud.card.classList.remove('on'); return; }
    if (i === N) {
      hud.kick.textContent = 'Next stop'; hud.title.textContent = 'Your product?'; hud.role.textContent = 'Available for remote product work';
      hud.line.textContent = 'New product, hardening phase or a leadership-heavy delivery role.'; hud.link.textContent = 'Email me →'; hud.link.href = 'mailto:yakovlev0509@yahoo.com';
    } else {
      var s = STOPS[i];
      hud.kick.textContent = 'Stop ' + ('0' + (i + 1)).slice(-2) + ' / ' + N + ' · ' + s.years; hud.title.textContent = s.title; hud.role.textContent = s.role;
      hud.line.textContent = s.line; hud.link.textContent = s.id === 'products' ? 'See the apps ↓' : 'Read the role ↓'; hud.link.href = '#' + s.id;
    }
    hud.card.classList.add('on');
  }

  /* ---------- the loop ---------- */
  var t = 0, target = 0, visible = false, raf = 0, last = performance.now(), time = 0, dist = 0;
  var cam = new Vector3(), look = new Vector3(), want = new Vector3(), lookNow = new Vector3(), first = true;
  function size() {
    var w = stick.clientWidth, h = stick.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 66 : 52; camera.updateProjectionMatrix();
  }
  function progress() {
    var r = section.getBoundingClientRect();
    target = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
  }
  function tick(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    progress();
    var prev = t; t += (target - t) * (first ? 1 : 1 - Math.pow(0.0015, dt)); if (Math.abs(target - t) < 0.00002) t = target;
    var u = uOf(t);
    frame(u);
    car.position.set(P.x, 0, P.z); car.rotation.y = heading();
    var speed = (t - prev) / Math.max(dt, 0.001);                    // scroll units per second
    dist += (t - prev) * 960; wheels.forEach(function (w) { w.rotation.x = -dist / 0.44; });
    body.rotation.z += (clamp(-speed * 0.9, -0.09, 0.09) - body.rotation.z) * 0.1;
    body.position.y = Math.sin(time * 9) * 0.012 * clamp(Math.abs(speed) * 20, 0, 1);

    // Which stop are we at, and how close?
    var near = -1, best = 1;
    STOPS.forEach(function (s, i) { var d = Math.abs(t - s.t); if (d < best) { best = d; near = i; } });
    var gap = (T1 - T0) / (N - 1), w = smooth(1 - best / (gap * 0.5));
    show(t >= FIN ? N : best < gap * 0.36 ? near : -1);
    hud.done.classList.toggle('on', near >= 0 && t > STOPS[near].t + gap * 0.04 && t < FIN);
    hud.hint.classList.toggle('off', t > 0.012);
    var yr = t <= T0 ? 2012 : t >= T1 ? 2026 : (function () { var f = (t - T0) / gap, i = Math.min(N - 2, Math.floor(f)); return STOPS[i].year + (STOPS[i + 1].year - STOPS[i].year) * (f - i); })();
    var ys = t >= FIN ? '2027' : String(Math.floor(yr + 0.06)); if (hud.year.textContent !== ys) hud.year.textContent = ys;
    hud.radar.setAttribute('transform', 'rotate(' + (-Math.atan2(TG.x, -TG.z) * 180 / Math.PI).toFixed(1) + ') scale(0.62) translate(' + (-P.x).toFixed(1) + ' ' + (-P.z).toFixed(1) + ')');

    // Chase camera: behind and above the car, drifting left and turning its head toward the landmark.
    var portrait = camera.aspect < 1;
    var back = (portrait ? 17 : 15) + w * 3, left = portrait ? 0.5 + w * 1.5 : 4.5 + w * 2.5;
    want.set(P.x - TG.x * back - R.x * left, 6 + w * 2.6, P.z - TG.z * back - R.z * left);
    look.set(P.x + TG.x * 12, portrait ? -7 : 1.6, P.z + TG.z * 12);
    if (near >= 0) look.lerp(STOPS[near].pos, w * (portrait ? 0.5 : 0.42));
    if (first) { cam.copy(want); lookNow.copy(look); first = false; }
    else { var k = 1 - Math.pow(0.002, dt); cam.lerp(want, k); lookNow.lerp(look, k); }
    camera.position.copy(cam); camera.lookAt(lookNow);
    stars.position.copy(cam);

    for (var i = 0; i < ticks.length; i++) ticks[i](time);
    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; wake(); }, { rootMargin: '200px 0px' }).observe(section);
  document.addEventListener('visibilitychange', wake);
  if ('ResizeObserver' in window) new ResizeObserver(function () { size(); wake(); }).observe(stick); else window.addEventListener('resize', size);
  size();
  var ready = function () { section.classList.add('ready'); visible = true; wake(); };
  // Signs are drawn with the page fonts, so wait for them (briefly) before the first frame.
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(ready); else ready();
}
