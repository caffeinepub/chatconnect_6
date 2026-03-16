import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Ban, FileImage, MessageSquare, Users } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "../components/UserAvatar";
import {
  useAdminStats,
  useAllConversations,
  useAllUsers,
  useBlockUser,
} from "../hooks/useQueries";
import type { AppView, UserProfile } from "../types";

function nanoToMs(n: bigint): number {
  return Number(n) / 1_000_000;
}

function formatLastSeen(ns: bigint): string {
  const ms = nanoToMs(ns);
  if (ms === 0) return "Never";
  return new Date(ms).toLocaleString();
}

interface AdminDashboardProps {
  myProfile: UserProfile | null;
  setCurrentView: (v: AppView) => void;
  isDark: boolean;
  setIsDark: (v: boolean) => void;
}

export default function AdminDashboard({
  setCurrentView,
}: AdminDashboardProps) {
  const { data: stats } = useAdminStats();
  const { data: users = [] } = useAllUsers();
  const { data: conversations = [] } = useAllConversations();
  const blockUser = useBlockUser();

  const statCards = [
    {
      label: "Total Users",
      value: stats ? Number(stats.totalUsers) : "—",
      icon: Users,
      color: "text-chart-1",
      bg: "bg-chart-1/10",
    },
    {
      label: "Conversations",
      value: stats ? Number(stats.totalConversations) : "—",
      icon: MessageSquare,
      color: "text-chart-2",
      bg: "bg-chart-2/10",
    },
    {
      label: "Total Messages",
      value: stats ? Number(stats.totalMessages) : "—",
      icon: MessageSquare,
      color: "text-chart-3",
      bg: "bg-chart-3/10",
    },
    {
      label: "Media Messages",
      value: stats ? Number(stats.mediaMessages) : "—",
      icon: FileImage,
      color: "text-chart-5",
      bg: "bg-chart-5/10",
    },
    {
      label: "Blocked Users",
      value: stats ? Number(stats.blockedUsers) : "—",
      icon: Ban,
      color: "text-destructive",
      bg: "bg-destructive/10",
    },
  ];

  const handleBlock = async (user: UserProfile) => {
    try {
      await blockUser.mutateAsync({
        target: user.id,
        blocked: !user.isBlocked,
      });
      toast.success(user.isBlocked ? "User unblocked" : "User blocked");
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div
      className="min-h-screen bg-background"
      data-ocid="admin.dashboard_page"
    >
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentView("chat")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Admin Dashboard</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Stats */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Overview
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {statCards.map((s) => (
              <div
                key={s.label}
                className="bg-card border border-border rounded-xl p-4"
              >
                <div
                  className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-3`}
                >
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
                <p className="text-2xl font-bold text-foreground">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Users Table */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Users ({users.length})
          </h2>
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <Table data-ocid="admin.table">
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Last Seen</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user, idx) => (
                  <TableRow
                    key={user.id.toString()}
                    data-ocid={`admin.row.${Math.min(idx + 1, 3)}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          displayName={user.displayName}
                          profilePicUrl={user.profilePicUrl || undefined}
                          size="sm"
                        />
                        <span className="font-medium text-sm">
                          {user.displayName}
                        </span>
                        {user.isAdmin && (
                          <Badge variant="secondary" className="text-xs">
                            Admin
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      @{user.username}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatLastSeen(user.lastSeen)}
                    </TableCell>
                    <TableCell>
                      {user.isBlocked ? (
                        <Badge variant="destructive" className="text-xs">
                          Blocked
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs text-primary border-primary"
                        >
                          Active
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!user.isAdmin && (
                        <Button
                          variant={user.isBlocked ? "outline" : "ghost"}
                          size="sm"
                          className={
                            user.isBlocked
                              ? ""
                              : "text-destructive hover:text-destructive"
                          }
                          onClick={() => handleBlock(user)}
                          disabled={blockUser.isPending}
                          data-ocid="admin.delete_button"
                        >
                          {user.isBlocked ? "Unblock" : "Block"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>

        {/* Conversations */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-4">
            All Conversations ({conversations.length})
          </h2>
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Conversation ID</TableHead>
                  <TableHead>Participant 1</TableHead>
                  <TableHead>Participant 2</TableHead>
                  <TableHead>Last Message</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {conversations.map((conv) => (
                  <TableRow key={conv.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {conv.id.slice(0, 12)}...
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {conv.participant1.toString().slice(0, 12)}...
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {conv.participant2.toString().slice(0, 12)}...
                    </TableCell>
                    <TableCell className="text-sm">
                      {conv.lastMessagePreview || "No messages"}
                    </TableCell>
                  </TableRow>
                ))}
                {conversations.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No conversations yet
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      </main>
    </div>
  );
}
