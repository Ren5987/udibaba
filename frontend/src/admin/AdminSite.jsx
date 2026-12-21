import { Routes, Route, Link, Navigate } from 'react-router-dom';
import AdminVerifications from '../shared/AdminVerifications';

const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

// The header and the page use the same width and side spacing, so their edges line up
const shell = 'mx-auto box-border w-full max-w-[1280px] px-[5%]';

// The whole site for admins: the same look as the shop header, with the admin dashboard below
export default function AdminSite({ user, logout }) {
  const name = user.name || user.email;

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2f5]">
      <header className="sticky top-0 z-20 box-border border-0 border-b border-solid border-[#cbd5df] bg-white px-0 py-3.5 text-[#102a43]">
        <div className={`${shell} flex items-center justify-between gap-4`}>
          <Link to="/admin" className="flex items-center gap-3 no-underline">
            <span className="text-[1.6rem] font-extrabold leading-none text-[#e85d04]">Udibaba</span>
            <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#e85d04]">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex size-9 flex-none items-center justify-center rounded-full bg-orange-100 text-sm font-extrabold text-[#e85d04]"
            >
              {initials(name)}
            </div>
            <div className="hidden min-w-0 flex-col leading-tight sm:flex">
              <strong className="max-w-[220px] truncate text-sm text-[#102a43]">{name}</strong>
              <span className="max-w-[220px] truncate text-xs text-slate-500">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="cursor-pointer rounded-full border-0 bg-[#e85d04] px-5 py-2 text-sm font-semibold text-white hover:bg-[#c94e03]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className={`${shell} flex-1 py-6`}>
        <Routes>
          <Route path="/admin" element={<AdminVerifications />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>

      <footer className="mt-0 border-0 border-t border-solid border-[#cbd5df] bg-white py-4 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Udibaba Admin
      </footer>
    </div>
  );
}