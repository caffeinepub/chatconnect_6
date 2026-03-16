import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminStats, Conversation, Message, UserProfile } from "../types";
import { useActor } from "./useActor";

function useTypedActor() {
  const { actor, isFetching } = useActor();
  return { actor: actor as any, isFetching };
}

export function useMyProfile() {
  const { actor, isFetching } = useTypedActor();
  const query = useQuery<UserProfile | null>({
    queryKey: ["myProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMyProfile();
    },
    enabled: !!actor && !isFetching,
    retry: false,
  });
  return {
    ...query,
    isLoading: isFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useMyConversations() {
  const { actor, isFetching } = useTypedActor();
  return useQuery<Conversation[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyConversations();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
  });
}

export function useMessages(conversationId: string | null) {
  const { actor, isFetching } = useTypedActor();
  return useQuery<Message[]>({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      if (!actor || !conversationId) return [];
      return actor.getMessages(conversationId);
    },
    enabled: !!actor && !isFetching && !!conversationId,
    refetchInterval: 2000,
  });
}

export function useTypingUsers(conversationId: string | null) {
  const { actor, isFetching } = useTypedActor();
  return useQuery<Principal[]>({
    queryKey: ["typing", conversationId],
    queryFn: async () => {
      if (!actor || !conversationId) return [];
      return actor.getTypingUsers(conversationId);
    },
    enabled: !!actor && !isFetching && !!conversationId,
    refetchInterval: 2000,
  });
}

export function useSearchUsers(query: string) {
  const { actor, isFetching } = useTypedActor();
  return useQuery<UserProfile[]>({
    queryKey: ["searchUsers", query],
    queryFn: async () => {
      if (!actor || !query.trim()) return [];
      return actor.searchUsers(query);
    },
    enabled: !!actor && !isFetching && query.trim().length > 0,
  });
}

export function useAllUsers() {
  const { actor, isFetching } = useTypedActor();
  return useQuery<UserProfile[]>({
    queryKey: ["allUsers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUsers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAdminStats() {
  const { actor, isFetching } = useTypedActor();
  return useQuery<AdminStats | null>({
    queryKey: ["adminStats"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getAdminStats();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useAllConversations() {
  const { actor, isFetching } = useTypedActor();
  return useQuery<Conversation[]>({
    queryKey: ["allConversations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllConversations();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useUnreadCount() {
  const { actor, isFetching } = useTypedActor();
  return useQuery<bigint>({
    queryKey: ["unreadCount"],
    queryFn: async () => {
      if (!actor) return BigInt(0);
      return actor.getUnreadCount();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
  });
}

export function useRegisterUser() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      username,
      displayName,
    }: { username: string; displayName: string }) => {
      return actor.registerUser(username, displayName);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["myProfile"] }),
  });
}

export function useUpdateProfile() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      displayName,
      profilePicUrl,
      bio,
    }: { displayName: string; profilePicUrl: string; bio: string }) => {
      return actor.updateMyProfile(displayName, profilePicUrl, bio);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["myProfile"] }),
  });
}

export function useSendMessage() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conversationId,
      messageType,
      textContent,
      mediaUrl,
    }: {
      conversationId: string;
      messageType: string;
      textContent: string;
      mediaUrl: string;
    }) => {
      return actor.sendMessage(
        conversationId,
        messageType,
        textContent,
        mediaUrl,
      );
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["messages", vars.conversationId] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useDeleteMessage() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      messageId,
      conversationId: _conversationId,
    }: { messageId: string; conversationId: string }) => {
      return actor.deleteMessage(messageId);
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["messages", vars.conversationId] });
    },
  });
}

export function useGetOrCreateConversation() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (otherUser: Principal) => {
      return actor.getOrCreateConversation(otherUser);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useMarkMessagesRead() {
  const { actor } = useTypedActor();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      return actor.markMessagesRead(conversationId);
    },
  });
}

export function useSetTyping() {
  const { actor } = useTypedActor();
  return useMutation({
    mutationFn: async ({
      conversationId,
      typing,
    }: { conversationId: string; typing: boolean }) => {
      return actor.setTyping(conversationId, typing);
    },
  });
}

export function useBlockUser() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      target,
      blocked,
    }: { target: Principal; blocked: boolean }) => {
      return actor.blockUser(target, blocked);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["allUsers"] });
      qc.invalidateQueries({ queryKey: ["myProfile"] });
    },
  });
}

export function useArchiveConversation() {
  const { actor } = useTypedActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      convId,
      archive,
    }: { convId: string; archive: boolean }) => {
      return actor.archiveConversation(convId, archive);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });
}

export function useGetProfileByPrincipal(principal: Principal | null) {
  const { actor, isFetching } = useTypedActor();
  return useQuery<UserProfile | null>({
    queryKey: ["profile", principal?.toString()],
    queryFn: async () => {
      if (!actor || !principal) return null;
      return actor.getProfileByPrincipal(principal);
    },
    enabled: !!actor && !isFetching && !!principal,
  });
}
