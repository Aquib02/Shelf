import { createContext, useContext, useEffect, useState } from 'react';
import { cmsService } from '../services/cms.service';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [siteConfig, setSiteConfig] = useState({ pages: {}, sections: [], theme: null, loaded: false });

  const refreshSiteConfig = () => {
    cmsService
      .getPublicSiteConfig()
      .then((res) => {
        setSiteConfig({ ...(res.data || {}), loaded: true });
        const t = res.data?.theme;
        if (t) {
          const root = document.documentElement;
          root.style.setProperty('--ur-primary', t.primaryColor || '#4f46e5');
          root.style.setProperty('--ur-secondary', t.secondaryColor || '#1e1b4b');
          root.style.setProperty('--ur-accent', t.accentColor || '#2563eb');
          if (t.fontFamily) {
            document.body.style.fontFamily = `${t.fontFamily}, system-ui, sans-serif`;
          }
        }
      })
      .catch(() => {
        setSiteConfig((prev) => ({ ...prev, loaded: true }));
      });
  };

  useEffect(() => {
    refreshSiteConfig();
  }, []);

  return (
    <ThemeContext.Provider value={{ ...siteConfig, refreshSiteConfig }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(ThemeContext) || { pages: {}, sections: [], theme: null, loaded: false, refreshSiteConfig: () => {} };
}
