import React, { useEffect, useRef } from 'react';

// Living effects on the arcade entrance (Marco, 2026-12-20: "stark erweiterte
// grafische Effekte"): rain falling in front of the shop, the lit neon letters
// mirrored and rippling in the puddles, raindrops splashing on the street,
// dust swirling in the red light once the door is open, and the whole scene
// shifting a little when the phone is tilted (or the mouse moves).
//
// Two canvases: the back one lies inside the photo (.hall) and works in photo
// pixels, so it zooms along when you walk in; the front one is the rain right
// in front of the camera and spans the screen.

export const PHOTO_W = 941;
export const PHOTO_H = 1672;
/** The lit letters of the ARCADE sign, in photo pixels (x, y, w, h). */
export const SIGN_LETTERS: [x: number, y: number, w: number, h: number][] = [
  [93, 145, 182, 293],
  [266, 145, 129, 293],
  [386, 145, 111, 293],
  [488, 145, 149, 293],
  [628, 145, 115, 293],
  [734, 145, 124, 293],
];

// Where the reflections lie: the wet street below the doormat.
const PUDDLE_TOP = 1405;
// The doorway (same box as .hall-door), where the dust floats.
const DOOR = { x: 288, y: 738, w: 368, h: 634 };

type Drop = { x: number; y: number; len: number; speed: number };
type Splash = { x: number; y: number; age: number; size: number };
type Mote = { x: number; y: number; vx: number; vy: number; r: number; phase: number };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** The back canvas: placed inside .hall by the Entrance, so it zooms with the photo. */
export const FxBack = React.forwardRef<HTMLCanvasElement>((_, ref) => (
  <canvas ref={ref} className="fx-back" aria-hidden="true" />
));

