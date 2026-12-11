import { useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  History,
  LayoutDashboard,
  Menu,
  PhoneCall,
  Settings,
  X,
} from 'lucide-react';
import { RingState } from '../types/rescue';

export type SidebarSectionId =
  | 'command-center'
  | 'device-monitor'
  | 'live-location'
  | 'emergency-contacts'
  | 'incident-history'
  | 'system-settings';

interface SidebarNavProps {
  collapsed: boolean;
  activeSection: SidebarSectionId;
  ringState: RingState;
  onToggleCollapse: () => void;
  onSelectSection: (id: SidebarSectionId) => void;
}

const MENU_ITEMS: {
  id: SidebarSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'command-center', label: 'Command Center', icon: LayoutDashboard },
  { id: 'device-monitor', label: 'Device Monitor', icon: Activity },
  { id: 'live-location', label: 'Live Location', icon: Compass },
  { id: 'emergency-contacts', label: 'Emergency Contacts', icon: PhoneCall },
  { id: 'incident-history', label: 'Incident History', icon: History },
  { id: 'system-settings', label: 'System Settings', icon: Settings },
];

export function SidebarNav({
  collapsed,
  activeSection,
  ringState,
  onToggleCollapse,
  onSelectSection,
}: SidebarNavProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const isEmergency = ringState === 'ACTIVE_ALERT';

  const handleNavClick = (id: SidebarSectionId) => {
    onSelectSection(id);
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Mobile Compact Header Trigger (< lg) */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#292929] bg-[#151515] px-4 py-3 text-[#F7F4EC] lg:hidden">
        <a
          href="#command-center"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('command-center');
          }}
          className="inline-flex items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#292929] bg-[#0B0B0C]"
          >
            <span
              className={`h-3 w-3 rounded-full border ${
                isEmergency ? 'border-[#B94B45] bg-[#B94B45]/40' : 'border-[#68734A] bg-[#68734A]/30'
              }`}
            />
          </span>
          <span className="font-['Sora'] text-sm font-extrabold tracking-wide text-[#F7F4EC]">
            RESCUE NET RING
          </span>
        </a>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen((o) => !o)}
          aria-expanded={mobileDrawerOpen}
          aria-label="Toggle dashboard sidebar"
          className="btn-interactive inline-flex items-center justify-center rounded-lg border border-[#292929] bg-[#222224] p-2 text-[#F7F4EC] hover:border-[#68734A]"
        >
          {mobileDrawerOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Slide-Over Backdrop */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Fixed Matte-Black Left Vertical Sidebar */}
      <aside
        aria-label="Primary vertical dashboard navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between border-r border-[#292929] bg-[#151515] text-[#F7F4EC] transition-all duration-250 ease-out ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[252px]'
        } ${
          mobileDrawerOpen
            ? 'w-[252px] translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Top Brand Logo + Collapse Toggle */}
          <div className="flex items-center justify-between gap-2 border-b border-[#292929] px-4 py-4">
            <a
              href="#command-center"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('command-center');
              }}
              className={`flex items-center gap-3 overflow-hidden ${
                collapsed ? 'lg:mx-auto lg:justify-center' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#292929] bg-[#0B0B0C] shadow-inner"
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 ${
                    isEmergency
                      ? 'border-[#B94B45] bg-[#B94B45]/25'
                      : 'border-[#68734A] bg-[#68734A]/20'
                  }`}
                />
              </span>

              {(!collapsed || mobileDrawerOpen) && (
                <div className="min-w-0">
                  <div className="truncate font-['Sora'] text-sm font-extrabold tracking-wide text-[#F7F4EC]">
                    RESCUE NET
                  </div>
                  <div className="font-['Space_Grotesk'] text-[10px] font-semibold tracking-widest text-[#889467]">
                    RING COMMAND
                  </div>
                </div>
              )}
            </a>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#292929] bg-[#1F1F21] text-[#EDE6D8]/80 transition-colors hover:border-[#68734A] hover:text-white lg:inline-flex"
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Vertical Menu Items */}
          <nav className="mt-4 space-y-1.5 px-2.5">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 ${
                    collapsed && !mobileDrawerOpen ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    isActive
                      ? 'border-[#68734A]/65 bg-[#68734A]/18 text-[#F7F4EC]'
                      : 'border-transparent text-[#EDE6D8]/70 hover:border-[#292929] hover:bg-[#1E1E20] hover:text-[#F7F4EC]'
                  }`}
                >
                  {/* Olive-Green Active Indicator Bar */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#68734A]"
                    />
                  )}

                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#97A670]'
                        : 'text-[#EDE6D8]/60 group-hover:text-[#97A670]'
                    }`}
                    aria-hidden="true"
                  />

                  {(!collapsed || mobileDrawerOpen) && (
                    <span className="truncate font-['Space_Grotesk'] text-xs font-semibold tracking-wide">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom System Readiness Indicator inside Sidebar */}
        <div className="border-t border-[#292929] p-3">
          <div
            className={`flex items-center gap-2.5 rounded-xl border border-[#292929] bg-[#0D0D0E] px-3 py-2.5 ${
              collapsed && !mobileDrawerOpen ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                isEmergency ? 'bg-[#B94B45] animate-pulse' : 'bg-[#68734A]'
              }`}
            />
            {(!collapsed || mobileDrawerOpen) && (
              <div className="min-w-0">
                <p className="truncate font-['Space_Grotesk'] text-[11px] font-bold text-[#F7F4EC]">
                  {isEmergency ? 'SOS CALL ACTIVE' : 'SYSTEM ARMED'}
                </p>
                <p className="truncate text-[10px] text-[#EDE6D8]/55">
                  {isEmergency ? 'Sequential dispatch live' : '3-step escalation ready'}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
