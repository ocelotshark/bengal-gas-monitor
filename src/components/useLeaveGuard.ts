import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useFeedback } from './Feedback';

/**
 * Ask before throwing away a half-filled form (back button, swipe, etc.).
 * Returns `leave(navigate)` — use it to navigate away on purpose (after saving).
 */
export function useLeaveGuard(dirty: boolean): (navigate: () => void) => void {
  const { confirm } = useFeedback();
  const [leaving, setLeaving] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  usePreventRemove(dirty && !leaving, ({ repeat }) => {
    confirm({
      title: 'Discard this form?',
      message: 'What you’ve entered so far won’t be saved.',
      confirm: 'Discard',
      cancel: 'Keep editing',
      destructive: true,
      icon: 'trash-outline',
    }).then((ok) => ok && repeat());
  });

  // Navigate only after the guard has been switched off.
  useEffect(() => {
    if (leaving && pending.current) {
      const go = pending.current;
      pending.current = null;
      go();
    }
  }, [leaving]);

  return (navigate) => {
    pending.current = navigate;
    setLeaving(true);
  };
}
