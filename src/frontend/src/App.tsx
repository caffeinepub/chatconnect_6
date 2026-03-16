import { Toaster } from "@/components/ui/sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import ChatLayout from "./components/ChatLayout";
import { useActor } from "./hooks/useActor";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useMyProfile } from "./hooks/useQueries";
import AdminDashboard from "./pages/AdminDashboard";
import LandingPage from "./pages/LandingPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import SettingsPage from "./pages/SettingsPage";
import type { AppView } from "./types";

export default function App() {
  const { identity, isInitializing, clear } = useInternetIdentity();
  const {
    data: myProfile,
    isLoading: profileLoading,
    isFetched,
  } = useMyProfile();
  const { actor } = useActor() as any;
  const queryClient = useQueryClient();
  const [currentView, setCurrentView] = useState<AppView>("landing");
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark]);

  useEffect(() => {
    if (!actor || !identity) return;
    (actor as any).updateLastSeen().catch(() => {});
    const interval = setInterval(() => {
      (actor as any).updateLastSeen().catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, [actor, identity]);

  const isAuthenticated = !!identity;
  const showProfileSetup =
    isAuthenticated && !profileLoading && isFetched && myProfile === null;

  useEffect(() => {
    if (isInitializing || (isAuthenticated && profileLoading && !isFetched))
      return;
    if (!isAuthenticated) {
      setCurrentView("landing");
    } else if (showProfileSetup) {
      setCurrentView("register");
    } else if (myProfile) {
      setCurrentView((prev) =>
        prev === "landing" || prev === "register" ? "chat" : prev,
      );
    }
  }, [
    isAuthenticated,
    showProfileSetup,
    myProfile,
    isInitializing,
    profileLoading,
    isFetched,
  ]);

  const handleLogout = async () => {
    await clear();
    queryClient.clear();
    setCurrentView("landing");
  };

  if (isInitializing || (isAuthenticated && profileLoading && !isFetched)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <img
            src="/assets/generated/chatconnect-logo-transparent.dim_120x120.png"
            alt="ChatConnect"
            className="w-16 h-16 animate-pulse"
          />
          <p className="text-muted-foreground text-sm">
            Loading ChatConnect...
          </p>
        </div>
      </div>
    );
  }

  const sharedProps = {
    isDark,
    setIsDark,
    myProfile: myProfile ?? null,
    setCurrentView,
  };

  return (
    <div className="min-h-screen bg-background font-body">
      {currentView === "landing" && <LandingPage {...sharedProps} />}
      {currentView === "register" && (
        <RegisterPage onRegistered={() => setCurrentView("chat")} />
      )}
      {currentView === "chat" && myProfile && (
        <ChatLayout
          {...sharedProps}
          myProfile={myProfile}
          identity={identity}
          onLogout={handleLogout}
        />
      )}
      {currentView === "admin" && myProfile?.isAdmin && (
        <AdminDashboard {...sharedProps} />
      )}
      {currentView === "profile" && <ProfilePage {...sharedProps} />}
      {currentView === "settings" && <SettingsPage {...sharedProps} />}
      <Toaster position="top-center" richColors />
    </div>
  );
}
