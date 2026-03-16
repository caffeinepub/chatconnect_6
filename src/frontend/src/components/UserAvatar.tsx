import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const COLORS = [
  "bg-emerald-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-blue-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-orange-500",
  "bg-yellow-500",
];

function getColorFromName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface UserAvatarProps {
  displayName: string;
  profilePicUrl?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  isOnline?: boolean;
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

export default function UserAvatar({
  displayName,
  profilePicUrl,
  size = "md",
  className,
  isOnline,
}: UserAvatarProps) {
  const color = getColorFromName(displayName || "?");
  const initials = getInitials(displayName || "?");

  return (
    <div className={cn("relative flex-shrink-0", className)}>
      <Avatar className={cn(sizeClasses[size])}>
        {profilePicUrl && <AvatarImage src={profilePicUrl} alt={displayName} />}
        <AvatarFallback className={cn(color, "text-white font-semibold")}>
          {initials}
        </AvatarFallback>
      </Avatar>
      {isOnline !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2 border-background",
            size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5",
            isOnline ? "bg-primary" : "bg-muted-foreground",
          )}
        />
      )}
    </div>
  );
}
