import { useEffect, useRef } from 'react';
import { LANDMARKS, ROAD_PATHS, groundHeightAt, riverCenterZ } from '../game/world';
import { MapEnemyPin, MapNpcPin, QuestStep } from '../game/types';
import { Maximize2, Navigation, X } from 'lucide-react';

const WORLD_MIN = -62;
const WORLD_MAX = 62;
const WORLD_SPAN = WORLD_MAX - WORLD_MIN;

function worldToCanvas(wx: number, wz: number, size: number): [number, number] {
  const px = ((wx - WORLD_MIN) / WORLD_SPAN) * size;
  const py = ((wz - WORLD_MIN) / WORLD_SPAN) * size;
  return [px, py];
}

// Pre-render the static topographic terrain base onto an offscreen canvas once
function buildBaseTerrainCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const wz = WORLD_MIN + (py / size) * WORLD_SPAN;
    for (let px = 0; px < size; px++) {
      const wx = WORLD_MIN + (px / size) * WORLD_SPAN;
      const h = groundHeightAt(wx, wz);
      const rz = riverCenterZ(wx);
      const dRiver = Math.abs(wz - rz);
      const idx = (py * size + px) * 4;

      let r = 82;
      let g = 98;
      let b = 62;

      if (dRiver < 4.5) {
        // Winding valley river
        r = 58;
        g = 104;
        b = 128;
      } else if (dRiver < 6.0) {
        // Sandy banks
        r = 148;
        g = 132;
        b = 98;
      } else if (wx > -47 && wx < -33 && wz > 16 && wz < 28) {
        // Golden wheat fields
        r = 186;
        g = 154;
        b = 76;
      } else if (h > 10) {
        // Mountain peaks
        r = 112;
        g = 108;
        b = 100;
      } else if (h > 4.2) {
        // Elevated castle ridge
        r = 102;
        g = 114;
        b = 78;
      } else {
        // Valley meadows with subtle contour banding
        const contour = Math.floor(h * 1.4) % 2 === 0 ? 5 : -4;
        r = 84 + contour;
        g = 102 + contour;
        b = 64 + contour;
      }

      // Castle courtyard footprint
      if (Math.abs(wx) < 16.5 && wz > -54 && wz < -26) {
        r = 132;
        g = 126;
        b = 116;
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Draw King's Road & dirt paths
  ctx.strokeStyle = '#c4ab7d';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2.5, size * 0.015);
  ROAD_PATHS.forEach((pts) => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => {
      const [px, py] = worldToCanvas(x, z, size);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  });

  // Draw Stone Bridge crossing
  const [bx1, by1] = worldToCanvas(0, 1.5, size);
  const [bx2, by2] = worldToCanvas(0, 15.5, size);
  ctx.strokeStyle = '#ded4c1';
  ctx.lineWidth = Math.max(4, size * 0.025);
  ctx.beginPath();
  ctx.moveTo(bx1, by1);
  ctx.lineTo(bx2, by2);
  ctx.stroke();

  // Subtle parchment vignette edge
  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18,16,12,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  return c;
}

interface KingdomMinimapProps {
  playerX: number;
  playerZ: number;
  playerFacing: number;
  quest: QuestStep;
  npcs: MapNpcPin[];
  enemies: MapEnemyPin[];
  freeRoam: boolean;
  onExpand: () => void;
}

