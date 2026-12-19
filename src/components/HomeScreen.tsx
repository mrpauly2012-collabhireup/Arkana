import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Download,
  Flame,
  Gem,
  HardDriveDownload,
  Home,
  Map,
  Settings,
  Smartphone,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { OfflineManagerState } from '../game/offlineManager';
import { sound } from '../game/sound';
import { STORY_BATTLES } from '../game/storyCampaign';
import { PlayerProgress } from '../game/types';
import { ArkanaEmblemLogo } from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface HomeScreenProps {
  progress: PlayerProgress;
  offline: OfflineManagerState;
  onPlayBattle: () => void;
  onOpenStoryMode: () => void;
  onOpenArena: () => void;
  onOpenCollection: () => void;
  onOpenSettings: () => void;
}

/**
 * ARKANA royal fantasy home screen.
 * Uses the live 54-unit roster for its character showcase and keeps the
 * existing app navigation, settings and offline-install behaviour.
 */
const SHOWCASE_UNITS = [
  { id: 'pack_fox-rogue', name: 'Fox Rogue' },
  { id: 'pack_teapot-wizard', name: 'Teapot Wizard' },
  { id: 'pack_crystal-golem', name: 'Crystal Golem' },
  { id: 'pack_king-toad', name: 'King Toad' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  offline,
  onPlayBattle,
  onOpenStoryMode,
  onOpenArena,
  onOpenCollection,
  onOpenSettings,
}) => {
  const [heroIdx, setHeroIdx] = useState(1);
  const [heroAction, setHeroAction] = useState<'idle' | 'attack'>('idle');
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  const xpNeeded = Math.max(1, progress.level * 150);
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));
  const initials = progress.playerName.trim().slice(0, 1).toUpperCase() || 'A';
  const selectedUnit = SHOWCASE_UNITS[heroIdx];

  const handleDownloadClick = async () => {
    sound.playClick();
    setInstallNotice(null);
    if (offline.isInstallable) {
      const accepted = await offline.installApp();
      if (accepted) {
        setInstallNotice('Arkana installed. Launch it from your home screen.');
        return;
      }
    }
    setDownloadModalOpen(true);
  };

  const handleShowcaseTap = (index: number) => {
    sound.playClick();
    setHeroIdx(index);
    setHeroAction('attack');
    window.setTimeout(() => setHeroAction('idle'), 340);
  };

  const handleOpen = (action: () => void) => {
    sound.playClick();
    action();
  };

  return (
    <div className="arkana-home-screen relative flex h-dvh w-full justify-center overflow-hidden bg-[#08091f] text-white">
      {/* Scenic full-screen artwork with a softened desktop surround. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/assets/arkana-ui/royal-castle.webp"
          alt=""
          className="h-full w-full scale-110 object-cover object-center opacity-80 blur-2xl"
        />
        <div className="absolute inset-0 bg-[#08091f]/70" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(121,66,231,0.40),transparent_58%),linear-gradient(180deg,rgba(8,9,31,0.24),rgba(8,9,31,0.88))]" />
      </div>

      <div className="relative z-10 flex h-full w-full max-w-[480px] flex-col overflow-hidden border-x border-[#e9bd5b]/20 shadow-[0_0_70px_rgba(3,4,20,0.85)]">
        {/* Full-bleed castle scene. The characters are real roster sprites, not baked-in placeholders. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#10133d]">
          <img
            src="/assets/arkana-ui/royal-castle.webp"
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090c2d]/55 via-[#17134a]/15 to-[#08091f]/95" />
          <div className="absolute inset-x-0 top-0 h-[30%] bg-[radial-gradient(ellipse_at_50%_0%,rgba(154,91,255,0.45),transparent_68%)]" />
          <div className="absolute inset-x-0 bottom-[16%] h-[38%] bg-gradient-to-t from-[#090b29]/80 via-[#0c1036]/25 to-transparent" />
          <span className="arkana-home-mote left-[13%] top-[25%]" />
          <span className="arkana-home-mote left-[77%] top-[20%] delay-700" />
          <span className="arkana-home-mote left-[22%] top-[46%] delay-300" />
          <span className="arkana-home-mote left-[87%] top-[42%] delay-1000" />
        </div>

        {/* Commander identity, resources and settings. */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-1.5 px-2.5 pb-1 pt-[max(0.65rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={() => handleOpen(onOpenSettings)}
            aria-label="Open commander profile and settings"
            className="arkana-home-hud flex min-w-0 max-w-[42%] items-center gap-2 rounded-full py-1 pl-1 pr-3 text-left"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#fff0a0] bg-gradient-to-br from-[#a878ff] via-[#6336c9] to-[#241251] text-lg font-black text-white shadow-[0_2px_0_#1a0d39,0_0_12px_rgba(177,121,255,0.45)]">
              {initials}
              <span className="absolute -bottom-1 -left-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#25103e] bg-gradient-to-b from-[#fff08c] to-[#d28a17] text-[#381b57]">
                <Trophy className="h-2.5 w-2.5" />
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="rounded-full border border-[#e9c6ff]/50 bg-[#7f39c7] px-1.5 py-[1px] text-[9px] font-extrabold leading-tight text-white">
                  LV. {progress.level}
                </span>
                <span className="truncate text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#e7d8ff]">
                  Commander
                </span>
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-black leading-tight text-white [text-shadow:0_1px_2px_#14092b]">
                {progress.playerName}
              </span>
              <span className="mt-1 block h-[5px] w-full overflow-hidden rounded-full border border-[#7964bb] bg-[#080b26]">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-[#ffad23] via-[#ffe66a] to-[#fff4b0] shadow-[0_0_7px_#ffd447]"
                  style={{ width: xpPct + '%' }}
                />
              </span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <div className="arkana-home-resource">
              <Coins className="h-4 w-4 shrink-0 text-[#ffd447] drop-shadow-[0_1px_2px_#4b2600]" />
              <span>{progress.gold.toLocaleString()}</span>
            </div>
            <div className="arkana-home-resource">
              <Gem className="h-4 w-4 shrink-0 text-[#73d8ff] drop-shadow-[0_1px_2px_#082c63]" />
              <span>{progress.gems.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleDownloadClick()}
              aria-label={offline.isStandalone ? 'App installed' : 'Install or download Arkana'}
              className="arkana-home-round-button"
            >
              {offline.isStandalone ? (
                <CheckCircle2 className="h-4 w-4 text-[#8cff9a]" />
              ) : (
                <Download className="h-4 w-4 text-[#fff0a8]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleOpen(onOpenSettings)}
              aria-label="Settings"
              className="arkana-home-round-button"
            >
              <Settings className="h-4 w-4 text-white" />
            </button>
          </div>
        </header>

        <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-3 text-center">
          <div className="mb-1 w-full shrink-0 drop-shadow-[0_8px_18px_rgba(11,5,34,0.72)]">
            <ArkanaEmblemLogo />
          </div>
          <p className="mb-0.5 shrink-0 text-[9px] font-extrabold uppercase tracking-[0.32em] text-[#f7dcff] [text-shadow:0_2px_4px_#14092b]">
            The realms await
          </p>

          {/* Four selectable live roster portraits with no badge frames or character cards. */}
          <div className="relative flex h-[min(34vh,248px)] min-h-[150px] w-full max-w-[445px] shrink-0 items-end justify-center px-1">
            <div
              aria-hidden="true"
              className="absolute bottom-2 left-[5%] right-[5%] h-7 rounded-[50%] bg-[#a974ff]/25 blur-xl"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-1 left-[9%] right-[9%] h-3 rounded-[50%] border border-[#ffda75]/55 bg-gradient-to-r from-transparent via-[#f3c65e]/30 to-transparent shadow-[0_0_22px_rgba(200,143,255,0.45)]"
            />
            <div className="relative z-10 flex h-full w-full items-end justify-center gap-0">
              {SHOWCASE_UNITS.map((unit, index) => (
                <button
                  type="button"
                  key={unit.id}
                  onClick={() => handleShowcaseTap(index)}
                  aria-label={'Feature ' + unit.name}
                  className={
                    'relative flex h-full min-w-0 flex-1 items-end justify-center transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-[#ffe47b] ' +
                    (index === heroIdx ? 'z-20 -translate-y-1 scale-[1.08]' : 'z-10 opacity-95')
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      'pointer-events-none absolute bottom-5 h-14 w-14 rounded-full blur-2xl transition-opacity ' +
                      (index === heroIdx ? 'bg-[#bb7cff]/50 opacity-100' : 'bg-[#4aa9ff]/20 opacity-55')
                    }
                  />
                  <UnitPortrait
                    characterId={unit.id}
                    evoLevel={1}
                    size={116}
                    animate
                    animState={index === heroIdx ? heroAction : 'idle'}
                    responsiveClassName="relative z-10 h-full w-full object-contain drop-shadow-[0_7px_10px_rgba(4,4,20,0.78)]"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-0.5 flex shrink-0 items-center gap-2 rounded-full border border-[#efc76a]/65 bg-[#100d36]/80 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#f9e7bd] shadow-[0_3px_9px_rgba(4,4,20,0.45)] backdrop-blur-md">
            <Sparkles className="h-3 w-3 text-[#d8a4ff]" />
            54 standard units · Ready to command
            <Sparkles className="h-3 w-3 text-[#d8a4ff]" />
          </div>

          {installNotice && (
            <div className="mt-2 max-w-[92%] rounded-xl border border-[#8ff0b4]/60 bg-[#123e3c]/90 px-3 py-1.5 text-[10px] font-bold text-[#e4ffed] shadow-lg">
              {installNotice}
            </div>
          )}

          <div className="mt-auto w-full shrink-0 pb-2 pt-3">
            {/* Four working shortcuts; each connects to an existing game screen. */}
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => handleOpen(onOpenStoryMode)}
                className="arkana-home-action"
              >
                <BookOpen className="h-5 w-5 text-[#ffe08a]" />
                <span>Story</span>
                <small>{progress.story.completedBattleIds.length}/{STORY_BATTLES.length}</small>
              </button>
              <button
                type="button"
                onClick={() => handleOpen(onOpenArena)}
                className="arkana-home-action"
              >
                <Flame className="h-5 w-5 text-[#ffae7a]" />
                <span>Arena</span>
                <small>
                  {progress.arena.bestEndlessWave > 0
                    ? 'Best ' + progress.arena.bestEndlessWave
                    : 'Battle modes'}
                </small>
              </button>
              <button
                type="button"
                onClick={() => handleOpen(onOpenCollection)}
                className="arkana-home-action"
              >
                <Users className="h-5 w-5 text-[#a6dfff]" />
                <span>Heroes</span>
                <small>Collection</small>
              </button>
              <button
                type="button"
                onClick={() => handleOpen(onPlayBattle)}
                className="arkana-home-action arkana-home-action-gold"
              >
                <Swords className="h-5 w-5 text-[#fff1a9]" />
                <span>Battle</span>
                <small>Play now</small>
              </button>
            </div>
          </div>
        </main>

        {/* Sculpted gold-trimmed navigation dock. Only routes that already exist are enabled. */}
        <footer className="relative z-20 shrink-0 px-2.5 pb-safe pt-1.5">
          <nav
            aria-label="Main navigation"
            className="arkana-home-dock grid grid-cols-5 items-end gap-0.5 rounded-t-[25px] rounded-b-[18px] px-1 pb-2 pt-2"
          >
            <button type="button" onClick={() => handleOpen(onOpenCollection)} className="arkana-home-nav-item">
              <BookOpen className="h-5 w-5" />
              <span>Heroes</span>
            </button>
            <button type="button" onClick={() => handleOpen(onOpenArena)} className="arkana-home-nav-item">
              <Flame className="h-5 w-5" />
              <span>Arena</span>
            </button>
            <span aria-current="page" className="arkana-home-nav-home">
              <span className="arkana-home-nav-home-icon">
                <Home className="h-7 w-7 fill-current" />
              </span>
              <span>Home</span>
            </span>
            <button type="button" onClick={() => handleOpen(onOpenStoryMode)} className="arkana-home-nav-item">
              <Map className="h-5 w-5" />
              <span>Stages</span>
            </button>
            <button type="button" onClick={() => handleOpen(onPlayBattle)} className="arkana-home-nav-item">
              <Swords className="h-5 w-5" />
              <span>Battle</span>
            </button>
          </nav>
        </footer>
      </div>

      {/* Existing install and offline-cache controls, restyled to match the new interface. */}
      {downloadModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#07091f]/85 p-4 backdrop-blur-md"
          onClick={() => setDownloadModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="arkana-install-title"
            className="w-full max-w-md overflow-hidden rounded-[26px] border-[2.5px] border-[#e8bd62] bg-gradient-to-b from-[#29205f] via-[#171745] to-[#0b0d2b] text-white shadow-[0_8px_0_#09091e,0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,240,180,0.35)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e8bd62]/45 bg-gradient-to-r from-[#6c35cb] via-[#49248f] to-[#29175c] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f7dc88]/70 bg-[#150e3c]/60">
                  <Smartphone className="h-5 w-5 text-[#ffe18a]" />
                </span>
                <span>
                  <span id="arkana-install-title" className="block text-sm font-black">Install ARKANA</span>
                  <span className="block text-[10px] font-semibold text-[#e2d6ff]">Play your realms on the go</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDownloadModalOpen(false);
                }}
                aria-label="Close install dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0c0d30]/65"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <section className="arkana-home-modal-panel">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#ffe18a]">Install as an app</span>
                  {offline.isStandalone && <CheckCircle2 className="h-4 w-4 text-[#8dffa2]" />}
                </div>
                {offline.isStandalone ? (
                  <p className="text-xs leading-relaxed text-[#e8e2ff]">ARKANA is installed and running in standalone app mode.</p>
                ) : offline.isInstallable ? (
                  <>
                    <p className="mb-3 text-xs leading-relaxed text-[#e8e2ff]">Add ARKANA to your home screen for a fullscreen launch.</p>
                    <button
                      type="button"
                      onClick={async () => {
                        sound.playClick();
                        const accepted = await offline.installApp();
                        if (accepted) {
                          setDownloadModalOpen(false);
                          setInstallNotice('Arkana installed. Launch it from your home screen.');
                        }
                      }}
                      className="arkana-home-modal-button"
                    >
                      <Download className="h-4 w-4" /> Install App
                    </button>
                  </>
                ) : offline.isIOS ? (
                  <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-[#e8e2ff]">
                    <li>Tap Share in Safari.</li>
                    <li>Select Add to Home Screen.</li>
                    <li>Tap Add to finish.</li>
                  </ol>
                ) : (
                  <div className="text-xs leading-relaxed text-[#e8e2ff]">
                    <p>Open your browser menu and choose Install App or Add to Home Screen.</p>
                    {offline.inIframe && offline.environmentNote && (
                      <p className="mt-2 rounded-lg border border-[#e8bd62]/35 bg-[#100e36] p-2 text-[10px] text-[#ffe6a9]">{offline.environmentNote}</p>
                    )}
                  </div>
                )}
              </section>

              <section className="arkana-home-modal-panel">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#ffe18a]">
                    <HardDriveDownload className="h-4 w-4" /> Offline game package
                  </span>
                  <span className="rounded-full border border-[#e8bd62]/40 bg-[#0c0d30] px-2 py-0.5 text-[9px] font-extrabold text-[#e9ddff]">
                    {offline.status === 'ready'
                      ? 'READY'
                      : offline.status === 'downloading'
                        ? offline.progressPct + '%'
                        : 'NOT CACHED'}
                  </span>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-[#e8e2ff]">{offline.statusMessage}</p>
                {offline.status === 'downloading' && (
                  <div className="mb-3 h-2 overflow-hidden rounded-full border border-[#8d7ac2] bg-[#080a25]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#42c7ff] to-[#67e75c]" style={{ width: Math.max(8, offline.progressPct) + '%' }} />
                  </div>
                )}
                <button
                  type="button"
                  disabled={offline.status === 'downloading' || !offline.isOnline}
                  onClick={() => {
                    sound.playClick();
                    void offline.downloadForOffline();
                  }}
                  className="arkana-home-modal-button arkana-home-modal-button-green disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <HardDriveDownload className="h-4 w-4" />
                  {offline.status === 'downloading'
                    ? 'Downloading ' + offline.progressPct + '%'
                    : offline.status === 'ready'
                      ? 'Refresh Offline Package'
                      : 'Download for Offline Play'}
                </button>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
