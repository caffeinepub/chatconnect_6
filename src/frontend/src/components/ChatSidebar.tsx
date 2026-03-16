import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Principal } from "@icp-sdk/core/principal";
import { Archive, LogOut, MoreVertical, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useArchiveConversation,
  useGetOrCreateConversation,
  useMyConversations,
  useSearchUsers,
} from "../hooks/useQueries";
import type { AppView, Conversation, UserProfile } from "../types";
import UserAvatar from "./UserAvatar";

function formatTime(nanoseconds: bigint): string {
  const ms = Number(nanoseconds) / 1_000_000;
  if (ms === 0) return "";
  const now = Date.now();
  const diff = now - ms;
  if (diff < 60000) return "now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) {
    return new Date(ms).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return new Date(ms).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

interface ChatSidebarProps {
  myProfile: UserProfile;
  identity: any;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  setCurrentView: (v: AppView) => void;
  onLogout: () => void;
  otherUserProfiles: Record<string, UserProfile>;
  setOtherUserProfiles: React.Dispatch<
    React.SetStateAction<Record<string, UserProfile>>
  >;
}

export default function ChatSidebar({
  myProfile,
  activeConversationId,
  setActiveConversationId,
  setCurrentView,
  onLogout,
  otherUserProfiles,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const { data: conversations = [] } = useMyConversations();
  const { data: foundUsers = [] } = useSearchUsers(userSearchQuery);
  const getOrCreate = useGetOrCreateConversation();
  const archiveConv = useArchiveConversation();

  const myPrincipal = myProfile.id.toString();

  const getOtherPrincipal = (conv: Conversation): string => {
    return conv.participant1.toString() === myPrincipal
      ? conv.participant2.toString()
      : conv.participant1.toString();
  };

  const getOtherProfile = (conv: Conversation): UserProfile | null => {
    return otherUserProfiles[getOtherPrincipal(conv)] ?? null;
  };

  const isArchived = (conv: Conversation): boolean => {
    return conv.participant1.toString() === myPrincipal
      ? conv.isArchivedBy1
      : conv.isArchivedBy2;
  };

  const filteredConversations = conversations
    .filter((c) => {
      const archived = isArchived(c);
      if (showArchived) return archived;
      if (!showArchived && archived) return false;
      if (!searchQuery.trim()) return true;
      const other = getOtherProfile(c);
      if (!other) return true;
      return (
        other.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        other.username.toLowerCase().includes(searchQuery.toLowerCase())
      );
    })
    .sort((a, b) => Number(b.lastMessageAt - a.lastMessageAt));

  const startChatWithUser = async (userPrincipal: Principal) => {
    try {
      const result = await getOrCreate.mutateAsync(userPrincipal);
      if (result.ok && result.conversation) {
        setActiveConversationId(result.conversation.id);
        setShowNewChat(false);
        setUserSearchQuery("");
      } else {
        toast.error(result.error || "Could not start conversation");
      }
    } catch {
      toast.error("Failed to start conversation");
    }
  };

  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      {/* Header */}
      <div className="chat-header-bg px-4 py-3 flex items-center justify-between flex-shrink-0">
        <button
          type="button"
          onClick={() => setCurrentView("profile")}
          className="flex items-center gap-2 hover:opacity-80"
        >
          <UserAvatar
            displayName={myProfile.displayName}
            profilePicUrl={myProfile.profilePicUrl || undefined}
            size="sm"
          />
          <span className="font-semibold text-foreground text-sm truncate max-w-[120px]">
            {myProfile.displayName}
          </span>
        </button>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={() => setShowNewChat(true)}
          >
            <Plus className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" data-ocid="nav.dropdown_menu">
              <DropdownMenuItem onClick={() => setCurrentView("profile")}>
                My Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setCurrentView("settings")}>
                Settings
              </DropdownMenuItem>
              {myProfile.isAdmin && (
                <DropdownMenuItem onClick={() => setCurrentView("admin")}>
                  Admin Dashboard
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setShowArchived(!showArchived)}>
                {showArchived ? "Show Active Chats" : "Archived Chats"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onLogout}
                className="text-destructive focus:text-destructive"
                data-ocid="nav.logout_button"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted border-0 rounded-full text-sm h-9"
            data-ocid="sidebar.search_input"
          />
        </div>
      </div>

      {/* Conversations */}
      <ScrollArea className="flex-1">
        <div data-ocid="sidebar.conversation_list">
          {filteredConversations.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-12 px-4 text-center"
              data-ocid="sidebar.empty_state"
            >
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Search className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm font-medium text-foreground">
                {showArchived ? "No archived chats" : "No conversations yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {showArchived ? "" : "Tap + to start a new chat"}
              </p>
            </div>
          ) : (
            filteredConversations.map((conv, idx) => {
              const otherProfile = getOtherProfile(conv);
              const displayName = otherProfile?.displayName ?? "Unknown";
              const avatarUrl = otherProfile?.profilePicUrl;
              const markerIdx = Math.min(idx + 1, 3);

              return (
                <div
                  key={conv.id}
                  // biome-ignore lint/a11y/useSemanticElements: conversation item needs div for nested buttons
                  role="button"
                  tabIndex={0}
                  data-ocid={`sidebar.conversation_item.${markerIdx}`}
                  className={cn(
                    "flex items-center gap-3 px-3 py-3 cursor-pointer hover:bg-sidebar-accent group",
                    activeConversationId === conv.id && "bg-sidebar-accent",
                  )}
                  onClick={() => setActiveConversationId(conv.id)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && setActiveConversationId(conv.id)
                  }
                >
                  <UserAvatar
                    displayName={displayName}
                    profilePicUrl={avatarUrl || undefined}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm text-foreground truncate">
                        {displayName}
                      </span>
                      <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                        {formatTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {conv.lastMessagePreview || "No messages yet"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        asChild
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            archiveConv.mutate({
                              convId: conv.id,
                              archive: !isArchived(conv),
                            });
                          }}
                        >
                          <Archive className="h-4 w-4 mr-2" />
                          {isArchived(conv) ? "Unarchive" : "Archive"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* New Chat Dialog */}
      <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
        <DialogContent className="max-w-sm" data-ocid="sidebar.dialog">
          <DialogHeader>
            <DialogTitle>New Conversation</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="pl-9"
                autoFocus
              />
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1">
              {foundUsers
                .filter((u) => u.id.toString() !== myProfile.id.toString())
                .map((user) => (
                  <button
                    type="button"
                    key={user.id.toString()}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted text-left"
                    onClick={() => startChatWithUser(user.id)}
                    disabled={getOrCreate.isPending}
                  >
                    <UserAvatar
                      displayName={user.displayName}
                      profilePicUrl={user.profilePicUrl || undefined}
                      size="sm"
                    />
                    <div>
                      <p className="font-medium text-sm">{user.displayName}</p>
                      <p className="text-xs text-muted-foreground">
                        @{user.username}
                      </p>
                    </div>
                  </button>
                ))}
              {userSearchQuery &&
                foundUsers.filter(
                  (u) => u.id.toString() !== myProfile.id.toString(),
                ).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No users found
                  </p>
                )}
              {!userSearchQuery && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Type to search for users
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
