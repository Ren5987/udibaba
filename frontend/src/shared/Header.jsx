import { Link } from 'react-router-dom';
import { useCategories } from './categories';

export default function Header({ title, children, showCategories, base = '/' }) {
  const categories = useCategories();
  return (
    <header>
      <div className="bar">
        <Link to="/" className="logo">{title}</Link>
        <nav>{children}</nav>
      </div>
      {showCategories && (
        <div className="drop left">
          <button className="trigger">☰ All categories</button>
          <div className="menu">
            <Link to={base}>All products</Link>
            {categories.map((c) => <Link key={c} to={`${base}?category=${encodeURIComponent(c)}`}>{c}</Link>)}
          </div>
        </div>
      )}
    </header>
  );
}