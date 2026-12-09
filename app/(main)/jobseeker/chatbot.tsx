// app/(main)/jobseeker/chatbot.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { UploadService } from '../../../src/utils/uploadService';

/* ---------- Config ---------- */

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
// NOTE: EXPO_PUBLIC_ variables are bundled into the app. For production, send
// requests through your own backend (for example a Firebase function) instead.
const API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;

// Kept from the previous version so existing chats are not lost.
const STORAGE_KEY = 'education_chat_sessions';
const DEFAULT_TITLE = 'New chat';
const HISTORY_LIMIT = 12;

const SYSTEM_PROMPT =
  'You are a friendly career assistant inside a job search app. Help with finding jobs, writing CVs and cover letters, ' +
  'preparing for interviews, negotiating salary, and planning a career. Give practical, concise advice in short ' +
  'paragraphs. Reply in plain text without markdown formatting.';

const SUGGESTIONS = ['Improve my CV', 'Mock interview', 'Salary tips', 'Write a cover letter'];

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  blueDeep: '#1E3A8A',
  ink: '#0B1F3A',
  muted: '#475569',
  hint: '#64748B',
  line: '#E2E8F0',
  dot: '#94A3B8',
  errorBg: '#FEE2E2',
  errorText: '#991B1B',
};

/* ---------- Types ---------- */

type Attachment = {
  type: 'image' | 'document';
  url: string;
  fileName: string;
  size?: number;
};

type ChatMessage = {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: Date;
  isError?: boolean;
  attachment?: Attachment;
};

type ChatSession = {
  id: string;
  title: string;
  createdAt: Date;
  messages: ChatMessage[];
};

/* ---------- Helpers ---------- */

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const makeMessage = (
  role: ChatMessage['role'],
  content: string,
  extra: Partial<ChatMessage> = {}
): ChatMessage => ({ id: makeId(), role, content, timestamp: new Date(), ...extra });

const shorten = (text: string, max: number) => (text.length > max ? `${text.substring(0, max)}...` : text);

const formatClock = (d: Date) =>
  `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatSessionDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${formatClock(d)}`;

const reviveSessions = (raw: any[]): ChatSession[] =>
  raw.map((session) => ({
    ...session,
    createdAt: new Date(session.createdAt),
    messages: (session.messages || []).map((msg: any, index: number) => ({
      ...msg,
      id: msg.id || `${session.id}-${index}`,
      timestamp: new Date(msg.timestamp),
    })),
  }));

// Only text turns go to the model, and the most recent ones only.
const toApiHistory = (messages: ChatMessage[]) =>
  messages
    .filter((m) => !m.attachment && !m.isError && m.content.trim())
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.content }));

const askAssistant = async (
  history: { role: string; content: string }[]
): Promise<{ ok: boolean; text: string }> => {
  if (!API_KEY) {
    return { ok: false, text: 'The assistant is not set up yet. Add EXPO_PUBLIC_OPENROUTER_API_KEY and restart the app.' };
  }
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: 'openrouter/auto',
        max_tokens: 700,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, text: `Something went wrong: ${data?.error?.message || 'unknown error'}` };
    }
    const text = data.choices?.[0]?.message?.content?.trim();
    return text ? { ok: true, text } : { ok: false, text: 'I could not come up with a reply. Try asking again.' };
  } catch (error) {
    console.error('API error:', error);
    return { ok: false, text: 'Could not reach the assistant. Check your connection and try again.' };
  }
};

/* ---------- Small components ---------- */

const BotAvatar = () => (
  <View style={s.botAvatar}>
    <Icon name="auto-awesome" size={17} color={C.blueText} />
  </View>
);

const ChatBubble = ({ message }: { message: ChatMessage }) => {
  const isUser = message.role === 'user';
  const att = message.attachment;

  const body = att ? (
    att.type === 'image' ? (
      <Image source={{ uri: att.url }} style={s.attachImage} resizeMode="cover" />
    ) : (
      <View style={s.attachDoc}>
        <Icon name="description" size={22} color={isUser ? '#fff' : C.blueText} />
        <Text style={[s.messageText, isUser && s.userText, { flex: 1 }]} numberOfLines={2}>
          {att.fileName}
        </Text>
      </View>
    )
  ) : (
    <Text
      selectable
      style={[s.messageText, isUser && s.userText, message.isError && s.errorText]}
    >
      {message.content}
    </Text>
  );

  return (
    <View style={[s.messageRow, isUser ? s.rowUser : s.rowBot]}>
      {!isUser && <BotAvatar />}
      <View style={{ maxWidth: '78%', alignItems: isUser ? 'flex-end' : 'flex-start' }}>
        <View
          style={[
            s.bubble,
            isUser ? s.userBubble : s.botBubble,
            message.isError && s.errorBubble,
            att?.type === 'image' && { padding: 4 },
          ]}
        >
          {body}
        </View>
        <Text style={s.timeText}>{formatClock(message.timestamp)}</Text>
      </View>
    </View>
  );
};

