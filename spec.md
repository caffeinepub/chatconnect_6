# ChatConnect - WhatsApp-like Chat Application

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Full chat application with one-on-one messaging between users and admin
- User authentication (register, login, profile setup with avatar)
- Media sharing: images and videos stored via blob-storage
- Admin dashboard with user stats, message stats, media usage
- Real-time updates via polling (platform does not support WebSockets)
- Message status: sent/delivered/read
- Typing indicators (client-side optimistic)
- Online/offline user status (last seen timestamps)
- Unread message counters per conversation
- Emoji support in messages
- Search messages within a conversation
- Delete messages
- Block users (admin feature)
- Dark/light mode toggle
- Drag and drop + file picker for media uploads
- Full-size media viewer modal
- Landing page, registration, login, main chat, profile, admin dashboard, settings, ToS/privacy pages

### Modify
N/A

### Remove
N/A

## Implementation Plan
1. Select `authorization` and `blob-storage` Caffeine components
2. Generate Motoko backend with:
   - User profiles (username, displayName, profilePic, status, lastSeen, isAdmin, isBlocked)
   - Conversations (one-on-one, between any user and admin)
   - Messages (text/image/video, sender, timestamp, status, mediaUrl)
   - Admin management (list users, block, view all conversations)
   - Typing indicator state (TTL-based)
   - Unread counts per conversation per user
3. Build React frontend:
   - Landing page with app description
   - Auth pages (login/register)
   - Main chat layout: sidebar (conversation list) + chat area
   - Message bubbles with sender identification, timestamps, status indicators
   - Media upload with preview (drag-and-drop)
   - Full-size media viewer
   - Admin dashboard page
   - Profile/settings pages
   - Dark/light mode via Tailwind
   - Polling every 2s for new messages and status updates
