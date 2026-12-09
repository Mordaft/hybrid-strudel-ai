/**
 * Zero-Build Dynamic Visual Cartridge Example — Cyber Vectorscope & Polar Beat Radar
 * Drop into `workspace/plugins/visuals/cyber-vectorscope.js` or import directly in STRUDEL AI.
 * Hot-swappable at 60fps in the Zone 2 TFT Display with zero allocations per frame.
 */

export default function createCyberVectorscopeCartridge() {
  let canvas = null;
  let ctx = null;
  let host = null;
  let dpr = 1;

  return {
    id: 'example:cyber-vectorscope',
    type: 'visual-cartridge',
    name: 'CYBER VECTORSCOPE + RADAR',
    version: '1.0.0',
    author: 'Strudel AI Community',
    renderer: 'canvas2d',

    mount(targetCanvas, hostCtx) {
      canvas = targetCanvas;
      ctx = targetCanvas.getContext('2d');
      host = hostCtx;
      dpr = window.devicePixelRatio || 1;
    },

    resize(_w, _h, nextDpr) {
      dpr = nextDpr;
    },

    render(frame) {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#060a11';
      ctx.fillRect(0, 0, w, h);

      const halfW = w * 0.5;

      // --- LEFT: Lissajous X/Y Phase Vectorscope ---
      const vCx = halfW * 0.5;
      const vCy = h * 0.52;
      const radius = Math.min(halfW, h) * 0.39;

      ctx.strokeStyle = '#182334';
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.arc(vCx, vCy, radius, 0, Math.PI * 2);
      ctx.moveTo(vCx - radius, vCy);
      ctx.lineTo(vCx + radius, vCy);
      ctx.moveTo(vCx, vCy - radius);
      ctx.lineTo(vCx, vCy + radius);
      ctx.stroke();

      const samples = frame.timeDomain;
      const len = samples.length;
      const phaseOffset = Math.max(8, Math.floor((0.12 + frame.knobsNormalized[0] * 0.25) * len));

      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 8 * dpr;
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      for (let i = 0; i < len; i += 2) {
        const sX = samples[i];
        const sY = samples[(i + phaseOffset) % len];
        const px = vCx + sX * radius * 1.15;
        const py = vCy - sY * radius * 1.15;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // --- RIGHT: 16-Sector Polar Beat Radar + Stem Rings ---
      const rCx = halfW + halfW * 0.5;
      const rCy = h * 0.52;

      for (let ring = 1; ring <= 3; ring++) {
        ctx.strokeStyle = '#162030';
        ctx.beginPath();
        ctx.arc(rCx, rCy, (radius * ring) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 16 step spokes + active step amber nodes
      for (let s = 0; s < 16; s++) {
        const ang = (s / 16) * Math.PI * 2 - Math.PI * 0.5;
        const x2 = rCx + Math.cos(ang) * radius;
        const y2 = rCy + Math.sin(ang) * radius;
        ctx.strokeStyle = s % 4 === 0 ? '#243247' : '#141d2b';
        ctx.beginPath();
        ctx.moveTo(rCx, rCy);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        if (frame.stepMask16[s] === 1) {
          const isHead = frame.isPlaying && frame.step16 === s;
          ctx.fillStyle = isHead ? '#22d3ee' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(
            rCx + Math.cos(ang) * radius * 0.88,
            rCy + Math.sin(ang) * radius * 0.88,
            (isHead ? 5 : 3.5) * dpr,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }

      // Stem orbit RMS concentric glow arcs
      for (let i = 0; i < frame.stems.length; i++) {
        const stem = frame.stems[i];
        const r = radius * (0.28 + i * 0.14);
        const sweep = Math.max(0.15, Math.min(1, stem.rms * 3.2)) * Math.PI * 1.8;
        ctx.strokeStyle = stem.muted ? '#334155' : stem.color;
        ctx.lineWidth = 3 * dpr;
        ctx.beginPath();
        ctx.arc(rCx, rCy, r, -Math.PI * 0.5, -Math.PI * 0.5 + sweep);
        ctx.stroke();
      }

      // Rotating cycle sweep beam
      if (frame.isPlaying) {
        const sweepAng = ((frame.cycle % 1) * Math.PI * 2) - Math.PI * 0.5;
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        ctx.moveTo(rCx, rCy);
        ctx.lineTo(rCx + Math.cos(sweepAng) * radius, rCy + Math.sin(sweepAng) * radius);
        ctx.stroke();
      }

      // Header telemetry overlay
      ctx.fillStyle = '#94a3b8';
      ctx.font = `bold ${Math.round(9.5 * dpr)}px monospace`;
      ctx.fillText(`LISSAJOUS X/Y · SRC: ${frame.scopeSource.toUpperCase()}`, 10 * dpr, 15 * dpr);
      ctx.fillText(`POLAR RADAR · ${frame.stems.length} ORBITS`, halfW + 10 * dpr, 15 * dpr);
    },

    onPointer(ev) {
      if (ev.type === 'down' && ev.button === 0 && host) {
        host.onToggleScopeSource();
      }
    },

    unmount() {
      canvas = null;
      ctx = null;
      host = null;
    },
  };
}
