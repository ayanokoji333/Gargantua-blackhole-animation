# 🕳️ Black Hole Animation — Agent Build Spec

> **Role:** You are a professional Creative CSS/Canvas Animation Engineer.
> **Mission:** Build a real-time, physics-inspired black hole animation identical in spirit to the Interstellar-style Blender render seen in the reference short — rendered entirely in a browser (HTML + Canvas + WebGL/GLSL or pure Canvas 2D fallback). The output must run inside a VS Code WebView panel or as a standalone `index.html` file.

---

## 🎯 Reference Visual Description

The animation you must recreate has these visual elements (from the YouTube Short `OreSM8rev6Q`):

| Layer | Description |
|---|---|
| **Deep space background** | Pure black void with sparse star field (parallax depth optional) |
| **Accretion disk** | Glowing, flattened torus of hot plasma — color gradient from electric blue/white (inner) → orange/gold → deep red (outer edge) |
| **Gravitational lensing** | Light from the accretion disk bends around the singularity — the back of the disk appears as a halo arc above AND below the event horizon |
| **Photon ring / shadow** | A razor-thin, ultra-bright ring of photons at the Schwarzschild radius, surrounding the absolute black circular shadow |
| **Event horizon** | Perfect black circle at center — zero light escape |
| **Bloom / glow** | Intense light bloom radiating from the inner disk and photon ring |
| **Rotation** | The accretion disk slowly rotates — inner rings faster than outer (Keplerian differential rotation) |
| **Lens distortion** | Space itself appears warped near the singularity — stars and disk segments are stretched into arcs |

---

## 🗂️ File Structure to Produce

```
blackhole/
├── index.html          ← Entry point (VS Code WebView compatible)
├── blackhole.js        ← Main animation engine
├── shader.glsl         ← (Optional) GLSL fragment shader for lensing
├── utils.js            ← Math helpers (vec2, lerp, smoothstep, noise)
└── README.md           ← How to run
```

If keeping to a single file (for VS Code snippet or artifact), everything goes into `index.html`.

---

## 🏗️ Architecture & Rendering Pipeline

### Option A — WebGL + GLSL (Preferred, High Fidelity)

Use a full-screen quad with a GLSL fragment shader. Each pixel's UV coordinate is ray-marched or analytically deflected to simulate gravitational lensing.

```
Per-pixel pipeline:
UV → Polar coordinates (r, θ)
   → Apply lensing deflection: θ' = θ + α(r)  where α(r) = k / r²
   → Sample accretion disk texture at deflected UV
   → Add bloom pass (ping-pong framebuffer)
   → Composite star field behind
   → Tonemapping (Reinhard or ACES)
   → Output to screen
```

### Option B — Canvas 2D (Fallback, Simpler)

Layer composited draws using `globalCompositeOperation` and radial gradients.

```
Draw order (back to front):
1. Black background
2. Star field (pre-seeded random dots with twinkle)
3. Outer accretion disk glow (radialGradient, 'lighter' blend)
4. Accretion disk ellipse (rotating, gradient fill)
5. Lensed back-disk arc (ellipse arc, clipped above & below center)
6. Photon ring (thin bright arc, white + bloom)
7. Black event horizon circle
8. Post-process bloom (blur + lighten composite of full canvas copy)
```

---

## 📐 Exact Visual Parameters

Use these values as starting defaults. Expose them as JS constants at the top of the file so the agent / developer can tune easily.

