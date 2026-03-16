import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useUpdateProfile } from "../hooks/useQueries";
import type { AppView, UserProfile } from "../types";

interface SettingsPageProps {
  myProfile: UserProfile | null;
  setCurrentView: (v: AppView) => void;
  isDark: boolean;
  setIsDark: (v: boolean) => void;
}

export default function SettingsPage({
  myProfile,
  setCurrentView,
  isDark,
  setIsDark,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(myProfile?.displayName ?? "");
  const [bio, setBio] = useState(myProfile?.bio ?? "");
  const updateProfile = useUpdateProfile();

  const handleSave = async () => {
    if (!displayName.trim()) {
      toast.error("Display name is required");
      return;
    }
    try {
      await updateProfile.mutateAsync({
        displayName: displayName.trim(),
        profilePicUrl: myProfile?.profilePicUrl ?? "",
        bio,
      });
      toast.success("Settings saved!");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentView("chat")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Settings</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Profile settings */}
        <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Profile</h2>
          <div className="space-y-2">
            <Label>Display Name</Label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your display name"
              data-ocid="profile.displayname_input"
            />
          </div>
          <div className="space-y-2">
            <Label>Bio</Label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people about yourself..."
              className="resize-none"
              rows={3}
            />
          </div>
          <Button
            className="bg-primary text-primary-foreground hover:opacity-90"
            onClick={handleSave}
            disabled={updateProfile.isPending}
            data-ocid="profile.save_button"
          >
            {updateProfile.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </section>

        {/* Appearance */}
        <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Appearance</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Dark Mode</p>
              <p className="text-xs text-muted-foreground">
                Switch between light and dark themes
              </p>
            </div>
            <Switch
              checked={isDark}
              onCheckedChange={setIsDark}
              data-ocid="settings.darkmode_toggle"
            />
          </div>
        </section>

        {/* Privacy */}
        <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Privacy & Safety</h2>
          <p className="text-sm text-muted-foreground">
            ChatConnect is built on the Internet Computer blockchain. Your
            messages are stored securely and your identity is managed by
            Internet Identity — no passwords required.
          </p>
        </section>

        {/* Legal */}
        <section className="bg-card border border-border rounded-2xl p-6 space-y-3">
          <h2 className="font-semibold text-foreground">Legal</h2>
          <Separator />
          <div className="space-y-2">
            <button
              type="button"
              className="block text-sm text-primary hover:underline text-left"
            >
              Terms of Service
            </button>
            <button
              type="button"
              className="block text-sm text-primary hover:underline text-left"
            >
              Privacy Policy
            </button>
          </div>
        </section>
      </main>

      <footer className="max-w-2xl mx-auto px-4 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
