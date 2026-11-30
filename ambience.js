'use strict';

// Painted backgrounds stay anchored while the smallest motions follow a common breeze.
function drawBookAir(ctx, chapter, elapsed, front) {
  const kind = typeof chapter === 'string' ? chapter : chapter.id;
  const t = elapsed;
  const gust = Math.sin(t * .72 + Math.sin(t * .31)) * .65 + Math.sin(t * 1.86) * .18;
  const bank = kind === 'bear' || kind === 'fox';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!front && bank) {
    // Glints drift inside the water band of each river plate.
    const high = kind === 'fox' ? 394 : 374;
    for (let i = 0; i < 12; i++) {
      const p = (t * .18 + i * .371) % 1;
      const body = Math.sin(Math.PI * p);
      const x = 210 + (i * 197 % 855) + 38 * p;
      const y = high + i * 12.13 % 31;
      ctx.globalAlpha = .54 * body;
      ctx.strokeStyle = '#cffbf3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 10 * body, y - 2, x + 18 * body, y + 2, x + 34 * body, y);
      ctx.stroke();
    }
    const p = (t * .27) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * p) * .45;
    ctx.strokeStyle = '#e4faf0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(285, high + 29, 2 + 20 * p, 1 + 3.4 * p, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!front && (kind === 'hare' || kind === 'wolf' || kind === 'porch')) {
    const phase = (t + (kind === 'wolf' ? 4.2 : 0)) % 21;
    if (phase < 7) {
      for (let i = 0; i < 2; i++) {
        const x = 310 + phase * 77 - 34 * i;
        const y = 86 + Math.sin(phase * .58 + i * .5) * 12 + i * 13;
        const flap = Math.cos(phase * 5.2 + i) * 3.3;
        ctx.strokeStyle = '#365e60'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(x - 6, y + flap); ctx.quadraticCurveTo(x - 3, y - 1, x, y + 2);
        ctx.quadraticCurveTo(x + 3, y - 1, x + 6, y + flap); ctx.stroke();
      }
    }
  }
  if (front && kind !== 'kitchen') {
    // Small plants are rooted outside the playing area.
    for (const [x, y, size] of [[21,703,1], [93,717,.68], [1185,719,.78], [1263,703,1.08]]) {
      ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
      const sway = 9 * gust + 1.5 * Math.sin(t + x);
      ctx.beginPath(); ctx.moveTo(-21, 2);
      ctx.quadraticCurveTo(-19,-13,-26+sway*.5,-22);
      ctx.lineTo(-11,-11);ctx.quadraticCurveTo(-18+sway*.5,-26,-14+sway,-35);
      ctx.lineTo(-4,-13);ctx.quadraticCurveTo(3+sway*.7,-35,9+sway,-41);
      ctx.lineTo(7,-11);ctx.lineTo(26+sway*.7,-29);ctx.lineTo(18,1);
      ctx.fillStyle = '#75a849';ctx.strokeStyle = '#3e5338';ctx.lineWidth = 2;
      ctx.fill();ctx.stroke();ctx.restore();
    }
    if (kind === 'wolf' || kind === 'hare') {
      const phase = (t+(kind==='wolf' ? 3.5 : 0)) % 17;
      if (phase < 6.8) {
        const p = phase/6.8;
        ctx.save();
        ctx.translate(145 + 100*p + 34*Math.sin(Math.PI*p*4.7),-28+800*p);
        ctx.rotate(.55+.65*Math.sin(Math.PI*p*6));
        ctx.scale(1,.40+.52*Math.abs(Math.sin(p*10)));
        ctx.beginPath();ctx.moveTo(-12,0);ctx.quadraticCurveTo(-2,-14,14,0);
        ctx.quadraticCurveTo(5,10,-12,0);ctx.fillStyle='#e9b34c';ctx.fill();
        ctx.strokeStyle='#7d632f';ctx.lineWidth=1.6;ctx.stroke();
        ctx.beginPath();ctx.moveTo(-14,1);ctx.lineTo(7,0);ctx.stroke();ctx.restore();
      }
    }
  }
  ctx.restore();
}
