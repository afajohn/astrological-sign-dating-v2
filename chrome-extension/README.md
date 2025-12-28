# AstroDating Chrome Extension

A responsive Chrome extension version of the AstroDating mobile app, built with React, TypeScript, Tailwind CSS, and shadcn/ui components.

## Features

- 🔐 **Authentication** - Sign in/Sign up with Supabase Auth
- 🔍 **Explore** - Discover profiles with astrological compatibility
- ❤️ **Hotlist** - View profiles you've liked
- 💬 **Messages** - Chat with your matches
- 📖 **Daily Quotes** - Personalized astrological guidance
- 👤 **Profile** - Manage your account and settings

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **Vite** - Build tool
- **Supabase** - Backend (Auth, Database, Storage)
- **TanStack Query** - Data fetching and caching
- **Chrome Extension Manifest V3** - Extension platform

## Development

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables (create `.env` file):
```env
VITE_SUPABASE_URL=https://uxmaccmxrybksjvmjuan.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

3. Start development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

### Loading the Extension

1. Build the extension:
```bash
npm run build
```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top right)

4. Click "Load unpacked" and select the `dist` folder

5. The AstroDating extension icon should appear in your toolbar

## Project Structure

```
chrome-extension/
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── ui/           # shadcn/ui components (Button, Card, Input, etc.)
│   │   └── ...           # Custom components
│   ├── lib/              # Utilities and helpers
│   │   ├── auth/         # Authentication context
│   │   ├── cache/        # Caching utilities
│   │   └── ...           # Other utilities
│   ├── screens/          # Screen components
│   ├── popup/            # Popup entry point
│   ├── background/       # Background service worker
│   └── types/            # TypeScript types
├── manifest.json         # Chrome extension manifest
├── popup.html           # Popup HTML
└── package.json         # Dependencies
```

## Responsive Design

The extension is designed to be responsive and user-friendly:

- **Popup Size**: Optimized for 420px width, 600-800px height
- **Mobile-like UI**: Touch-friendly interface with bottom navigation
- **Adaptive Layout**: Components adjust to different screen sizes
- **Modern Design**: Clean, minimal UI with shadcn/ui components

## Chrome Storage

The extension uses Chrome Storage API instead of AsyncStorage:

- **chrome.storage.local** - For caching and session data
- **Automatic sync** - Data persists across extension reloads
- **Quota aware** - Respects Chrome storage limits

## Building for Production

1. Update version in `manifest.json` and `package.json`

2. Build the extension:
```bash
npm run build
```

3. Test the built extension by loading `dist` folder in Chrome

4. Create a zip file for Chrome Web Store:
```bash
cd dist
zip -r ../astrodating-extension.zip .
```

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

These values are used during build time via Vite's environment variable system.

## Browser Support

- Chrome 88+ (Manifest V3)
- Edge 88+ (Chromium-based)
- Other Chromium-based browsers

## License

Private/Internal project

