import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useRegisterUser } from "../hooks/useQueries";

interface RegisterPageProps {
  onRegistered: () => void;
}

export default function RegisterPage({ onRegistered }: RegisterPageProps) {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [errors, setErrors] = useState<{
    username?: string;
    displayName?: string;
  }>({});
  const register = useRegisterUser();

  const validate = () => {
    const e: { username?: string; displayName?: string } = {};
    if (!username.trim()) e.username = "Username is required";
    else if (!/^[a-z0-9_]{3,20}$/.test(username))
      e.username = "3-20 chars, lowercase letters, numbers, underscores only";
    if (!displayName.trim()) e.displayName = "Display name is required";
    else if (displayName.trim().length < 2)
      e.displayName = "At least 2 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      const result = await register.mutateAsync({
        username: username.trim(),
        displayName: displayName.trim(),
      });
      if (result.ok) {
        toast.success("Welcome to ChatConnect!");
        onRegistered();
      } else {
        toast.error(result.error || "Registration failed");
      }
    } catch {
      toast.error("Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-center mb-8">
          <img
            src="/assets/generated/chatconnect-logo-transparent.dim_120x120.png"
            alt="ChatConnect"
            className="w-16 h-16 mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-foreground">
            Create your profile
          </h1>
          <p className="text-muted-foreground mt-2">
            Choose a username and display name to get started.
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-xs">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-foreground font-medium">
                Username
              </Label>
              <Input
                id="username"
                placeholder="e.g. john_doe"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className={errors.username ? "border-destructive" : ""}
                autoComplete="username"
                data-ocid="register.username_input"
              />
              {errors.username && (
                <p
                  className="text-destructive text-sm"
                  data-ocid="register.error_state"
                >
                  {errors.username}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="displayName"
                className="text-foreground font-medium"
              >
                Display Name
              </Label>
              <Input
                id="displayName"
                placeholder="e.g. John Doe"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={errors.displayName ? "border-destructive" : ""}
                autoComplete="name"
                data-ocid="register.displayname_input"
              />
              {errors.displayName && (
                <p className="text-destructive text-sm">{errors.displayName}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:opacity-90 rounded-full py-5"
              disabled={register.isPending}
              data-ocid="register.submit_button"
            >
              {register.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating
                  profile...
                </>
              ) : (
                "Join ChatConnect"
              )}
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
