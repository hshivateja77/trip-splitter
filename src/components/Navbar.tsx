import { Link, NavLink } from 'react-router-dom';

function linkClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'nav-link nav-link--active' : 'nav-link';
}

export function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="brand">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
            <rect width="32" height="32" rx="9" fill="currentColor" />
            <path d="M9 11h14M9 17h14M9 23h8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span>Trip Splitter</span>
        </Link>
        <nav aria-label="Main">
          <ul className="nav-list">
            <li>
              <NavLink to="/" end className={linkClass}>
                Expenses
              </NavLink>
            </li>
            <li>
              <NavLink to="/expenses/new" className={linkClass}>
                Add expense
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
