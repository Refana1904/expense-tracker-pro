import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Spinner from "./Spinner";

// Wraps private pages: shows a spinner while checking the token, redirects to /login if not signed in.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullPage label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

// Wraps /login and /register: signed-in users are sent to the dashboard instead.
export function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <Spinner fullPage label="Loading..." />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