```js
const CONFIG = {
  // Canvas
  WIDTH:  window.innerWidth,
  HEIGHT: window.innerHeight,
  BG_COLOR: '#000005',

  // Black Hole
  BH_RADIUS: 80,           // px — event horizon radius (pure black)
  PHOTON_RING_WIDTH: 3,     // px — razor-thin bright ring
  PHOTON_RING_COLOR: 'rgba(255, 240, 180, 1)',

  // Accretion Disk
  DISK_INNER_RADIUS: 88,    // just outside photon ring
  DISK_OUTER_RADIUS: 260,
  DISK_TILT: 0.38,          // vertical squish (1 = circle, 0 = flat line)
  DISK_ROTATION_SPEED: 0.0018, // radians/frame
  DISK_COLOR_INNER: '#ffffff',  // hottest
  DISK_COLOR_MID:   '#ff8800',  // plasma orange
  DISK_COLOR_OUTER: '#330011',  // dim red edge

  // Gravitational Lensing Arc (back of disk visible above & below)
  LENS_ARC_TILT: 0.12,
  LENS_ARC_BRIGHTNESS: 0.7,
  LENS_ARC_COLOR: '#ff9944',

  // Bloom
  BLOOM_PASSES: 3,
  BLOOM_BLUR_RADIUS: 28,    // px
  BLOOM_INTENSITY: 0.7,

  // Stars
  STAR_COUNT: 2200,
  STAR_TWINKLE_SPEED: 0.02,

  // Lens distortion (Canvas 2D approximation)
  LENS_DISTORTION_STRENGTH: 1.8,
};
```

---

## ✍️ Step-by-Step Build Instructions for the Agent

### STEP 1 — Scaffold `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Black Hole</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #000; overflow: hidden; }
    canvas { display: block; }
  </style>
</head>
<body>
  <canvas id="c"></canvas>
  <script src="blackhole.js"></script>
  <!-- Or inline <script> if single file -->
