// app/(main)/employer/message.js
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useAuth } from '../../../../src/contexts/AuthContext';
import { messageService } from '../../../../src/services/messageService';
import { ProfileService } from '../../../../src/services/profileService';
import { goBackOrReplace } from '../../../../src/utils/navigation';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
};

const toDate = (v) => {
  if (!v) return null;
  const d = v?.toDate ? v.toDate() : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
const formatTime = (v) => {
  const d = toDate(v);
  return d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
};
const formatDay = (v) => {
  const d = toDate(v);
  if (!d) return '';
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString();
};
const timeAgo = (v) => {
  const d = toDate(v);
  if (!d) return '';
  const h = Math.floor((Date.now() - d.getTime()) / 36e5);
  if (h < 1) return 'Now';
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};
const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'JS';

const EmployerMessageScreen = () => {
  const { user } = useAuth();
  const { conversationId } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userProfiles, setUserProfiles] = useState({});

  const flatListRef = useRef(null);
  const messagesUnsubscribeRef = useRef(null);
  const conversationsUnsubscribeRef = useRef(null);

  useEffect(() => {
    if (user) setupRealTimeListeners();
    return () => {
      messagesUnsubscribeRef.current?.();
      conversationsUnsubscribeRef.current?.();
    };
  }, [user]);

  useEffect(() => {
    if (conversationId && conversations.length > 0) {
      const conv = conversations.find((c) => c.id === conversationId);
      if (conv) setCurrentConversation(conv);
    }
  }, [conversationId, conversations]);

  useEffect(() => {
    if (currentConversation) {
      messagesUnsubscribeRef.current?.();
      messagesUnsubscribeRef.current = messageService.listenToMessages(
        currentConversation.id,
        (data) => {
          setMessages(data);
          setTimeout(() => {
            if (flatListRef.current && data.length > 0) flatListRef.current.scrollToEnd({ animated: true });
          }, 100);
        },
        (error) => Alert.alert('Error', error.message || 'Failed to load messages')
      );
    } else {
      setMessages([]);
    }
    return () => messagesUnsubscribeRef.current?.();
  }, [currentConversation]);

  const setupRealTimeListeners = () => {
    conversationsUnsubscribeRef.current = messageService.listenToConversations(user.uid, async (data) => {
      setConversations(data);
      await loadUserProfiles(data);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      Alert.alert('Error', error.message || 'Failed to load conversations');
    });
  };

  const seekerIdOf = (conv) => conv.jobSeekerParticipant || conv.participants.find((id) => id !== user.uid);

  const loadUserProfiles = async (convs) => {
    const ids = [...new Set(convs.map(seekerIdOf).filter(Boolean))];
    const entries = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await ProfileService.getProfile(id);
          return r.success ? [id, r.data] : null;
        } catch (error) {
          console.error('Error loading profile:', error);
          return null;
        }
      })
    );
    setUserProfiles(Object.fromEntries(entries.filter(Boolean)));
  };

  const nameOf = (conv) => {
    const p = userProfiles[seekerIdOf(conv)];
    const full = [p?.firstName, p?.lastName].filter(Boolean).join(' ');
    return full || 'Job Seeker';
  };

  const sendMessage = async () => {
    if (!currentConversation || !inputText.trim() || sending) return;
    setSending(true);
    const result = await messageService.sendMessage(currentConversation.id, user.uid, inputText.trim());
    if (result.success) setInputText('');
    else Alert.alert('Error', result.error || 'Failed to send message');
    setSending(false);
  };

  const onBack = () => {
    if (currentConversation && !isWide) setCurrentConversation(null);
    else goBackOrReplace('/(main)/employer/dashboard');
  };

  /* ---------- Renderers ---------- */

  const renderMessageItem = ({ item, index }) => {
    const own = item.senderId === user.uid;
    const prev = index > 0 ? messages[index - 1] : null;
    const a = toDate(item.timestamp);
    const b = prev ? toDate(prev.timestamp) : null;
    const showDay = !prev || (a && b && a.toDateString() !== b.toDateString());

    return (
      <View>
        {showDay && (
          <View style={s.daySep}>
            <Text style={s.daySepText}>{formatDay(item.timestamp)}</Text>
          </View>
        )}
        <View style={[s.msgWrap, own ? s.msgOwn : s.msgOther]}>
          <View style={[s.bubble, own ? s.bubbleOwn : s.bubbleOther]}>
            <Text style={own ? s.textOwn : s.textOther}>{item.text}</Text>
          </View>
          <Text style={s.time}>{formatTime(item.timestamp)}</Text>
        </View>
      </View>
    );
  };

  const renderConversationItem = ({ item }) => {
    const active = currentConversation?.id === item.id;
    const name = nameOf(item);
    return (
      <TouchableOpacity style={[s.convo, active && s.convoActive]} onPress={() => setCurrentConversation(item)}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{initials(name)}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.convoName} numberOfLines={1}>{name}</Text>
          <Text style={s.convoLast} numberOfLines={1}>{item.lastMessage || 'Start a conversation'}</Text>
        </View>
        <Text style={s.convoTime}>{timeAgo(item.lastMessageTime)}</Text>
      </TouchableOpacity>
    );
  };

  const List = (
    <View style={[s.listPane, isWide && s.listPaneWide]}>
      {conversations.length === 0 ? (
        <View style={s.empty}>
          <MaterialIcons name="chat-bubble-outline" size={64} color="#CBD5E1" />
          <Text style={s.emptyTitle}>No conversations yet</Text>
          <Text style={s.emptySub}>Message candidates from their applications to start a conversation.</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversationItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 12, gap: 8 }}
        />
      )}
    </View>
  );

  const Chat = currentConversation ? (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {isWide && (
        <View style={s.chatHead}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials(nameOf(currentConversation))}</Text>
          </View>
          <Text style={s.chatHeadName}>{nameOf(currentConversation)}</Text>
        </View>
      )}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessageItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.messagesList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={s.empty}>
            <MaterialIcons name="chat" size={56} color="#CBD5E1" />
            <Text style={s.emptyTitle}>No messages yet</Text>
            <Text style={s.emptySub}>Start the conversation by sending a message.</Text>
          </View>
        }
      />
      <View style={s.inputBar}>
        <TextInput
          style={s.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type a message..."
          placeholderTextColor="#94A3B8"
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[s.send, (!inputText.trim() || sending) && s.sendDisabled]}
          onPress={sendMessage}
          disabled={!inputText.trim() || sending}
          accessibilityLabel="Send message"
        >
          {sending ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={20} color="#fff" />}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  ) : (
    <View style={s.empty}>
      <MaterialIcons name="forum" size={64} color="#CBD5E1" />
      <Text style={s.emptyTitle}>Select a conversation</Text>
      <Text style={s.emptySub}>Choose a candidate on the left to read and reply.</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading conversations...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const title = !isWide && currentConversation ? nameOf(currentConversation) : 'Messages';

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={s.topBar}>
        <TouchableOpacity style={s.iconBtn} onPress={onBack} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color={C.navy} />
        </TouchableOpacity>
        <Text style={s.topTitle} numberOfLines={1}>{title}</Text>
        <View style={{ width: 44 }} />
      </View>

      {isWide ? (
        <View style={s.split}>
          {List}
          <View style={s.chatPane}>{Chat}</View>
        </View>
      ) : currentConversation ? (
        <View style={s.chatPaneFull}>{Chat}</View>
      ) : (
        List
      )}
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
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerText: { marginTop: 14, fontSize: 15, color: C.muted },

  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 40 : 8, paddingBottom: 12,
  },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: C.ink, marginHorizontal: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...shadow },

  split: { flex: 1, flexDirection: 'row', gap: 16, paddingHorizontal: 20, paddingBottom: 20, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  listPane: { flex: 1 },
  listPaneWide: { flex: 0, width: 340, backgroundColor: C.card, borderRadius: 24, overflow: 'hidden', ...shadow },
  chatPane: { flex: 1, backgroundColor: C.card, borderRadius: 24, overflow: 'hidden', ...shadow },
  chatPaneFull: { flex: 1, backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },

  convo: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: C.card, borderRadius: 18, minHeight: 64 },
  convoActive: { backgroundColor: C.blueTint },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.blueTint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800', color: C.blueText },
  convoName: { fontSize: 15, fontWeight: '800', color: C.ink },
  convoLast: { fontSize: 13, color: C.muted, marginTop: 2 },
  convoTime: { fontSize: 12, color: '#64748B' },

  chatHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  chatHeadName: { fontSize: 16, fontWeight: '800', color: C.ink },

  messagesList: { padding: 16, paddingBottom: 8, flexGrow: 1 },
  daySep: { alignItems: 'center', marginVertical: 14 },
  daySepText: { backgroundColor: C.bg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, fontSize: 12, color: C.muted, fontWeight: '600', overflow: 'hidden' },
  msgWrap: { marginBottom: 12, maxWidth: '80%' },
  msgOwn: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  msgOther: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 20 },
  bubbleOwn: { backgroundColor: C.navy, borderBottomRightRadius: 6 },
  bubbleOther: { backgroundColor: C.bg, borderBottomLeftRadius: 6 },
  textOwn: { color: '#fff', fontSize: 15, lineHeight: 21 },
  textOther: { color: C.ink, fontSize: 15, lineHeight: 21 },
  time: { fontSize: 11, color: '#64748B', marginTop: 4, marginHorizontal: 6 },

  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  input: {
    flex: 1, minHeight: 48, maxHeight: 110, borderRadius: 24, backgroundColor: C.bg,
    paddingHorizontal: 18, paddingVertical: 12, fontSize: 15, color: C.ink,
  },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { backgroundColor: '#94A3B8' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 14, textAlign: 'center' },
  emptySub: { fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});

export default EmployerMessageScreen;