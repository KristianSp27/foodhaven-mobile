# 🍔 Foodhaven Mobile

React Native (Expo) food-ordering app, ported from the web project
[Foodhaven-with-ReactJS](https://github.com/KristianSp27/Foodhaven-with-ReactJS).
Browse a menu, add dishes to a cart, place delivery orders with your GPS location, and manage your own dishes.

## 📦 Download the APK

> **▶ APK: `PASTE YOUR EAS BUILD LINK HERE`**

## Tech stack

Expo SDK 58 · React Native · TypeScript · React Navigation (native-stack + bottom-tabs) ·
Firebase Auth + Cloud Firestore · react-hook-form · expo-location · expo-image-picker ·
@react-native-community/datetimepicker · @react-native-community/slider

## Run it

```bash
npm install
# 1. fill in src/firebaseConfig.ts with your Firebase web-app config (see below)
npx expo start          # scan the QR code with Expo Go (or press a for an Android emulator)
```

### Firebase setup (one time, ~5 min)

1. https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database** (production mode), then open the **Rules** tab and paste the content of `firestore.rules` → **Publish**.
4. **Project settings → Your apps → Web (`</>`)** → register an app → copy the `firebaseConfig` values into `src/firebaseConfig.ts`.
5. Start the app, register, and on the empty menu tap **Load sample dishes** (the 6 dishes from the original web app).

No Firebase Storage is used (it needs a paid plan): photos are resized/compressed on the device and saved as small base64 strings inside the Firestore documents.

### Build the APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview     # produces an installable .apk
```
Copy the download link from the build page into the **Download the APK** line above.

## Tests

```bash
npm test                 # 66 tests, ~25 s
npx tsc --noEmit         # type check (app + tests)
```

Jest + React Native Testing Library. Firebase Auth and Firestore are replaced by an in-memory fake
(`__mocks__/`, `test-utils/fakeBackend.ts`), so the **real** screens, navigation, contexts and services run
without a network. The device modules (location, camera/gallery, image resize) are mocked.

| File | What it covers |
|---|---|
| `auth.test.tsx` | login/register validation (incl. password rules), wrong password, protected routes, auto-login after restart, logout |
| `menu.test.tsx` | list, search, tag filter, pull-to-refresh, loading/error/empty states, details via route params, owner/admin rules, create / edit / delete dish, photo |
| `orders.test.tsx` | cart (merge, persist per user), checkout validation, location, cash/card orders, order list + details, cancel, profile edit + photo |
| `checkoutTime.test.tsx` | DateTimePicker input and the "at least 15 minutes ahead" rule (iOS and Android paths) |
| `services.test.ts`, `utils.test.ts`, `pickImage.test.ts` | Firestore CRUD layer, error messages, camera/gallery helper |

Not covered by automated tests: real Firebase (security rules in `firestore.rules` are not unit-tested) and real
device behaviour (GPS, camera, keyboard overlap). Check those manually on a phone before submitting.

## Project structure

```
App.tsx                      providers + root navigator
src/
  firebase.ts / firebaseConfig.ts
  context/    AuthContext (login, register, logout, session) · CartContext
  navigation/ RootNavigator → AuthStack | MainStack → MainTabs
  screens/    Login, Register, Home, FoodDetails, FoodForm, Cart, Checkout, Orders, OrderDetails, Profile
  services/   foodService (CRUD) · orderService
  components/ Button, FormInput (react-hook-form), FormScreen (keyboard + safe area), Chips, ...
firestore.rules              security rules for the database
```

## Requirements checklist

| Area | Requirement | Where |
|---|---|---|
| Navigation | ≥ 2 composed navigators, one a Stack | `AuthStack` (stack) and `MainStack` (stack) with `MainTabs` (bottom tabs) nested in `MainStack` |
| Navigation | ≥ 5 screens, ≥ 3 dynamic | 10 screens; dynamic: `FoodDetails`, `FoodForm` (create/edit), `OrderDetails` |
| Routing | master → detail with params | Menu list → `FoodDetails { foodId }`, Orders list → `OrderDetails { orderId }` |
| Auth | Login / Register / Logout | `LoginScreen`, `RegisterScreen`, Profile → Log out |
| Protected routes | logged out → only auth screens | `RootNavigator` mounts `AuthStack` **or** `MainStack` depending on the user; internal screens don't exist for guests |
| Persistence | auto-login after restart | Firebase Auth persistence in AsyncStorage + `onAuthStateChanged` (splash while restoring) |
| API | external data source | Firebase Firestore (no hardcoded JSON; the sample dishes are *seeded into* Firestore) |
| Pull-to-refresh | list screen | `RefreshControl` on Menu (and Orders) |
| CRUD | GET / POST / PUT / DELETE | `foodService.ts`: `listFoods`/`getFood`, `createFood`, `updateFood`, `deleteFood`; orders: create + status PATCH (cancel) |
| UI states | loading + error | `Loading`, `ErrorView` (with retry), empty states on every data screen |
| Inputs | ≥ 2 beyond text | Slider (rating), Switch (favourite, contactless), DateTimePicker (delivery time), tag chips picker, segmented payment control |
| Validation | ≥ 3 fields, one with multiple rules | react-hook-form. Register: name, email, password (required + min 6 + must contain a number), confirm (must match), address. Also food form, checkout, profile |
| UX | keyboard + safe area | `FormScreen` = `SafeAreaView` + `KeyboardAvoidingView` + `ScrollView`; `StatusBar` configured |
| Native | meaningful device features | **Location**: current GPS → coordinates + reverse-geocoded delivery address, "Open in Maps". **Camera / gallery**: dish photo and profile picture |

## Functional guide

> Adapt this section to the course's Functional Guide template.

**1. Register / Log in** – New users open *Create account* and fill name, email, password (≥ 6 chars with a number), confirmation and address. Existing users log in. Closing and re-opening the app keeps you logged in.

**2. Menu (Home tab)** – Shows all dishes from Firestore. Search by name, filter by tag chips, pull down to refresh. Tap a dish to open its details. The red **+** button adds a new dish.

**3. Dish details** – Photo, rating, cook time, origins, tags and price. Choose a quantity and **Add to cart**. If you created the dish (or you are an admin) you also get **Edit** and **Delete**.

**4. Add / edit dish** – Take or choose a photo, enter name, price, cook time, origins, pick tags, set the rating with the slider and toggle favourite. All fields are validated.

**5. Cart** – Change quantities, remove items, clear the cart, then **Checkout**. The cart is remembered on the device.

**6. Checkout** – Confirm name and address, or tap **Use my current location** to fill them in from GPS. Pick a delivery time (at least 15 min ahead), contactless delivery, and the payment method (card payment is a demo and marks the order as paid). **Place order**.

**7. Orders tab** – Your orders, newest first, with status. Open one to see items, delivery info, show the location in Maps, or **Cancel order**.

**8. Profile tab** – Change your photo (camera/gallery), name and default address, or log out.

## Notes

- Only creators of a dish (or admins) can edit/delete it; the sample dishes belong to the account that loaded them. To make a user admin, set `isAdmin: true` on their document in `users` (Firestore console).
- PayPal and Leaflet from the web version were replaced by a simulated card payment and the device's native location + the Maps app.
