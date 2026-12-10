import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type TabParamList = {
  Menu: undefined;
  Cart: undefined;
  Orders: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  /** master -> detail: the id travels as a route param */
  FoodDetails: { foodId: string };
  /** create when foodId is missing, edit otherwise */
  FoodForm: { foodId?: string } | undefined;
  Checkout: undefined;
  OrderDetails: { orderId: string };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends MainStackParamList, AuthStackParamList {}
  }
}
