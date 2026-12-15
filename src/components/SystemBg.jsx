import React, { useEffect, useRef } from 'react';

/*
  Full-page animated background — a "system map" that reshapes itself for the
  active role:
    ai        → neural network, signals flow forward layer by layer
    devops    → CI/CD infinity loop, the pipeline keeps circulating
    fullstack → client / API / database layers, requests travel between them
  Nodes glide between formations when the role changes. A slow starfield sits
  behind it. Pauses when the tab is hidden; static under reduced motion.
*/

const LABELS = {
  ai: ['tokens', 'embed', 'MiniLM', 'FAISS', 'RAG', 'LLM', 'agent', 'answer'],
  devops: ['plan', 'code', 'build', 'test', 'docker', 'deploy', 'monitor', 'feedback'],
  fullstack: ['React', 'mobile', 'REST', 'Node', 'FastAPI', 'auth', 'MongoDB', 'SQL'],
};

const rand = (a, b) => a + Math.random() * (b - a);

// Build target positions + edges for a formation inside a w × h box.
const buildFormation = (kind, n, w, h, mobile) => {
  const pts = new Array(n);
  const edges = [];
  const labels = [];
  const x0 = w * (mobile ? 0.06 : 0.08);
  const x1 = w * (mobile ? 0.94 : 0.92);
  const y0 = h * 0.14;
  const y1 = h * 0.86;
  let used = 0;

  if (kind === 'ai') {
    const layers = mobile ? [3, 5, 6, 5, 3] : [4, 7, 9, 9, 7, 4];
    const idx = [];
    layers.forEach((count, L) => {
      const x = x0 + ((x1 - x0) * L) / (layers.length - 1);
      const row = [];
      for (let k = 0; k < count; k += 1) {
        const y = (y0 + y1) / 2 + (k - (count - 1) / 2) * Math.min((y1 - y0) / (count + 0.5), 64);
        pts[used] = { x, y, layer: L };
        row.push(used);
        used += 1;
      }
      idx.push(row);
    });
    for (let L = 0; L < idx.length - 1; L += 1) {
      const a = idx[L];
      const b = idx[L + 1];
      a.forEach((ai, k) => {
        const c = Math.round((k / Math.max(1, a.length - 1)) * (b.length - 1));
        [c - 1, c, c + 1].forEach((j) => {
          if (j >= 0 && j < b.length) edges.push([ai, b[j]]);
        });
      });
    }
    const pick = [idx[0][1], idx[1][2], idx[2][1], idx[2][idx[2].length - 2], idx[3][3], idx[idx.length - 2][1], idx[idx.length - 2][idx[idx.length - 2].length - 2], idx[idx.length - 1][1]];
    pick.forEach((p, i) => p !== undefined && labels.push([p, LABELS.ai[i]]));
  } else if (kind === 'devops') {
    const count = mobile ? 30 : 44;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const ax = (x1 - x0) / 2.1;
    const ay = (y1 - y0) / 2.1;
    for (let k = 0; k < count; k += 1) {
      const t = (k / count) * Math.PI * 2;
      // Lemniscate of Gerono-ish infinity curve
      const s = Math.sin(t);
      const c = Math.cos(t);
      const d = 1 + s * s;
      pts[used] = { x: cx + (ax * c) / d, y: cy + (ay * 2.6 * s * c) / d, phase: t };
      if (k > 0) edges.push([used - 1, used]);
      used += 1;
    }
    edges.push([used - 1, 0]);
    for (let i = 0; i < 8; i += 1) labels.push([Math.round((i / 8) * count) % count, LABELS.devops[i]]);
  } else {
    const rows = mobile ? [7, 5, 4] : [12, 8, 6];
    const ys = [y0 + (y1 - y0) * 0.08, (y0 + y1) / 2, y1 - (y1 - y0) * 0.08];
    const idx = [];
    rows.forEach((count, r) => {
      const row = [];
      const span = (x1 - x0) * (r === 0 ? 1 : r === 1 ? 0.8 : 0.6);
      const sx = (x0 + x1) / 2 - span / 2;
      for (let k = 0; k < count; k += 1) {
        pts[used] = { x: sx + (span * k) / (count - 1), y: ys[r], layer: r };
        if (k > 0) edges.push([used - 1, used, 'row']);
        row.push(used);
        used += 1;
      }
      idx.push(row);
    });
    for (let r = 0; r < 2; r += 1) {
      idx[r].forEach((a, k) => {
        const b = idx[r + 1];
        const c = Math.round((k / (idx[r].length - 1)) * (b.length - 1));
        edges.push([a, b[c]]);
      });
    }
    const pick = [idx[0][2], idx[0][idx[0].length - 3], idx[1][1], idx[1][3], idx[1][idx[1].length - 2], idx[1][idx[1].length - 1], idx[2][1], idx[2][idx[2].length - 2]];
    pick.forEach((p, i) => labels.push([p, LABELS.fullstack[i]]));
  }

  // Remaining nodes float freely as ambient particles.
  for (let k = used; k < n; k += 1) pts[k] = { x: rand(0, w), y: rand(0, h), free: true };
  const from = {};
  edges.forEach((e, i) => {
    if (e[2] === 'row') return;
    (from[e[0]] = from[e[0]] || []).push(i);
  });
  return { pts, edges, labels, from, core: used };
};

