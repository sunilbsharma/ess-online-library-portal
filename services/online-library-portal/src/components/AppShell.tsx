import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Avatar, Button, Divider, FluentProvider, Tab, TabList, Toolbar, Subtitle1, Text } from '@fluentui/react-components';
import { createDarkTheme, createLightTheme, type BrandVariants } from '@fluentui/react-components';
import { BookRegular, BookmarkRegular, BotRegular, BuildingBankRegular, DocumentBulletListRegular, HomeRegular, SignOutRegular, WeatherMoonRegular, WeatherSunnyRegular } from '@fluentui/react-icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { setPreviewState, type PreviewDataState } from '../api/previewState';

const brand: BrandVariants = {
  10: '#0b2e50', 20: '#0d3a64', 30: '#104878', 40: '#145DA0',
  50: '#226cac', 60: '#397eb8', 70: '#5791c4', 80: '#78a6d1',
  90: '#99bcde', 100: '#b8d1ea', 110: '#d2e2f3', 120: '#e4eef8',
  130: '#eef5fb', 140: '#f7fafc', 150: '#fbfdff', 160: '#ffffff',
};

const lightTheme = createLightTheme(brand);
const darkTheme = createDarkTheme(brand);
type ThemeMode = 'light' | 'dark' | 'system';
interface ThemeContextValue {
  mode: ThemeMode;
  resolvedMode: 'light' | 'dark';
  cycleMode: () => void;
}
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppTheme({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('app-theme');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const resolvedMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
    localStorage.setItem('app-theme', mode);
  }, [mode, resolvedMode]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const updatePreference = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  const cycleMode = () => setMode((current) => current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light');

  return (
    <ThemeContext.Provider value={{ mode, resolvedMode, cycleMode }}>
    <FluentProvider theme={resolvedMode === 'dark' ? darkTheme : lightTheme}>
      <div className="app-shell">
        {children}
        {import.meta.env.DEV && (
          <Toolbar className="preview-state-switcher" aria-label="Preview data state">
            {(['data', 'loading', 'empty', 'error'] as PreviewDataState[]).map((state) => (
              <Button key={state} size="small" appearance={new URLSearchParams(window.location.search).get('previewState') === state ? 'primary' : 'secondary'} onClick={() => setPreviewState(state)}>
                {state[0].toUpperCase() + state.slice(1)}
              </Button>
            ))}
          </Toolbar>
        )}
      </div>
    </FluentProvider>
    </ThemeContext.Provider>
  );
}

function useTheme(): ThemeContextValue {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside AppTheme');
  return theme;
}

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { member, logout } = useAuth();
  const { mode, resolvedMode, cycleMode } = useTheme();
  const navItems = [
    { to: '/', label: 'Catalogue', icon: <BookRegular /> },
    { to: '/member', label: 'Member Home', icon: <HomeRegular /> },
    { to: '/member/loans', label: 'My Loans', icon: <DocumentBulletListRegular /> },
    { to: '/member/holds', label: 'Holds', icon: <BookmarkRegular /> },
    { to: '/assistant', label: 'Library Assistant', icon: <BotRegular /> },
    { to: '/staff/circulation', label: 'Staff Circulation', icon: <BuildingBankRegular /> },
  ];

  return (
    <div className="portal">
      <header className="portal-header">
        <Link className="brand" to="/">
          <span className="brand-mark"><BookRegular /></span>
          <Subtitle1>Cedar Hill Library</Subtitle1>
        </Link>
        <Toolbar aria-label="Account actions">
          <Button appearance="subtle" icon={resolvedMode === 'dark' ? <WeatherSunnyRegular /> : <WeatherMoonRegular />} aria-label={`Theme: ${mode}. Change theme`} onClick={cycleMode} />
          {member && (
            <>
              <Avatar name={member.name} image={{ src: member.avatarUrl }} />
              <Text weight="semibold">{member.name}</Text>
              <Button appearance="subtle" icon={<SignOutRegular />} onClick={() => void logout()}>Log out</Button>
            </>
          )}
        </Toolbar>
      </header>
      <nav className="top-nav" aria-label="Primary navigation">
        <TabList size="medium" selectedValue={location.pathname}>
          {navItems.map((item) => (
            <Tab
              key={item.to}
              value={item.to}
              icon={item.icon}
              onClick={() => {
                void navigate(item.to);
              }}
            >
              {item.label}
            </Tab>
          ))}
        </TabList>
      </nav>
      <Divider />
      <div className="portal-body">
        {location.pathname !== '/member' && (
          <aside className="portal-sidebar" aria-label="Library sections">
            <Text className="sidebar-label">YOUR LIBRARY</Text>
            <TabList vertical selectedValue={location.pathname} aria-label="Library sections">
              {navItems.map((item) => (
                <Tab
                  key={item.to}
                  value={item.to}
                  icon={item.icon}
                  onClick={() => {
                    void navigate(item.to);
                  }}
                >
                  {item.label}
                </Tab>
              ))}
            </TabList>
            <Divider />
            <Text className="sidebar-note">Explore the catalogue, manage your account, or get help from the library team.</Text>
          </aside>
        )}
        <main className="portal-main" key={location.pathname}>{children}</main>
      </div>
    </div>
  );
}
