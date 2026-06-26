import { useEffect, useRef } from 'react';
import type { ViolationLog } from '../../hooks/useMonitor';

const playSound = (type: 'warn' | 'blur' | 'kill') => {
  const AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
  if (!AudioContext) return;
  
  const ctx = new AudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  if (type === 'warn') {
    oscillator.frequency.value = 800;
    gainNode.gain.value = 0.3;
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.3);
  } else if (type === 'blur') {
    oscillator.frequency.value = 400;
    gainNode.gain.value = 0.5;
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.6);
  } else if (type === 'kill') {
    oscillator.frequency.value = 200;
    gainNode.gain.value = 0.8;
    oscillator.start();
    oscillator.stop(ctx.currentTime + 1.0);
  }
};

export const AudioNotifier = ({ violations }: { violations: ViolationLog[] }) => {
  const prevCount = useRef(violations.length);

  useEffect(() => {
    if (violations.length > prevCount.current) {
      const diff = violations.length - prevCount.current;
      const newViolations = violations.slice(0, diff);
      
      let highestType: 'warn' | 'blur' | 'kill' | null = null;
      
      for (const v of newViolations) {
        if (v.level === 3) highestType = 'kill';
        else if (v.level === 2 && highestType !== 'kill') highestType = 'blur';
        else if (v.level === 1 && !highestType) highestType = 'warn';
      }

      if (highestType) {
        try {
          playSound(highestType);
        } catch {
          console.warn("Audio play blocked by browser policy.");
        }
      }
      
      document.title = `(${violations.length}) SIPENA UNSAP - Live Monitor`;
    }
    
    prevCount.current = violations.length;
  }, [violations]);

  return null;
};
