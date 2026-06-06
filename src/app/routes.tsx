import { createBrowserRouter } from "react-router";
import Login from "./pages/Login";
import Register from "./pages/Register";
import DashboardLayout from "./pages/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Wallets from "./pages/Wallets";
import Transactions from "./pages/Transactions";
import Goals from "./pages/Goals";
import Investments from "./pages/Investments";
import Analytics from "./pages/Analytics";
import AIAdvisor from "./pages/AIAdvisor";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/register",
    Component: Register,
  },
  {
    path: "/",
    Component: DashboardLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: "wallets", Component: Wallets },
      { path: "transactions", Component: Transactions },
      { path: "goals", Component: Goals },
      { path: "investments", Component: Investments },
      { path: "analytics", Component: Analytics },
      { path: "ai-advisor", Component: AIAdvisor },
      { path: "reports", Component: Reports },
      { path: "profile", Component: Profile },
      { path: "settings", Component: Settings },
    ],
  },
]);
