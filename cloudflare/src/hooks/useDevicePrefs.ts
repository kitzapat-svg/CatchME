import { useState, useEffect } from 'react';
import type { WorkMode } from '../../shared/types';

const KEYS = {
  MODE: 'catchmeMode',
  ALIAS: 'catchmeReporterAlias',
  DEVICE_ID: 'catchmeDeviceId',
  ONBOARDED: 'catchmeOnboarded',
};

function getOrCreateDeviceId(): string {
  let id = localStorage.getItem(KEYS.DEVICE_ID);
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(KEYS.DEVICE_ID, id);
  }
  return id;
}

export function useDevicePrefs() {
  const [mode, setModeState] = useState<WorkMode>(() => {
    const saved = localStorage.getItem(KEYS.MODE);
    return saved === 'IPD' ? 'IPD' : 'OPD';
  });
  const [alias, setAliasState] = useState<string>(() => localStorage.getItem(KEYS.ALIAS) || '');
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [onboarded, setOnboardedState] = useState<boolean>(() => localStorage.getItem(KEYS.ONBOARDED) === '1');

  useEffect(() => {
    localStorage.setItem(KEYS.MODE, mode);
  }, [mode]);

  const setMode = (next: WorkMode) => {
    setModeState(next);
    localStorage.setItem(KEYS.MODE, next);
  };

  const setAlias = (next: string) => {
    const trimmed = next.trim();
    setAliasState(trimmed);
    localStorage.setItem(KEYS.ALIAS, trimmed);
  };

  const completeOnboarding = (selectedMode: WorkMode, selectedAlias: string) => {
    setMode(selectedMode);
    setAlias(selectedAlias);
    setOnboardedState(true);
    localStorage.setItem(KEYS.ONBOARDED, '1');
  };

  return {
    mode,
    setMode,
    alias,
    setAlias,
    deviceId,
    onboarded,
    completeOnboarding,
  };
}
