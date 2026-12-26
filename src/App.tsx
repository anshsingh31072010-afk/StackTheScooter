import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Coins,
  Flame,
  Home,
  Lock,
  Map,
  Megaphone,
  Palette,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { ROUTE_REGIONS, ROUTES, SCOOTER_THEMES } from './game/scooterData';
import { ScooterEngine } from './game/scooterEngine';
import { GameSnapshot, RouteRegion } from './game/scooterTypes';

type RegionFilter = 'All' | RouteRegion;
type HoldControl = 'leanLeft' | 'leanRight' | 'brake' | 'throttle';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ScooterEngine | null>(null);
  const activeRouteRef = useRef<HTMLButtonElement | null>(null);

  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [routePickerOpen, setRoutePickerOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('All');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ScooterEngine(canvas, (next) => setSnap(next));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (routePickerOpen && activeRouteRef.current) {
      activeRouteRef.current.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  }, [routePickerOpen]);

  const totalCompleted = useMemo(() => {
    if (!snap) return 0;
    return ROUTES.reduce((acc, r) => acc + (snap.progressByRoute[r.id]?.completed ? 1 : 0), 0);
  }, [snap]);

  const totalStars = useMemo(() => {
    if (!snap) return 0;
    return ROUTES.reduce((acc, r) => acc + (snap.progressByRoute[r.id]?.stars || 0), 0);
  }, [snap]);

  const filteredRoutes = useMemo(() => {
    if (regionFilter === 'All') return ROUTES;
    return ROUTES.filter((r) => r.region === regionFilter);
  }, [regionFilter]);

  const holdBind = (control: HoldControl) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      engineRef.current?.setTouchControl(control, true);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      engineRef.current?.setTouchControl(control, false);
    },
    onPointerCancel: () => {
      engineRef.current?.setTouchControl(control, false);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const canRide = Boolean(snap && snap.stackedCount >= snap.minStack);
  const progressPct = snap ? Math.min(100, (snap.distance / snap.totalDistance) * 100) : 0;
  const maxStars = ROUTES.length * 3;
  const currentRouteNum = snap ? String(snap.routeIndex + 1).padStart(2, '0') : '01';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#dff1f5]">
      {/* Full-Viewport Live Illustrated Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full cursor-pointer touch-none" />

      {/* Top-Right Quiet Mute Button */}
      {snap && !routePickerOpen && !garageOpen && (
        <button
          type="button"
          onClick={() => engineRef.current?.toggleMute()}
          aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
          className="fixed right-3 top-3 z-30 rounded-lg border-2 border-[#1f2933] bg-[#fffbf2] p-2.5 text-[#1f2933] shadow-[0_3px_0_#1f2933] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:right-4 sm:top-4"
          style={{
            top: 'max(0.75rem, env(safe-area-inset-top))',
            right: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      )}

      {/* ── TITLE SCREEN ── */}
      {snap?.phase === 'TITLE' && !routePickerOpen && !garageOpen && (
        <div className="pointer-events-none safe-pad-top safe-pad-bottom safe-pad-x fixed inset-0 z-20 flex flex-col items-center justify-between py-6 sm:py-10">
          <div className="pointer-events-auto animate-pop-in px-10 text-center">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#1f2933] drop-shadow-[0_3px_0_#fff8ea] text-balance sm:text-6xl">
              Stack the Scooter
            </h1>
            <p className="mx-auto mt-2 max-w-md text-[13px] font-medium text-[#2c3b49] sm:text-[15px]">
              Pile absurd luggage and passengers onto your scooter, then ride {ROUTES.length} scenic routes without toppling.
            </p>
          </div>

          <div className="pointer-events-auto w-full max-w-md space-y-3 sm:max-w-lg sm:space-y-3.5">
            {/* Compact Difficulty Switch + Total Stars */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] p-1 shadow-[0_3px_0_#1f2933]">
                {(['easy', 'medium'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => engineRef.current?.setDifficulty(d)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      snap.difficulty === d
                        ? 'bg-[#e5483b] text-white'
                        : 'text-[#334155] hover:bg-[#f2e8d5]'
                    }`}
                  >
                    {d === 'easy' ? 'Easy' : 'Medium'}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-2.5 rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-3 py-2 text-xs font-bold text-[#1f2933] shadow-[0_3px_0_#1f2933]">
                <span className="inline-flex items-center gap-1 text-[#b7791f]">
                  <Coins className="h-3.5 w-3.5 text-[#d98218]" />
                  <span className="font-tabular">{snap.coinBank}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#b7791f]">
                  <Star className="h-3.5 w-3.5 fill-[#f2a922] text-[#1f2933]" />
                  <span className="font-tabular">{totalStars}/{maxStars}</span>
                </span>
                {snap.bestStreak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#c9472e]">
                    <Flame className="h-3.5 w-3.5 fill-[#f2a922]" />
                    <span className="font-tabular">{snap.bestStreak}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Selected Route Card + Browse 48 Routes + Garage */}
            <div className="rounded-2xl border-2 border-[#1f2933] bg-[#fffbf2]/95 p-3.5 shadow-[0_4px_0_#1f2933] sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#52606d]">
                    <span className="font-tabular">Route {currentRouteNum}/{ROUTES.length}</span>
                    <span>·</span>
                    <span style={{ color: snap.route.accent }}>{snap.route.region}</span>
                    <span>·</span>
                    <span className="capitalize">{snap.route.difficulty}</span>
                  </div>
                  <div className="font-display mt-0.5 truncate text-lg font-extrabold text-[#1f2933] sm:text-xl">
                    {snap.route.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#1c8a7d]">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-[#d98218]" />
                    <span className="truncate">Goal: {snap.routeGoal.label}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          (snap.progressByRoute[snap.route.id]?.stars || 0) >= s
                            ? 'fill-[#f2a922] text-[#1f2933]'
                            : 'text-[#cbd2d9]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="font-tabular text-[11px] font-semibold text-[#52606d]">
                    {snap.route.distance}m · {snap.route.targetStack}+ items
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startStacking()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#1f2933] bg-[#e5483b] px-4 py-2.5 font-display text-base font-bold text-white shadow-[0_4px_0_#1f2933] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play
                </button>

                <button
                  type="button"
                  onClick={() => setGarageOpen(true)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-white px-3.5 py-2.5 font-display text-sm font-bold text-[#1f2933] shadow-[0_4px_0_#1f2933] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  <Palette className="h-4 w-4 text-[#e5483b]" />
                  Garage
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRegionFilter('All');
                    setRoutePickerOpen(true);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#fff3d6] px-3.5 py-2.5 font-display text-sm font-bold text-[#1f2933] shadow-[0_4px_0_#1f2933] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  <Map className="h-4 w-4" />
                  {ROUTES.length} Routes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SCOOTER GARAGE MODAL ── */}
      {snap && garageOpen && (
        <div className="pointer-events-auto safe-pad-top safe-pad-bottom safe-pad-x fixed inset-0 z-40 flex items-center justify-center bg-[#1f2933]/50">
          <div className="animate-pop-in flex max-h-[86dvh] w-full max-w-lg flex-col rounded-2xl border-3 border-[#1f2933] bg-[#fffbf2] shadow-[0_8px_0_#1f2933]">
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#1f2933]/12 px-4 py-3 sm:px-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#1f2933]">
                  Scooter Garage
                </h2>
                <div className="font-tabular mt-0.5 flex items-center gap-3 text-xs font-semibold text-[#52606d]">
                  <span className="inline-flex items-center gap-1 text-[#b7791f]">
                    <Coins className="h-3.5 w-3.5 text-[#d98218]" /> {snap.coinBank} coins
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#b7791f]">
                    <Star className="h-3.5 w-3.5 fill-[#f2a922] text-[#1f2933]" /> {totalStars} stars
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGarageOpen(false)}
                aria-label="Close garage"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1f2933] bg-[#f7efe0] text-[#1f2933] shadow-[0_2px_0_#1f2933] active:translate-y-0.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="touch-scroll-y grid flex-1 grid-cols-2 gap-2.5 p-3.5 sm:p-4">
              {SCOOTER_THEMES.map((theme) => {
                const owned = snap.unlockedScooters.includes(theme.id);
                const equipped = snap.activeScooterId === theme.id;
                const starsMet = theme.unlockStars !== undefined && totalStars >= theme.unlockStars;
                const canAfford = snap.coinBank >= theme.costCoins || starsMet;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => engineRef.current?.selectOrBuyScooter(theme.id)}
                    className={`flex flex-col justify-between rounded-xl border-2 border-[#1f2933] p-3 text-left transition-all ${
                      equipped
                        ? 'bg-[#fff3d6] shadow-[0_3px_0_#1f2933]'
                        : owned
                          ? 'bg-white hover:bg-[#fffaf0] active:translate-y-0.5'
                          : canAfford
                            ? 'bg-[#eefaf7] shadow-[0_3px_0_#1f2933] active:translate-y-0.5'
                            : 'cursor-not-allowed bg-[#f1f5f9] opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <span
                            className="h-6 w-6 rounded-full border-2 border-[#1f2933]"
                            style={{ backgroundColor: theme.body }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border-2 border-[#1f2933]"
                            style={{ backgroundColor: theme.helmet }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border-2 border-[#1f2933]"
                            style={{ backgroundColor: theme.scarf }}
                          />
                        </div>
                        <span className="text-[10px] font-bold uppercase text-[#52606d]">
                          {theme.tag}
                        </span>
                      </div>
                      <div className="font-display mt-2 text-sm font-bold text-[#1f2933]">
                        {theme.name}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-1 text-[11px] font-bold">
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 text-[#1c8a7d]">
                          <Check className="h-3.5 w-3.5" /> Equipped
                        </span>
                      ) : owned ? (
                        <span className="text-[#334155]">Tap to ride</span>
                      ) : starsMet ? (
                        <span className="text-[#1c8a7d]">Unlock Free ({totalStars}★)!</span>
                      ) : canAfford ? (
                        <span className="inline-flex items-center gap-1 text-[#b7791f]">
                          <Coins className="h-3.5 w-3.5 text-[#d98218]" /> Buy · {theme.costCoins}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#64748b]">
                          <Lock className="h-3 w-3" /> {theme.costCoins}
                          {theme.unlockStars ? ` or ${theme.unlockStars}★` : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── ROUTE ATLAS MODAL (48 ROUTES) ── */}
      {snap && routePickerOpen && (
        <div className="pointer-events-auto safe-pad-top safe-pad-bottom safe-pad-x fixed inset-0 z-40 flex items-center justify-center bg-[#1f2933]/50">
          <div className="animate-pop-in flex max-h-[86dvh] w-full max-w-2xl flex-col rounded-2xl border-3 border-[#1f2933] bg-[#fffbf2] shadow-[0_8px_0_#1f2933]">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#1f2933]/12 px-4 py-3 sm:px-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#1f2933] sm:text-2xl">
                  Route Map ({ROUTES.length})
                </h2>
                <p className="font-tabular text-xs font-semibold text-[#52606d]">
                  {totalCompleted} completed · {totalStars}/{maxStars} stars
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoutePickerOpen(false)}
                aria-label="Close route list"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1f2933] bg-[#f7efe0] text-[#1f2933] shadow-[0_2px_0_#1f2933] active:translate-y-0.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Horizontally Scrollable Region Tabs */}
            <div className="touch-scroll-x flex items-center gap-1.5 border-b-2 border-[#1f2933]/10 px-4 py-2.5 sm:px-5">
              {(['All', ...ROUTE_REGIONS] as RegionFilter[]).map((region) => {
                const active = regionFilter === region;
                const count =
                  region === 'All'
                    ? ROUTES.length
                    : ROUTES.filter((r) => r.region === region).length;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegionFilter(region)}
                    className={`rounded-lg border-2 border-[#1f2933] px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#26a69a] text-white'
                        : 'bg-white text-[#334155] hover:bg-[#f2e8d5]'
                    }`}
                  >
                    {region} <span className="font-tabular opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Route Grid */}
            <div className="touch-scroll-y grid flex-1 grid-cols-2 gap-2.5 p-3.5 sm:grid-cols-3 sm:p-4">
              {filteredRoutes.map((r) => {
                const prog = snap.progressByRoute[r.id];
                const selected = snap.routeIndex === r.id;
                return (
                  <button
                    key={r.id}
                    ref={selected ? activeRouteRef : null}
                    type="button"
                    onClick={() => {
                      if (snap.phase === 'TITLE') {
                        engineRef.current?.setRoute(r.id);
                      } else {
                        engineRef.current?.startStacking(r.id);
                      }
                      setRoutePickerOpen(false);
                    }}
                    className={`flex flex-col justify-between rounded-xl border-2 border-[#1f2933] p-2.5 text-left transition-all active:translate-y-0.5 ${
                      selected
                        ? 'bg-[#fff3d6] shadow-[0_3px_0_#1f2933]'
                        : prog?.completed
                          ? 'bg-[#eefaf7]'
                          : 'bg-white hover:bg-[#fffaf0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase">
                        <span className="font-tabular text-[#52606d]">
                          #{String(r.id + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{
                            backgroundColor: r.difficulty === 'easy' ? '#26a69a' : '#d96b38',
                          }}
                        >
                          {r.difficulty}
                        </span>
                      </div>
                      <div className="font-display mt-1 text-sm font-bold leading-tight text-[#1f2933]">
                        {r.name}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium" style={{ color: r.accent }}>
                        {r.region}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="font-tabular text-[10px] font-semibold text-[#52606d]">
                        {r.distance}m
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3 w-3 ${
                              (prog?.stars || 0) >= s
                                ? 'fill-[#f2a922] text-[#1f2933]'
                                : 'text-[#cbd2d9]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── STACK PHASE HUD ── */}
      {snap?.phase === 'STACK' && !routePickerOpen && (
        <div className="pointer-events-none safe-pad-top safe-pad-bottom safe-pad-x fixed inset-0 z-20 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 pr-12 sm:pr-14">
            <div className="pointer-events-auto flex items-start gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.backToTitle()}
                aria-label="Back to routes"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] text-[#1f2933] shadow-[0_3px_0_#1f2933] active:translate-y-0.5"
              >
                <Home className="h-4 w-4" />
              </button>
              <div className="rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-3 py-1.5 shadow-[0_3px_0_#1f2933] sm:px-4 sm:py-2">
                <div className="max-w-[165px] truncate text-[10px] font-semibold text-[#52606d] sm:max-w-none sm:text-[11px]">
                  #{currentRouteNum} {snap.route.name} · {snap.difficulty === 'easy' ? 'Easy' : 'Medium'}
                </div>
                <div className="font-tabular text-sm font-bold text-[#1f2933] sm:text-lg">
                  {snap.stackedCount}/{snap.targetStack} stacked
                  <span className="ml-1.5 text-[10px] font-medium text-[#52606d] sm:text-xs">
                    (min {snap.minStack})
                  </span>
                </div>
              </div>
            </div>

            {snap.nextCargo && (
              <div className="hidden rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-3.5 py-2 text-right shadow-[0_3px_0_#1f2933] sm:block">
                <div className="text-[11px] font-semibold text-[#52606d]">Dropping Next</div>
                <div className="font-display text-base font-bold text-[#1f2933]">
                  {snap.nextCargo.name}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-2 pb-1 sm:gap-2.5 sm:pb-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {snap.stackCombo >= 1 && (
                <div className="animate-pop-in inline-flex items-center gap-1 rounded-lg border-2 border-[#1f2933] bg-[#f2a922] px-3 py-1 text-xs font-extrabold text-[#1f2933] shadow-[0_2px_0_#1f2933]">
                  <Flame className="h-3.5 w-3.5 fill-[#e5483b] text-[#1f2933]" />
                  Streak x{snap.stackCombo}
                </div>
              )}
              {snap.lastQuip && (
                <div className="animate-pop-in rounded-lg border-2 border-[#1f2933] bg-[#fff7dc] px-3.5 py-1 text-xs font-semibold text-[#1f2933] sm:px-4 sm:py-1.5 sm:text-sm">
                  {snap.lastQuip}
                </div>
              )}
            </div>

            <div className="pointer-events-auto flex w-full max-w-sm items-center justify-center gap-2.5 sm:w-auto sm:max-w-none sm:gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.dropActiveCargo()}
                className="min-h-[52px] flex-1 rounded-xl border-2 border-[#1f2933] bg-[#f2a922] px-5 py-3 font-display text-base font-bold text-[#1f2933] shadow-[0_4px_0_#1f2933] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap sm:flex-initial sm:px-7"
              >
                Drop Item
              </button>

              <button
                type="button"
                disabled={!canRide}
                onClick={() => engineRef.current?.startRide()}
                className={`inline-flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2933] px-5 py-3 font-display text-base font-bold shadow-[0_4px_0_#1f2933] transition-all whitespace-nowrap sm:flex-initial sm:px-7 ${
                  canRide
                    ? 'bg-[#26a69a] text-white hover:-translate-y-0.5 active:translate-y-0.5'
                    : 'cursor-not-allowed bg-[#e4e7eb] text-[#7b8794] shadow-none'
                }`}
              >
                Ride Now
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[11px] font-medium text-[#1f2933]/80 sm:text-xs">
              <span className="sm:hidden">Drag to aim & release · Hit center for streaks!</span>
              <span className="hidden sm:inline">Click or Space to drop · Hit dead-center for PERFECT! streaks</span>
            </p>
          </div>
        </div>
      )}

      {/* ── RIDE PHASE HUD ── */}
      {snap?.phase === 'RIDE' && !routePickerOpen && (
        <div className="pointer-events-none safe-pad-top safe-pad-bottom safe-pad-x fixed inset-0 z-20 flex flex-col justify-between">
          <div className="space-y-2 pr-12 sm:pr-14">
            {/* Top Compact Meters */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.backToTitle()}
                  aria-label="Back to routes"
                  className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] text-[#1f2933] shadow-[0_3px_0_#1f2933] active:translate-y-0.5 sm:h-11 sm:w-11"
                >
                  <Home className="h-4 w-4" />
                </button>
                <div className="w-36 rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-3 py-1.5 shadow-[0_3px_0_#1f2933] sm:w-56 sm:px-4 sm:py-2">
                  <div className="flex items-baseline justify-between text-[11px] font-bold text-[#1f2933] sm:text-xs">
                    <span>Balance</span>
                    <span
                      className={
                        snap.balanceLabel === 'Tipping!'
                          ? 'text-[#e5483b]'
                          : snap.balanceLabel === 'Wobbly'
                            ? 'text-[#d98218]'
                            : 'text-[#1c8a7d]'
                      }
                    >
                      {snap.balanceLabel}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#1f2933]/25 bg-[#e4e7eb] sm:mt-1.5 sm:h-2.5">
                    <div
                      className={`h-full transition-all duration-75 ${
                        snap.balanceLabel === 'Tipping!'
                          ? 'bg-[#e5483b]'
                          : snap.balanceLabel === 'Wobbly'
                            ? 'bg-[#f2a922]'
                            : 'bg-[#26a69a]'
                      }`}
                      style={{ width: `${Math.round(snap.balanceRatio * 100)}%` }}
                    />
                  </div>
                  <div className="font-tabular mt-1 flex items-center justify-between text-[10px] font-semibold text-[#52606d] sm:text-[11px]">
                    <span>x{snap.stackedCount}</span>
                    <span>{snap.speedKmh} km/h</span>
                  </div>
                </div>
              </div>

              {/* Desktop Route Progress Bar */}
              <div className="hidden min-w-[200px] max-w-sm flex-1 rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-4 py-2 shadow-[0_3px_0_#1f2933] sm:block">
                <div className="flex items-baseline justify-between gap-2 text-xs font-bold text-[#1f2933]">
                  <span className="truncate">#{currentRouteNum} {snap.route.name}</span>
                  <span className="font-tabular shrink-0">
                    {snap.distance} / {snap.totalDistance}m
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#1f2933]/25 bg-[#e4e7eb]">
                  <div
                    className={`h-full transition-all duration-100 ${snap.boostActive ? 'bg-[#f2a922]' : 'bg-[#38b2a6]'}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span className={snap.goalDone ? 'text-[#1c8a7d]' : 'text-[#52606d]'}>
                    {snap.goalDone ? '✓ Goal complete!' : `Goal: ${snap.routeGoal.label}`}
                  </span>
                  {Math.abs(snap.windStrength) > 0.2 && (
                    <span className="inline-flex items-center gap-0.5 text-[#2e86ab]">
                      <Wind className="h-3 w-3" /> {snap.windStrength > 0 ? '→' : '←'}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-3 py-1.5 text-right shadow-[0_3px_0_#1f2933] sm:px-4 sm:py-2">
                <div className="text-[10px] font-semibold text-[#52606d] sm:text-[11px]">Score</div>
                <div className="font-tabular text-sm font-bold text-[#1f2933] sm:text-lg">{snap.score}</div>
              </div>
            </div>

            {/* Mobile Inline Route Progress Strip */}
            <div className="rounded-lg border-2 border-[#1f2933] bg-[#fffbf2]/95 px-2.5 py-1 shadow-[0_2px_0_#1f2933] sm:hidden">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#1f2933]">
                <span className="truncate">
                  {snap.goalDone ? '✓ ' : ''}{snap.routeGoal.label}
                </span>
                <span className="font-tabular inline-flex shrink-0 items-center gap-1">
                  {Math.abs(snap.windStrength) > 0.2 && (
                    <Wind className="h-3 w-3 text-[#2e86ab]" />
                  )}
                  {snap.distance}/{snap.totalDistance}m
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full border border-[#1f2933]/20 bg-[#e4e7eb]">
                <div
                  className={`h-full transition-all duration-100 ${snap.boostActive ? 'bg-[#f2a922]' : 'bg-[#38b2a6]'}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bottom Multi-Touch Thumb Controls */}
          <div className="pointer-events-auto flex items-end justify-between gap-2 pb-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                {...holdBind('leanLeft')}
                className="flex h-14 w-14 touch-none items-center justify-center rounded-2xl border-2 border-[#1f2933] bg-[#fffbf2] text-[#1f2933] shadow-[0_4px_0_#1f2933] active:translate-y-0.5 sm:h-12 sm:w-12 sm:rounded-xl sm:shadow-[0_3px_0_#1f2933]"
                aria-label="Lean Back"
              >
                <ArrowLeft className="h-6 w-6 sm:h-5 sm:w-5" />
              </button>
              <button
                type="button"
                {...holdBind('leanRight')}
                className="flex h-14 w-14 touch-none items-center justify-center rounded-2xl border-2 border-[#1f2933] bg-[#fffbf2] text-[#1f2933] shadow-[0_4px_0_#1f2933] active:translate-y-0.5 sm:h-12 sm:w-12 sm:rounded-xl sm:shadow-[0_3px_0_#1f2933]"
                aria-label="Lean Forward"
              >
                <ArrowRight className="h-6 w-6 sm:h-5 sm:w-5" />
              </button>
            </div>

            <div className="hidden text-xs font-semibold text-[#1f2933]/85 md:block">
              A / D lean · W gas · S brake · Space horn
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.honkHorn()}
                aria-label="Honk Horn"
                className="flex h-14 touch-none items-center justify-center gap-1 rounded-2xl border-2 border-[#1f2933] bg-[#f2a922] px-3 text-xs font-bold text-[#1f2933] shadow-[0_4px_0_#1f2933] active:translate-y-0.5 whitespace-nowrap shrink-0 sm:h-12 sm:rounded-xl sm:px-4 sm:shadow-[0_3px_0_#1f2933]"
              >
                <Megaphone className="h-4 w-4" />
                <span className="hidden sm:inline">Horn</span>
              </button>
              <button
                type="button"
                {...holdBind('brake')}
                className="h-14 touch-none rounded-2xl border-2 border-[#1f2933] bg-[#e5483b] px-4 text-xs font-bold text-white shadow-[0_4px_0_#1f2933] active:translate-y-0.5 whitespace-nowrap shrink-0 sm:h-12 sm:rounded-xl sm:shadow-[0_3px_0_#1f2933]"
              >
                Brake
              </button>
              <button
                type="button"
                {...holdBind('throttle')}
                className="h-14 touch-none rounded-2xl border-2 border-[#1f2933] bg-[#26a69a] px-5 text-xs font-bold text-white shadow-[0_4px_0_#1f2933] active:translate-y-0.5 whitespace-nowrap shrink-0 sm:h-12 sm:rounded-xl sm:px-4 sm:shadow-[0_3px_0_#1f2933]"
              >
                Gas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── VICTORY MODAL ── */}
      {snap?.phase === 'VICTORY' && !routePickerOpen && !garageOpen && (
        <div className="pointer-events-auto safe-pad-x fixed inset-0 z-30 flex items-center justify-center bg-[#1f2933]/45">
          <div className="animate-pop-in w-full max-w-md rounded-2xl border-3 border-[#1f2933] bg-[#fffbf2] p-6 text-center shadow-[0_8px_0_#1f2933] sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#26a69a]">
              Route {currentRouteNum}/{ROUTES.length} Delivered!
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-[#1f2933] sm:text-3xl">
              {snap.route.name}
            </h2>

            <div className="mt-4 flex justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-9 w-9 ${
                    snap.starsEarned >= s
                      ? 'fill-[#f2a922] text-[#1f2933]'
                      : 'text-[#cbd2d9]'
                  }`}
                />
              ))}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#1f2933]/15 py-4">
              <div>
                <div className="text-[11px] text-[#52606d]">Score</div>
                <div className="font-tabular text-lg font-bold text-[#1f2933]">{snap.score}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#52606d]">Saved</div>
                <div className="font-tabular text-lg font-bold text-[#1f2933]">
                  {snap.stackedCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#52606d]">Banked</div>
                <div className="font-tabular text-lg font-bold text-[#d98218]">
                  +{snap.coins * 5 + snap.starsEarned * 15 + (snap.goalDone ? 30 : 0)}
                </div>
              </div>
            </div>

            {snap.goalDone && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#eefaf7] px-3 py-1 text-xs font-bold text-[#1c8a7d]">
                <Trophy className="h-3.5 w-3.5 text-[#d98218]" />
                Goal Complete: {snap.routeGoal.label} (+250)
              </div>
            )}

            {snap.newUnlockName && (
              <button
                type="button"
                onClick={() => setGarageOpen(true)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#fff3d6] px-3 py-2 text-xs font-extrabold text-[#1f2933] shadow-[0_2px_0_#1f2933]"
              >
                <Palette className="h-4 w-4 text-[#e5483b]" />
                New Scooter Ready: {snap.newUnlockName} — Open Garage!
              </button>
            )}

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.nextRoute()}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#26a69a] px-6 py-2.5 font-display text-sm font-bold text-white shadow-[0_3px_0_#1f2933] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                Next Route
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startStacking()}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#f2a922] px-5 py-2.5 font-display text-sm font-bold text-[#1f2933] shadow-[0_3px_0_#1f2933] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                Replay
              </button>
              <button
                type="button"
                onClick={() => setRoutePickerOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#1f2933] shadow-[0_3px_0_#1f2933] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <Map className="h-4 w-4" />
                Routes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TOPPLED MODAL ── */}
      {snap?.phase === 'TOPPLED' && !routePickerOpen && (
        <div className="pointer-events-auto safe-pad-x fixed inset-0 z-30 flex items-center justify-center bg-[#1f2933]/48">
          <div className="animate-pop-in w-full max-w-md rounded-2xl border-3 border-[#1f2933] bg-[#fffbf2] p-6 text-center shadow-[0_8px_0_#1f2933] sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#e5483b]">
              Route {currentRouteNum}/{ROUTES.length} · Cargo Tumbled
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-[#1f2933] sm:text-3xl">
              Oops, Toppled!
            </h2>
            <p className="mt-2 text-sm text-[#52606d]">
              {snap.toppleReason || 'That bump got the best of the stack!'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#1f2933]/15 py-4">
              <div>
                <div className="text-[11px] text-[#52606d]">Distance</div>
                <div className="font-tabular text-lg font-bold text-[#1f2933]">
                  {snap.distance} / {snap.totalDistance}m
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#52606d]">Score</div>
                <div className="font-tabular text-lg font-bold text-[#1f2933]">{snap.score}</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.startStacking()}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#e5483b] px-6 py-2.5 font-display text-sm font-bold text-white shadow-[0_3px_0_#1f2933] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                Try Again
              </button>
              <button
                type="button"
                onClick={() => setRoutePickerOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#1f2933] bg-[#fffbf2] px-5 py-2.5 font-display text-sm font-bold text-[#1f2933] shadow-[0_3px_0_#1f2933] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <Map className="h-4 w-4" />
                Routes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
