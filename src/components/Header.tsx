import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';

export type RouteKey =
  | 'beranda'
  | 'peta-belajar'
  | 'pelajaran'
  | 'playground'
  | 'code-lab'
  | 'lab-evaluasi'
  | 'glosarium';

interface HeaderProps {
  activeRoute: RouteKey;
  onNavigate: (route: RouteKey, slug?: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ key: RouteKey; label: string }> = [
  { key: 'peta-belajar', label: 'Peta Belajar' },
  { key: 'pelajaran', label: 'Pelajaran' },
  { key: 'playground', label: 'Playground' },
  { key: 'code-lab', label: 'Code Lab' },
  { key: 'lab-evaluasi', label: 'Lab Evaluasi' },
  { key: 'glosarium', label: 'Glosarium' },
];

export function Header({ activeRoute, onNavigate, isDark, onToggleTheme }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (key: RouteKey) => {
    setMenuOpen(false);
    if (key === 'pelajaran') {
      onNavigate('pelajaran', 'logistic-regression');
    } else {
      onNavigate(key);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-lab-border dark:border-lab-border-dark bg-lab-bg/95 dark:bg-lab-bg-dark/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('beranda');
          }}
          className="text-lg font-bold tracking-tight text-lab-text dark:text-lab-text-dark whitespace-nowrap shrink-0"
        >
          NeuraLab
        </a>

        {/* Primary navigation (desktop) */}
        <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.key;
            return (
              <a
                key={item.key}
                href={`#/${item.key}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.key);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  active
                    ? 'border-lab-purple text-lab-text dark:text-white'
                    : 'border-transparent text-lab-muted dark:text-lab-muted-dark hover:text-lab-text dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Theme toggle + mobile drawer trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-lab-text-dark"
          >
            {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Navigasi seluler"
          className="lg:hidden border-t border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-3"
        >
          <ul className="flex flex-col gap-1">
            <li>
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('beranda');
                }}
                aria-current={activeRoute === 'beranda' ? 'page' : undefined}
                className={`block rounded-md px-3 py-2.5 text-sm font-medium ${
                  activeRoute === 'beranda'
                    ? 'bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark text-lab-purple dark:text-[#A58DFF]'
                    : 'text-lab-text dark:text-lab-text-dark'
                }`}
              >
                Beranda
              </a>
            </li>
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.key;
              return (
                <li key={item.key}>
                  <a
                    href={`#/${item.key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.key);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-md px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark text-lab-purple dark:text-[#A58DFF]'
                        : 'text-lab-text dark:text-lab-text-dark'
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
