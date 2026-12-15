import { Platform } from 'react-native';

export function extractNumericAssetId(payload: string): string | null {
  const digits = payload.replace(/[^\d]/g, '');
  if (!digits) return null;
  // Prefer contiguous number sequences; take the longest run
  const runs = payload.match(/\d+/g) ?? [];
  if (!runs.length) return digits;
  return runs.sort((a, b) => b.length - a.length)[0] ?? null;
}

export async function readNfcAssetNumber(
  onStatus?: (message: string) => void
): Promise<string | null> {
  if (Platform.OS === 'web') {
    onStatus?.('NFC is only available on Android tablets with an NFC reader.');
    return null;
  }

  let NfcManager: typeof import('react-native-nfc-manager').default;
  let NfcTech: typeof import('react-native-nfc-manager').NfcTech;
  let Ndef: typeof import('react-native-nfc-manager').Ndef;

  try {
    const mod = await import('react-native-nfc-manager');
    NfcManager = mod.default;
    NfcTech = mod.NfcTech;
    Ndef = mod.Ndef;
  } catch {
    onStatus?.('NFC module unavailable in this build.');
    return null;
  }

  const supported = await NfcManager.isSupported();
  if (!supported) {
    onStatus?.('This device does not support NFC.');
    return null;
  }

  await NfcManager.start();
  const enabled = await NfcManager.isEnabled();
  if (!enabled) {
    onStatus?.('Turn on NFC in device settings, then try again.');
    return null;
  }

  onStatus?.('Hold the tablet near the asset NFC tag…');

  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    const tag = await NfcManager.getTag();
    const records = tag?.ndefMessage ?? [];
    for (const record of records) {
      try {
        const text = Ndef.text.decodePayload(Uint8Array.from(record.payload));
        const asset = extractNumericAssetId(text);
        if (asset) return asset;
      } catch {
        // try next record / raw decode
      }
      try {
        const raw = String.fromCharCode(...(record.payload ?? []));
        const asset = extractNumericAssetId(raw);
        if (asset) return asset;
      } catch {
        // continue
      }
    }

    // Fallback: use tag id as hex → decimal digits if present
    if (tag?.id) {
      const fromId = extractNumericAssetId(String(tag.id));
      if (fromId) return fromId;
    }

    onStatus?.('NFC tag found, but no numeric asset ID was readable.');
    return null;
  } finally {
    try {
      await NfcManager.cancelTechnologyRequest();
    } catch {
      // ignore
    }
  }
}
