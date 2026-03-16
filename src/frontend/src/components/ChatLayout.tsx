import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useActor } from "../hooks/useActor";
import { useMyConversations } from "../hooks/useQueries";
import type { AppView, Conversation, UserProfile } from "../types";
import ChatSidebar from "./ChatSidebar";
import ChatWindow from "./ChatWindow";

interface ChatLayoutProps {
  myProfile: UserProfile;
  identity: any;
  isDark: boolean;
  setIsDark: (v: boolean) => void;
  setCurrentView: (v: AppView) => void;
  onLogout: () => void;
}

type ProfileMap = Record<string, UserProfile>;

export default function ChatLayout({
  myProfile,
  identity,
  setCurrentView,
  onLogout,
}: ChatLayoutProps) {
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [otherUserProfiles, setOtherUserProfiles] = useState<ProfileMap>({});
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const { data: conversations = [] } = useMyConversations();
  const { actor } = useActor() as any;

  const myPrincipal = myProfile.id.toString();

  // biome-ignore lint/correctness/useExhaustiveDependencies: otherUserProfiles is intentionally excluded to avoid infinite loop
  useEffect(() => {
    if (!actor || !conversations.length) return;
    const unknownPrincipals = conversations
      .map((c: Conversation) => {
        return c.participant1.toString() === myPrincipal
          ? c.participant2
          : c.participant1;
      })
      .filter((p: any) => !otherUserProfiles[p.toString()]);

    if (unknownPrincipals.length === 0) return;

    Promise.all(
      unknownPrincipals.map((p: any) =>
        (actor as any).getProfileByPrincipal(p),
      ),
    ).then((profiles: any[]) => {
      const map: ProfileMap = {};
      profiles.forEach((profile: any, i: number) => {
        if (profile) {
          map[unknownPrincipals[i].toString()] = profile;
        }
      });
      setOtherUserProfiles((prev) => ({ ...prev, ...map }));
    });
  }, [conversations, actor, myPrincipal]);

  const activeConversation =
    conversations.find((c: Conversation) => c.id === activeConversationId) ??
    null;

  const getOtherProfile = (conv: Conversation | null): UserProfile | null => {
    if (!conv) return null;
    const otherPrincipal =
      conv.participant1.toString() === myPrincipal
        ? conv.participant2.toString()
        : conv.participant1.toString();
    return otherUserProfiles[otherPrincipal] ?? null;
  };

  const handleSetActiveConversation = (id: string | null) => {
    setActiveConversationId(id);
    if (id) setMobileShowChat(true);
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <div
        className={cn(
          "w-full md:w-80 lg:w-96 flex-shrink-0 h-full",
          mobileShowChat ? "hidden md:flex" : "flex",
        )}
      >
        <div className="w-full">
          <ChatSidebar
            myProfile={myProfile}
            identity={identity}
            activeConversationId={activeConversationId}
            setActiveConversationId={handleSetActiveConversation}
            setCurrentView={setCurrentView}
            onLogout={onLogout}
            otherUserProfiles={otherUserProfiles}
            setOtherUserProfiles={setOtherUserProfiles}
          />
        </div>
      </div>

      {/* Chat window */}
      <div
        className={cn(
          "flex-1 h-full",
          mobileShowChat ? "flex" : "hidden md:flex",
        )}
      >
        {activeConversation ? (
          <div className="w-full h-full">
            <ChatWindow
              conversation={activeConversation}
              myProfile={myProfile}
              otherProfile={getOtherProfile(activeConversation)}
              onBack={() => {
                setMobileShowChat(false);
                setActiveConversationId(null);
              }}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-background">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <MessageCircle className="h-12 w-12 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">
                ChatConnect
              </h2>
              <p className="text-muted-foreground max-w-xs">
                Select a conversation to start messaging, or start a new chat.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
