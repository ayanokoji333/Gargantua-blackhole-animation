"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
function activate(context) {
    let disposable = vscode.commands.registerCommand('black-hole-animation.show', () => {
        const panel = vscode.window.createWebviewPanel('blackhole', '🕳️ Black Hole Animation', vscode.ViewColumn.One, { enableScripts: true });
        // Inline HTML with full animation code
        panel.webview.html = getWebviewContent();
    });
    context.subscriptions.push(disposable);
}
exports.activate = activate;
function getWebviewContent() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Black Hole Animation</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      background: #000; 
      overflow: hidden; 
      width: 100vw; 
      height: 100vh;
    }
    canvas { 
      display: block; 
      width: 100%;
      height: 100%;
    }
  </style>
</head>
<body>
  <canvas id="c"></canvas>
  <script>
    const CONFIG = {
      WIDTH:  window.innerWidth,
      HEIGHT: window.innerHeight,
      BG_COLOR: '#000005',
      BH_RADIUS: 80,
      PHOTON_RING_WIDTH: 3,
      PHOTON_RING_COLOR: 'rgba(255, 240, 180, 1)',
      DISK_INNER_RADIUS: 88,
      DISK_OUTER_RADIUS: 260,
      DISK_TILT: 0.38,
      DISK_ROTATION_SPEED: 0.0018,
      DISK_COLOR_INNER: '#ffffff',
      DISK_COLOR_MID:   '#ff8800',
      DISK_COLOR_OUTER: '#330011',
      LENS_ARC_TILT: 0.12,
      LENS_ARC_BRIGHTNESS: 0.7,
      LENS_ARC_COLOR: '#ff9944',
      BLOOM_PASSES: 3,
      BLOOM_BLUR_RADIUS: 28,
      BLOOM_INTENSITY: 0.7,
      STAR_COUNT: 2200,
      STAR_TWINKLE_SPEED: 0.02,
      LENS_DISTORTION_STRENGTH: 1.8,
    };

    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    canvas.width = CONFIG.WIDTH;
    canvas.height = CONFIG.HEIGHT;

    let stars = [];
    function initStars() {
      stars = [];
      for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: 0.4 + Math.random() * 1.4,
          alpha: 0.3 + Math.random() * 0.7,
          twinkleOffset: Math.random() * Math.PI * 2
        });
      }
    }

    function interpolateColor(color1, color2, t) {
      const c1 = hexToRgb(color1);
      const c2 = hexToRgb(color2);
      const r = Math.round(c1.r + (c2.r - c1.r) * t);
      const g = Math.round(c1.g + (c2.g - c1.g) * t);
      const b = Math.round(c1.b + (c2.b - c1.b) * t);
      return \`rgb(\${r}, \${g}, \${b})\`;
    }

    function hexToRgb(hex) {
      const result = /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 255, g: 255, b: 255 };
    }

    function lerpDiskColor(t, config) {
      if (t < 0.3) return interpolateColor('#ffffff', '#ff8800', t / 0.3);
      if (t < 0.7) return interpolateColor('#ff8800', '#ff3300', (t - 0.3) / 0.4);
      return interpolateColor('#ff3300', '#220008', (t - 0.7) / 0.3);
    }

    function drawStars(ctx, stars, t) {
      stars.forEach(s => {
        const a = s.alpha * (0.7 + 0.3 * Math.sin(t * CONFIG.STAR_TWINKLE_SPEED + s.twinkleOffset));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = \`rgba(255,255,255,\${a})\`;
        ctx.fill();
      });
    }

    function drawDisk(ctx, cx, cy, angle, config) {
      const { DISK_INNER_RADIUS: inner, DISK_OUTER_RADIUS: outer, DISK_TILT: tilt } = config;
      const steps = 80;
      for (let i = steps; i >= 0; i--) {
        const t  = i / steps;
        const r  = inner + (outer - inner) * t;
        const color = lerpDiskColor(t, config);
        const alpha = 0.85 - t * 0.5;

        ctx.beginPath();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle + t * 0.3);
        ctx.scale(1, tilt);
        ctx.arc(0, 0, r, 0, Math.PI);
        ctx.lineWidth = (outer - inner) / steps + 1;
        ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', \`,\${alpha})\`);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawLensedArc(ctx, cx, cy, angle, config) {
      const { DISK_INNER_RADIUS: inner, DISK_OUTER_RADIUS: outer } = config;
      const LENS_TILT = 0.10;
      const steps = 60;
      for (let i = 0; i < steps; i++) {
        const t     = i / steps;
        const r     = inner * 1.05 + (outer * 0.6 - inner * 1.05) * t;
        const color = lerpDiskColor(t * 0.6, config);
        const alpha = (0.9 - t * 0.6) * config.LENS_ARC_BRIGHTNESS;

        ctx.beginPath();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle * 0.5);
        ctx.scale(1, LENS_TILT);
        ctx.arc(0, 0, r, Math.PI, 0);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', \`,\${alpha})\`);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawPhotonRing(ctx, cx, cy, config) {
      const r = config.BH_RADIUS + config.PHOTON_RING_WIDTH;
      const grd = ctx.createRadialGradient(cx, cy, r - 4, cx, cy, r + 12);
      grd.addColorStop(0,   'rgba(255, 240, 160, 0.9)');
      grd.addColorStop(0.4, 'rgba(255, 180, 80,  0.4)');
      grd.addColorStop(1,   'rgba(255, 100, 20,  0.0)');

      ctx.beginPath();
      ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = config.PHOTON_RING_WIDTH;
      ctx.strokeStyle = config.PHOTON_RING_COLOR;
      ctx.stroke();
    }

    function drawEventHorizon(ctx, cx, cy, config) {
      ctx.beginPath();
      ctx.arc(cx, cy, config.BH_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
    }

    function applyBloom(ctx, canvas, config) {
      const offscreen = document.createElement('canvas');
      offscreen.width  = canvas.width;
      offscreen.height = canvas.height;
      const octx = offscreen.getContext('2d');

      for (let i = 0; i < config.BLOOM_PASSES; i++) {
        octx.clearRect(0, 0, offscreen.width, offscreen.height);
        octx.filter = \`blur(\${config.BLOOM_BLUR_RADIUS * (i + 1)}px)\`;
        octx.drawImage(canvas, 0, 0);

        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = config.BLOOM_INTENSITY / config.BLOOM_PASSES;
        ctx.drawImage(offscreen, 0, 0);
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1.0;
    }

    let angle = 0;
    let frame = 0;

    function animate() {
      const cx = canvas.width  / 2;
      const cy = canvas.height / 2;

      ctx.fillStyle = CONFIG.BG_COLOR;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      drawStars(ctx, stars, frame);
      drawLensedArc(ctx, cx, cy, angle, CONFIG);
      drawDisk(ctx, cx, cy, angle, CONFIG);
      drawPhotonRing(ctx, cx, cy, CONFIG);
      drawEventHorizon(ctx, cx, cy, CONFIG);

      applyBloom(ctx, canvas, CONFIG);

      angle += CONFIG.DISK_ROTATION_SPEED;
      frame++;
      requestAnimationFrame(animate);
    }

    initStars();
    animate();

    window.addEventListener('resize', () => {
      CONFIG.WIDTH = window.innerWidth;
      CONFIG.HEIGHT = window.innerHeight;
      canvas.width = CONFIG.WIDTH;
      canvas.height = CONFIG.HEIGHT;
    });
  </script>
</body>
</html>`;
}
function deactivate() { }
exports.deactivate = deactivate;
