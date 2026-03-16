import Text "mo:core/Text";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Iter "mo:core/Iter";

actor {
  // ============================================================
  // Types
  // ============================================================
  type UserProfile = {
    id : Principal;
    username : Text;
    displayName : Text;
    profilePicUrl : Text;
    bio : Text;
    lastSeen : Int;
    isAdmin : Bool;
    isBlocked : Bool;
    createdAt : Int;
  };

  type Conversation = {
    id : Text;
    participant1 : Principal;
    participant2 : Principal;
    createdAt : Int;
    lastMessageAt : Int;
    lastMessagePreview : Text;
    isArchivedBy1 : Bool;
    isArchivedBy2 : Bool;
  };

  type Message = {
    id : Text;
    conversationId : Text;
    senderId : Principal;
    messageType : Text;
    textContent : Text;
    mediaUrl : Text;
    timestamp : Int;
    isDeleted : Bool;
    isRead : Bool;
  };

  type TypingState = {
    userId : Principal;
    timestamp : Int;
  };

  // ============================================================
  // State
  // ============================================================
  var userProfiles : [(Principal, UserProfile)] = [];
  var usersByUsername : [(Text, Principal)] = [];
  var conversations : [(Text, Conversation)] = [];
  var messages : [(Text, Message)] = [];
  var conversationsByUser : [(Principal, [Text])] = [];
  var adminPrincipal : ?Principal = null;
  var messageCounter : Nat = 0;
  var typingStates : [(Text, [TypingState])] = [];

  // ============================================================
  // Helpers
  // ============================================================
  func pEq(a : Principal, b : Principal) : Bool {
    a.toText() == b.toText();
  };

  func appendTo<T>(arr : [T], item : T) : [T] {
    arr.vals().concat([item].vals()).toArray();
  };

  func findProfile(p : Principal) : ?UserProfile {
    for ((k, v) in userProfiles.vals()) {
      if (pEq(k, p)) return ?v;
    };
    null;
  };

  func findConversation(id : Text) : ?Conversation {
    for ((k, v) in conversations.vals()) {
      if (k == id) return ?v;
    };
    null;
  };

  func findMessage(id : Text) : ?Message {
    for ((k, v) in messages.vals()) {
      if (k == id) return ?v;
    };
    null;
  };

  // Use for-loops for same-type transforms to avoid Motoko type-inference issue
  func updateProfile(p : Principal, profile : UserProfile) {
    var result : [(Principal, UserProfile)] = [];
    for ((k, v) in userProfiles.vals()) {
      result := appendTo(result, if (pEq(k, p)) (k, profile) else (k, v));
    };
    userProfiles := result;
  };

  func updateConversation(id : Text, conv : Conversation) {
    var result : [(Text, Conversation)] = [];
    for ((k, v) in conversations.vals()) {
      result := appendTo(result, if (k == id) (k, conv) else (k, v));
    };
    conversations := result;
  };

  func updateMessage(id : Text, msg : Message) {
    var result : [(Text, Message)] = [];
    for ((k, v) in messages.vals()) {
      result := appendTo(result, if (k == id) (k, msg) else (k, v));
    };
    messages := result;
  };

  func getUserConvIds(p : Principal) : [Text] {
    for ((k, v) in conversationsByUser.vals()) {
      if (pEq(k, p)) return v;
    };
    [];
  };

  func setUserConvIds(p : Principal, ids : [Text]) {
    var found = false;
    var result : [(Principal, [Text])] = [];
    for ((k, v) in conversationsByUser.vals()) {
      if (pEq(k, p)) { found := true; result := appendTo(result, (k, ids)) }
      else result := appendTo(result, (k, v));
    };
    conversationsByUser := result;
    if (not found) {
      conversationsByUser := appendTo(conversationsByUser, (p, ids));
    };
  };

  func addConvToUser(p : Principal, convId : Text) {
    let existing = getUserConvIds(p);
    for (id in existing.vals()) {
      if (id == convId) return;
    };
    setUserConvIds(p, appendTo(existing, convId));
  };

  func isAdminPrincipal(p : Principal) : Bool {
    switch (adminPrincipal) {
      case (?a) pEq(a, p);
      case null false;
    };
  };

  func makeConvId(p1 : Principal, p2 : Principal) : Text {
    let s1 = p1.toText();
    let s2 = p2.toText();
    if (s1 < s2) s1 # "_" # s2 else s2 # "_" # s1;
  };

  func truncateText(t : Text, maxLen : Nat) : Text {
    if (t.size() <= maxLen) return t;
    Text.fromIter(t.chars().take(maxLen).toArray().vals()) # "...";
  };

  // ============================================================
  // Profile Management
  // ============================================================
  public shared ({ caller }) func registerUser(username : Text, displayName : Text) : async { ok : Bool; error : Text } {
    for ((u, _) in usersByUsername.vals()) {
      if (u == username) return { ok = false; error = "Username already taken" };
    };
    switch (findProfile(caller)) {
      case (?_) return { ok = false; error = "Already registered" };
      case null {};
    };

    let isFirstUser = userProfiles.size() == 0;
    if (isFirstUser) { adminPrincipal := ?caller };

    let profile : UserProfile = {
      id = caller; username = username; displayName = displayName;
      profilePicUrl = ""; bio = ""; lastSeen = Time.now();
      isAdmin = isFirstUser; isBlocked = false; createdAt = Time.now();
    };
    userProfiles := appendTo(userProfiles, (caller, profile));
    usersByUsername := appendTo(usersByUsername, (username, caller));
    { ok = true; error = "" };
  };

  public query ({ caller }) func getMyProfile() : async ?UserProfile {
    findProfile(caller);
  };

  public query func getProfileByPrincipal(p : Principal) : async ?UserProfile {
    findProfile(p);
  };

  public shared ({ caller }) func updateMyProfile(
    displayName : Text, profilePicUrl : Text, bio : Text,
  ) : async { ok : Bool } {
    switch (findProfile(caller)) {
      case null { { ok = false } };
      case (?p) {
        updateProfile(caller, {
          id = p.id; username = p.username; displayName = displayName;
          profilePicUrl = profilePicUrl; bio = bio; lastSeen = Time.now();
          isAdmin = p.isAdmin; isBlocked = p.isBlocked; createdAt = p.createdAt;
        });
        { ok = true };
      };
    };
  };

  public shared ({ caller }) func updateLastSeen() : async () {
    switch (findProfile(caller)) {
      case null {};
      case (?p) {
        updateProfile(caller, {
          id = p.id; username = p.username; displayName = p.displayName;
          profilePicUrl = p.profilePicUrl; bio = p.bio; lastSeen = Time.now();
          isAdmin = p.isAdmin; isBlocked = p.isBlocked; createdAt = p.createdAt;
        });
      };
    };
  };

  public query func searchUsers(searchQuery : Text) : async [UserProfile] {
    let lq = searchQuery.toLower();
    var result : [UserProfile] = [];
    for ((_, p) in userProfiles.vals()) {
      if (
        p.username.toLower().contains(#text lq) or
        p.displayName.toLower().contains(#text lq)
      ) {
        result := appendTo(result, p);
      };
    };
    result;
  };

  public query func getAllUsers() : async [UserProfile] {
    userProfiles.vals()
      .map(func((_, v) : (Principal, UserProfile)) : UserProfile { v })
      .toArray();
  };

  public shared ({ caller }) func blockUser(target : Principal, blocked : Bool) : async { ok : Bool } {
    if (not isAdminPrincipal(caller)) return { ok = false };
    switch (findProfile(target)) {
      case null { { ok = false } };
      case (?p) {
        updateProfile(target, {
          id = p.id; username = p.username; displayName = p.displayName;
          profilePicUrl = p.profilePicUrl; bio = p.bio; lastSeen = p.lastSeen;
          isAdmin = p.isAdmin; isBlocked = blocked; createdAt = p.createdAt;
        });
        { ok = true };
      };
    };
  };

  public query func getAdminPrincipal() : async ?Principal {
    adminPrincipal;
  };

  // ============================================================
  // Conversations
  // ============================================================
  public shared ({ caller }) func getOrCreateConversation(
    otherUser : Principal
  ) : async { ok : Bool; conversation : ?Conversation; error : Text } {
    switch (findProfile(caller)) {
      case null return { ok = false; conversation = null; error = "You are not registered" };
      case (?_) {};
    };
    switch (findProfile(otherUser)) {
      case null return { ok = false; conversation = null; error = "Other user not found" };
      case (?_) {};
    };

    let convId = makeConvId(caller, otherUser);
    switch (findConversation(convId)) {
      case (?c) return { ok = true; conversation = ?c; error = "" };
      case null {};
    };

    let now = Time.now();
    let conv : Conversation = {
      id = convId; participant1 = caller; participant2 = otherUser;
      createdAt = now; lastMessageAt = now; lastMessagePreview = "";
      isArchivedBy1 = false; isArchivedBy2 = false;
    };
    conversations := appendTo(conversations, (convId, conv));
    addConvToUser(caller, convId);
    addConvToUser(otherUser, convId);
    { ok = true; conversation = ?conv; error = "" };
  };

  public query ({ caller }) func getMyConversations() : async [Conversation] {
    let ids = getUserConvIds(caller);
    var result : [Conversation] = [];
    for (id in ids.vals()) {
      switch (findConversation(id)) {
        case (?c) {
          let isP1 = pEq(c.participant1, caller);
          let archived = if (isP1) c.isArchivedBy1 else c.isArchivedBy2;
          if (not archived) result := appendTo(result, c);
        };
        case null {};
      };
    };
    result.sort(func(a : Conversation, b : Conversation) : { #less; #equal; #greater } {
      if (a.lastMessageAt > b.lastMessageAt) #less
      else if (a.lastMessageAt < b.lastMessageAt) #greater
      else #equal;
    });
  };

  public shared ({ caller }) func archiveConversation(convId : Text, archive : Bool) : async { ok : Bool } {
    switch (findConversation(convId)) {
      case null { { ok = false } };
      case (?c) {
        let isP1 = pEq(c.participant1, caller);
        let isP2 = pEq(c.participant2, caller);
        if (not isP1 and not isP2) return { ok = false };
        updateConversation(convId, {
          id = c.id; participant1 = c.participant1; participant2 = c.participant2;
          createdAt = c.createdAt; lastMessageAt = c.lastMessageAt;
          lastMessagePreview = c.lastMessagePreview;
          isArchivedBy1 = if (isP1) archive else c.isArchivedBy1;
          isArchivedBy2 = if (isP2) archive else c.isArchivedBy2;
        });
        { ok = true };
      };
    };
  };

  public query func getAllConversations() : async [Conversation] {
    conversations.vals()
      .map(func((_, v) : (Text, Conversation)) : Conversation { v })
      .toArray();
  };

  // ============================================================
  // Messages
  // ============================================================
  public shared ({ caller }) func sendMessage(
    conversationId : Text, messageType : Text, textContent : Text, mediaUrl : Text,
  ) : async { ok : Bool; message : ?Message; error : Text } {
    switch (findConversation(conversationId)) {
      case null return { ok = false; message = null; error = "Conversation not found" };
      case (?conv) {
        let isParticipant = pEq(conv.participant1, caller) or pEq(conv.participant2, caller);
        if (not isParticipant) return { ok = false; message = null; error = "Not a participant" };

        switch (findProfile(caller)) {
          case (?p) {
            if (p.isBlocked) return { ok = false; message = null; error = "You are blocked" };
          };
          case null return { ok = false; message = null; error = "Not registered" };
        };

        messageCounter += 1;
        let msgId = conversationId # "_" # messageCounter.toText();
        let now = Time.now();
        let preview = if (messageType == "text") truncateText(textContent, 50)
          else if (messageType == "image") "[Image]"
          else "[Video]";

        let msg : Message = {
          id = msgId; conversationId = conversationId; senderId = caller;
          messageType = messageType; textContent = textContent; mediaUrl = mediaUrl;
          timestamp = now; isDeleted = false; isRead = false;
        };
        messages := appendTo(messages, (msgId, msg));
        updateConversation(conversationId, {
          id = conv.id; participant1 = conv.participant1; participant2 = conv.participant2;
          createdAt = conv.createdAt; lastMessageAt = now; lastMessagePreview = preview;
          isArchivedBy1 = conv.isArchivedBy1; isArchivedBy2 = conv.isArchivedBy2;
        });
        { ok = true; message = ?msg; error = "" };
      };
    };
  };

  public query func getMessages(conversationId : Text) : async [Message] {
    var result : [Message] = [];
    for ((_, m) in messages.vals()) {
      if (m.conversationId == conversationId) result := appendTo(result, m);
    };
    result.sort(func(a : Message, b : Message) : { #less; #equal; #greater } {
      if (a.timestamp < b.timestamp) #less
      else if (a.timestamp > b.timestamp) #greater
      else #equal;
    });
  };

  public shared ({ caller }) func markMessagesRead(conversationId : Text) : async { ok : Bool } {
    switch (findConversation(conversationId)) {
      case null { { ok = false } };
      case (?conv) {
        let isP1 = pEq(conv.participant1, caller);
        let isP2 = pEq(conv.participant2, caller);
        if (not isP1 and not isP2) return { ok = false };
        var result : [(Text, Message)] = [];
        for ((k, m) in messages.vals()) {
          let updated = if (m.conversationId == conversationId and not pEq(m.senderId, caller)) {
            (k, {
              id = m.id; conversationId = m.conversationId; senderId = m.senderId;
              messageType = m.messageType; textContent = m.textContent; mediaUrl = m.mediaUrl;
              timestamp = m.timestamp; isDeleted = m.isDeleted; isRead = true;
            });
          } else (k, m);
          result := appendTo(result, updated);
        };
        messages := result;
        { ok = true };
      };
    };
  };

  public shared ({ caller }) func deleteMessage(messageId : Text) : async { ok : Bool } {
    switch (findMessage(messageId)) {
      case null { { ok = false } };
      case (?m) {
        if (not pEq(m.senderId, caller) and not isAdminPrincipal(caller)) return { ok = false };
        updateMessage(messageId, {
          id = m.id; conversationId = m.conversationId; senderId = m.senderId;
          messageType = m.messageType; textContent = "This message was deleted"; mediaUrl = "";
          timestamp = m.timestamp; isDeleted = true; isRead = m.isRead;
        });
        { ok = true };
      };
    };
  };

  public query ({ caller }) func getUnreadCount() : async Nat {
    let ids = getUserConvIds(caller);
    var count = 0;
    for (id in ids.vals()) {
      for ((_, m) in messages.vals()) {
        if (m.conversationId == id and not pEq(m.senderId, caller) and not m.isRead) {
          count += 1;
        };
      };
    };
    count;
  };

  public query ({ caller }) func getUnreadCountForConversation(conversationId : Text) : async Nat {
    var count = 0;
    for ((_, m) in messages.vals()) {
      if (m.conversationId == conversationId and not pEq(m.senderId, caller) and not m.isRead) {
        count += 1;
      };
    };
    count;
  };

  // ============================================================
  // Typing Indicators
  // ============================================================
  public shared ({ caller }) func setTyping(conversationId : Text, typing : Bool) : async () {
    let now = Time.now();
    var found = false;
    var newTypingStates : [(Text, [TypingState])] = [];
    for ((cid, states) in typingStates.vals()) {
      if (cid == conversationId) {
        found := true;
        if (typing) {
          var updated = false;
          var newStates : [TypingState] = [];
          for (s in states.vals()) {
            if (pEq(s.userId, caller)) {
              updated := true;
              newStates := appendTo(newStates, { userId = caller; timestamp = now });
            } else {
              newStates := appendTo(newStates, s);
            };
          };
          let finalStates = if (updated) newStates
            else appendTo(newStates, { userId = caller; timestamp = now });
          newTypingStates := appendTo(newTypingStates, (cid, finalStates));
        } else {
          var filtered : [TypingState] = [];
          for (s in states.vals()) {
            if (not pEq(s.userId, caller)) filtered := appendTo(filtered, s);
          };
          newTypingStates := appendTo(newTypingStates, (cid, filtered));
        };
      } else {
        newTypingStates := appendTo(newTypingStates, (cid, states));
      };
    };
    typingStates := newTypingStates;
    if (not found and typing) {
      typingStates := appendTo(typingStates, (conversationId, [{ userId = caller; timestamp = now }]));
    };
  };

  public query func getTypingUsers(conversationId : Text) : async [Principal] {
    let cutoff = Time.now() - 5_000_000_000;
    for ((cid, states) in typingStates.vals()) {
      if (cid == conversationId) {
        return states.vals()
          .filter(func(s : TypingState) : Bool { s.timestamp > cutoff })
          .map(func(s : TypingState) : Principal { s.userId })
          .toArray();
      };
    };
    [];
  };

  // ============================================================
  // Admin Stats
  // ============================================================
  public query func getAdminStats() : async {
    totalUsers : Nat;
    totalConversations : Nat;
    totalMessages : Nat;
    blockedUsers : Nat;
    mediaMessages : Nat;
  } {
    var blockedUsers = 0;
    var mediaMessages = 0;
    for ((_, p) in userProfiles.vals()) {
      if (p.isBlocked) blockedUsers += 1;
    };
    for ((_, m) in messages.vals()) {
      if (m.messageType != "text" and not m.isDeleted) mediaMessages += 1;
    };
    {
      totalUsers = userProfiles.size();
      totalConversations = conversations.size();
      totalMessages = messages.size();
      blockedUsers = blockedUsers;
      mediaMessages = mediaMessages;
    };
  };
};
