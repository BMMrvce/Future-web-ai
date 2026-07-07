import { Navigate, createBrowserRouter } from "react-router";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import DashboardLayout from "./pages/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Wallets from "./pages/Wallets";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import Goals from "./pages/Goals";
import Investments from "./pages/Investments";
import AIAdvisor from "./pages/AIAdvisor";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

export const router = createBrowserRouter([
  // ── root always goes to login ───────────────────────────────────────────
  { path: "/", element: <Navigate to="/login" replace /> },

  // ── public pages ────────────────────────────────────────────────────────
  { path: "/login",           Component: Login },
  { path: "/register",        Component: Register },
  { path: "/forgot-password", Component: ForgotPassword },
  { path: "/reset-password",  Component: ResetPassword },

  // ── protected pages (all wrapped by DashboardLayout) ────────────────────
  // DashboardLayout is a pathless layout route — it handles its own auth
  // guard and redirects to /login if the user is not authenticated.
  {
    Component: DashboardLayout,
    children: [
      { path: "/dashboard",    Component: Dashboard },
      { path: "/wallets",      Component: Wallets },
      { path: "/accounts",     Component: Accounts },
      { path: "/transactions", Component: Transactions },
      { path: "/goals",        Component: Goals },
      { path: "/investments",  Component: Investments },
      { path: "/ai-advisor",   Component: AIAdvisor },
      { path: "/reports",      Component: Reports },
      { path: "/profile",      Component: Profile },
      { path: "/admin",        Component: Admin },
    ],
  },

  // ── catch-all → login ───────────────────────────────────────────────────
  { path: "*", element: <Navigate to="/login" replace /> },
]);
