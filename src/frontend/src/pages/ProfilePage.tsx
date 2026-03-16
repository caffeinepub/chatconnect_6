import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Camera, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob } from "../backend";
import UserAvatar from "../components/UserAvatar";
import { useUpdateProfile } from "../hooks/useQueries";
import type { AppView, UserProfile } from "../types";

interface ProfilePageProps {
  myProfile: UserProfile | null;
  setCurrentView: (v: AppView) => void;
  isDark: boolean;
  setIsDark: (v: boolean) => void;
}

export default function ProfilePage({
  myProfile,
  setCurrentView,
  isDark,
  setIsDark,
}: ProfilePageProps) {
  const [displayName, setDisplayName] = useState(myProfile?.displayName ?? "");
  const [bio, setBio] = useState(myProfile?.bio ?? "");
  const [profilePicUrl, setProfilePicUrl] = useState(
    myProfile?.profilePicUrl ?? "",
  );
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const updateProfile = useUpdateProfile();

  const handlePicUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    try {
      setUploadProgress(0);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((p) =>
        setUploadProgress(p),
      );
      const url = blob.getDirectURL();
      setProfilePicUrl(url);
      setUploadProgress(null);
      toast.success("Profile picture updated");
    } catch {
      toast.error("Upload failed");
      setUploadProgress(null);
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      toast.error("Display name is required");
      return;
    }
    try {
      await updateProfile.mutateAsync({
        displayName: displayName.trim(),
        profilePicUrl,
        bio,
      });
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to update profile");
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
          <h1 className="text-xl font-bold text-foreground">My Profile</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <UserAvatar
                displayName={displayName || "?"}
                profilePicUrl={profilePicUrl || undefined}
                size="xl"
              />
              <Button
                size="icon"
                className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-primary-foreground"
                onClick={() => fileInputRef.current?.click()}
                data-ocid="profile.upload_button"
              >
                <Camera className="h-4 w-4" />
              </Button>
            </div>
            {uploadProgress !== null && (
              <div className="w-full max-w-xs">
                <Progress value={uploadProgress} className="h-1.5" />
                <p className="text-xs text-muted-foreground text-center mt-1">
                  Uploading {Math.round(uploadProgress)}%
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && handlePicUpload(e.target.files[0])
              }
            />
          </div>

          {myProfile && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                @{myProfile.username}
              </p>
            </div>
          )}

          <div className="space-y-4">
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
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-sm font-medium text-foreground">
              Dark Mode
            </span>
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              className="text-2xl"
              data-ocid="settings.darkmode_toggle"
            >
              {isDark ? "☀️" : "🌙"}
            </button>
          </div>

          <Button
            className="w-full bg-primary text-primary-foreground hover:opacity-90"
            onClick={handleSave}
            disabled={updateProfile.isPending}
            data-ocid="profile.save_button"
          >
            {updateProfile.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Save Profile"
            )}
          </Button>
        </div>
      </main>
    </div>
  );
}
