import React, { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { DashboardLayout } from './components/DashboardLayout';
import { FaceScannerStudio } from './components/FaceScannerStudio';
import { ToneCraftProvider, useToneCraft } from './context/ToneCraftContext';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage';
import { ClosetSynergyPage } from './pages/dashboard/ClosetSynergyPage';
import { ColorAnalysisPage } from './pages/dashboard/ColorAnalysisPage';
import { GenderSuggestionsPage } from './pages/dashboard/GenderSuggestionsPage';
import { OutfitGeneratorPage } from './pages/dashboard/OutfitGeneratorPage';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { SelfAnalysisPage } from './pages/dashboard/SelfAnalysisPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { StyleTimelinePage } from './pages/dashboard/StyleTimelinePage';
import { StylistScannerPage } from './pages/dashboard/StylistScannerPage';
import { TripPlannerPage } from './pages/dashboard/TripPlannerPage';
import { VirtualClosetPage } from './pages/dashboard/VirtualClosetPage';
import { VirtualTryOnPage } from './pages/dashboard/VirtualTryOnPage';

// Reset scroll position when navigating between routes
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

// Redirect unauthenticated users to /login while preserving intended destination
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({
  children,
}) => {
  const { isAuthenticated } = useToneCraft();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

// Route /dashboard index to the signed-in user's active gender Daily Edit
const DashboardIndexRedirect: React.FC = () => {
  const { user } = useToneCraft();
  const defaultPath =
    user.gender === 'men'
      ? '/dashboard/men-daily-edit'
      : '/dashboard/women-daily-edit';

  return <Navigate to={defaultPath} replace />;
};

// Wrapper so FaceScannerStudio receives the active auth token from ToneCraftContext
const FaceGroomingRoute: React.FC = () => {
  const toneCraft = useToneCraft() as { token?: string; accessToken?: string };
  const authToken =
    toneCraft.token ??
    toneCraft.accessToken ??
    localStorage.getItem('tonecraft_access_token') ?? localStorage.getItem('tonecraft_token') ??
    localStorage.getItem('token') ??
    '';

  return <FaceScannerStudio token={authToken} />;
};

const AppRoutes: React.FC = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public & Auth Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected Studio Dashboard Shell */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardIndexRedirect />} />

          {/* Gender-Specific Curated Edits */}
          <Route
            path="women-daily-edit"
            element={<GenderSuggestionsPage pageKey="women-daily-edit" />}
          />
          <Route
            path="women-occasion-edit"
            element={<GenderSuggestionsPage pageKey="women-occasion-edit" />}
          />
          <Route
            path="men-daily-edit"
            element={<GenderSuggestionsPage pageKey="men-daily-edit" />}
          />
          <Route
            path="men-formal-edit"
            element={<GenderSuggestionsPage pageKey="men-formal-edit" />}
          />

          {/* Core Studio & Color Analysis */}
          <Route path="overview" element={<OverviewPage />} />
          <Route path="color-analysis" element={<ColorAnalysisPage />} />
          <Route path="stylist-scanner" element={<StylistScannerPage />} />
          <Route path="face-grooming" element={<FaceGroomingRoute />} />
          <Route path="self-analysis" element={<SelfAnalysisPage />} />

          {/* Wardrobe, Outfits, Try-On & Shopping */}
          <Route path="virtual-closet" element={<VirtualClosetPage />} />
          <Route path="outfit-generator" element={<OutfitGeneratorPage />} />
          <Route path="virtual-try-on" element={<VirtualTryOnPage />} />
          <Route path="closet-synergy" element={<ClosetSynergyPage />} />

          {/* Planning, Insights & Settings */}
          <Route path="trip-planner" element={<TripPlannerPage />} />
          <Route path="style-timeline" element={<StyleTimelinePage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ToneCraftProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ToneCraftProvider>
  );
};

export default App;

