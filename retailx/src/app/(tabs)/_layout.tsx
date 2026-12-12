import React from 'react';
import { Tabs } from 'expo-router';
import TabBar from '../../ui/TabBar';

/**
 * Visible tabs: Home, History, centre "+" (sell), Reports, More. The other routes are opened from Home / More.
 * Do NOT hide routes with `href: null`: the router treats them as disabled and redirects to Home when they are opened.
 * The custom TabBar decides which buttons to draw and every screen checks its own permission.
 */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="sell" />
      <Tabs.Screen name="reports" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="cart" />
      <Tabs.Screen name="products" />
      <Tabs.Screen name="customers" />
      <Tabs.Screen name="expenses" />
      <Tabs.Screen name="staff" />
      <Tabs.Screen name="backup" />
    </Tabs>
  );
}
