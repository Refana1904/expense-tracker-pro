import { NavLink } from "react-router-dom";
import { ArrowLeftRight, BarChart3, LayoutDashboard, LogOut, PlusCircle, User, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowLeftRight, end: true },
  { to: "/transactions/new", label: "Add Transaction", icon: PlusCircle },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: User },
];

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth();

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <Wallet size={26} />
          <span>Expense Tracker Pro</span>
        </div>

        <nav className="nav">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="nav-link nav-logout" onClick={logout}>
          <LogOut size={19} />
          Logout
        </button>
      </aside>
    </>
  );
}
