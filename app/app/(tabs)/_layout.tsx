import React from 'react';
import { Tabs } from 'expo-router';
import { GlassTabBar } from '@/components/GlassTabBar';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Les 5 onglets du cahier FITAIA 2.0 : Aujourd'hui, Entraînement, Nutrition (bouton Scanner central), Communauté, Moi.
 * La Boutique reste dans ce groupe (chemin /boutique inchangé) mais n'a plus de place dans la barre : on y va depuis « Moi ».
 */
export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      tabBar={(p) => <GlassTabBar {...p} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg }, lazy: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Aujourd’hui' }} />
      <Tabs.Screen name="defis" options={{ title: 'Entraînement' }} />
      <Tabs.Screen name="scanner" options={{ title: 'Nutrition' }} />
      <Tabs.Screen name="communaute" options={{ title: 'Communauté' }} />
      <Tabs.Screen name="perso" options={{ title: 'Moi' }} />
      <Tabs.Screen name="boutique" options={{ title: 'Boutique' }} />
    </Tabs>
  );
}
