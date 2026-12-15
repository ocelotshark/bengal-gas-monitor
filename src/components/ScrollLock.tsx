import { createContext, useContext } from 'react';

/** Lets the signature pad stop the page from scrolling while someone signs. */
export const ScrollLockContext = createContext<(locked: boolean) => void>(() => undefined);
export const useScrollLock = () => useContext(ScrollLockContext);