export const EntranceFX: React.FC<{
  lit: number;
  entering: boolean;
  backRef: React.RefObject<HTMLCanvasElement | null>;
}> = ({ lit, entering, backRef }) => {
  const frontRef = useRef<HTMLCanvasElement>(null);
  const litRef = useRef(lit);
  const enterRef = useRef<number | null>(null);
  litRef.current = lit;
  if (entering && enterRef.current === null) enterRef.current = performance.now();

  useEffect(() => {
    const back = backRef.current;
    const front = frontRef.current;
    const scene = front?.parentElement;
    if (!back || !front || !scene) return;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    if (!bctx || !fctx) return;

    // Weaker phones get fewer drops and a lower resolution.
    const weak = (navigator.hardwareConcurrency || 4) <= 4;
    const dpr = Math.min(window.devicePixelRatio || 1, weak ? 1.25 : 1.75);

    // The letters, for their reflections.
    const letters = SIGN_LETTERS.map((_, i) => {
      const img = new Image();
      img.src = `/gaming/arcade-sign-${i}.webp`;
      return img;
    });
    // Reflections are drawn small and scaled up: the softness is the blur.
    const refl = document.createElement('canvas');
    refl.width = Math.round(PHOTO_W / 4);
    refl.height = Math.round((PHOTO_H - PUDDLE_TOP) / 4);
    const rctx = refl.getContext('2d')!;

    let bw = 0, bh = 0, fw = 0, fh = 0;
    const size = () => {
      bw = back.clientWidth; bh = back.clientHeight;
      fw = front.clientWidth; fh = front.clientHeight;
      back.width = Math.max(1, Math.round(bw * dpr));
      back.height = Math.max(1, Math.round(bh * dpr));
      front.width = Math.max(1, Math.round(fw * dpr));
      front.height = Math.max(1, Math.round(fh * dpr));
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(back);
    ro.observe(front);

    const drops: Drop[] = Array.from({ length: weak ? 70 : 130 }, () => ({
      x: Math.random(), y: Math.random(), len: rand(0.018, 0.04), speed: rand(0.9, 1.4),
    }));
    const splashes: Splash[] = [];
    const motes: Mote[] = Array.from({ length: weak ? 45 : 80 }, () => ({
      x: rand(DOOR.x - 60, DOOR.x + DOOR.w + 60),
      y: rand(DOOR.y, PHOTO_H),
      vx: rand(-6, 6), vy: rand(-14, -3), r: rand(0.8, 2.6), phase: rand(0, 6.3),
    }));

    // Tilting the phone (or moving the mouse) shifts the layers: --tx/--ty in -1..1.
    // Marco, 2026-12-20: writing them on every frame made phones re-render the
    // whole scene 60 times a second; Chrome fell behind and left the photo
    // black behind the rain. Now they are written only when they really move,
    // and the tilt switches itself off if the phone can't keep up.
    let tx = 0, ty = 0, gx = 0, gy = 0;
    let shownTx = '', shownTy = '';
    let tiltOn = true;
    let slowFrames = 0;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (!tiltOn || e.gamma == null || e.beta == null) return;
      gx = Math.max(-1, Math.min(1, e.gamma / 25));
      gy = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    };
    const onMouse = (e: PointerEvent) => {
      if (!tiltOn || e.pointerType !== 'mouse') return;
      gx = (e.clientX / window.innerWidth) * 2 - 1;
      gy = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('deviceorientation', onTilt);
    window.addEventListener('pointermove', onMouse);

    let raf = 0;
    let last = performance.now();
    let splashClock = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      // Struggling phone (frames over ~40 ms for a while): stop the tilt.
      if (tiltOn) {
        slowFrames = dt > 0.04 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 20) {
          tiltOn = false;
          gx = gy = 0;
        }
      }
      tx += (gx - tx) * Math.min(1, dt * 4);
      ty += (gy - ty) * Math.min(1, dt * 4);
      const nx = (Math.round(tx * 50) / 50).toFixed(2);
      const ny = (Math.round(ty * 50) / 50).toFixed(2);
      if (nx !== shownTx || ny !== shownTy) {
        shownTx = nx;
        shownTy = ny;
        scene.style.setProperty('--tx', nx);
        scene.style.setProperty('--ty', ny);
      }

      // --- Back: inside the photo ---
      const s = (bw * dpr) / PHOTO_W;
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, back.width, back.height);
      bctx.setTransform(s, 0, 0, s, 0, 0);

      // The neon letters, upside down and rippling in the puddles.
      const n = litRef.current;
      if (n > 0) {
        rctx.clearRect(0, 0, refl.width, refl.height);
        rctx.save();
        rctx.scale(0.25, 0.25);
        const slices = 18;
        SIGN_LETTERS.forEach(([x, , w, h], i) => {
          const img = letters[i];
          if (i >= n || !img.complete || !img.naturalWidth) return;
          const sh = img.naturalHeight / slices;
          const dh = (h * 0.5) / slices;
          for (let k = 0; k < slices; k++) {
            const sy = img.naturalHeight - (k + 1) * sh; // from the letter's foot upwards
            const wobble = Math.sin(t * 2.2 + k * 0.7 + i) * 7;
            rctx.globalAlpha = 0.9 * (1 - k / slices);
            rctx.drawImage(img, 0, sy, img.naturalWidth, sh, x + wobble, 18 + k * dh, w, dh + 1);
          }
        });
        rctx.restore();
        bctx.save();
        bctx.globalCompositeOperation = 'lighter';
        bctx.globalAlpha = 0.5;
        bctx.drawImage(refl, 0, PUDDLE_TOP, PHOTO_W, PHOTO_H - PUDDLE_TOP);
        bctx.restore();
      }

      // Raindrops hitting the street.
      splashClock += dt;
      while (splashClock > 0.07) {
        splashClock -= 0.07;
        splashes.push({ x: rand(0, PHOTO_W), y: rand(PUDDLE_TOP - 20, PHOTO_H), age: 0, size: rand(6, 16) });
      }
      bctx.lineWidth = 1.6;
      for (let i = splashes.length - 1; i >= 0; i--) {
        const p = splashes[i];
        p.age += dt;
        const k = p.age / 0.45;
        if (k >= 1) { splashes.splice(i, 1); continue; }
        bctx.strokeStyle = `rgba(220,225,240,${0.45 * (1 - k)})`;
        bctx.beginPath();
        bctx.ellipse(p.x, p.y, p.size * (0.3 + k), p.size * 0.3 * (0.3 + k), 0, 0, Math.PI * 2);
        bctx.stroke();
      }

      // Dust in the red light, once the door is open.
      const opened = enterRef.current;
      if (opened !== null) {
        const since = (now - opened) / 1000;
        const glow = Math.max(0, Math.min(1, (since - 0.5) / 0.6));
        if (glow > 0) {
          bctx.save();
          bctx.globalCompositeOperation = 'lighter';
          for (const m of motes) {
            m.x += (m.vx + Math.sin(t * 0.8 + m.phase) * 8) * dt;
            m.y += m.vy * dt;
            if (m.y < DOOR.y - 40) { m.y = PHOTO_H; m.x = rand(DOOR.x - 60, DOOR.x + DOOR.w + 60); }
            const a = glow * (0.35 + 0.35 * Math.sin(t * 3 + m.phase));
            bctx.fillStyle = `rgba(255,150,120,${a.toFixed(3)})`;
            bctx.beginPath();
            bctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            bctx.fill();
          }
          bctx.restore();
        }
      }

      // --- Front: rain right before the camera ---
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.clearRect(0, 0, fw, fh);
      fctx.strokeStyle = 'rgba(205,215,235,0.28)';
      fctx.lineWidth = 1;
      fctx.beginPath();
      const wind = 0.14 + tx * 0.06;
      for (const d of drops) {
        d.y += d.speed * dt;
        d.x += d.speed * dt * wind * (fh / fw);
        if (d.y > 1.05) { d.y = -0.05; d.x = Math.random() * 1.2 - 0.1; }
        if (d.x > 1.05) d.x -= 1.1;
        const x = d.x * fw, y = d.y * fh, l = d.len * fh;
        fctx.moveTo(x, y);
        fctx.lineTo(x - l * wind, y - l);
      }
      fctx.stroke();
    };
    raf = requestAnimationFrame(frame);

    // Pause while the app is in the background.
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('deviceorientation', onTilt);
      window.removeEventListener('pointermove', onMouse);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={frontRef} className="fx-front" aria-hidden="true" />;
};
