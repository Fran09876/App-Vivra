import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { useVivraTheme } from '../../lib/theme';
import { useAuthStore } from '../../store/authStore';

type TabName = 'index' | 'explorar' | 'favoritos' | 'reservas' | 'perfil';

const TAB_ICONS: Record<TabName, { active: string; inactive: string; label: string }> = {
  index:     { active: '🏠', inactive: '🏠', label: 'Inicio' },
  explorar:  { active: '🔍', inactive: '🔍', label: 'Explorar' },
  favoritos: { active: '❤️', inactive: '🤍', label: 'Favoritos' },
  reservas:  { active: '📅', inactive: '📅', label: 'Reservas' },
  perfil:    { active: '👤', inactive: '👤', label: 'Perfil' },
};

function TabBarIcon({ name, focused }: { name: TabName; focused: boolean }) {
  const { theme } = useVivraTheme();
  const scale = useSharedValue(1);
  const dot   = useSharedValue(focused ? 1 : 0);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity:   dot.value,
    transform: [{ scaleX: dot.value }],
  }));

  if (focused && scale.value !== 1.15) {
    scale.value = withSpring(1.15, { damping: 10 });
    dot.value   = withSpring(1, { damping: 12 });
  } else if (!focused) {
    scale.value = withSpring(1,    { damping: 10 });
    dot.value   = withSpring(0,    { damping: 12 });
  }

  const { active, inactive, label } = TAB_ICONS[name];

  return (
    <View style={styles.tabItem}>
      <Animated.Text style={[{ fontSize: 22 }, animStyle]}>
        {focused ? active : inactive}
      </Animated.Text>
      <Text style={[
        styles.tabLabel,
        { color: focused ? vivra.terracota : theme.textMuted },
        focused && styles.tabLabelActive,
      ]}>
        {label}
      </Text>
      <Animated.View style={[styles.dot, { backgroundColor: vivra.terracota }, dotStyle]} />
    </View>
  );
}

export default function TabsLayout() {
  const { theme, isDark } = useVivraTheme();
  const { role } = useAuthStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarBackground: () => (
          <BlurView
            intensity={80}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        ),
      }}
      screenListeners={{
        tabPress: () => Haptics.selectionAsync(),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon name="index" focused={focused} />,
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="explorar"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon name="explorar" focused={focused} />,
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="favoritos"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon name="favoritos" focused={focused} />,
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="reservas"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon name="reservas" focused={focused} />,
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon name="perfil" focused={focused} />,
          tabBarLabel: () => null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position:          'absolute',
    borderTopWidth:    0,
    height:            Platform.OS === 'ios' ? 88 : 68,
    paddingBottom:     Platform.OS === 'ios' ? 28 : 8,
    elevation:         0,
    backgroundColor:   'transparent',
  },
  tabItem: {
    alignItems:    'center',
    justifyContent:'center',
    gap:           2,
    paddingTop:    6,
  },
  tabLabel: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.xs,
    marginTop:  1,
  },
  tabLabelActive: {
    fontFamily: fonts.bold,
  },
  dot: {
    width:        4,
    height:       4,
    borderRadius: 2,
    marginTop:    2,
  },
});
