# 🕳️ Black Hole Animation — VS Code Extension

A real-time physics-inspired black hole animation rendered as a VS Code WebView panel.

## Installation & Running

### Requirements
- Node.js 14+ and npm
- VS Code 1.60+

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Compile TypeScript:**
   ```bash
   npm run compile
   ```

3. **Launch the extension:**
   - Press `F5` in VS Code to open the Extension Development Host
   - In the new VS Code window, open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
   - Run the command: `Show Black Hole Animation`

### Development

For continuous compilation while editing:
```bash
npm run watch
```

## Visual Features

- **Rotating Accretion Disk** — Glowing plasma rings with color gradient (white → orange → red)
- **Gravitational Lensing** — Back of disk visible as a bright arc above the event horizon
- **Photon Ring** — Razor-thin bright ring at the Schwarzschild radius
- **Event Horizon** — Perfect black circle at the center
- **Star Field** — 2,200 twinkling stars with parallax
- **Bloom Glow** — Intense glow radiating from the photon ring

## Configuration

Edit the `CONFIG` object in [media/blackhole.html](media/blackhole.html) to tune:
- Black hole size (`BH_RADIUS`)
- Disk rotation speed (`DISK_ROTATION_SPEED`)
- Accretion disk tilt (`DISK_TILT`)
- Bloom intensity (`BLOOM_INTENSITY`)
- Star count and twinkle speed

## Performance

Renders at 60fps using Canvas 2D with bloom post-processing. No external dependencies required.

## File Structure

```
.
├── src/
│   └── extension.ts        # VS Code extension entry point
├── media/
│   └── blackhole.html      # Animation HTML/Canvas/JS
├── package.json
├── tsconfig.json
└── README.md
```

## References

- [Schwarzschild Metric](https://arxiv.org/abs/1502.03808)
- [Canvas 2D Compositing](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Compositing)
