// app/(main)/hybrid-layout.js
import { MaterialIcons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import { useEffect } from 'react';
import { Alert, BackHandler, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoadingScreen from '../../src/components/LoadingScreen';
import ProfileAvatar from '../../src/components/ProfileAvatar';
import { useAuth } from '../../src/contexts/AuthContext';
import { AuthService } from '../../src/services/authService';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  navyTile: '#17325A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  iconOnNavy: '#93C5FD',
  tile: '#EEF2F6',
  muted: '#475569',
  line: '#E2E8F0',
  onNavyMuted: '#B6C6D8',
  danger: '#B91C1C',
  dangerTint: '#FEE2E2',
};

// `match` is a path segment used to highlight the current screen.
const MENU = {
  jobseeker: [
    { label: 'Home', icon: 'home', path: '/(main)/jobseeker/dashboard', match: '/dashboard' },
    { label: 'Find jobs', icon: 'work', path: '/(main)/jobseeker/jobs', match: '/jobs' },
    { label: 'Applications', icon: 'description', path: '/(main)/jobseeker/applications', match: '/applications' },
    { label: 'Messages', icon: 'chat-bubble-outline', path: '/(main)/jobseeker/message', match: '/message' },
    { label: 'Community posts', icon: 'article', path: '/(main)/posts', match: '/posts' },
    { label: 'Profile', icon: 'person', path: '/(main)/jobseeker/profile', match: '/jobseeker/profile' },
  ],
  employer: [
    { label: 'Home', icon: 'home', path: '/(main)/employer/dashboard', match: '/dashboard' },
    { label: 'My jobs', icon: 'work', path: '/(main)/employer/jobs', match: '/jobs' },
    { label: 'Candidates', icon: 'people', path: '/(main)/employer/candidates', match: '/candidates' },
    { label: 'Messages', icon: 'chat-bubble-outline', path: '/(main)/employer/message', match: '/message' },
    { label: 'Community posts', icon: 'article', path: '/(main)/posts', match: '/posts' },
    { label: 'Analytics', icon: 'analytics', path: '/(main)/analytics', match: '/analytics' },
    { label: 'Company profile', icon: 'business', path: '/(main)/employer/profile', match: '/employer/profile' },
  ],
};

const MORE = [
  { label: 'Notifications', icon: 'notifications-none', path: '/(main)/notifications', match: '/notifications' },
  { label: 'Help & support', icon: 'help-outline', path: '/(main)/help-support', match: '/help-support' },
];

const SectionLabel = ({ children }) => (
  <Text style={{ fontSize: 12, fontWeight: '700', color: C.muted, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 4 }}>
    {children}
  </Text>
);

const DrawerRow = ({ item, active, onPress }) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={item.label}
    accessibilityState={{ selected: active }}
    onPress={onPress}
    activeOpacity={0.8}
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 48,
      paddingHorizontal: 8,
      borderRadius: 24,
      backgroundColor: active ? C.navy : 'transparent',
    }}
  >
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: active ? C.navySoft : C.tile,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons name={item.icon} size={18} color={active ? C.iconOnNavy : C.blueText} />
    </View>
    <Text style={{ fontSize: 15, fontWeight: active ? '800' : '700', color: active ? '#fff' : C.navy }}>
      {item.label}
    </Text>
  </TouchableOpacity>
);

