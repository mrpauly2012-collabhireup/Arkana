import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type BattleCountdownPhase = '3' | '2' | '1' | 'FIGHT!' | null;

interface BattleCountdownOverlayProps {
  phase: BattleCountdownPhase;
}

const SPARK_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

/**
 * High-impact fantasy battle introduction overlay (3 -> 2 -> 1 -> FIGHT!).
 * Strictly pointer-events-none so it never blocks controls or combat simulation.
 */
export const BattleCountdownOverlay: React.FC<BattleCountdownOverlayProps> = ({ phase }) => {
  const isFight = phase === 'FIGHT!';

  return (
    <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden flex items-center justify-center">
      <AnimatePresence mode="wait">
        {phase && (
          <motion.div
            key={phase}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: isFight ? 0.2 : 0.1 } }}
            className="relative w-full h-full flex items-center justify-center"
          >
            {/* FIGHT! Screen-wide golden impact flash */}
            {isFight && (
              <motion.div
                initial={{ opacity: 0.5 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="absolute inset-0 bg-gradient-to-b from-amber-200 via-yellow-100 to-orange-300"
              />
            )}

            {/* Expanding Shockwave Ring */}
            <motion.div
              initial={{ scale: 0.25, opacity: 0.95 }}
              animate={{ scale: isFight ? 3.2 : 2.15, opacity: 0 }}
              transition={{ duration: isFight ? 0.56 : 0.46, ease: 'easeOut' }}
              className={`absolute rounded-full border-[5px] sm:border-[7px] ${
                isFight
                  ? 'w-36 h-36 sm:w-48 sm:h-48 border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.95)]'
                  : 'w-28 h-28 sm:w-36 sm:h-36 border-yellow-200/90 shadow-[0_0_24px_rgba(253,224,71,0.8)]'
              }`}
            />

            {/* Secondary crimson-gold burst ring + starburst rays for FIGHT! */}
            {isFight && (
              <>
                <motion.div
                  initial={{ scale: 0.3, opacity: 0.9 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  transition={{ duration: 0.48, delay: 0.04, ease: 'easeOut' }}
                  className="absolute w-32 h-32 sm:w-44 sm:h-44 rounded-full border-[4px] border-orange-500 shadow-[0_0_32px_rgba(249,115,22,0.9)]"
                />

                {/* Radial burst sparks */}
                {SPARK_ANGLES.map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const dist = idx % 2 === 0 ? 150 : 112;
                  const tx = Math.cos(rad) * dist;
                  const ty = Math.sin(rad) * dist;
                  return (
                    <motion.span
                      key={deg}
                      initial={{ x: 0, y: 0, scale: 1.2, opacity: 1, rotate: deg }}
                      animate={{ x: tx, y: ty, scale: 0.15, opacity: 0, rotate: deg }}
                      transition={{ duration: 0.46, ease: 'easeOut' }}
                      className={`absolute rounded-full ${
                        idx % 2 === 0
                          ? 'w-5 h-1.5 sm:w-7 sm:h-2 bg-gradient-to-r from-yellow-200 to-amber-400 shadow-[0_0_12px_#fde047]'
                          : 'w-3.5 h-1.5 sm:w-5 sm:h-2 bg-gradient-to-r from-orange-400 to-rose-500 shadow-[0_0_10px_#fb923c]'
                      }`}
                    />
                  );
                })}
              </>
            )}

            {/* Central Dramatic Aura Glow */}
            <motion.div
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{
                scale: isFight ? [0.5, 1.5, 1.2] : [0.5, 1.25, 1.0],
                opacity: isFight ? [0.95, 0.8, 0] : [0.85, 0.5, 0],
              }}
              transition={{ duration: isFight ? 0.56 : 0.5, ease: 'easeOut' }}
              className={`absolute rounded-full blur-2xl ${
                isFight
                  ? 'w-64 h-40 sm:w-96 sm:h-52 bg-gradient-to-r from-orange-500/80 via-amber-300/90 to-rose-500/80'
                  : 'w-40 h-40 sm:w-56 sm:h-56 bg-amber-300/75'
              }`}
            />

            {/* Main Bold Fantasy Typography with Impact Scale-Up & Slight Shake */}
            {isFight ? (
              <motion.div
                initial={{ scale: 0.3, opacity: 0, rotate: -7 }}
                animate={{
                  scale: [0.3, 1.32, 0.96, 1.06, 1.0],
                  opacity: [0, 1, 1, 1, 1],
                  x: [0, -10, 9, -6, 4, 0],
                  y: [0, 6, -5, 3, -2, 0],
                  rotate: [-7, 4, -3, 1.5, 0],
                }}
                exit={{ scale: 1.35, opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } }}
                transition={{
                  duration: 0.42,
                  times: [0, 0.32, 0.55, 0.78, 1],
                  ease: 'easeOut',
                }}
                className="relative flex flex-col items-center justify-center px-4 text-center"
              >
                <span
                  className="font-display font-extrabold italic tracking-wider uppercase select-none leading-none text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-orange-500"
                  style={{
                    fontSize: 'clamp(4rem, 17vw, 7.5rem)',
                    WebkitTextStroke: '3px #451a03',
                    filter:
                      'drop-shadow(0 6px 0 #451a03) drop-shadow(0 0 26px rgba(251, 146, 60, 0.95))',
                  }}
                >
                  FIGHT!
                </span>
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 0.35, opacity: 0, rotate: -6 }}
                animate={{
                  scale: [0.35, 1.35, 0.95, 1.02],
                  opacity: [0, 1, 1, 1],
                  x: [0, -7, 6, -3, 0],
                  y: [0, 4, -3, 2, 0],
                  rotate: [-6, 3.5, -1.5, 0],
                }}
                exit={{ scale: 0.75, opacity: 0, transition: { duration: 0.12, ease: 'easeIn' } }}
                transition={{
                  duration: 0.36,
                  times: [0, 0.38, 0.7, 1],
                  ease: 'easeOut',
                }}
                className="relative flex items-center justify-center"
              >
                <span
                  className="font-display font-extrabold select-none leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-200 to-amber-500"
                  style={{
                    fontSize: 'clamp(5.5rem, 23vw, 9.5rem)',
                    WebkitTextStroke: '3.5px #1e293b',
                    filter:
                      phase === '1'
                        ? 'drop-shadow(0 7px 0 #1e293b) drop-shadow(0 0 28px rgba(251, 146, 60, 0.95))'
                        : 'drop-shadow(0 7px 0 #1e293b) drop-shadow(0 0 22px rgba(250, 204, 21, 0.85))',
                  }}
                >
                  {phase}
                </span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
