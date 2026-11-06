import type { CurrentUser } from '../../types';
import Icon from '../common/Icon';

interface HeaderProps {
  user: CurrentUser;
  onMenuClick: () => void;
}

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return initials || '?';
}

export default function Header({ user, onMenuClick }: HeaderProps) {
  return (
    <header className="header">
      <button
        type="button"
        className="header__menu-button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        aria-controls="app-sidebar"
      >
        <Icon name="menu" size={22} />
      </button>

      <div className="header__user">
        <div className="header__user-info">
          <span className="header__user-name">{user.name}</span>
          <span className="header__user-role">{user.role}</span>
        </div>
        <span className="header__avatar" aria-hidden="true">
          {getInitials(user.name)}
        </span>
      </div>
    </header>
  );
}