const SystemBg = () => {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    let w = 0;
    let h = 0;
    let mobile = false;
    let nodes = [];
    let stars = [];
    let packets = [];
    let form = null;
    let kind = '';
    let mix = 0; // 0→1 fade-in of the current formation's edges/labels
    let raf;
    let t = 0;
    let acc = '200,241,105';

    const N = () => (mobile ? 40 : 64);

    const setFormation = (k) => {
      kind = k;
      form = buildFormation(k, nodes.length, w, h, mobile);
      mix = reduce ? 1 : 0;
      packets = [];
      const pc = mobile ? 7 : 14;
      for (let i = 0; i < pc; i += 1) packets.push(spawn(true));
      if (reduce) nodes.forEach((nd, i) => Object.assign(nd, { x: form.pts[i].x, y: form.pts[i].y }));
    };

    const spawn = (scatter) => {
      const routable = form.edges.map((e, i) => i).filter((i) => form.edges[i][2] !== 'row');
      let e = routable[Math.floor(Math.random() * routable.length)];
      if (kind === 'ai' && !scatter) {
        const starts = routable.filter((i) => form.pts[form.edges[i][0]].layer === 0);
        e = starts[Math.floor(Math.random() * starts.length)];
      }
      return { e, p: scatter ? Math.random() : 0, v: rand(0.006, 0.012) * (kind === 'devops' ? 1.6 : 1), dir: Math.random() < 0.5 ? 1 : -1 };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      mobile = w < 720;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = N();
      nodes = Array.from({ length: n }, (_, i) => nodes[i] || { x: rand(0, w), y: rand(0, h), r: rand(0.8, 1.8), seed: rand(0, 1000) });
      stars = Array.from({ length: mobile ? 50 : 110 }, () => ({
        x: rand(0, w),
        y: rand(0, h * 1.5),
        r: rand(0.3, 1.1),
        tw: rand(0.4, 1.6),
        ph: rand(0, 6.28),
        depth: rand(0.02, 0.1),
      }));
      setFormation(document.documentElement.dataset.role || 'ai');
    };

    const draw = () => {
      t += 1;
      if (t % 30 === 1) {
        acc = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || acc;
        const r = document.documentElement.dataset.role || 'ai';
        if (r !== kind) setFormation(r);
      }
      if (mix < 1) mix = Math.min(1, mix + 0.012);
      ctx.clearRect(0, 0, w, h);

      // Starfield with scroll parallax
      const sy = window.scrollY;
      for (const s of stars) {
        const y = (((s.y - sy * s.depth) % (h * 1.5)) + h * 1.5) % (h * 1.5);
        if (y > h) continue;
        const a = reduce ? 0.45 : 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.02 * s.tw + s.ph));
        ctx.fillStyle = `rgba(225,228,235,${a})`;
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, 6.283);
        ctx.fill();
      }

      // Full strength behind the hero, softer behind reading content.
      const heroK = Math.max(0, Math.min(1, 1 - sy / (h * 0.7)));
      const dim = 0.38 + 0.62 * heroK;
      ctx.globalAlpha = dim;

      // Move nodes toward their formation targets (+ gentle wobble)
      const devopsShift = kind === 'devops' && !reduce ? (t * 0.0016) % 1 : 0;
      for (let i = 0; i < nodes.length; i += 1) {
        const nd = nodes[i];
        const tg = form.pts[i];
        let tx = tg.x;
        let ty = tg.y;
        if (tg.free) {
          tg.x += Math.sin((t + nd.seed) * 0.003) * 0.15;
          tg.y += Math.cos((t + nd.seed) * 0.004) * 0.12;
        } else if (kind === 'devops' && devopsShift) {
          // slide along the loop: interpolate toward the next point
          const nxt = form.pts[(i + 1) % form.core];
          const f = (devopsShift * form.core) % 1;
          const k = Math.floor(devopsShift * form.core);
          const a = form.pts[(i + k) % form.core];
          const b = form.pts[(i + k + 1) % form.core];
          tx = a.x + (b.x - a.x) * f;
          ty = a.y + (b.y - a.y) * f;
          if (!nxt) tx = tg.x;
        }
        if (!reduce && !tg.free) {
          tx += Math.sin((t + nd.seed) * 0.01) * 3;
          ty += Math.cos((t + nd.seed) * 0.012) * 3;
        }
        const dx = mouse.x - nd.x;
        const dy = mouse.y - nd.y;
        const d2 = dx * dx + dy * dy;
        nd.near = d2 < 150 * 150;
        if (nd.near && !reduce) {
          const d = Math.sqrt(d2) || 1;
          tx -= (dx / d) * (150 - d) * 0.25;
          ty -= (dy / d) * (150 - d) * 0.25;
        }
        if (reduce) {
          nd.x = tx;
          nd.y = ty;
        } else {
          nd.x += (tx - nd.x) * 0.045;
          nd.y += (ty - nd.y) * 0.045;
        }
      }

      // Edges
      ctx.lineWidth = 1;
      for (const [a, b, type] of form.edges) {
        const A = nodes[a];
        const B = nodes[b];
        const hot = A.near || B.near;
        const base = type === 'row' ? 0.13 : 0.24;
        ctx.strokeStyle = hot ? `rgba(${acc},${0.6 * mix})` : `rgba(${acc},${base * mix})`;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
      }

      // Mouse links to nearby nodes
      if (!reduce) {
        for (const nd of nodes) {
          if (!nd.near) continue;
          ctx.strokeStyle = `rgba(${acc},0.18)`;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(nd.x, nd.y);
          ctx.stroke();
        }
      }

      // Packets (signals / deploys / requests)
      if (!reduce) {
        for (let i = 0; i < packets.length; i += 1) {
          const pk = packets[i];
          const e = form.edges[pk.e];
          if (!e) {
            packets[i] = spawn(false);
            continue;
          }
          pk.p += pk.v;
          const forward = kind === 'fullstack' ? pk.dir > 0 : true;
          const A = nodes[forward ? e[0] : e[1]];
          const B = nodes[forward ? e[1] : e[0]];
          const x = A.x + (B.x - A.x) * pk.p;
          const y = A.y + (B.y - A.y) * pk.p;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
          g.addColorStop(0, `rgba(${acc},${0.9 * mix})`);
          g.addColorStop(1, `rgba(${acc},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 6.283);
          ctx.fill();
          if (pk.p >= 1) {
            const end = forward ? e[1] : e[0];
            const next = kind === 'fullstack' ? null : form.from[end];
            if (next && next.length) {
              packets[i] = { ...pk, e: next[Math.floor(Math.random() * next.length)], p: 0 };
              if (nodes[end]) nodes[end].flash = 1;
            } else {
              if (nodes[end]) nodes[end].flash = 1;
              packets[i] = spawn(false);
            }
          }
        }
      }

      // Nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const nd = nodes[i];
        const free = form.pts[i].free;
        const flash = nd.flash || 0;
        if (flash) nd.flash = Math.max(0, flash - 0.03);
        const r = free ? nd.r * 0.8 : nd.r + 0.6 + flash * 2;
        ctx.fillStyle = nd.near || flash > 0.05
          ? `rgba(${acc},${0.6 + flash * 0.4})`
          : free
            ? 'rgba(210,214,222,0.3)'
            : `rgba(${acc},${0.35 + 0.4 * mix})`;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, r, 0, 6.283);
        ctx.fill();
        if (flash > 0.05) {
          ctx.strokeStyle = `rgba(${acc},${flash * 0.5})`;
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, r + 6 * (1 - flash) + 2, 0, 6.283);
          ctx.stroke();
        }
      }

      // Labels (fade out further once the visitor is reading)
      ctx.globalAlpha = 0.3 + 0.7 * heroK;
      ctx.font = `500 ${mobile ? 9.5 : 11}px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'middle';
      for (const [i, text] of form.labels) {
        const nd = nodes[i];
        if (!nd) continue;
        ctx.fillStyle = `rgba(${acc},${(nd.near ? 0.95 : 0.55) * mix})`;
        ctx.fillText(text, nd.x + 8, nd.y - 9);
      }

      ctx.globalAlpha = 1;
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    };
    // Under reduced motion, redraw once whenever the role (formation) changes.
    const mo = new MutationObserver(() => {
      if (reduce) {
        acc = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || acc;
        setFormation(document.documentElement.dataset.role || 'ai');
        draw();
      }
    });

    resize();
    draw();
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-role'] });
    let rt;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        resize();
        if (reduce) draw();
      }, 150);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      mo.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={ref} className="systembg" aria-hidden="true" />;
};

export default SystemBg;
