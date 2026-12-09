import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { PostService } from '../../src/services/postService';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
  like: '#E11D48',
};

const toDate = (v) => {
  if (!v) return null;
  const d = v?.toDate ? v.toDate() : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};

const formatTime = (timestamp) => {
  const d = toDate(timestamp);
  if (!d) return '';
  const minutes = Math.floor((Date.now() - d.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
};

const Avatar = ({ label, size = 44 }) => (
  <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    <Text style={[s.avatarText, { fontSize: size * 0.34 }]}>{(label || 'U').charAt(0).toUpperCase()}</Text>
  </View>
);

// Defined outside PostCard so it is not recreated on every render.
const CommentItem = ({ comment, isOwn }) => (
  <View style={s.commentRow}>
    <Avatar label={isOwn ? 'You' : comment.authorName || 'User'} size={32} />
    <View style={s.commentBubble}>
      <View style={s.commentHead}>
        <Text style={s.commentAuthor}>{isOwn ? 'You' : comment.authorName || 'User'}</Text>
        <Text style={s.commentTime}>{formatTime(comment.timestamp)}</Text>
      </View>
      <Text style={s.commentText}>{comment.content}</Text>
    </View>
  </View>
);

const Action = ({ icon, label, color, onPress, active }) => (
  <TouchableOpacity style={s.action} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <MaterialIcons name={icon} size={22} color={color} />
    <Text style={[s.actionText, active && { color }]}>{label}</Text>
  </TouchableOpacity>
);

const PostCard = ({ post, onRefresh }) => {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);

  const isOwnPost = post.authorId === user?.uid;
  const authorName = isOwnPost ? 'You' : post.authorName || 'User';

  useEffect(() => {
    if (post.likes && user?.uid) setIsLiked(!!post.likes[user.uid]);
    setLikesCount(post.likesCount || 0);
  }, [post, user]);

  useEffect(() => {
    if (!showComments) return undefined;
    const unsubscribe = PostService.subscribeToComments(post.id, setComments);
    return () => unsubscribe && unsubscribe();
  }, [showComments, post.id]);

  const handleLike = async () => {
    if (!user) return Alert.alert('Error', 'Please login to like posts');
    const result = await PostService.toggleLike(post.id, user.uid);
    if (result.success) {
      setIsLiked(result.isLiked);
      setLikesCount(result.likesCount);
    } else {
      Alert.alert('Error', result.error);
    }
  };

  const handleComment = async () => {
    if (!user) return Alert.alert('Error', 'Please login to comment');
    if (!newComment.trim()) return Alert.alert('Error', 'Please enter a comment');
    setIsCommenting(true);
    const result = await PostService.addComment(post.id, user.uid, { content: newComment.trim() });
    if (result.success) {
      setNewComment('');
      setShowComments(true);
    } else {
      Alert.alert('Error', result.error);
    }
    setIsCommenting(false);
  };

  const handleShare = async () => {
    if (!user) return Alert.alert('Error', 'Please login to share posts');
    const result = await PostService.sharePost(post.id, user.uid);
    if (result.success) Alert.alert('Success', 'Post shared successfully!');
    else Alert.alert('Error', result.error);
  };

  const handleDeletePost = () => {
    Alert.alert('Delete post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const result = await PostService.deletePost(post.id, user.uid);
          if (result.success) {
            Alert.alert('Success', 'Post deleted successfully!');
            onRefresh && onRefresh();
          } else {
            Alert.alert('Error', result.error);
          }
        },
      },
    ]);
  };

  const commentsCount = showComments ? comments.length : post.commentsCount ?? comments.length;

  return (
    <View style={s.card}>
      <View style={s.header}>
        <Avatar label={authorName} />
        <View style={{ flex: 1 }}>
          <Text style={s.author} numberOfLines={1}>{authorName}</Text>
          <Text style={s.time}>{formatTime(post.timestamp)}</Text>
        </View>
        {isOwnPost && (
          <TouchableOpacity style={s.iconBtn} onPress={handleDeletePost} accessibilityLabel="Delete post">
            <MaterialIcons name="delete-outline" size={22} color={C.muted} />
          </TouchableOpacity>
        )}
      </View>

      <Text style={s.postText}>{post.content}</Text>
      {!!post.imageUrl && <Image source={{ uri: post.imageUrl }} style={s.image} resizeMode="cover" />}

      <Text style={s.stats}>
        {likesCount} likes · {commentsCount} comments · {post.shares || 0} shares
      </Text>

      <View style={s.actions}>
        <Action
          icon={isLiked ? 'favorite' : 'favorite-border'}
          label="Like"
          color={isLiked ? C.like : C.muted}
          active={isLiked}
          onPress={handleLike}
        />
        <Action
          icon="chat-bubble-outline"
          label="Comment"
          color={showComments ? C.blueText : C.muted}
          active={showComments}
          onPress={() => setShowComments((v) => !v)}
        />
        <Action icon="share" label="Share" color={C.muted} onPress={handleShare} />
      </View>

      {showComments && (
        <View style={s.comments}>
          <View style={s.addRow}>
            <TextInput
              style={s.input}
              placeholder="Write a comment..."
              placeholderTextColor="#94A3B8"
              value={newComment}
              onChangeText={setNewComment}
              multiline
            />
            <TouchableOpacity
              style={[s.postBtn, (!newComment.trim() || isCommenting) && { opacity: 0.5 }]}
              onPress={handleComment}
              disabled={!newComment.trim() || isCommenting}
            >
              {isCommenting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.postBtnText}>Post</Text>}
            </TouchableOpacity>
          </View>
          {comments.map((c) => (
            <CommentItem key={c.id} comment={c} isOwn={c.authorId === user?.uid} />
          ))}
        </View>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    backgroundColor: C.card,
    borderRadius: 24,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#0B1F3A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { backgroundColor: C.blueTint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '800', color: C.blueText },
  author: { fontSize: 15, fontWeight: '800', color: C.ink },
  time: { fontSize: 12, color: C.muted, marginTop: 2 },
  iconBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },

  postText: { fontSize: 15, lineHeight: 22, color: C.ink, marginTop: 12 },
  image: { width: '100%', aspectRatio: 16 / 10, borderRadius: 16, marginTop: 12, backgroundColor: C.bg },
  stats: { fontSize: 12, color: C.muted, marginTop: 12 },

  actions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, marginTop: 12, paddingTop: 4 },
  action: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionText: { fontSize: 13, fontWeight: '700', color: C.muted },

  comments: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 4, paddingTop: 12, gap: 12 },
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: {
    flex: 1, minHeight: 44, maxHeight: 90, borderRadius: 22, backgroundColor: C.bg,
    paddingHorizontal: 16, paddingVertical: 11, fontSize: 14, color: C.ink,
  },
  postBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  postBtnText: { fontSize: 13, fontWeight: '800', color: '#fff' },

  commentRow: { flexDirection: 'row', gap: 10 },
  commentBubble: { flex: 1, backgroundColor: C.bg, borderRadius: 16, padding: 12 },
  commentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  commentAuthor: { fontSize: 13, fontWeight: '800', color: C.ink },
  commentTime: { fontSize: 11, color: C.muted },
  commentText: { fontSize: 14, lineHeight: 20, color: C.ink },
});

export default PostCard;