export function KingdomMinimap({
  playerX,
  playerZ,
  playerFacing,
  quest,
  npcs,
  enemies,
  freeRoam,
  onExpand,
}: KingdomMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const size = 176;

  useEffect(() => {
    if (!baseRef.current) {
      baseRef.current = buildBaseTerrainCanvas(size);
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(baseRef.current, 0, 0);

    // Subtle landmark pips
    ctx.fillStyle = 'rgba(242,236,225,0.68)';
    LANDMARKS.forEach((lm) => {
      const [lx, ly] = worldToCanvas(lm.x, lm.z, size);
      ctx.fillRect(lx - 2, ly - 2, 4, 4);
    });

    // NPC dots
    npcs.forEach((n) => {
      if (n.isQuestTarget) return;
      const [nx, ny] = worldToCanvas(n.x, n.z, size);
      ctx.fillStyle = '#e6decb';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Active enemies (crimson)
    enemies.forEach((e) => {
      const [ex, ey] = worldToCanvas(e.x, e.z, size);
      ctx.fillStyle = e.isBoss ? '#ff4f45' : '#c93a32';
      ctx.beginPath();
      ctx.arc(ex, ey, e.isBoss ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#180c0c';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Quest objective gold diamond
    if (!freeRoam) {
      const [qx, qy] = worldToCanvas(quest.targetPos[0], quest.targetPos[1], size);
      ctx.strokeStyle = '#e8c468';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(qx, qy, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8c468';
      ctx.beginPath();
      ctx.moveTo(qx, qy - 4.5);
      ctx.lineTo(qx + 4.5, qy);
      ctx.lineTo(qx, qy + 4.5);
      ctx.lineTo(qx - 4.5, qy);
      ctx.closePath();
      ctx.fill();
    }

    // Player chevron arrow pointing in playerFacing direction
    const [px, py] = worldToCanvas(playerX, playerZ, size);
    ctx.save();
    ctx.translate(px, py);
    // In Three.js facing 0 = +Z (down on map), facing PI = -Z (up on map)
    const mapAngle = Math.atan2(Math.sin(playerFacing), Math.cos(playerFacing));
    ctx.rotate(-mapAngle + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#101318';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp N compass mark
    ctx.fillStyle = 'rgba(232,196,104,0.92)';
    ctx.font = '600 10px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', size / 2, 12);
  }, [playerX, playerZ, playerFacing, quest, npcs, enemies, freeRoam]);

  return (
    <button
      type="button"
      onClick={onExpand}
      title="Open full Kingdom Map (Tab)"
      className="group relative block overflow-hidden rounded-md border border-[#c9a24b]/50 bg-[#101318]/92 shadow-[0_12px_32px_rgba(0,0,0,0.58)] transition-colors hover:border-[#e6c56e]"
    >
      <canvas ref={canvasRef} width={size} height={size} className="block h-[156px] w-[156px] sm:h-[172px] sm:w-[172px]" />
      <div className="absolute bottom-1.5 right-1.5 rounded bg-[#101318]/85 p-1 text-[#d9b864] opacity-80 transition-opacity group-hover:opacity-100">
        <Maximize2 className="h-3 w-3" />
      </div>
    </button>
  );
}

interface FullKingdomMapModalProps {
  playerX: number;
  playerZ: number;
  playerFacing: number;
  quest: QuestStep;
  npcs: MapNpcPin[];
  enemies: MapEnemyPin[];
  freeRoam: boolean;
  onFastTravel: (x: number, z: number, label: string) => void;
  onClose: () => void;
}

export function FullKingdomMapModal({
  playerX,
  playerZ,
  playerFacing,
  quest,
  npcs,
  enemies,
  freeRoam,
  onFastTravel,
  onClose,
}: FullKingdomMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const size = 480;

  useEffect(() => {
    if (!baseRef.current) {
      baseRef.current = buildBaseTerrainCanvas(size);
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(baseRef.current, 0, 0);

    // Subtle line from player to current objective
    const [px, py] = worldToCanvas(playerX, playerZ, size);
    if (!freeRoam) {
      const [qx, qy] = worldToCanvas(quest.targetPos[0], quest.targetPos[1], size);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(232,196,104,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(qx, qy);
      ctx.stroke();
      ctx.restore();
    }

    // Landmark labels
    ctx.font = '600 11px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    LANDMARKS.forEach((lm) => {
      const [lx, ly] = worldToCanvas(lm.x, lm.z, size);
      ctx.fillStyle = '#f2ece1';
      ctx.strokeStyle = 'rgba(10,12,16,0.88)';
      ctx.lineWidth = 3;
      ctx.strokeText(lm.name, lx, ly - 9);
      ctx.fillText(lm.name, lx, ly - 9);

      ctx.fillStyle = '#c9a24b';
      ctx.fillRect(lx - 3, ly - 3, 6, 6);
    });

    // NPC pins
    npcs.forEach((n) => {
      if (n.isQuestTarget) return;
      const [nx, ny] = worldToCanvas(n.x, n.z, size);
      ctx.fillStyle = '#f2ece1';
      ctx.beginPath();
      ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Enemy pins
    enemies.forEach((e) => {
      const [ex, ey] = worldToCanvas(e.x, e.z, size);
      ctx.fillStyle = '#e04238';
      ctx.beginPath();
      ctx.arc(ex, ey, e.isBoss ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Quest objective
    if (!freeRoam) {
      const [qx, qy] = worldToCanvas(quest.targetPos[0], quest.targetPos[1], size);
      ctx.strokeStyle = '#e8c468';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(qx, qy, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8c468';
      ctx.beginPath();
      ctx.moveTo(qx, qy - 6.5);
      ctx.lineTo(qx + 6.5, qy);
      ctx.lineTo(qx, qy + 6.5);
      ctx.lineTo(qx - 6.5, qy);
      ctx.closePath();
      ctx.fill();
    }

    // Player chevron
    ctx.save();
    ctx.translate(px, py);
    const mapAngle = Math.atan2(Math.sin(playerFacing), Math.cos(playerFacing));
    ctx.rotate(-mapAngle + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#101318';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [playerX, playerZ, playerFacing, quest, npcs, enemies, freeRoam]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0e12]/78 px-4 py-6">
      <div className="animate-fade-in-up flex w-full max-w-4xl flex-col overflow-hidden rounded-md border border-[#c9a24b]/45 bg-[#101318]/96 shadow-[0_28px_85px_rgba(0,0,0,0.82)] md:flex-row">
        <div className="relative flex-1 bg-[#171a18] p-4">
          <canvas
            ref={canvasRef}
            width={size}
            height={size}
            className="mx-auto aspect-square w-full max-w-[480px] rounded border border-[#c9a24b]/35"
          />
        </div>
        <div className="flex w-full flex-col border-t border-white/10 p-6 md:w-72 md:border-l md:border-t-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#f2ece1]">Valley of Aldenmere</h3>
              <p className="text-xs text-[#9d988d]">Select a landmark to travel</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close map"
              className="rounded p-1.5 text-[#9d988d] hover:bg-white/8 hover:text-[#f2ece1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {LANDMARKS.map((lm) => (
              <button
                key={lm.name}
                type="button"
                onClick={() => {
                  onFastTravel(lm.x, lm.z, lm.name);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs text-[#e8e1d3] transition-colors hover:border-[#c9a24b]/60 hover:bg-[#c9a24b]/12"
              >
                <span>{lm.name}</span>
                <Navigation className="h-3 w-3 text-[#c9a24b]" />
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 pt-3 text-[11px] text-[#9d988d]">
            <span>▲ You</span>
            <span className="text-[#e8c468]">◆ Objective</span>
            <span className="text-[#e05b52]">● Enemy</span>
          </div>
        </div>
      </div>
    </div>
  );
}
