# AstroDating

<div align="center">

**An astrology-based dating mobile application that matches users through Western and Chinese zodiac compatibility**

[![Expo](https://img.shields.io/badge/Expo-54.0-black?style=flat&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-blue?style=flat&logo=react)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=flat&logo=typescript)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-green?style=flat&logo=supabase)](https://supabase.com)

**Status**: ✅ Production Ready (with minor polish items)

</div>

---

## 📱 Overview

AstroDating is a mobile-first dating application built with React Native and Expo that combines traditional dating discovery with astrological compatibility insights. Users create rich profiles with birth details, browse potential matches through swipeable cards or grid view, and receive daily horoscope guidance. The app calculates compatibility scores using both Western and Chinese zodiac systems, helping users find meaningful connections based on astrological alignment.

### Key Highlights

- 🌟 **Dual Zodiac Compatibility**: Combines Western and Chinese zodiac systems for comprehensive compatibility scoring
- 💫 **Daily Horoscope Guidance**: Scraped daily horoscopes from trusted sources (CafeAstrology, AstroSage)
- 🔄 **Real-time Messaging**: Instant messaging with match notifications and read receipts
- 📸 **Rich Profiles**: Photo uploads, bio, birth details, and astrological information
- 🎯 **Smart Filtering**: Filter by country, age range, and gender preferences
- ⚡ **Offline Support**: Cached explore decks and horoscopes for offline browsing
- 🔒 **Secure & Private**: Row-level security, encrypted storage, and privacy-focused design

---

## ✨ Features

### Authentication & Onboarding
- ✅ Email/password sign up and sign in
- ✅ Email verification flow
- ✅ 3-screen onboarding (shown once after verification)
- ✅ Password visibility toggle
- ✅ Secure session management with auto-refresh
- ✅ Account deletion with data cleanup

### Profile Management
- ✅ Create and edit profiles with birth details
- ✅ Upload profile photos with validation (size, dimensions, format)
- ✅ Automatic Western & Chinese zodiac sign calculation
- ✅ Bio and personal information management
- ✅ Profile viewing with photo gallery
- ✅ Settings and account management

### Explore & Matching
- ✅ Swipeable card deck with gesture controls
- ✅ Grid view toggle for browsing
- ✅ Compatibility score calculation (Western + Chinese combined)
- ✅ Hotlist functionality (like/pass)
- ✅ Automatic match creation on mutual likes
- ✅ Advanced filtering:
  - Country (All, Philippines, Thailand)
  - Age range (All, 18-25, 26-35, 36-45, 46+)
  - Gender/Seeking preferences
- ✅ Profile image caching for fast loading
- ✅ Pagination with background preloading

### Messaging
- ✅ Real-time conversations via Supabase channels
- ✅ Message list with unread counts
- ✅ Conversation screen with message history
- ✅ Intro message requirement (20+ chars minimum)
- ✅ Compatibility score display in chat
- ✅ Optimistic UI updates (instant feedback)
- ✅ Auto-scroll to latest messages
- ✅ Read receipts
- ✅ Message validation (1000 character limit)

### Astrology Features
- ✅ Daily quotes and horoscope generation
- ✅ Western zodiac (12 signs) calculation and descriptions
- ✅ Chinese zodiac (12 animals) calculation and descriptions
- ✅ Compatibility matrix (sign-based scoring)
- ✅ Scraped daily horoscopes from CafeAstrology and AstroSage
- ✅ Horoscope caching (server-side + local)
- ✅ Astrology descriptions in profile detail screens

### UI/UX
- ✅ Floating bottom navigation with Material Community Icons
- ✅ Safe area handling for Android/iOS
- ✅ Loading states and error handling
- ✅ Empty states with helpful messages
- ✅ Responsive card layouts
- ✅ Smooth animations and gestures
- ✅ Dark/light mode support (configurable)

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React Native 0.81.5 with Expo 54.0.23
- **Language**: TypeScript 5.9.2
- **UI Library**: React 19.1.0
- **State Management**: React Query (@tanstack/react-query) 5.90.7
- **Navigation**: Custom tab navigator
- **Animations**: React Native Reanimated 4.1.5
- **Gestures**: React Native Gesture Handler 2.28.0

### Backend & Services
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- **Database**: Supabase PostgREST API
- **Authentication**: Supabase Auth (email/password)
- **File Storage**: Supabase Storage (profile photos)
- **Real-time**: Supabase Realtime (messaging)

### Native Modules
- `expo-image-picker` - Photo selection
- `expo-file-system` - File operations
- `expo-secure-store` - Secure token storage
- `@react-native-async-storage/async-storage` - Local caching
- `@react-native-community/datetimepicker` - Date selection
- `expo-image` - Optimized image loading

### Build & Deployment
- **Build Tool**: EAS Build (Expo Application Services)
- **CLI Tools**: EAS CLI, Supabase CLI
- **Platforms**: Android (primary), iOS (available)

---

## 📁 Project Structure

```
AstroDating/
├── mainsrc/                          # Main Expo React Native app
│   ├── components/                   # Reusable UI components
│   │   ├── BottomTabNavigator.tsx   # Main navigation
│   │   ├── SwipeableCard.tsx        # Swipeable profile cards
│   │   ├── GridCard.tsx             # Grid view cards
│   │   ├── DailyQuoteCard.tsx      # Horoscope cards
│   │   └── ...
│   ├── screens/                     # Screen implementations
│   │   ├── SignInScreen.tsx         # Authentication
│   │   ├── ExploreScreen.tsx        # Profile discovery
│   │   ├── HotlistScreen.tsx        # Liked profiles
│   │   ├── ConversationScreen.tsx  # Messaging
│   │   ├── DailyQuotesScreen.tsx   # Horoscopes
│   │   ├── ProfileScreen.tsx        # User profile
│   │   └── ... (15 total screens)
│   ├── lib/                          # Domain libraries
│   │   ├── auth/                    # Authentication logic
│   │   ├── astrology/               # Astrology calculations & APIs
│   │   ├── cache/                    # Caching utilities
│   │   ├── profiles/                 # Profile management
│   │   ├── matches/                  # Matching logic
│   │   ├── conversations/           # Messaging logic
│   │   ├── hotlist/                  # Hotlist management
│   │   ├── storage/                   # File upload/storage
│   │   ├── compatibility.ts          # Compatibility scoring
│   │   └── utils/                     # Utility functions
│   ├── assets/                       # Images, icons, fonts
│   ├── types/                        # TypeScript type definitions
│   ├── App.tsx                       # App root component
│   ├── index.ts                      # Entry point
│   ├── app.json                      # Expo configuration
│   ├── eas.json                      # EAS build configuration
│   ├── babel.config.js               # Babel configuration
│   ├── metro.config.js               # Metro bundler config
│   └── package.json                  # Dependencies
├── supabase/
│   └── functions/                    # Supabase Edge Functions
│       ├── scrape-daily-cafe/        # Western horoscope scraper
│       ├── scrape-chinese-astrosage/ # Chinese horoscope scraper
│       └── scrape-daily-orchestrator/ # Scraper orchestrator
├── docs/                              # Documentation
│   ├── architecture/                 # System architecture
│   ├── astrology/                    # Horoscope scraping guides
│   ├── introductions/                # Product overview
│   └── troubleshooting/              # Troubleshooting guides
├── specs/                             # Product specifications
│   └── main/                          # Specs, tasks, matrices
├── chrome-extension/                  # Chrome extension (separate project)
├── README.md                          # This file
├── SETUP_GUIDE.md                     # Detailed setup instructions
├── PROJECT_STATUS.md                  # Current project status
└── BUILD_GUIDE.md                     # Build instructions
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.x or newer
- **npm** or **yarn**
- **Expo CLI** (via `npx`, no global install needed)
- **EAS CLI**: `npm install -g eas-cli`
- **Supabase CLI**: `npm install -g supabase` (for Edge Functions)
- **Git** for version control
- (Optional) **Android Studio** or **Xcode** for native builds

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>/AstroDating.git
   cd AstroDating
   ```

2. **Install dependencies**
   ```bash
   cd mainsrc
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp exampleenv.txt .env
   # Edit .env with your Supabase credentials
   ```

4. **Start the development server**
   ```bash
   npm run start
   # or target specific platforms
   npm run android
   npm run ios
   npm run web
   ```

### Environment Variables

Create a `.env` file in `mainsrc/` with the following variables:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_ASTROLOGER_API_URL=https://astrologer-api.p.rapidapi.com
EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_HOST=astrologer-api.p.rapidapi.com
EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_KEY=your_rapidapi_key
```

> ⚠️ **Important**: Never commit `.env` files. They are already in `.gitignore`.

---

## 🏗️ Building for Production

### Android APK

#### Cloud Build (Recommended)
```bash
cd mainsrc
eas build --platform android --profile preview
```

#### Local Build
```bash
cd mainsrc
npm run build:android:apk
# Requires Android Studio
```

#### Build Profiles
- **Development**: Development client with debugging tools
- **Preview**: Standalone APK for testing
- **Production**: Release-ready build

For detailed build instructions, see:
- [`mainsrc/BUILD_GUIDE.md`](./mainsrc/BUILD_GUIDE.md)
- [`mainsrc/ANDROID_APK_READY.md`](./mainsrc/ANDROID_APK_READY.md)
- [`mainsrc/QUICK_BUILD.md`](./mainsrc/QUICK_BUILD.md)

### iOS Build
```bash
cd mainsrc
eas build --platform ios --profile production
```

---

## 🧮 Compatibility Model

The app uses a dual-zodiac compatibility system:

### Western Zodiac Compatibility
- 12×12 sign matrix for compatibility scoring
- Scores range from 0-100%
- Based on traditional astrological compatibility

### Chinese Zodiac Compatibility
- 12×12 animal matrix for compatibility scoring
- Scores range from 0-100%
- Based on Chinese zodiac compatibility

### Composite Score
- **Formula**: Average of Western and Chinese percentages
- **Display**: Shown on profile cards, in matches, and conversations
- **Breakdown**: Individual scores visible in profile detail screens

---

## 🧾 Supabase Edge Functions

The app uses Supabase Edge Functions for automated horoscope scraping:

| Function | Purpose | Schedule |
|----------|---------|----------|
| `scrape-daily-cafe` | Pull Western horoscopes from CafeAstrology | `0 5 * * *` (05:00 UTC) |
| `scrape-chinese-astrosage` | Pull Chinese horoscopes from AstroSage | `30 5 * * *` (05:30 UTC) |
| `scrape-daily-orchestrator` | Sequentially runs both scrapers | `45 5 * * *` (05:45 UTC) |

### Deploying Edge Functions

```bash
# Login to Supabase
supabase login

# Link to project
supabase link --project-ref <your-project-ref>

# Set secrets
supabase secrets set SUPABASE_URL=your_url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_key

# Deploy functions
supabase functions deploy scrape-daily-cafe
supabase functions deploy scrape-chinese-astrosage
supabase functions deploy scrape-daily-orchestrator

# Schedule functions (optional)
supabase functions schedule set scrape-daily-cafe --cron "0 5 * * *"
```

For detailed deployment guides, see [`docs/astrology/`](./docs/astrology/).

---

## 📊 Architecture

### System Overview

```
┌─────────────────┐
│  React Native   │
│     App         │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼──────┐
│Cache  │ │Supabase │
│(Local)│ │Backend  │
└───────┘ └─────────┘
```

### Key Components

- **Client App**: React Native with Expo runtime
- **State Management**: React Query for server state, React hooks for local state
- **Caching**: AsyncStorage for offline support (explore deck, horoscopes, profile URLs)
- **Backend**: Supabase (Auth, PostgreSQL, Storage, Realtime)
- **Edge Functions**: Deno runtime for scheduled horoscope scraping

### Data Flow

1. **Profile Discovery**: Fetch profiles → Calculate compatibility → Cache results
2. **Matching**: User likes profile → Check mutual likes → Create match → Open conversation
3. **Messaging**: Send message → Optimistic update → Sync with server → Real-time delivery
4. **Horoscopes**: Edge Function scrapes → Store in database → Cache locally → Display to user

For detailed architecture documentation, see [`docs/architecture/system-overview.md`](./docs/architecture/system-overview.md).

---

## 🔒 Security & Privacy

### Implemented Security Features

- ✅ **Row-Level Security (RLS)**: Enforced via Supabase policies
- ✅ **User-specific Data Access**: Participant filtering for conversations
- ✅ **Input Validation**: Message length, bio length, date format validation
- ✅ **Secure Storage**: Expo SecureStore for session tokens
- ✅ **No Secrets in Client**: Only anon key exposed, service role key server-side only
- ✅ **Prepared Statements**: All queries use Supabase client (no SQL injection risk)

### Privacy Features

- ✅ **PII Minimization**: Collect only necessary data
- ✅ **Configurable Visibility**: Users can control profile visibility
- ✅ **Account Deletion**: Complete data cleanup on account deletion
- ✅ **Secure File Uploads**: Validated file types, sizes, and dimensions

---

## 📈 Performance Optimizations

### Implemented

- ✅ **Profile Image Caching**: AsyncStorage with 6-hour TTL
- ✅ **Card Stack Caching**: Persisted explore deck per filter set
- ✅ **Pagination**: 30 items per page with background preloading
- ✅ **Optimistic UI Updates**: Instant feedback for user actions
- ✅ **Photo Pre-loading**: Non-blocking image loading
- ✅ **Signed URL Caching**: 6-hour TTL for Supabase Storage URLs
- ✅ **InteractionManager**: Defers non-critical work until after gestures

### Potential Improvements

- Image compression before upload
- Lazy loading for profile images
- Virtualized lists for large datasets
- Debouncing for search/filter operations

---

## 🧪 Testing

### Manual Testing

- ✅ Tested on Android (primary focus)
- ✅ iOS compatibility verified
- ⚠️ Multi-device QA recommended before production

### Critical Paths to Verify

1. **New User Flow**: Sign up → Email verification → Onboarding → Profile setup → First explore
2. **Matching Flow**: View profiles → Swipe right → Check hotlist → Match creation → Message
3. **Messaging Flow**: Send intro message (20+ chars) → See message immediately → Receive reply
4. **Profile Management**: Edit profile → Change birthdate → Verify signs update → Upload photo

---

## 📚 Documentation

### Key Documentation Files

- [`SETUP_GUIDE.md`](./SETUP_GUIDE.md) - Detailed onboarding instructions
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) - Current project status and feature completeness
- [`AUDIT_REPORT.md`](./AUDIT_REPORT.md) - Comprehensive QA audit report
- [`mainsrc/BUILD_GUIDE.md`](./mainsrc/BUILD_GUIDE.md) - Build instructions
- [`docs/architecture/system-overview.md`](./docs/architecture/system-overview.md) - Technical architecture
- [`docs/introductions/product-overview.md`](./docs/introductions/product-overview.md) - Product guide
- [`specs/main/spec.md`](./specs/main/spec.md) - Product specifications

### Development Guides

- [`mainsrc/ANDROID_APK_READY.md`](./mainsrc/ANDROID_APK_READY.md) - Android APK development checklist
- [`mainsrc/EAS_BUILD_TROUBLESHOOTING.md`](./mainsrc/EAS_BUILD_TROUBLESHOOTING.md) - Build troubleshooting
- [`mainsrc/QUICK_START.md`](./mainsrc/QUICK_START.md) - Quick start guide

---

## 🐛 Known Issues & Limitations

### Minor Issues
1. **SignInScreen Commented Code**: Some UI elements are commented out and need decision
2. **Console Logging**: 75+ console.log statements - consider production logging service
3. **Error Boundaries**: Missing React Error Boundaries for graceful error recovery

### Feature Limitations (Out of Scope)
- No block/report functionality
- No image messages (text only)
- No push notifications (real-time only when app is open)
- No search functionality for profiles
- No advanced filters beyond country, gender, and age

---

## 🚧 Roadmap

### Near-term
- [ ] Clean up commented code in SignInScreen
- [ ] Add error boundaries
- [ ] Reduce console logging for production
- [ ] Comprehensive multi-device testing

### Future Enhancements
- [ ] Push notifications
- [ ] Image messages
- [ ] User blocking/reporting
- [ ] Search functionality
- [ ] Advanced filters (distance, interests, etc.)
- [ ] Video profiles
- [ ] Premium features

---

## 🤝 Contributing

1. **Fork & Clone** the repository
2. **Create a branch**: `git checkout -b feature/your-change`
3. **Install dependencies**: `cd mainsrc && npm install`
4. **Make changes** and test locally
5. **Commit** with descriptive messages
6. **Push** and open a Pull Request

### Code Standards

- ✅ TypeScript for type safety
- ✅ ESLint for code quality
- ✅ Accessibility labels on interactive elements
- ✅ Error handling for all async operations
- ✅ No secrets in code (use environment variables)

---

## 📄 License

Project status: **Internal/Private**

Add your chosen license text here before publishing publicly.

---

## 👥 Credits

- **Framework**: Built with [Expo](https://expo.dev) and [React Native](https://reactnative.dev)
- **Backend**: Powered by [Supabase](https://supabase.com)
- **Horoscope Sources**: [CafeAstrology](https://cafeastrology.com) and [AstroSage](https://astrosage.com)

---

## 📞 Support

For issues, questions, or contributions:
- Check [`docs/troubleshooting/`](./docs/troubleshooting/) for common issues
- Review [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) for current status
- See [`SETUP_GUIDE.md`](./SETUP_GUIDE.md) for setup help

---

<div align="center">

**Made with ❤️ and ⭐ by the AstroDating Team**

[Report Bug](https://github.com/your-repo/issues) · [Request Feature](https://github.com/your-repo/issues) · [Documentation](./docs/)

</div>
