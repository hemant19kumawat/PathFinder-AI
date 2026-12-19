import { Compass, MessageSquareHeart, UserCircle2, LogOut, Menu, X, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-white/12 text-white'
        : 'text-slate-300 hover:bg-white/8 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#090A0F]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="orbiz-brand-tile flex h-9 w-9 items-center justify-center rounded-xl text-white transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              PathFinder
            </span>
            <span className="rounded-full border border-[#5B52F6]/40 bg-[#5B52F6]/20 px-2 py-0.5 text-[11px] font-semibold text-[#A7A1FF]">
              AI
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explorer" className={navLinkClass}>
            <Compass className="h-3.5 w-3.5" />
            Career Explorer
          </NavLink>
          <NavLink to="/explorer/compare" className={navLinkClass}>
            Compare
          </NavLink>
          <NavLink to="/counselor" className={navLinkClass}>
            <MessageSquareHeart className="h-3.5 w-3.5" />
            AI Counselor
          </NavLink>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              <NavLink to="/profile" className={navLinkClass}>
                <UserCircle2 className="h-4 w-4 text-[#8B84FF]" />
                {user.name}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="orbiz-btn-dark flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="orbiz-btn-dark px-4 py-2 text-xs font-semibold"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="orbiz-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 md:hidden"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-white/10 bg-[#090A0F] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explorer" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <Compass className="h-4 w-4" />
              Career Explorer
            </NavLink>
            <NavLink to="/explorer/compare" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Compare Careers
            </NavLink>
            <NavLink to="/counselor" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <MessageSquareHeart className="h-4 w-4" />
              AI Career Counselor
            </NavLink>
            <hr className="my-2 border-white/10" />
            {isAuthenticated ? (
              <>
                <NavLink to="/profile" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  <UserCircle2 className="h-4 w-4" />
                  Profile ({user.name})
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-left text-sm font-medium text-rose-400 hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2.5 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="orbiz-btn-dark flex-1 py-2.5 text-center text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="orbiz-btn-primary flex-1 py-2.5 text-center text-sm font-semibold"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