const CustomDrawerContent = ({ navigation, user, userData, pathname, onLogout }) => {
  const insets = useSafeAreaInsets();
  const isEmployer = userData?.role === 'employer';
  const items = isEmployer ? MENU.employer : MENU.jobseeker;

  const displayName =
    isEmployer && userData?.companyName
      ? userData.companyName
      : userData?.firstName && userData?.lastName
      ? `${userData.firstName} ${userData.lastName}`
      : userData?.displayName || 'User';

  const go = (path) => {
    navigation.closeDrawer();
    router.push(path);
  };
  const isActive = (item) => pathname.includes(item.match);

  return (
    <View style={{ flex: 1, backgroundColor: C.card, paddingTop: insets.top + 16, paddingHorizontal: 12 }}>
      {/* Profile card */}
      <View style={{ backgroundColor: C.navy, borderRadius: 28, padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ProfileAvatar
            uri={isEmployer ? userData?.companyLogo : userData?.profileImage || user?.photoURL}
            kind={isEmployer ? 'company' : 'person'}
            size={56}
            style={{ borderRadius: isEmployer ? 18 : 28 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={{ color: C.onNavyMuted, fontSize: 12, marginTop: 2 }}>
              {isEmployer ? 'Employer account' : 'Job seeker account'}
            </Text>
          </View>
        </View>

        {isEmployer ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Post a new job"
            onPress={() => go('/(main)/employer/post-job')}
            activeOpacity={0.85}
            style={{
              minHeight: 48,
              borderRadius: 24,
              backgroundColor: '#fff',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <MaterialIcons name="add" size={18} color={C.navy} />
            <Text style={{ fontSize: 14, fontWeight: '800', color: C.navy }}>Post a new job</Text>
          </TouchableOpacity>
        ) : (
          <View
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 99,
              backgroundColor: C.navyTile,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.blueTint }}>Job seeker</Text>
          </View>
        )}
      </View>

      {/* Menu */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 12, gap: 2 }}
        showsVerticalScrollIndicator={false}
      >
        <SectionLabel>Menu</SectionLabel>
        {items.map((item) => (
          <DrawerRow key={item.label} item={item} active={isActive(item)} onPress={() => go(item.path)} />
        ))}

        <SectionLabel>More</SectionLabel>
        {MORE.map((item) => (
          <DrawerRow key={item.label} item={item} active={isActive(item)} onPress={() => go(item.path)} />
        ))}
      </ScrollView>

      {/* Logout */}
      <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, paddingBottom: insets.bottom + 12 }}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Log out"
          onPress={onLogout}
          activeOpacity={0.8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingHorizontal: 8 }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: C.dangerTint,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="logout" size={18} color={C.danger} />
          </View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.danger }}>Log out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function HybridLayout() {
  const { user, userData, loading, logout } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;

    const fallbackRoute = userData?.role === 'employer'
      ? '/(main)/employer/dashboard'
      : '/(main)/jobseeker/dashboard';
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack() || pathname.endsWith('/dashboard')) return false;
      router.replace(fallbackRoute);
      return true;
    });

    return () => subscription.remove();
  }, [pathname, userData?.role]);

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await AuthService.logout();
              if (result.success) {
                logout(); // Clear local auth state
                router.replace('/(auth)/login');
              } else {
                Alert.alert('Error', 'Failed to logout. Please try again.');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Show loading screen while auth/user data is being resolved to prevent blank flashes
  if (loading || !userData) {
    return <LoadingScreen />;
  }

  return (
    <Drawer
      detachInactiveScreens={false}
      drawerContent={(props) => (
        <CustomDrawerContent
          {...props}
          user={user}
          userData={userData}
          pathname={pathname}
          onLogout={handleLogout}
        />
      )}
      screenOptions={({ navigation }) => ({
        headerShown: true,
        headerTitle: 'JobConnect',
        drawerType: 'front',
        swipeEnabled: true,
        headerStyle: { backgroundColor: C.navy, elevation: 0, shadowOpacity: 0 },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800', fontSize: 17 },
        headerLeftContainerStyle: { paddingLeft: 8 },
        headerLeft: ({ tintColor }) => (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
            onPress={() => navigation.openDrawer()}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name="menu" size={24} color={tintColor || '#fff'} />
          </TouchableOpacity>
        ),
        drawerStyle: {
          width: 328,
          backgroundColor: C.card,
          borderTopRightRadius: 32,
          borderBottomRightRadius: 32,
        },
        overlayColor: 'rgba(11, 31, 58, 0.55)',
      })}
    >
      <Drawer.Screen
        name="(tabs)"
        options={{ drawerItemStyle: { display: 'none' } }}
      />
    </Drawer>
  );
}