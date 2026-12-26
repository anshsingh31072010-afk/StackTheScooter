import { CargoDef, RouteDef, ScooterTheme } from './scooterTypes';

const INK = '#1f2933';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Draw each of the 14 absurd illustrated cargo items centered at (0, -h/2)
// so y=0 is the bottom resting edge!
export function drawCargoItem(
  ctx: CanvasRenderingContext2D,
  def: CargoDef,
  time: number,
  faceState: 'happy' | 'nervous' | 'panic' = 'happy',
  blink = false
) {
  const hw = def.w / 2;
  const h = def.h;

  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (def.kind) {
    case 'suitcase': {
      // Vintage cognac leather suitcase with travel stickers
      roundRectPath(ctx, -hw, -h, def.w, h, 8);
      ctx.fillStyle = '#c46a3b';
      ctx.fill();
      ctx.stroke();

      // Lighter top edge highlight
      roundRectPath(ctx, -hw + 4, -h + 4, def.w - 8, 10, 5);
      ctx.fillStyle = '#da8556';
      ctx.fill();

      // Leather buckle straps
      [-hw + 18, hw - 26].forEach((sx) => {
        ctx.fillStyle = '#5c331e';
        ctx.fillRect(sx, -h, 9, h);
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(sx - 1, -h / 2 - 4, 11, 8);
        ctx.strokeRect(sx - 1, -h / 2 - 4, 11, 8);
      });

      // Cute pastel travel stickers
      ctx.fillStyle = '#fff8e7';
      ctx.beginPath();
      ctx.arc(0, -h * 0.56, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#26a69a';
      ctx.fillRect(-4, -h * 0.56 - 2, 8, 4);

      // Handle on top
      ctx.beginPath();
      ctx.arc(0, -h, 9, Math.PI, 0);
      ctx.stroke();
      break;
    }

    case 'melons': {
      // Slatted wood crate brimming with striped watermelons
      [-24, 0, 24].forEach((mx, i) => {
        ctx.fillStyle = '#2f854d';
        ctx.beginPath();
        ctx.ellipse(mx, -h + 6 - (i === 1 ? 7 : 0), 17, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#6ec47e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, -h + 6 - (i === 1 ? 7 : 0), 9, 0.2, 2.2);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
      });
      roundRectPath(ctx, -hw, -h * 0.72, def.w, h * 0.72, 4);
      ctx.fillStyle = '#d4a359';
      ctx.fill();
      ctx.stroke();
      // Horizontal slats
      ctx.beginPath();
      ctx.moveTo(-hw, -h * 0.36);
      ctx.lineTo(hw, -h * 0.36);
      ctx.stroke();
      break;
    }

    case 'mattress': {
      // Rolled plush striped mattress
      roundRectPath(ctx, -hw, -h, def.w, h, 14);
      ctx.fillStyle = '#fdf8ee';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4e91bd';
      for (let sx = -hw + 12; sx < hw - 10; sx += 18) {
        ctx.fillRect(sx, -h + 2, 7, h - 4);
      }
      roundRectPath(ctx, -hw, -h, def.w, h, 14);
      ctx.stroke();
      // Tie straps
      [-24, 24].forEach((bx) => {
        ctx.fillStyle = '#e5483b';
        ctx.fillRect(bx - 3, -h, 6, h);
        ctx.strokeRect(bx - 3, -h, 6, h);
      });
      break;
    }

    case 'marco': {
      // Uncle Marco waving arms with sunglasses & big mustache!
      const wave = Math.sin(time * (faceState === 'panic' ? 14 : 6)) * (faceState === 'panic' ? 14 : 7);
      // Legs sitting out
      ctx.fillStyle = '#38587a';
      roundRectPath(ctx, -20, -22, 40, 22, 8);
      ctx.fill();
      ctx.stroke();
      // Striped shirt torso
      roundRectPath(ctx, -21, -50, 42, 34, 10);
      ctx.fillStyle = '#f2a922';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9eb';
      ctx.fillRect(-19, -40, 38, 7);
      // Arms waving
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#f5c79e';
      ctx.beginPath();
      ctx.moveTo(-20, -40);
      ctx.lineTo(-34, -56 + wave);
      ctx.moveTo(20, -40);
      ctx.lineTo(34, -56 - wave);
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      // Head
      ctx.fillStyle = '#f5c79e';
      ctx.beginPath();
      ctx.arc(0, -61, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Hair
      ctx.fillStyle = '#33251d';
      ctx.beginPath();
      ctx.arc(0, -66, 14, Math.PI, 0);
      ctx.fill();
      // Cool sunglasses
      ctx.fillStyle = '#1f2933';
      ctx.fillRect(-11, -64, 9, 6);
      ctx.fillRect(2, -64, 9, 6);
      ctx.beginPath();
      ctx.moveTo(-2, -61);
      ctx.lineTo(2, -61);
      ctx.stroke();
      // Big mustache
      ctx.fillStyle = '#33251d';
      ctx.beginPath();
      ctx.ellipse(-5, -54, 6, 3, -0.2, 0, Math.PI * 2);
      ctx.ellipse(5, -54, 6, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
      if (faceState === 'panic') {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, -50, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'grandma': {
      // Grandma Rosa with floral kerchief, glasses & wooden spoon!
      const bob = Math.sin(time * 5) * 2;
      // Dress skirt
      roundRectPath(ctx, -26, -48, 52, 48, 12);
      ctx.fillStyle = '#8d5b8c';
      ctx.fill();
      ctx.stroke();
      // Apron
      roundRectPath(ctx, -14, -36, 28, 36, 4);
      ctx.fillStyle = '#fff9ee';
      ctx.fill();
      ctx.stroke();
      // Wooden spoon waving
      ctx.strokeStyle = '#9c6233';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, -32);
      ctx.lineTo(34, -56 + bob);
      ctx.stroke();
      ctx.fillStyle = '#9c6233';
      ctx.beginPath();
      ctx.ellipse(35, -60 + bob, 6, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      // Head
      ctx.fillStyle = '#f2c4a2';
      ctx.beginPath();
      ctx.arc(0, -58, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Headscarf kerchief
      ctx.fillStyle = '#e5483b';
      ctx.beginPath();
      ctx.arc(0, -61, 15.5, Math.PI * 0.92, Math.PI * 0.08);
      ctx.fill();
      ctx.stroke();
      // Cute glasses
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-5, -58, 4.5, 0, Math.PI * 2);
      ctx.arc(5, -58, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!blink) {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(-5, -58, 1.8, 0, Math.PI * 2);
        ctx.arc(5, -58, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Smile / Gasp
      ctx.beginPath();
      if (faceState === 'panic') {
        ctx.arc(0, -50, 3.2, 0, Math.PI * 2);
      } else {
        ctx.arc(0, -52, 4, 0.2, Math.PI - 0.2);
      }
      ctx.stroke();
      break;
    }

    case 'pizza': {
      // Stack of 4 slightly staggered steaming pizza boxes
      for (let i = 0; i < 4; i++) {
        const y = -(i + 1) * 9.5;
        const shift = (i % 2 === 0 ? -1 : 1) * 2.5;
        roundRectPath(ctx, -hw + shift, y, def.w, 10, 2);
        ctx.fillStyle = i % 2 === 0 ? '#fff6e3' : '#f7e6c4';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d93d32';
        ctx.fillRect(-14 + shift, y + 3, 28, 4);
      }
      // Little steam wisps
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      [-14, 14].forEach((sx, k) => {
        const sy = -h - ((time * 18 + k * 8) % 14);
        ctx.beginPath();
        ctx.moveTo(sx, -h);
        ctx.quadraticCurveTo(sx + Math.sin(time * 5 + k) * 5, sy + 5, sx, sy - 6);
        ctx.stroke();
      });
      break;
    }

    case 'cake': {
      // 3-tier frosted pink wedding cake with cherries & bride/groom toppers
      const tiers = [
        { w: 72, h: 24, y: -24, col: '#ffe8ee' },
        { w: 54, h: 22, y: -46, col: '#fff5f7' },
        { w: 36, h: 18, y: -64, col: '#ffd9e4' },
      ];
      tiers.forEach((t) => {
        roundRectPath(ctx, -t.w / 2, t.y, t.w, t.h, 6);
        ctx.fillStyle = t.col;
        ctx.fill();
        ctx.stroke();
        // Icing scallop trim
        ctx.fillStyle = '#f48fb1';
        for (let sx = -t.w / 2 + 6; sx < t.w / 2 - 4; sx += 11) {
          ctx.beginPath();
          ctx.arc(sx, t.y + 4, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      // Tiny cute cake topper figures
      ctx.fillStyle = '#1f2933';
      ctx.fillRect(-7, -74, 5, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -74, 6, 10);
      ctx.fillStyle = '#f5c79e';
      ctx.beginPath();
      ctx.arc(-4.5, -77, 3, 0, Math.PI * 2);
      ctx.arc(5, -77, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pug': {
      // Adorable wide-eyed pug in a wicker basket!
      // Ears flapping gently
      const earFlap = Math.sin(time * (faceState === 'panic' ? 16 : 6)) * 0.25;
      // Head poking up
      ctx.fillStyle = '#d9b589';
      ctx.beginPath();
      ctx.ellipse(0, -34, 18, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Floppy dark ears
      [-15, 15].forEach((ex, i) => {
        ctx.save();
        ctx.translate(ex, -42);
        ctx.rotate((i === 0 ? -0.45 : 0.45) + (i === 0 ? -earFlap : earFlap));
        ctx.fillStyle = '#4a3525';
        ctx.beginPath();
        ctx.ellipse(0, 7, 5.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // Dark muzzle
      ctx.fillStyle = '#4a3525';
      ctx.beginPath();
      ctx.ellipse(0, -29, 9, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tongue sticking out
      ctx.fillStyle = '#f06292';
      ctx.beginPath();
      ctx.ellipse(2, -23, 3.5, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Big expressive eyes
      ctx.fillStyle = '#1f2933';
      ctx.beginPath();
      ctx.arc(-7, -36, faceState === 'panic' ? 4 : 3.2, 0, Math.PI * 2);
      ctx.arc(7, -36, faceState === 'panic' ? 4 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-8, -37, 1.2, 0, Math.PI * 2);
      ctx.arc(6, -37, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Wicker basket
      roundRectPath(ctx, -hw, -26, def.w, 26, 6);
      ctx.fillStyle = '#c99352';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-hw, -17);
      ctx.lineTo(hw, -17);
      ctx.moveTo(-hw, -8);
      ctx.lineTo(hw, -8);
      ctx.stroke();
      break;
    }

    case 'chickens': {
      // Wooden slatted coop with two cheeky peeking chickens & flying feather
      roundRectPath(ctx, -hw, -h * 0.78, def.w, h * 0.78, 5);
      ctx.fillStyle = '#c89b5d';
      ctx.fill();
      ctx.stroke();
      for (let x = -hw + 14; x < hw - 8; x += 16) {
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(x, -h * 0.7, 7, h * 0.62);
      }
      // Peeking chicken heads
      [-18, 16].forEach((cx, i) => {
        const lift = Math.sin(time * 7 + i * 2) * 2.5;
        ctx.fillStyle = i === 0 ? '#fff9ee' : '#f2c16b';
        ctx.beginPath();
        ctx.arc(cx, -h + 4 + lift, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Red comb
        ctx.fillStyle = '#e5483b';
        ctx.beginPath();
        ctx.arc(cx, -h - 6 + lift, 4.5, 0, Math.PI * 2);
        ctx.fill();
        // Beak
        ctx.fillStyle = '#f2a922';
        ctx.beginPath();
        ctx.moveTo(cx + 8, -h + 2 + lift);
        ctx.lineTo(cx + 15, -h + 5 + lift);
        ctx.lineTo(cx + 8, -h + 8 + lift);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'laundry': {
      // Turquoise plastic tub overflowing with colorful clothes
      ctx.fillStyle = '#e5483b';
      ctx.beginPath();
      ctx.ellipse(-16, -h + 12, 16, 12, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.ellipse(8, -h + 10, 18, 13, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(24, -h + 15, 11, 10, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tub body
      ctx.fillStyle = '#38a3b8';
      ctx.beginPath();
      ctx.moveTo(-hw, -h * 0.65);
      ctx.lineTo(hw, -h * 0.65);
      ctx.lineTo(hw - 10, 0);
      ctx.lineTo(-hw + 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dangling striped sock
      ctx.fillStyle = '#f06292';
      roundRectPath(ctx, hw - 14, -h * 0.65, 10, 22, 5);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'monstera': {
      // Terracotta pot with swaying lush green leaves
      const sway = Math.sin(time * 4.5) * 0.08;
      ctx.save();
      ctx.translate(0, -26);
      ctx.rotate(sway);
      [
        [-18, -18, -0.55],
        [18, -16, 0.55],
        [0, -28, 0.05],
      ].forEach(([lx, ly, ang]) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang);
        ctx.fillStyle = '#2d936c';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();

      ctx.fillStyle = '#c96846';
      ctx.beginPath();
      ctx.moveTo(-22, -26);
      ctx.lineTo(22, -26);
      ctx.lineTo(16, 0);
      ctx.lineTo(-16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -25, -32, 50, 9, 3);
      ctx.fillStyle = '#df7b56';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'tuba': {
      // Gleaming coiled golden brass tuba!
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.ellipse(-6, -24, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d99e26';
      ctx.beginPath();
      ctx.ellipse(-6, -24, 13, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Flared brass bell pointing up
      ctx.fillStyle = '#ffd670';
      ctx.beginPath();
      ctx.moveTo(4, -36);
      ctx.lineTo(-8, -62);
      ctx.lineTo(30, -62);
      ctx.lineTo(20, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Specular gleam
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.ellipse(10, -52, 4, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'guitar': {
      // Classic wooden acoustic guitar lying flat
      ctx.fillStyle = '#d18242';
      ctx.beginPath();
      ctx.ellipse(-18, -18, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c47131';
      ctx.beginPath();
      ctx.ellipse(4, -18, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Neck
      ctx.fillStyle = '#5c341d';
      ctx.fillRect(14, -22, 28, 8);
      ctx.strokeRect(14, -22, 28, 8);
      // Soundhole
      ctx.fillStyle = '#29170d';
      ctx.beginPath();
      ctx.arc(-8, -18, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fridge': {
      // Retro mint-cream mini fridge with chrome handle
      roundRectPath(ctx, -hw, -h, def.w, h, 12);
      ctx.fillStyle = '#dff2ec';
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -hw + 5, -h + 5, def.w - 10, 18, 6);
      ctx.fillStyle = '#bfe3d7';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-hw, -h + 26);
      ctx.lineTo(hw, -h + 26);
      ctx.stroke();
      // Chrome handle
      roundRectPath(ctx, hw - 15, -h + 33, 6, 18, 3);
      ctx.fillStyle = '#9aa5b1';
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

// Draw the adorable sunlit coastal Mediterranean parallax background
export function drawCoastalBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  route: RouteDef,
  scrollX: number,
  time: number
) {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, route.skyTop);
  sky.addColorStop(0.75, route.skyBottom);
  sky.addColorStop(1, '#fff6e5');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Radiant sun
  const sunX = w * 0.78;
  const sunY = h * (route.isSunset ? 0.34 : 0.18);
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 140);
  sunGlow.addColorStop(0, route.isSunset ? 'rgba(255,220,145,0.95)' : 'rgba(255,248,210,0.95)');
  sunGlow.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = route.isSunset ? '#ffe099' : '#fff7cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy drifting clouds
  ctx.fillStyle = 'rgba(255,253,248,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 290 - scrollX * 0.08 - time * 9) % (w + 260) + (w + 260)) % (w + 260) - 130;
    const cy = 62 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 26, cy + 8, 28, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy + 7, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far rolling coastal hills
  ctx.fillStyle = route.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 40) {
    const wx = x + scrollX * 0.14;
    const hy = h * 0.56 + Math.sin(wx * 0.004) * 42 + Math.cos(wx * 0.009) * 20;
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Sparkling distant sea band
  ctx.fillStyle = route.isSunset ? '#5878a3' : '#4fa6bd';
  ctx.fillRect(0, h * 0.62, w, h * 0.14);

  // Near coastal hillside + charming pastel Mediterranean townhouses!
  ctx.fillStyle = route.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 36) {
    const wx = x + scrollX * 0.3;
    const hy = h * 0.64 + Math.sin(wx * 0.0065 + 1.2) * 28;
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Parallax pastel hillside cottages & palm trees
  const colors = ['#f9e7c9', '#f4c6b5', '#c8e3dc', '#f5df9c'];
  const spacing = 190;
  const startIdx = Math.floor((scrollX * 0.45) / spacing) - 1;
  const count = Math.ceil(w / spacing) + 3;
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const bx = idx * spacing - scrollX * 0.45;
    const groundApprox = h * 0.72;
    const bw = 72 + (Math.abs(idx * 17) % 36);
    const bh = 68 + (Math.abs(idx * 29) % 44);
    ctx.fillStyle = colors[Math.abs(idx) % colors.length];
    ctx.fillRect(bx, groundApprox - bh, bw, bh + 120);
    ctx.strokeStyle = 'rgba(31,41,51,0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, groundApprox - bh, bw, bh + 120);
    // Terracotta roof
    ctx.fillStyle = '#c96846';
    ctx.beginPath();
    ctx.moveTo(bx - 6, groundApprox - bh + 2);
    ctx.lineTo(bx + bw / 2, groundApprox - bh - 22);
    ctx.lineTo(bx + bw + 6, groundApprox - bh + 2);
    ctx.closePath();
    ctx.fill();
    // Window shutters
    ctx.fillStyle = '#4b8b7b';
    ctx.fillRect(bx + 14, groundApprox - bh + 18, 12, 18);
    ctx.fillRect(bx + bw - 26, groundApprox - bh + 18, 12, 18);
    ctx.fillStyle = '#fef6e0';
    ctx.fillRect(bx + 17, groundApprox - bh + 21, 6, 12);
    ctx.fillRect(bx + bw - 23, groundApprox - bh + 21, 6, 12);

    // Palm tree next to every other cottage
    if (Math.abs(idx) % 2 === 0) {
      const px = bx + bw + 28;
      const py = groundApprox + 10;
      ctx.strokeStyle = '#8b6343';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 8, py - 46, px + 14, py - 88);
      ctx.stroke();
      ctx.fillStyle = '#428759';
      for (let f = 0; f < 5; f++) {
        ctx.save();
        ctx.translate(px + 14, py - 88);
        ctx.rotate(-1.2 + f * 0.62 + Math.sin(time * 1.8 + idx) * 0.05);
        ctx.beginPath();
        ctx.ellipse(22, 0, 24, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Festive bunting flags on Sunset Festival Pier route
  if (route.isSunset) {
    const buntColors = ['#e5483b', '#f2a922', '#fff7e5', '#26a69a'];
    for (let s = 0; s < 3; s++) {
      const base = s * 420 - ((scrollX * 0.55) % 420);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(base - 20, 72);
      ctx.quadraticCurveTo(base + 190, 148, base + 400, 72);
      ctx.stroke();
      for (let f = 0; f < 9; f++) {
        const t = (f + 0.5) / 9;
        const fx = base - 20 + t * 420;
        const fy = 72 + Math.sin(t * Math.PI) * 38;
        ctx.fillStyle = buntColors[f % buntColors.length];
        ctx.beginPath();
        ctx.moveTo(fx - 10, fy);
        ctx.lineTo(fx + 10, fy);
        ctx.lineTo(fx, fy + 19);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

// Draw the vintage mint-teal Vespa scooter + expressive rider!
// Local origin (0, 0) is right between the wheels touching the road.
export function drawScooterAndRider(
  ctx: CanvasRenderingContext2D,
  wheelAngle: number,
  speedRatio: number,
  time: number,
  scared: boolean,
  theme?: ScooterTheme
) {
  const bodyColor = theme?.body || '#38b2a6';
  const trimColor = theme?.trim || '#fff8ea';
  const helmetColor = theme?.helmet || '#f2a922';
  const scarfColor = theme?.scarf || '#e5483b';
  const jacketColor = theme?.jacket || '#2d4b73';
  ctx.save();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft ground shadow under scooter
  ctx.fillStyle = 'rgba(20, 26, 33, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 72, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawWheel = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngle);
    ctx.fillStyle = '#252b33';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Whitewall tire accent
    ctx.fillStyle = '#f8f2e4';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d1d9e0';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Spoke cross
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();
  };

  drawWheel(-48, -21);
  drawWheel(46, -21);

  // Rear metal rack (cargo anchor platform at y = -68, x = -34)
  ctx.fillStyle = '#9aa5b1';
  roundRectPath(ctx, -78, -70, 62, 8, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-66, -62);
  ctx.lineTo(-56, -42);
  ctx.moveTo(-26, -62);
  ctx.lineTo(-22, -46);
  ctx.stroke();

  // Cute Vintage Vespa Body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-66, -34);
  ctx.quadraticCurveTo(-56, -62, -16, -58);
  ctx.lineTo(14, -52);
  ctx.lineTo(20, -28);
  ctx.lineTo(36, -64);
  ctx.quadraticCurveTo(46, -78, 56, -56);
  ctx.lineTo(66, -28);
  ctx.lineTo(24, -22);
  ctx.lineTo(-42, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream floorboard & stripe accent
  ctx.fillStyle = trimColor;
  roundRectPath(ctx, -12, -32, 34, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Red tail-light
  ctx.fillStyle = '#e5483b';
  roundRectPath(ctx, -68, -48, 8, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Front handlebar & glowing headlight
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(32, -62);
  ctx.lineTo(26, -86);
  ctx.lineTo(44, -88);
  ctx.lineTo(46, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Headlight beam while riding
  if (speedRatio > 0.05) {
    const beam = ctx.createLinearGradient(52, -78, 180, -78);
    beam.addColorStop(0, 'rgba(255,244,180,0.42)');
    beam.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(50, -82);
    ctx.lineTo(185, -108);
    ctx.lineTo(185, -48);
    ctx.lineTo(50, -70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff2a6';
  ctx.beginPath();
  ctx.ellipse(48, -77, 6, 9, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Leather saddle seat
  ctx.fillStyle = '#8b452b';
  roundRectPath(ctx, -20, -64, 38, 12, 6);
  ctx.fill();
  ctx.stroke();

  // Rider! (Expressive courier with fluttering red scarf & yellow helmet)
  const scarfWave = Math.sin(time * (6 + speedRatio * 14)) * (6 + speedRatio * 8);
  // Flowing scarf tail
  ctx.fillStyle = scarfColor;
  ctx.beginPath();
  ctx.moveTo(4, -92);
  ctx.quadraticCurveTo(-18, -94 + scarfWave, -36 - speedRatio * 14, -86 - scarfWave * 0.5);
  ctx.lineTo(-32 - speedRatio * 14, -76 - scarfWave * 0.5);
  ctx.quadraticCurveTo(-14, -84 + scarfWave, 4, -84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jeans leg
  ctx.fillStyle = '#335275';
  roundRectPath(ctx, 2, -62, 22, 16, 7);
  ctx.fill();
  ctx.stroke();
  // Sneaker
  ctx.fillStyle = '#e5483b';
  roundRectPath(ctx, 14, -42, 18, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Torso jacket
  ctx.fillStyle = jacketColor;
  roundRectPath(ctx, -6, -94, 24, 34, 10);
  ctx.fill();
  ctx.stroke();

  // Arms gripping handlebar
  ctx.lineWidth = 7;
  ctx.strokeStyle = jacketColor;
  ctx.beginPath();
  ctx.moveTo(12, -84);
  ctx.lineTo(31, -84);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;

  // Head
  ctx.fillStyle = '#f5c79e';
  ctx.beginPath();
  ctx.arc(10, -108, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Retro open-face helmet
  ctx.fillStyle = helmetColor;
  ctx.beginPath();
  ctx.arc(9, -111, 15, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  ctx.stroke();

  // Goggles strap
  ctx.fillStyle = '#1f2933';
  ctx.fillRect(0, -115, 21, 5);
  // Rider eyes & grin/gasp
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(17, -107, scared ? 2.8 : 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  if (scared) {
    ctx.arc(17, -99, 2.8, 0, Math.PI * 2);
  } else {
    ctx.arc(15, -101, 4, 0.2, 1.4);
  }
  ctx.stroke();

  ctx.restore();
}
