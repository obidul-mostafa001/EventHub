import React from 'react';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
}

interface DashboardSidebarProps {
  brandTitle: string;
  brandIcon: string;
  onBrandClick: () => void;
  navAriaLabel: string;
  items: SidebarNavItem[];
  userName: string;
  userSubtitle: string;
  onLogout: () => void;
  isCollapsed: boolean;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseDesktop: () => void;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  brandTitle,
  brandIcon,
  onBrandClick,
  navAriaLabel,
  items,
  userName,
  userSubtitle,
  onLogout,
  isCollapsed,
  isDesktopOpen,
  isMobileOpen,
  onToggleCollapse,
  onCloseDesktop,
  onCloseMobile,
}: DashboardSidebarProps) {
  const renderNav = (compact: boolean) => (
    <nav aria-label={navAriaLabel} className="flex flex-col gap-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          title={compact ? item.label : undefined}
          aria-label={item.label}
          onClick={() => {
            item.onClick();
            onCloseMobile();
          }}
          className={`flex items-center ${
            compact ? 'justify-center px-2' : 'justify-between px-3'
          } gap-3 py-2.5 rounded font-label text-label-md text-left transition-colors duration-state-change cursor-pointer relative ${
            item.active
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
              : 'text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:bg-light-surface-card dark:hover:bg-dark-surface-card'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
              {item.icon}
            </span>
            {!compact && <span className="truncate">{item.label}</span>}
          </span>
          {item.badge !== undefined && item.badge > 0 && !compact && (
            <span className="px-1.5 py-0.5 rounded-full bg-brand-teal text-on-success font-label text-label-sm tabular-nums shrink-0">
              {item.badge}
            </span>
          )}
          {item.badge !== undefined && item.badge > 0 && compact && (
            <span
              aria-label={`${item.badge} notifications`}
              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-teal"
            />
          )}
        </button>
      ))}
    </nav>
  );

  const renderFooter = (compact: boolean) => (
    <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2.5">
      {!compact && (
        <div className="px-2 flex flex-col">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
            {userName}
          </span>
          <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary truncate">
            {userSubtitle}
          </span>
        </div>
      )}
      <button
        type="button"
        title={compact ? 'Sign Out' : undefined}
        onClick={onLogout}
        className={`flex items-center ${
          compact ? 'justify-center px-2' : 'justify-center px-3'
        } gap-2 py-2 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:border-error hover:text-error transition-colors cursor-pointer`}
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          logout
        </span>
        {!compact && <span>Sign Out</span>}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      {isDesktopOpen && (
        <aside
          aria-label="Desktop dashboard sidebar"
          className={`hidden lg:flex flex-col justify-between shrink-0 min-h-screen bg-light-surface-secondary dark:bg-dark-surface-secondary border-r border-light-outline dark:border-dark-outline p-3 transition-all duration-200 ${
            isCollapsed ? 'w-[76px]' : 'w-64'
          }`}
        >
          <div className="flex flex-col gap-5">
            <div
              className={`flex items-center ${
                isCollapsed ? 'flex-col gap-2' : 'justify-between gap-2'
              } px-1 py-1`}
            >
              <button
                type="button"
                onClick={onBrandClick}
                title={brandTitle}
                className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
              >
                <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary shrink-0">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {brandIcon}
                  </span>
                </div>
                {!isCollapsed && (
                  <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                    {brandTitle}
                  </span>
                )}
              </button>

              <div className={`flex items-center gap-1 ${isCollapsed ? 'flex-col' : ''}`}>
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  className="w-7 h-7 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {isCollapsed ? 'chevron_right' : 'chevron_left'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCloseDesktop}
                  aria-label="Hide sidebar"
                  title="Hide sidebar"
                  className="w-7 h-7 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            </div>

            {renderNav(isCollapsed)}
          </div>

          {renderFooter(isCollapsed)}
        </aside>
      )}

      {/* Mobile Navigation Drawer */}
      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
          className="fixed inset-0 z-50 bg-black/60 lg:hidden flex"
        >
          <aside className="flex flex-col justify-between w-64 h-full bg-light-surface-secondary dark:bg-dark-surface-secondary border-r border-light-outline dark:border-dark-outline p-4 overflow-y-auto">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-2 px-1 py-1">
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onBrandClick();
                  }}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {brandIcon}
                    </span>
                  </div>
                  <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {brandTitle}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation drawer"
                  className="w-8 h-8 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline flex items-center justify-center text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              {renderNav(false)}
            </div>

            {renderFooter(false)}
          </aside>
        </div>
      )}
    </>
  );
}
