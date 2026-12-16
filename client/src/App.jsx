// All the pages of the app and who may see them.
import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout.jsx";
import { DashboardLayout } from "./components/DashboardLayout.jsx";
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
import { ForgotPasswordPage } from "./pages/account/ForgotPasswordPage.jsx";
import { ResetPasswordPage } from "./pages/account/ResetPasswordPage.jsx";
import { UnsubscribePage } from "./pages/account/UnsubscribePage.jsx";
import { NewsPage } from "./pages/public/NewsPage.jsx";
import { AccountPage } from "./pages/member/AccountPage.jsx";
import { DashboardPage } from "./pages/member/DashboardPage.jsx";
import { JoinPage } from "./pages/member/JoinPage.jsx";
import { AdminHomePage } from "./pages/admin/AdminHomePage.jsx";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage.jsx";
import { AdminEventFormPage } from "./pages/admin/AdminEventFormPage.jsx";
import { AdminPositionsPage } from "./pages/admin/AdminPositionsPage.jsx";
import { AdminPositionPage } from "./pages/admin/AdminPositionPage.jsx";
import { AdminAnnouncementsPage } from "./pages/admin/AdminAnnouncementsPage.jsx";
import { AdminAnnouncementFormPage } from "./pages/admin/AdminAnnouncementFormPage.jsx";
import { AdminMembersPage } from "./pages/admin/AdminMembersPage.jsx";
import { AdminEmailsPage } from "./pages/admin/AdminEmailsPage.jsx";
import { AdminGalleryPage } from "./pages/admin/AdminGalleryPage.jsx";
import { AdminContentPage } from "./pages/admin/AdminContentPage.jsx";
import { AdminFormsPage } from "./pages/admin/AdminFormsPage.jsx";
import { AdminFormEditPage } from "./pages/admin/AdminFormEditPage.jsx";
import { AdminFormResponsesPage } from "./pages/admin/AdminFormResponsesPage.jsx";
import { CheckInPage } from "./pages/admin/CheckInPage.jsx";
import { FormsPage } from "./pages/forms/FormsPage.jsx";
import { FormPage } from "./pages/forms/FormPage.jsx";
import { QuizzesPage } from "./pages/quiz/QuizzesPage.jsx";
import { QuizPlayPage } from "./pages/quiz/QuizPlayPage.jsx";
import { AdminQuizzesPage } from "./pages/admin/AdminQuizzesPage.jsx";
import { AdminQuizEditPage } from "./pages/admin/AdminQuizEditPage.jsx";
import { AdminQuizLivePage } from "./pages/admin/AdminQuizLivePage.jsx";
import { AdminStatsPage } from "./pages/admin/AdminStatsPage.jsx";
import { IdeasPage } from "./pages/ideas/IdeasPage.jsx";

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
        <Route path="news" element={<NewsPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="unsubscribe" element={<UnsubscribePage />} />
        {/* Join: public page (it asks visitors to create an account first). */}
        <Route path="join" element={<JoinPage />} />
        <Route path="apply" element={<Navigate to="/join" replace />} />

        {/* Logged-in members. The dashboard pages share the panel on the left. */}
        <Route element={<RequireAuth />}>
          {/* Opened by scanning a member's QR code; the page itself checks the admin role. */}
          <Route path="check-in/:token" element={<CheckInPage />} />
          <Route element={<DashboardLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="forms" element={<FormsPage />} />
            <Route path="forms/:id" element={<FormPage />} />
            <Route path="quizzes" element={<QuizzesPage />} />
            <Route path="quizzes/:id" element={<QuizPlayPage />} />
            <Route path="ideas" element={<IdeasPage />} />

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
              <Route path="admin/announcements" element={<AdminAnnouncementsPage />} />
              <Route path="admin/announcements/new" element={<AdminAnnouncementFormPage />} />
              <Route path="admin/announcements/:id" element={<AdminAnnouncementFormPage />} />
              <Route path="admin/members" element={<AdminMembersPage />} />
              <Route path="admin/emails" element={<AdminEmailsPage />} />
              <Route path="admin/gallery" element={<AdminGalleryPage />} />
              <Route path="admin/content" element={<AdminContentPage />} />
              <Route path="admin/forms" element={<AdminFormsPage />} />
              <Route path="admin/forms/new" element={<AdminFormEditPage />} />
              <Route path="admin/forms/:id" element={<AdminFormEditPage />} />
              <Route path="admin/forms/:id/responses" element={<AdminFormResponsesPage />} />
              <Route path="admin/quizzes" element={<AdminQuizzesPage />} />
              <Route path="admin/quizzes/new" element={<AdminQuizEditPage />} />
              <Route path="admin/quizzes/:id" element={<AdminQuizEditPage />} />
              <Route path="admin/quizzes/:id/live" element={<AdminQuizLivePage />} />
              <Route path="admin/stats" element={<AdminStatsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