</body>
</html>
```

**VS Code WebView note:** Replace `<script src="...">` with inline `<script>` blocks. Use `acquireVsCodeApi()` only if two-way messaging is needed — for pure animation it is not needed.

---

### STEP 2 — Star Field Layer

Generate a fixed seed array of stars at init. Each star has:
- `x, y` — random screen position
- `r` — radius (0.4–1.8 px)
- `alpha` — base opacity (0.3–1.0)
- `twinkleOffset` — random phase for sine-wave twinkle

```js
function drawStars(ctx, stars, t) {
  stars.forEach(s => {
    const a = s.alpha * (0.7 + 0.3 * Math.sin(t * CONFIG.STAR_TWINKLE_SPEED + s.twinkleOffset));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fill();
  });
}
```

---

### STEP 3 — Accretion Disk (Front, visible half)

Draw an ellipse using the parametric form. Apply `DISK_TILT` as the vertical scale factor.

```js
function drawDisk(ctx, cx, cy, angle, config) {
  const { DISK_INNER_RADIUS: inner, DISK_OUTER_RADIUS: outer, DISK_TILT: tilt } = config;

  // Draw from outer → inner in thin elliptic rings for gradient effect
  const steps = 80;
  for (let i = steps; i >= 0; i--) {
    const t  = i / steps;                         // 0 = inner, 1 = outer
    const r  = inner + (outer - inner) * t;
    const color = lerpDiskColor(t, config);        // see color helper below
    const alpha = 0.85 - t * 0.5;

    ctx.beginPath();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle + t * 0.3);                   // differential rotation
    ctx.scale(1, tilt);
    ctx.arc(0, 0, r, 0, Math.PI);                 // BOTTOM HALF only (front of disk)
    ctx.lineWidth = (outer - inner) / steps + 1;
    ctx.strokeStyle = color.replace(')', `,${alpha})`).replace('rgb', 'rgba');
    ctx.stroke();
    ctx.restore();
  }
}
```

**Color interpolation helper:**

```js
function lerpDiskColor(t, config) {
  // t: 0 = innermost (white-hot), 1 = outermost (dark red)
  if (t < 0.3) return interpolateColor('#ffffff', '#ff8800', t / 0.3);
  if (t < 0.7) return interpolateColor('#ff8800', '#ff3300', (t - 0.3) / 0.4);
  return interpolateColor('#ff3300', '#220008', (t - 0.7) / 0.3);
}
```

---

### STEP 4 — Gravitational Lensing Arc (Back of disk)

The key visual of a black hole: the back side of the accretion disk is lensed into a thin, bright arc that appears **above** the event horizon.

```js
function drawLensedArc(ctx, cx, cy, angle, config) {
  const { DISK_INNER_RADIUS: inner, DISK_OUTER_RADIUS: outer } = config;
  const LENS_TILT = 0.10;  // very flat — this arc is nearly a horizontal line

  const steps = 60;
  for (let i = 0; i < steps; i++) {
    const t     = i / steps;
    const r     = inner * 1.05 + (outer * 0.6 - inner * 1.05) * t;
    const color = lerpDiskColor(t * 0.6, config); // slightly dimmer
    const alpha = (0.9 - t * 0.6) * config.LENS_ARC_BRIGHTNESS;

    ctx.beginPath();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle * 0.5);           // lensed arc rotates opposite / slower
    ctx.scale(1, LENS_TILT);
    ctx.arc(0, 0, r, Math.PI, 0);    // TOP HALF (lensed back disk)
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color.replace(')', `,${alpha})`).replace('rgb', 'rgba');
    ctx.stroke();
    ctx.restore();
  }
}
```

---

### STEP 5 — Photon Ring

```js
function drawPhotonRing(ctx, cx, cy, config) {
  const r = config.BH_RADIUS + config.PHOTON_RING_WIDTH;

  // Outer glow
  const grd = ctx.createRadialGradient(cx, cy, r - 4, cx, cy, r + 12);
  grd.addColorStop(0,   'rgba(255, 240, 160, 0.9)');
  grd.addColorStop(0.4, 'rgba(255, 180, 80,  0.4)');
  grd.addColorStop(1,   'rgba(255, 100, 20,  0.0)');

  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();

  // Hard bright ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = config.PHOTON_RING_WIDTH;
  ctx.strokeStyle = config.PHOTON_RING_COLOR;
  ctx.stroke();
}
```

---

### STEP 6 — Event Horizon (Black Circle)

```js
function drawEventHorizon(ctx, cx, cy, config) {
  ctx.beginPath();
  ctx.arc(cx, cy, config.BH_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = '#000000';
  ctx.fill();
}
```

---

### STEP 7 — Bloom Post-Processing

Simulate bloom by drawing a blurred, brightened copy of the canvas on top of itself using `globalCompositeOperation: 'lighter'`.

```js
function applyBloom(ctx, canvas, config) {
  const offscreen = document.createElement('canvas');
  offscreen.width  = canvas.width;
  offscreen.height = canvas.height;
  const octx = offscreen.getContext('2d');

  for (let i = 0; i < config.BLOOM_PASSES; i++) {
    octx.clearRect(0, 0, offscreen.width, offscreen.height);
    octx.filter = `blur(${config.BLOOM_BLUR_RADIUS * (i + 1)}px)`;
    octx.drawImage(canvas, 0, 0);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = config.BLOOM_INTENSITY / config.BLOOM_PASSES;
    ctx.drawImage(offscreen, 0, 0);
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1.0;
}
```

---

### STEP 8 — Main Animation Loop

```js
let angle = 0;
let frame = 0;

function animate() {
  const cx = canvas.width  / 2;
  const cy = canvas.height / 2;

  // Clear
  ctx.fillStyle = CONFIG.BG_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Layers
  drawStars(ctx, stars, frame);
  drawLensedArc(ctx, cx, cy, angle, CONFIG);  // back disk (top arc)
  drawDisk(ctx, cx, cy, angle, CONFIG);        // front disk (bottom arc)
  drawPhotonRing(ctx, cx, cy, CONFIG);
  drawEventHorizon(ctx, cx, cy, CONFIG);

  // Bloom on a snapshot
  applyBloom(ctx, canvas, CONFIG);

  angle += CONFIG.DISK_ROTATION_SPEED;
  frame++;
  requestAnimationFrame(animate);
}

animate();
```

---

## 🎨 Color & Atmosphere Reference

| Region | CSS Color | Hex |
|---|---|---|
| Event horizon | Absolute black | `#000000` |
| Photon ring | Warm white-gold | `#fff4a0` |
| Inner disk | White-blue plasma | `#e0f0ff` |
| Mid disk | Plasma orange | `#ff8800` |
| Outer disk glow | Deep red | `#550011` |
| Space background | Near-black blue | `#000005` |
| Star field | White with alpha | `rgba(255,255,255, 0.4–1.0)` |
| Lensed arc | Orange-gold | `#ff9944` |

---

## 💡 Advanced Enhancements (Optional Bonus Tasks)

### A — GLSL Ray-Marched Lensing (WebGL)
Replace the Canvas 2D arc approximation with a real GLSL fragment shader. Each pixel computes the geodesic deflection angle using the analytic approximation:

```glsl
// Schwarzschild deflection angle (weak-field approximation)
float deflect(float r, float rs) {
  return 2.0 * rs / r;  // rs = Schwarzschild radius
}
```

Map deflected UV → texture lookup on a procedurally generated accretion disk texture.

### B — Procedural Disk Texture with Noise
Add turbulent plasma noise to the disk using layered sine waves or a simplex noise port in JS:

```js
function diskNoise(x, y, t) {
  return Math.sin(x * 0.05 + t) * Math.cos(y * 0.08 - t * 0.7) * 0.5 + 0.5;
}
```

### C — Relativistic Doppler Shift
The side of the disk moving toward the viewer should appear brighter/bluer (blueshift), the receding side dimmer/redder (redshift). Apply this as a brightness multiplier:

```js
const dopplerFactor = 1.0 + 0.4 * Math.cos(theta + angle);  // theta = angle around disk
```

### D — Camera Tilt Animation
Slowly oscillate the `DISK_TILT` value over time to simulate the camera slowly changing inclination angle:

```js
CONFIG.DISK_TILT = 0.35 + 0.08 * Math.sin(frame * 0.0005);
```

### E — Particle Jets
Emit glowing particle jets perpendicular to the disk plane (relativistic jets). Draw tiny white dots with velocity directed toward `cy ± jetLength` from the center.

---

## ✅ Acceptance Criteria

The agent's output passes QA when:

- [ ] Renders at 60fps in Chrome / VS Code WebView with no jank
- [ ] Event horizon is a perfect, unlit black circle
- [ ] Accretion disk shows differential rotation (inner faster than outer)
- [ ] Lensed arc is visible above the event horizon (back-of-disk lensing)
- [ ] Bloom glow is visible around the photon ring and disk inner edge
- [ ] Star field renders with subtle twinkle
- [ ] All CONFIG constants are at the top and trivially tunable
- [ ] Works in single `index.html` (no external CDN dependencies required for base version)
- [ ] No console errors on load

---

## 🔧 VS Code Integration Notes

To embed as a VS Code WebView panel:

```ts
// extension.ts
const panel = vscode.window.createWebviewPanel(
  'blackhole',
  '🕳️ Black Hole',
  vscode.ViewColumn.One,
  { enableScripts: true }
);

const htmlPath = vscode.Uri.joinPath(context.extensionUri, 'blackhole', 'index.html');
panel.webview.html = fs.readFileSync(htmlPath.fsPath, 'utf8');
```

Ensure `index.html` uses no `file://` references. All assets must be either inline or referenced via `panel.webview.asWebviewUri()`.

---

## 📚 Reference Material for the Agent

| Resource | URL |
|---|---|
| Interstellar black hole paper (Kip Thorne) | https://arxiv.org/abs/1502.03808 |
| WebGL black hole shader (shadertoy) | https://www.shadertoy.com/view/XdfGzs |
| Canvas 2D compositing modes | https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Compositing |
| Simplex noise JS | https://github.com/jwagner/simplex-noise.js |
| GLSL lensing tutorial | https://rantonels.github.io/starless/ |

---

*Spec authored for an AI coding agent. Every section is self-contained. Start from STEP 1 and implement each section sequentially. Tune CONFIG values last.*
