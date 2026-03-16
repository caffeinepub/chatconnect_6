import type { Principal } from "@icp-sdk/core/principal";

export type UserProfile = {
  id: Principal;
  username: string;
  displayName: string;
  profilePicUrl: string;
  bio: string;
  lastSeen: bigint;
  isAdmin: boolean;
  isBlocked: boolean;
  createdAt: bigint;
};

export type Conversation = {
  id: string;
  participant1: Principal;
  participant2: Principal;
  createdAt: bigint;
  lastMessageAt: bigint;
  lastMessagePreview: string;
  isArchivedBy1: boolean;
  isArchivedBy2: boolean;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: Principal;
  messageType: string;
  textContent: string;
  mediaUrl: string;
  timestamp: bigint;
  isDeleted: boolean;
  isRead: boolean;
};

export type AdminStats = {
  totalUsers: bigint;
  totalConversations: bigint;
  totalMessages: bigint;
  blockedUsers: bigint;
  mediaMessages: bigint;
};

export type AppView =
  | "landing"
  | "register"
  | "chat"
  | "admin"
  | "profile"
  | "settings";
