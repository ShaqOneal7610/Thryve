import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { isNightHour } from '@/constants/theme';

/** Re-reads `read` every minute and whenever the app comes back to the front. */
function useClockValue<T extends string | number | boolean>(read: () => T): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const refresh = () => setValue(read());
    const timer = setInterval(refresh, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [read]);
  return value;
}

const readHour = () => new Date().getHours();
const readNight = () => isNightHour(new Date().getHours());

/** The hour now, 0 to 23. Only re-renders when the hour changes. */
export function useHour(): number {
  return useClockValue(readHour);
}

/** True from 8 pm to 5 am. */
export function useIsNight(): boolean {
  return useClockValue(readNight);
}
