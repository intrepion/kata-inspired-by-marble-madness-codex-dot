import { courses, center, width, gapAt, createGame, start, step, roll } from './engine.js';
function required(selector, root = document) {
    const el = root.querySelector(selector);
    if (!el)
        throw new Error('Missing game element: ' + selector);
    return el;
}
const canvas = required('#game'), context = canvas.getContext('2d');
if (!context)
    throw new Error('2D canvas unavailable');
const ctx = context, overlay = required('#overlay'), button = required('#start'), pause = required('#pause');
let g = createGame(), keys = {}, paused = false, last = 0, drag = null;
const project = (x, y) => ({ x: 480 + (x - g.x) * 57 + (y - g.y) * 16, y: 260 + (y - g.y) * 32 });
function poly(points, fill, stroke) { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
} }
function ball(x, y, r, color) { const p = project(x, y); ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + 8, r * 1.1, r * .42, 0, 0, 7); ctx.fillStyle = '#0005'; ctx.fill(); const grad = ctx.createRadialGradient(p.x - r * .35, p.y - r * .5, 1, p.x, p.y, r); grad.addColorStop(0, '#fff'); grad.addColorStop(.28, color); grad.addColorStop(1, '#17213a'); ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.x, p.y - r * .35, r, 0, 7); ctx.fill(); }
function render() {
    let c = courses[g.course];
    ctx.clearRect(0, 0, 960, 600);
    ctx.fillStyle = '#151e33';
    ctx.fillRect(0, 0, 960, 600);
    for (let i = 0; i < 50; i++) {
        let x = (i * 193) % 960, y = (i * 107) % 600;
        ctx.fillStyle = i % 3 ? '#ffffff0b' : '#81d7da1a';
        ctx.fillRect(x, y, 2, 2);
    }
    let from = Math.max(0, Math.floor(g.y - 10)), to = Math.min(c.length, Math.ceil(g.y + 12));
    for (let y = from; y < to; y++) {
        if (gapAt(g.course, y))
            continue;
        let a = center(g.course, y), b = center(g.course, y + 1), wa = width(g.course, y), wb = width(g.course, y + 1), p = [project(a - wa, y), project(a + wa, y), project(b + wb, y + 1), project(b - wb, y + 1)];
        let bottom = [p[3], p[2], { x: p[2].x, y: p[2].y + 16 }, { x: p[3].x, y: p[3].y + 16 }];
        poly(bottom, '#293c57');
        let ice = g.course >= 1 && y > c.length * .48 && y < c.length * .62;
        poly(p, ice ? '#c6f4fa' : (y % 2 ? c.color : shade(c.color)), '#ffffff38');
        if (y % 2 === 0) {
            let l = project(a, y), r = project(b, y + 1);
            ctx.strokeStyle = '#ffffff30';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(r.x, r.y);
            ctx.stroke();
        }
    }
    for (const [a, b] of c.gaps) {
        if (a < from || a > to)
            continue;
        let p = project(center(g.course, a), a - .25);
        ctx.fillStyle = '#26364c';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▼  SPEED TO JUMP  ▼', p.x, p.y - 8);
        ctx.textAlign = 'left';
    }
    let goal = project(center(g.course, c.length), c.length);
    if (c.length >= from && c.length <= to) {
        ctx.strokeStyle = '#fff5a7';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(goal.x, goal.y, 32, 13, 0, 0, 7);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('GOAL', goal.x - 25, goal.y - 22);
    }
    for (const h of c.hazards) {
        if (h.y < from || h.y > to)
            continue;
        let hx = center(g.course, h.y) + Math.sin(g.elapsed * 1.8 + h.y) * width(g.course, h.y) * .55;
        ball(hx, h.y, 18, h.type === 'acid' ? '#a9f46c' : h.type === 'steel' ? '#6c758c' : '#fa756b');
    }
    ball(g.x, g.y, g.airborne ? 25 : 19, g.invuln > 0 ? '#fff1a5' : '#3da9ff');
    required('#course').textContent = String(g.course + 1).padStart(2, '0') + ' / ' + c.name;
    required('#time').textContent = g.time.toFixed(1);
    required('#score').textContent = String(g.score).padStart(6, '0');
    required('#status').textContent = paused ? 'PAUSED' : g.notice || 'MOMENTUM IS YOUR FRIEND. UNTIL IT ISN’T.';
}
function shade(hex) { let n = parseInt(hex.slice(1), 16); return `rgb(${Math.floor((n >> 16) * .89)},${Math.floor(((n >> 8) & 255) * .89)},${Math.floor((n & 255) * .89)})`; }
function end(title, copy, label) { overlay.hidden = false; required('h2', overlay).textContent = title; required('p:not(.eyebrow)', overlay).innerHTML = copy; button.firstChild.textContent = label + ' '; required('.eyebrow', overlay).textContent = g.state === 'won' ? 'ALL SIX RACEWAYS COMPLETE' : 'THE CLOCK RAN OUT'; }
function loop(t) { let dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t; if (!paused) {
    step(g, keys, dt);
    if (g.state === 'over' && overlay.hidden)
        end('TIME IS UP', `Final score: ${g.score.toLocaleString()}<br>Every run is another chance.`, 'ROLL AGAIN');
    if (g.state === 'won' && overlay.hidden)
        end('NICE ROLLING!', `You conquered all six raceways.<br>Final score: ${g.score.toLocaleString()}`, 'PLAY AGAIN');
} render(); requestAnimationFrame(loop); }
button.addEventListener('click', () => { start(g); paused = false; pause.textContent = 'PAUSE Ⅱ'; overlay.hidden = true; last = 0; });
pause.addEventListener('click', () => { if (g.state !== 'playing')
    return; paused = !paused; drag = null; pause.textContent = paused ? 'RESUME ▶' : 'PAUSE Ⅱ'; pause.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game'); required('#status').textContent = paused ? 'PAUSED' : g.notice; });
const map = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
window.addEventListener('keydown', e => { let k = map[e.key] || map[e.key.toLowerCase()]; if (k) {
    e.preventDefault();
    keys[k] = true;
} if (e.key === 'Escape')
    pause.click(); });
window.addEventListener('keyup', e => { let k = map[e.key] || map[e.key.toLowerCase()]; if (k)
    keys[k] = false; });
window.addEventListener('blur', () => { drag = null; keys = {}; if (g.state === 'playing' && !paused)
    pause.click(); });
document.querySelectorAll('[data-key]').forEach(el => { const key = el.dataset.key; if (key !== 'left' && key !== 'right' && key !== 'up' && key !== 'down')
    return; el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); keys[key] = true; }); for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(event, () => keys[key] = false); });
requestAnimationFrame(loop);
canvas.style.touchAction = 'none';
canvas.addEventListener('pointerdown', e => { if (paused || g.state !== 'playing' || e.button !== 0 || !e.isPrimary)
    return; e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || paused)
    return; const r = canvas.getBoundingClientRect(); roll(g, (e.clientX - drag.x) * canvas.width / r.width, (e.clientY - drag.y) * canvas.height / r.height); drag.x = e.clientX; drag.y = e.clientY; });
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, e => { if (e instanceof PointerEvent && drag?.id === e.pointerId)
        drag = null; });
