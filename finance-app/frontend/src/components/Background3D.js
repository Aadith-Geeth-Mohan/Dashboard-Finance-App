// frontend/src/components/Background3D.js
import { useEffect, useRef } from 'react';

export default function Background3D() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener('mousemove', onMove);

    const COUNT = 280;
    const dots = Array.from({ length: COUNT }, () => ({
      ox: Math.random() * window.innerWidth,
      oy: Math.random() * window.innerHeight,
      x:  Math.random() * window.innerWidth,
      y:  Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r:  1.5 + Math.random() * 2,
    }));

    const REPEL_RADIUS = 120;
    const REPEL_FORCE  = 3.5;
    const RETURN_FORCE = 0.025;
    const FRICTION     = 0.88;

    let raf;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const d of dots) {
        const dx = d.x - mouse.x;
        const dy = d.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < REPEL_RADIUS && dist > 0) {
          const force = (REPEL_RADIUS - dist) / REPEL_RADIUS * REPEL_FORCE;
          d.vx += (dx / dist) * force + (Math.random() - 0.5) * 0.4;
          d.vy += (dy / dist) * force + (Math.random() - 0.5) * 0.4;
        }

        d.vx += (d.ox - d.x) * RETURN_FORCE;
        d.vy += (d.oy - d.y) * RETURN_FORCE;
        d.vx *= FRICTION;
        d.vy *= FRICTION;
        d.x += d.vx;
        d.x += 0.3;
        d.ox += 0.3;
        if (d.x > canvas.width + 10) { d.x = -10; d.ox = -10; }
        d.y += d.vy;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(140, 130, 255, 0.55)';
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0, left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}