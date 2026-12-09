import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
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
} from 'react-native';
import PostCard from '../components/PostCard';
import { useAuth } from '../../src/contexts/AuthContext';
import { PostService } from '../../src/services/postService';
import { goBackOrReplace } from '../../src/utils/navigation';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  ink: '#0B1F3A',
  muted: '#64748B',
  line: '#E2E8F0',
};

const CommunityPostsScreen = () => {
  const { user, userData } = useAuth();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const authorName =
    userData?.companyName ||
    [userData?.firstName, userData?.lastName].filter(Boolean).join(' ') ||
    user?.displayName ||
    'Community member';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    const unsubscribe = PostService.subscribeToPosts(
      (data) => {
        if (!active) return;
        setPosts(data);
        setLoading(false);
      },
      (error) => {
        if (!active) return;
        setLoadError(error.message || 'Could not load community posts.');
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [retryCount]);

  const handleCreatePost = async () => {
    const text = content.trim();
    if (!user || !text || posting) return;

    setPosting(true);
    try {
      const result = await PostService.createPost(user.uid, {
        content: text,
        authorName,
      });
      if (!result.success) {
        Alert.alert('Could not post', result.error || 'Please try again.');
        return;
      }
      setContent('');
    } catch (error) {
      console.error('Error creating community post:', error);
      Alert.alert('Could not post', 'Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const fallbackRoute =
    userData?.role === 'employer'
      ? '/(main)/employer/dashboard'
      : '/(main)/jobseeker/dashboard';

  const Composer = (
    <View style={s.composer}>
      <Text style={s.composerTitle}>Share with the community</Text>
      <TextInput
        style={s.input}
        value={content}
        onChangeText={setContent}
        placeholder="Share a job-search tip, question, or update..."
        placeholderTextColor="#94A3B8"
        multiline
        maxLength={1000}
        textAlignVertical="top"
        accessibilityLabel="Write a community post"
      />
      <View style={s.composerFooter}>
        <Text style={s.charCount}>{content.length}/1000</Text>
        <TouchableOpacity
          style={[s.postButton, (!content.trim() || posting) && s.disabledButton]}
          onPress={handleCreatePost}
          disabled={!content.trim() || posting}
          accessibilityRole="button"
        >
          {posting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <MaterialIcons name="send" size={17} color="#FFFFFF" />
              <Text style={s.postButtonText}>Post</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={s.header}>
        <TouchableOpacity
          style={s.backButton}
          onPress={() => goBackOrReplace(fallbackRoute)}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={C.navy} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Community</Text>
        <View style={s.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={s.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={posts}
          renderItem={({ item }) => <PostCard post={item} />}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={Composer}
          ListEmptyComponent={
            loading ? (
              <View style={s.emptyState}>
                <ActivityIndicator size="large" color={C.blue} />
                <Text style={s.emptyText}>Loading community posts...</Text>
              </View>
            ) : loadError ? (
              <View style={s.emptyState}>
                <Text style={s.emptyTitle}>Posts are unavailable</Text>
                <Text style={s.emptyText}>{loadError}</Text>
                <TouchableOpacity
                  style={s.retryButton}
                  onPress={() => setRetryCount((count) => count + 1)}
                >
                  <Text style={s.retryText}>Try again</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.emptyState}>
                <MaterialIcons name="forum" size={42} color="#CBD5E1" />
                <Text style={s.emptyTitle}>No posts yet</Text>
                <Text style={s.emptyText}>Start the conversation with the community.</Text>
              </View>
            )
          }
          contentContainerStyle={s.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  headerSpacer: { width: 44 },
  body: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 28 },
  composer: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  composerTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 12 },
  input: {
    minHeight: 96,
    maxHeight: 180,
    borderRadius: 14,
    backgroundColor: C.bg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: C.ink,
    fontSize: 15,
  },
  composerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  charCount: { fontSize: 12, color: C.muted },
  postButton: {
    minWidth: 92,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.navy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  disabledButton: { opacity: 0.5 },
  postButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  emptyState: { alignItems: 'center', padding: 28, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  emptyText: { fontSize: 14, color: C.muted, textAlign: 'center', lineHeight: 20 },
  retryButton: {
    marginTop: 4,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: C.navy,
  },
  retryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

export default CommunityPostsScreen;
