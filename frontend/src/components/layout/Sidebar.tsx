import { useEffect } from 'react';
import type { NavId, NavItem } from '../../types';
import Icon from '../common/Icon';

interface SidebarProps {
  items: NavItem[];
  activeId: NavId;
  /** Controls the mobile overlay. On desktop the sidebar is always visible (handled by CSS). */
  open: boolean;
  onSelect: (id: NavId) => void;
  onClose: () => void;
}

export default function Sidebar({
  items,
  activeId,
  open,
  onSelect,
  onClose,
}: SidebarProps) {
  // Allow closing the mobile overlay with the Escape key.
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleSelect = (id: NavId) => {
    onSelect(id);
    // Closing is harmless on desktop: `open` only affects the mobile overlay via CSS.
    onClose();
  };

  return (
    <>
      {open && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar${open ? ' sidebar--open' : ''}`}
      >
        <div className="sidebar__header">
          <div className="sidebar__brand">
            <span className="sidebar__logo" aria-hidden="true">
              <Icon name="sparkle" size={20} />
            </span>
            <div className="sidebar__brand-text">
              <span className="sidebar__title">TalentBridge AI</span>
              <span className="sidebar__tagline">
                Discover talent. Connect opportunity.
              </span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar__close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          <ul className="sidebar__list">
            {items.map((item) => {
              const isActive = item.id === activeId;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar__item${
                      isActive ? ' sidebar__item--active' : ''
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon name={item.icon} size={20} />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <p className="sidebar__footer">
          AI assists. Humans decide.
        </p>
      </aside>
    </>
  );
}
