import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Check,
  CheckCheck,
  ChevronLeft,
  Copy,
  Loader2,
  MoreVertical,
  Paperclip,
  Send,
  Smile,
  Trash2,
  X,
} from "lucide-react";
import {
  type DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { ExternalBlob } from "../backend";
import {
  useDeleteMessage,
  useMarkMessagesRead,
  useMessages,
  useSendMessage,
  useSetTyping,
  useTypingUsers,
} from "../hooks/useQueries";
import type { Conversation, Message, UserProfile } from "../types";
import MediaViewer from "./MediaViewer";
import UserAvatar from "./UserAvatar";

const COMMON_EMOJIS = [
  "\ud83d\ude00",
  "\ud83d\ude02",
  "\ud83d\ude0d",
  "\ud83e\udd70",
  "\ud83d\ude0a",
  "\ud83d\ude4c",
  "\ud83d\udc4d",
  "\u2764\ufe0f",
  "\ud83d\udd25",
  "\u2728",
  "\ud83d\ude2d",
  "\ud83e\udd23",
  "\ud83d\ude0e",
  "\ud83e\udd14",
  "\ud83d\udc4f",
  "\ud83c\udf89",
  "\ud83d\ude4f",
  "\ud83d\udcaf",
  "\ud83d\ude05",
  "\ud83e\udd72",
  "\ud83d\ude24",
  "\ud83e\udd2f",
  "\ud83e\udd73",
  "\ud83d\ude34",
  "\ud83e\udd29",
  "\ud83d\udcaa",
  "\ud83d\udc40",
  "\ud83e\udef6",
  "\ud83c\udf1f",
  "\ud83d\udcac",
];

function formatTimestamp(nanoseconds: bigint): string {
  const ms = Number(nanoseconds) / 1_000_000;
  return new Date(ms).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isOnline(lastSeen: bigint): boolean {
  const ms = Number(lastSeen) / 1_000_000;
  return Date.now() - ms < 5 * 60 * 1000;
}

interface ChatWindowProps {
  conversation: Conversation;
  myProfile: UserProfile;
  otherProfile: UserProfile | null;
  onBack: () => void;
}

export default function ChatWindow({
  conversation,
  myProfile,
  otherProfile,
  onBack,
}: ChatWindowProps) {
  const [text, setText] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingMedia, setPendingMedia] = useState<{
    url: string;
    type: string;
    file: File;
  } | null>(null);
  const [mediaViewer, setMediaViewer] = useState<{
    url: string;
    type: "image" | "video";
  } | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const myPrincipal = myProfile.id.toString();

  const { data: messages = [], isLoading: messagesLoading } = useMessages(
    conversation.id,
  );
  const { data: typingUsers = [] } = useTypingUsers(conversation.id);
  const sendMessage = useSendMessage();
  const deleteMessage = useDeleteMessage();
  const setTyping = useSetTyping();
  const markRead = useMarkMessagesRead();

  // biome-ignore lint/correctness/useExhaustiveDependencies: markRead intentionally excluded
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: markRead intentionally excluded
  useEffect(() => {
    if (messages.length > 0) {
      markRead.mutate(conversation.id);
    }
  }, [conversation.id, messages.length]);

  const isTyping = typingUsers.some((p) => p.toString() !== myPrincipal);

  // biome-ignore lint/correctness/useExhaustiveDependencies: setTyping intentionally excluded
  const handleTyping = useCallback(() => {
    setTyping.mutate({ conversationId: conversation.id, typing: true });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setTyping.mutate({ conversationId: conversation.id, typing: false });
    }, 2000);
  }, [conversation.id]);

  const handleFileSelect = async (file: File) => {
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("File too large. Maximum 50MB allowed.");
      return;
    }
    const isImageFile = file.type.startsWith("image/");
    const isVideoFile = file.type.startsWith("video/");
    if (!isImageFile && !isVideoFile) {
      toast.error("Only images and videos are supported.");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setPendingMedia({
      url: previewUrl,
      type: isImageFile ? "image" : "video",
      file,
    });
  };

  const handleSend = async () => {
    if (!text.trim() && !pendingMedia) return;
    try {
      if (pendingMedia) {
        setUploadProgress(0);
        const bytes = new Uint8Array(await pendingMedia.file.arrayBuffer());
        const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((p) =>
          setUploadProgress(p),
        );
        const mediaUrl = blob.getDirectURL();
        await sendMessage.mutateAsync({
          conversationId: conversation.id,
          messageType: pendingMedia.type,
          textContent: text.trim(),
          mediaUrl,
        });
        URL.revokeObjectURL(pendingMedia.url);
        setPendingMedia(null);
        setUploadProgress(null);
      } else {
        await sendMessage.mutateAsync({
          conversationId: conversation.id,
          messageType: "text",
          textContent: text.trim(),
          mediaUrl: "",
        });
      }
      setText("");
      setShowEmoji(false);
    } catch {
      toast.error("Failed to send message");
      setUploadProgress(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDeleteMessage = async (msg: Message) => {
    try {
      await deleteMessage.mutateAsync({
        messageId: msg.id,
        conversationId: conversation.id,
      });
    } catch {
      toast.error("Failed to delete message");
    }
  };

  const openMediaViewer = (url: string, type: "image" | "video") => {
    setMediaViewer({ url, type });
  };

  const displayName = otherProfile?.displayName ?? "Unknown";
  const online = otherProfile ? isOnline(otherProfile.lastSeen) : false;

  return (
    <div
      className="flex flex-col h-full relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      data-ocid="chat.dropzone"
    >
      {/* Drag overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-primary/10 border-2 border-dashed border-primary rounded-lg">
          <div className="text-center">
            <Paperclip className="h-12 w-12 text-primary mx-auto mb-2" />
            <p className="text-primary font-semibold">Drop to share</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="chat-header-bg px-4 py-3 flex items-center gap-3 flex-shrink-0 border-b border-border">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full md:hidden"
          onClick={onBack}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <UserAvatar
          displayName={displayName}
          profilePicUrl={otherProfile?.profilePicUrl || undefined}
          size="md"
          isOnline={online}
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground truncate">
            {displayName}
          </p>
          <p className="text-xs text-muted-foreground">
            {isTyping ? (
              <span className="text-primary animate-pulse">typing...</span>
            ) : online ? (
              "online"
            ) : otherProfile ? (
              `last seen ${formatTimestamp(otherProfile.lastSeen)}`
            ) : (
              ""
            )}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full flex-shrink-0"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>View Profile</DropdownMenuItem>
            <DropdownMenuItem>Search Messages</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto chat-scroll chat-bg px-4 py-4 space-y-1"
        data-ocid="chat.message_list"
      >
        {messagesLoading && messages.length === 0 ? (
          <div
            className="flex justify-center py-8"
            data-ocid="chat.loading_state"
          >
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center h-full py-12"
            data-ocid="chat.empty_state"
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <span className="text-2xl">\ud83d\udc4b</span>
            </div>
            <p className="text-foreground font-medium">
              Say hello to {displayName}!
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Send your first message below.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = msg.senderId.toString() === myPrincipal;
            const markerIdx = Math.min(idx + 1, 3);
            return (
              <div
                key={msg.id}
                data-ocid={`chat.message_item.${markerIdx}`}
                className={cn(
                  "flex",
                  isMine ? "justify-end" : "justify-start",
                  "animate-fade-up",
                )}
              >
                <ContextMenu>
                  <ContextMenuTrigger>
                    <div
                      className={cn(
                        "max-w-[70%] rounded-2xl px-3 py-2 shadow-xs",
                        isMine
                          ? "bubble-sent rounded-tr-sm"
                          : "bubble-received rounded-tl-sm",
                        msg.isDeleted && "opacity-50 italic",
                      )}
                    >
                      {msg.isDeleted ? (
                        <p className="text-sm">This message was deleted</p>
                      ) : (
                        <>
                          {/* Media */}
                          {(msg.messageType === "image" ||
                            msg.messageType === "video") &&
                            msg.mediaUrl && (
                              <button
                                type="button"
                                className="mb-1 cursor-pointer rounded-lg overflow-hidden max-w-[240px] block"
                                onClick={() =>
                                  openMediaViewer(
                                    msg.mediaUrl,
                                    msg.messageType as "image" | "video",
                                  )
                                }
                              >
                                {msg.messageType === "image" ? (
                                  <img
                                    src={msg.mediaUrl}
                                    alt="Shared media"
                                    className="w-full h-auto object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  // biome-ignore lint/a11y/useMediaCaption: chat video thumbnail
                                  <video
                                    src={msg.mediaUrl}
                                    className="w-full h-auto"
                                    preload="metadata"
                                  />
                                )}
                              </button>
                            )}
                          {/* Text */}
                          {msg.textContent && (
                            <p className="text-sm break-words whitespace-pre-wrap">
                              {msg.textContent}
                            </p>
                          )}
                          {/* Footer */}
                          <div
                            className={cn(
                              "flex items-center gap-1 mt-1",
                              isMine ? "justify-end" : "justify-start",
                            )}
                          >
                            <span className="text-[10px] opacity-70">
                              {formatTimestamp(msg.timestamp)}
                            </span>
                            {isMine &&
                              (msg.isRead ? (
                                <CheckCheck className="h-3 w-3 text-primary" />
                              ) : (
                                <Check className="h-3 w-3 opacity-50" />
                              ))}
                          </div>
                        </>
                      )}
                    </div>
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    {!msg.isDeleted && msg.textContent && (
                      <ContextMenuItem
                        onClick={() =>
                          navigator.clipboard.writeText(msg.textContent)
                        }
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Text
                      </ContextMenuItem>
                    )}
                    {isMine && !msg.isDeleted && (
                      <ContextMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDeleteMessage(msg)}
                        data-ocid="chat.delete_button"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </ContextMenuItem>
                    )}
                  </ContextMenuContent>
                </ContextMenu>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Upload progress */}
      {uploadProgress !== null && (
        <div className="px-4 py-2 bg-muted" data-ocid="chat.loading_state">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Uploading...</span>
            <span className="text-sm font-medium text-primary">
              {Math.round(uploadProgress)}%
            </span>
          </div>
          <Progress value={uploadProgress} className="h-1 mt-1" />
        </div>
      )}

      {/* Pending media preview */}
      {pendingMedia && (
        <div className="px-4 py-2 bg-muted border-t border-border flex items-center gap-3">
          <div className="relative">
            {pendingMedia.type === "image" ? (
              <img
                src={pendingMedia.url}
                alt="preview"
                className="h-16 w-16 object-cover rounded-lg"
              />
            ) : (
              // biome-ignore lint/a11y/useMediaCaption: upload preview thumbnail
              <video
                src={pendingMedia.url}
                className="h-16 w-16 object-cover rounded-lg"
              />
            )}
            <Button
              size="icon"
              variant="destructive"
              className="h-5 w-5 rounded-full absolute -top-1.5 -right-1.5"
              onClick={() => {
                URL.revokeObjectURL(pendingMedia.url);
                setPendingMedia(null);
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {pendingMedia.file.name}
          </p>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div className="px-4 py-2 bg-card border-t border-border">
          <div className="flex flex-wrap gap-1">
            {COMMON_EMOJIS.map((emoji) => (
              <button
                type="button"
                key={emoji}
                className="text-xl p-1 rounded hover:bg-muted"
                onClick={() => setText((prev) => prev + emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="bg-card border-t border-border px-3 py-3 flex items-end gap-2 flex-shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full flex-shrink-0 text-muted-foreground hover:text-primary"
          onClick={() => setShowEmoji(!showEmoji)}
        >
          <Smile className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full flex-shrink-0 text-muted-foreground hover:text-primary"
          onClick={() => fileInputRef.current?.click()}
          data-ocid="chat.upload_button"
        >
          <Paperclip className="h-5 w-5" />
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,video/mp4,video/quicktime"
          className="hidden"
          onChange={(e) =>
            e.target.files?.[0] && handleFileSelect(e.target.files[0])
          }
        />

        <Input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="flex-1 rounded-full bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary"
          data-ocid="chat.message_input"
        />

        <Button
          size="icon"
          className="h-9 w-9 rounded-full flex-shrink-0 bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          onClick={handleSend}
          disabled={
            sendMessage.isPending ||
            uploadProgress !== null ||
            (!text.trim() && !pendingMedia)
          }
          data-ocid="chat.send_button"
        >
          {sendMessage.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Media Viewer */}
      {mediaViewer && (
        <MediaViewer
          url={mediaViewer.url}
          type={mediaViewer.type}
          onClose={() => setMediaViewer(null)}
        />
      )}
    </div>
  );
}