const TypingIndicator = () => {
  const dots = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;

  useEffect(() => {
    const loops = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);

  return (
    <View style={[s.messageRow, s.rowBot]}>
      <BotAvatar />
      <View style={[s.bubble, s.botBubble, s.typingBubble]} accessibilityLabel="Assistant is typing">
        {dots.map((v, i) => (
          <Animated.View
            key={i}
            style={[
              s.typingDot,
              { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const SessionRow = ({
  session,
  active,
  onOpen,
  onDelete,
}: {
  session: ChatSession;
  active: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) => {
  const firstUser = session.messages.find((m) => m.role === 'user' && !m.attachment);
  const preview = firstUser ? shorten(firstUser.content, 40) : 'No messages yet';
  return (
    <View style={[s.sessionRow, active && s.sessionRowActive]}>
      <TouchableOpacity style={s.sessionMain} onPress={onOpen}>
        <View style={[s.sessionIcon, active && { backgroundColor: C.blue }]}>
          <Icon name="chat-bubble-outline" size={18} color={active ? '#fff' : C.muted} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.sessionTitle, active && { color: C.blueDeep }]} numberOfLines={1}>{session.title}</Text>
          <Text style={s.sessionPreview} numberOfLines={1}>{preview}</Text>
          <Text style={s.sessionDate}>{formatSessionDate(new Date(session.createdAt))}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity style={s.deleteBtn} onPress={onDelete} accessibilityLabel={`Delete ${session.title}`}>
        <Icon name="delete-outline" size={20} color={C.muted} />
      </TouchableOpacity>
    </View>
  );
};

/* ---------- Screen ---------- */

const ChatScreen = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState('');
  const [typingSessionId, setTypingSessionId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Always holds the latest sessions so async code never works with stale state.
  const sessionsRef = useRef<ChatSession[]>([]);
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const currentSession = useMemo(
    () => sessions.find((x) => x.id === currentSessionId),
    [sessions, currentSessionId]
  );
  const messages = currentSession?.messages ?? [];
  const isTyping = typingSessionId !== null && typingSessionId === currentSessionId;
  const busy = typingSessionId !== null || uploading;

  /* ----- Sessions ----- */

  const commitSessions = (next: ChatSession[]) => {
    sessionsRef.current = next;
    setSessions(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((e) =>
      console.error('Error saving chat sessions:', e)
    );
  };

  const appendMessage = (sessionId: string, message: ChatMessage) => {
    commitSessions(
      sessionsRef.current.map((session) => {
        if (session.id !== sessionId) return session;
        const shouldRename = session.title === DEFAULT_TITLE && message.role === 'user' && !message.attachment;
        return {
          ...session,
          title: shouldRename ? shorten(message.content, 30) : session.title,
          messages: [...session.messages, message],
        };
      })
    );
  };

  const startNewChat = () => {
    const first = sessionsRef.current[0];
    if (first && first.messages.length === 0) {
      setCurrentSessionId(first.id);
      return;
    }
    const session: ChatSession = { id: makeId(), title: DEFAULT_TITLE, createdAt: new Date(), messages: [] };
    commitSessions([session, ...sessionsRef.current]);
    setCurrentSessionId(session.id);
  };

  useEffect(() => {
    (async () => {
      let loaded: ChatSession[] = [];
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) loaded = reviveSessions(JSON.parse(raw));
      } catch (error) {
        console.error('Error loading chat sessions:', error);
      }
      if (loaded.length > 0) {
        sessionsRef.current = loaded;
        setSessions(loaded);
        setCurrentSessionId(loaded[0].id);
      } else {
        startNewChat();
      }
    })();
  }, []);

  const deleteSession = (sessionId: string) => {
    Alert.alert('Delete chat', 'Are you sure you want to delete this chat?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const remaining = sessionsRef.current.filter((x) => x.id !== sessionId);
          commitSessions(remaining);
          if (sessionId === currentSessionId) {
            if (remaining.length > 0) setCurrentSessionId(remaining[0].id);
            else startNewChat();
          }
        },
      },
    ]);
  };

  /* ----- Sending ----- */

  const sendMessage = async (override?: string) => {
    const text = (override ?? inputText).trim();
    if (!text || busy || !currentSessionId) return;

    const sessionId = currentSessionId;
    appendMessage(sessionId, makeMessage('user', text));
    setInputText('');
    setTypingSessionId(sessionId);

    const history = toApiHistory(sessionsRef.current.find((x) => x.id === sessionId)?.messages ?? []);
    const reply = await askAssistant(history);

    appendMessage(sessionId, makeMessage('bot', reply.text, { isError: !reply.ok }));
    setTypingSessionId(null);
  };

  /* ----- Attachments ----- */

  const sendAttachment = async (kind: 'image' | 'document') => {
    if (!currentSessionId || busy) return;
    const sessionId = currentSessionId;
    setShowAttach(false);
    // iOS cannot present the picker while the sheet is still dismissing.
    if (Platform.OS === 'ios') await new Promise((resolve) => setTimeout(resolve, 350));

    setUploading(true);
    try {
      if (kind === 'image') {
        const picked = await UploadService.pickImage();
        if (!picked.success) return;
        const uploaded = await UploadService.uploadFile(picked.uri, 'chat_images');
        if (!uploaded.success) {
          Alert.alert('Upload failed', 'Could not upload the image. Try again.');
          return;
        }
        const fileName = uploaded.fileName || 'image';
        appendMessage(
          sessionId,
          makeMessage('user', `[Image: ${fileName}]`, {
            attachment: { type: 'image', url: uploaded.url!, fileName },
          })
        );
      } else {
        const picked = await UploadService.pickDocument();
        if (!picked.success) return;
        const uploaded = await UploadService.uploadFile(picked.uri, 'chat_documents');
        if (!uploaded.success) {
          Alert.alert('Upload failed', 'Could not upload the document. Try again.');
          return;
        }
        const fileName = picked.name || 'document';
        appendMessage(
          sessionId,
          makeMessage('user', `[Document: ${fileName}]`, {
            attachment: { type: 'document', url: uploaded.url!, fileName, size: picked.size },
          })
        );
      }
    } catch (error) {
      console.error('Attachment error:', error);
      Alert.alert('Error', 'Could not attach the file. Try again.');
    } finally {
      setUploading(false);
    }
  };

  /* ----- Render ----- */

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(main)/jobseeker/dashboard');
  };

  const canSend = !!inputText.trim() && !busy;
  const showSuggestions = !inputText.trim() && !busy;

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.iconBtn} onPress={goBack} accessibilityLabel="Back">
            <Icon name="arrow-back" size={22} color={C.navy} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>AI career assistant</Text>
            <Text style={s.subtitle}>Job search, CV and interview help</Text>
          </View>
          <TouchableOpacity style={s.iconBtn} onPress={() => setShowHistory(true)} accessibilityLabel="Chat history">
            <Icon name="history" size={22} color={C.navy} />
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item, index) => item.id ?? String(index)}
          renderItem={({ item }) => <ChatBubble message={item} />}
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          ListEmptyComponent={
            isTyping ? null : (
              <View style={s.empty}>
                <View style={s.emptyIcon}>
                  <Icon name="auto-awesome" size={30} color={C.blueText} />
                </View>
                <Text style={s.emptyTitle}>Ask me anything about your job search</Text>
                <Text style={s.emptySub}>Get help with your CV, interviews, and career decisions.</Text>
              </View>
            )
          }
          contentContainerStyle={[s.messagesList, messages.length === 0 && { flexGrow: 1, justifyContent: 'center' }]}
          onContentSizeChange={() => {
            if (messages.length > 0) flatListRef.current?.scrollToEnd({ animated: true });
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />

        {/* Suggestions */}
        {showSuggestions && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.suggestScroll}
            contentContainerStyle={s.suggestRow}
            keyboardShouldPersistTaps="handled"
          >
            {SUGGESTIONS.map((text) => (
              <TouchableOpacity key={text} style={s.suggestChip} onPress={() => sendMessage(text)}>
                <Text style={s.suggestText}>{text}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Input */}
        <View style={s.inputBar}>
          <TouchableOpacity
            style={s.attachBtn}
            onPress={() => setShowAttach(true)}
            disabled={busy}
            accessibilityLabel="Attach file"
          >
            {uploading ? (
              <ActivityIndicator size="small" color={C.muted} />
            ) : (
              <Icon name="attach-file" size={22} color={C.muted} />
            )}
          </TouchableOpacity>
          <TextInput
            style={s.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ask about jobs, CVs, interviews"
            placeholderTextColor={C.hint}
            multiline
            editable={typingSessionId === null}
          />
          <TouchableOpacity
            style={[s.sendBtn, !canSend && s.sendBtnOff]}
            onPress={() => sendMessage()}
            disabled={!canSend}
            accessibilityLabel="Send message"
          >
            <Icon name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* History */}
      <Modal visible={showHistory} animationType="fade" transparent onRequestClose={() => setShowHistory(false)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>Chat history</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setShowHistory(false)} accessibilityLabel="Close">
                <Icon name="close" size={18} color={C.navy} />
              </TouchableOpacity>
            </View>

            {sessions.length === 0 ? (
              <Text style={s.noChats}>No conversations yet</Text>
            ) : (
              <FlatList
                data={sessions}
                keyExtractor={(item) => item.id}
                style={{ flexGrow: 0 }}
                renderItem={({ item }) => (
                  <SessionRow
                    session={item}
                    active={item.id === currentSessionId}
                    onOpen={() => {
                      setCurrentSessionId(item.id);
                      setShowHistory(false);
                    }}
                    onDelete={() => deleteSession(item.id)}
                  />
                )}
              />
            )}

            <TouchableOpacity
              style={s.newChatBtn}
              onPress={() => {
                startNewChat();
                setShowHistory(false);
              }}
            >
              <Icon name="add" size={20} color="#fff" />
              <Text style={s.newChatText}>New chat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Attachment options */}
      <Modal visible={showAttach} animationType="fade" transparent onRequestClose={() => setShowAttach(false)}>
        <TouchableOpacity style={s.overlayBottom} activeOpacity={1} onPress={() => setShowAttach(false)}>
          <View style={s.attachSheet}>
            <TouchableOpacity style={s.attachOption} onPress={() => sendAttachment('image')}>
              <View style={s.attachOptionIcon}><Icon name="image" size={22} color={C.blueText} /></View>
              <Text style={s.attachOptionText}>Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.attachOption} onPress={() => sendAttachment('document')}>
              <View style={s.attachOptionIcon}><Icon name="description" size={22} color={C.blueText} /></View>
              <Text style={s.attachOptionText}>Document</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.cancelBtn} onPress={() => setShowAttach(false)}>
              <Text style={s.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const shadow = {
  shadowColor: '#0B1F3A',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 10,
  elevation: 2,
};

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
  },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  iconBtn: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  title: { fontSize: 17, fontWeight: '800', color: C.ink },
  subtitle: { fontSize: 12, color: C.muted, marginTop: 1 },

  messagesList: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 14 },
  rowUser: { justifyContent: 'flex-end' },
  rowBot: { justifyContent: 'flex-start' },
  botAvatar: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  bubble: { paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20 },
  userBubble: { backgroundColor: C.navy, borderBottomRightRadius: 6 },
  botBubble: { backgroundColor: C.card, borderBottomLeftRadius: 6, ...shadow },
  errorBubble: { backgroundColor: C.errorBg },
  messageText: { fontSize: 14, lineHeight: 21, color: C.ink },
  userText: { color: '#fff' },
  errorText: { color: C.errorText },
  timeText: { fontSize: 11, color: C.muted, marginTop: 4, marginHorizontal: 6 },
  attachImage: { width: 200, height: 150, borderRadius: 16 },
  attachDoc: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 140 },

  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 15 },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.dot },

  empty: { alignItems: 'center', paddingHorizontal: 32 },
  emptyIcon: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginTop: 16, textAlign: 'center' },
  emptySub: { fontSize: 13, color: C.hint, marginTop: 6, textAlign: 'center', lineHeight: 19 },

  suggestScroll: { flexGrow: 0 },
  suggestRow: { gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  suggestChip: {
    minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  suggestText: { fontSize: 13, fontWeight: '700', color: C.ink },

  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 6,
    marginHorizontal: 12, marginBottom: 12, marginTop: 2,
    backgroundColor: C.card, borderRadius: 26, padding: 6, ...shadow,
  },
  attachBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, maxHeight: 100, minHeight: 44, fontSize: 15, color: C.ink, paddingVertical: 11, paddingHorizontal: 4 },
  sendBtn: {
    width: 44, height: 44, borderRadius: 16, backgroundColor: C.navy,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnOff: { backgroundColor: C.dot },

  overlay: { flex: 1, backgroundColor: 'rgba(11,31,58,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '80%', backgroundColor: C.card, borderRadius: 24, padding: 18 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  closeBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  noChats: { fontSize: 14, color: C.muted, textAlign: 'center', paddingVertical: 24 },

  sessionRow: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 18, marginTop: 4 },
  sessionRowActive: { backgroundColor: C.blueTint },
  sessionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sessionIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: C.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  sessionTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  sessionPreview: { fontSize: 12, color: C.muted, marginTop: 2 },
  sessionDate: { fontSize: 11, color: C.muted, marginTop: 2 },
  deleteBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },

  newChatBtn: {
    marginTop: 12, minHeight: 52, borderRadius: 18, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  newChatText: { fontSize: 15, fontWeight: '800', color: '#fff' },

  overlayBottom: { flex: 1, backgroundColor: 'rgba(11,31,58,0.45)', justifyContent: 'flex-end' },
  attachSheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 28 },
  attachOption: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  attachOptionIcon: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  attachOptionText: { fontSize: 15, fontWeight: '700', color: C.ink },
  cancelBtn: {
    marginTop: 8, minHeight: 48, borderRadius: 16, backgroundColor: C.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700', color: C.muted },
});

export default ChatScreen;