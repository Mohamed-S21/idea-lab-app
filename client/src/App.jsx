// All the pages of the app and who may see them.
import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout.jsx";
import { RequireAdmin, RequireAuth } from "./auth/RouteGuards.jsx";
import { HomePage } from "./pages/public/HomePage.jsx";
import { NotFoundPage } from "./pages/public/NotFoundPage.jsx";
import { LoginPage } from "./pages/account/LoginPage.jsx";
import { RegisterPage } from "./pages/account/RegisterPage.jsx";
import { DashboardPage } from "./pages/member/DashboardPage.jsx";
import { AdminHomePage } from "./pages/admin/AdminHomePage.jsx";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public pages */}
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* Logged-in members */}
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<DashboardPage />} />
        </Route>

        {/* Admins only */}
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminHomePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
