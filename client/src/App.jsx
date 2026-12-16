// All the pages of the app and who may see them.
import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout.jsx";
import { RequireAdmin, RequireAuth } from "./auth/RouteGuards.jsx";
import { HomePage } from "./pages/public/HomePage.jsx";
import { AboutPage } from "./pages/public/AboutPage.jsx";
import { TeamPage } from "./pages/public/TeamPage.jsx";
import { GalleryPage } from "./pages/public/GalleryPage.jsx";
import { EventsPage } from "./pages/public/EventsPage.jsx";
import { EventDetailsPage } from "./pages/public/EventDetailsPage.jsx";
import { NotFoundPage } from "./pages/public/NotFoundPage.jsx";
import { LoginPage } from "./pages/account/LoginPage.jsx";
import { RegisterPage } from "./pages/account/RegisterPage.jsx";
import { DashboardPage } from "./pages/member/DashboardPage.jsx";
import { JoinPage } from "./pages/member/JoinPage.jsx";
import { AdminHomePage } from "./pages/admin/AdminHomePage.jsx";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage.jsx";
import { AdminEventFormPage } from "./pages/admin/AdminEventFormPage.jsx";
import { AdminPositionsPage } from "./pages/admin/AdminPositionsPage.jsx";
import { AdminPositionPage } from "./pages/admin/AdminPositionPage.jsx";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public pages */}
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:id" element={<EventDetailsPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        {/* Join: public page (it asks visitors to create an account first). */}
        <Route path="join" element={<JoinPage />} />
        <Route path="apply" element={<Navigate to="/join" replace />} />

        {/* Logged-in members */}
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<DashboardPage />} />
        </Route>

        {/* Admins only */}
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminHomePage />} />
          <Route path="admin/events" element={<AdminEventsPage />} />
          <Route path="admin/events/new" element={<AdminEventFormPage />} />
          <Route path="admin/events/:id" element={<AdminEventFormPage />} />
          <Route path="admin/positions" element={<AdminPositionsPage />} />
          <Route path="admin/positions/new" element={<AdminPositionPage />} />
          <Route path="admin/positions/:id" element={<AdminPositionPage />} />
          <Route path="admin/applications" element={<Navigate to="/admin/positions" replace />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
