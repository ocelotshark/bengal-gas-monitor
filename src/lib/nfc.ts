import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * NFC tags on the monitors hold the asset number as an NDEF text (or URI) record.
 * While the Issue/Return screen is open the tablet listens continuously: tap a
 * monitor's tag to the back of the tablet and the asset field fills in.
 */

export type NfcState =
  | 'unavailable' // web, or a build without the native module
  | 'unsupported' // tablet has no NFC hardware
  | 'disabled' // NFC switched off in Android settings
  | 'listening'
  | 'error';

type NfcModule = typeof import('react-native-nfc-manager');

function loadModule(): NfcModule | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-nfc-manager') as NfcModule;
  } catch {
    return null;
  }
}

/** Pull the asset number out of whatever text is on the tag. */
export function assetFromText(text: string): string | null {
  const t = text.replace(/\0/g, '').trim();
  if (!t) return null;
  const runs = t.match(/\d+/g);
  if (!runs) return null;
  return runs.sort((a, b) => b.length - a.length)[0];
}

function assetFromTag(mod: NfcModule, tag: import('react-native-nfc-manager').TagEvent): string | null {
  for (const record of tag.ndefMessage ?? []) {
    const bytes = Uint8Array.from(record.payload ?? []);
    const decoders = [
      () => mod.Ndef.text.decodePayload(bytes),
      () => mod.Ndef.uri.decodePayload(bytes),
      () => String.fromCharCode(...bytes),
    ];
    for (const decode of decoders) {
      try {
        const asset = assetFromText(decode());
        if (asset) return asset;
      } catch {
        // try the next decoder
      }
    }
  }
  return null;
}

export function useNfcAsset(onAsset: (asset: string) => void, onUnreadable?: () => void) {
  const [state, setState] = useState<NfcState>('unavailable');
  const cb = useRef({ onAsset, onUnreadable });
  cb.current = { onAsset, onUnreadable };
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const mod = loadModule();
    if (!mod) {
      setState('unavailable');
      return;
    }
    const { default: Nfc, NfcEvents, NfcAdapter } = mod;
    let active = true;

    async function start() {
      try {
        if (!(await Nfc.isSupported())) return active && setState('unsupported');
        await Nfc.start();
        if (!(await Nfc.isEnabled())) return active && setState('disabled');
        Nfc.setEventListener(NfcEvents.DiscoverTag, (tag) => {
          if (!mod) return;
          const asset = assetFromTag(mod, tag);
          if (asset) cb.current.onAsset(asset);
          else cb.current.onUnreadable?.();
        });
        // Reader mode keeps Android from popping up its own "new tag" screen.
        await Nfc.registerTagEvent({
          invalidateAfterFirstRead: false,
          isReaderModeEnabled: true,
          readerModeFlags:
            NfcAdapter.FLAG_READER_NFC_A |
            NfcAdapter.FLAG_READER_NFC_B |
            NfcAdapter.FLAG_READER_NFC_F |
            NfcAdapter.FLAG_READER_NFC_V,
        });
        if (active) setState('listening');
      } catch {
        if (active) setState('error');
      }
    }
    start();

    // NFC can be switched on in settings while we're away — re-check on return.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setAttempt((n) => n + 1);
    });

    return () => {
      active = false;
      sub.remove();
      Nfc.setEventListener(NfcEvents.DiscoverTag, null);
      Nfc.unregisterTagEvent().catch(() => undefined);
    };
  }, [attempt]);

  const openSettings = () => {
    const mod = loadModule();
    mod?.default.goToNfcSetting().catch(() => undefined);
  };

  return { state, openSettings, retry: () => setAttempt((n) => n + 1) };
}
