import { useCallback, useEffect, useState } from 'react';

const COLLAPSED_KEY = 'eventhub-sidebar-collapsed';
const VISIBLE_KEY = 'eventhub-sidebar-visible';

export function useSidebarState() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isDesktopOpen, setIsDesktopOpen] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem(VISIBLE_KEY);
      return val === null ? true : val === 'true';
    } catch {
      return true;
    }
  });

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, String(isCollapsed));
    } catch {
      // ignore
    }
  }, [isCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(VISIBLE_KEY, String(isDesktopOpen));
    } catch {
      // ignore
    }
  }, [isDesktopOpen]);

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const closeDesktop = useCallback(() => {
    setIsDesktopOpen(false);
  }, []);

  const openDesktop = useCallback(() => {
    setIsDesktopOpen(true);
  }, []);

  const openMobile = useCallback(() => {
    setIsMobileOpen(true);
  }, []);

  const closeMobile = useCallback(() => {
    setIsMobileOpen(false);
  }, []);

  return {
    isCollapsed,
    isDesktopOpen,
    isMobileOpen,
    toggleCollapsed,
    closeDesktop,
    openDesktop,
    openMobile,
    closeMobile,
  };
}
