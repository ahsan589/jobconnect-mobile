// app/(main)/(tabs)/_layout.js  (keep this file at its current location)
import { FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoadingScreen from '../../../src/components/LoadingScreen';
import { useAuth } from '../../../src/contexts/AuthContext';

const C = {
  bg: '#F1F5F9',
  navy: '#0B1F3A',
  active: '#60A5FA',
  inactive: '#8FA3BA',
  ink: '#0B1F3A',
};

const material = (name) => function TabIcon({ color, size }) {
  return <MaterialIcons name={name} size={size} color={color} />;
};

// Same routes as before, one list per role.
const TABS = {
  jobseeker: [
    { key: 'dashboard', name: 'jobseeker/dashboard', title: 'Home', icon: material('home') },
    { key: 'jobs', name: 'jobseeker/jobs', title: 'Jobs', icon: material('work') },
    { key: 'applications', name: 'jobseeker/applications', title: 'Applications', icon: material('description') },
    { key: 'messages', name: 'jobseeker/message', title: 'Messages', icon: material('chat') },
    { key: 'profile', name: 'jobseeker/profile', title: 'Profile', icon: material('person') },
  ],
  employer: [
    { key: 'dashboard', name: 'employer/dashboard', title: 'Home', icon: material('home') },
    { key: 'jobs', name: 'employer/jobs', title: 'Jobs', icon: material('work') },
    { key: 'candidates', name: 'employer/candidates', title: 'Candidates', icon: material('people') },
    { key: 'messages', name: 'employer/message', title: 'Messages', icon: material('chat') },
    {
      key: 'profile',
      name: 'employer/profile',
      title: 'Profile',
      icon: ({ color, size }) => <FontAwesome5 name="building" size={size - 2} color={color} />,
    },
  ],
};

export default function TabsLayout() {
  const { userData } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  if (!userData) {
    return <LoadingScreen />;
  }

  const roleTabs = TABS[userData.role] || [];
  const screens = Object.values(TABS).flat();

  // On tablets, keep the tab items grouped in the centre instead of spreading edge to edge.
  const sidePad = width >= 768 ? Math.max(16, (width - 560) / 2) : 8;
  const barHeight = 64 + insets.bottom;

  return (
    <Tabs
      detachInactiveScreens={false}
      sceneContainerStyle={{ backgroundColor: C.bg }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.active,
        tabBarInactiveTintColor: C.inactive,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: C.navy,
          borderTopWidth: 0,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: barHeight,
          paddingTop: 8,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          paddingHorizontal: sidePad,
          shadowColor: C.navy,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.12,
          shadowRadius: 14,
          elevation: 12,
        },
        tabBarItemStyle: { minHeight: 44 },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      {screens.map((t) => (
        <Tabs.Screen
          key={t.key}
          name={t.name}
          options={{
            title: t.title,
            headerShown: false,
            headerTitle: '',
            href: roleTabs.includes(t) ? undefined : null,
            tabBarIcon: t.icon,
          }}
        />
      ))}
    </Tabs>
  );
}