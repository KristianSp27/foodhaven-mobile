import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from './types';
import { MainTabs } from './MainTabs';
import { FoodDetailsScreen } from '../screens/FoodDetailsScreen';
import { FoodFormScreen } from '../screens/FoodFormScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { OrderDetailsScreen } from '../screens/OrderDetailsScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator<MainStackParamList>();

/** Navigator #2 - the app itself (only mounted while a user is logged in). */
export function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: colors.primary, headerTitleStyle: { color: colors.text } }}>
      <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="FoodDetails" component={FoodDetailsScreen} options={{ title: 'Dish' }} />
      <Stack.Screen
        name="FoodForm"
        component={FoodFormScreen}
        options={({ route }) => ({ title: route.params?.foodId ? 'Edit dish' : 'Add dish' })}
      />
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} options={{ title: 'Order' }} />
    </Stack.Navigator>
  );
}
