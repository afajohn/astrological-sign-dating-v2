# EAS Build Troubleshooting Guide

## ✅ What We've Verified

1. **TypeScript Compilation**: ✅ Passes (`npx tsc --noEmit`)
2. **Local Export**: ✅ Works (`npx expo export --platform android`)
3. **Dependencies**: ✅ All installed correctly
4. **Babel Config**: ✅ Correctly configured with reanimated plugin
5. **Metro Config**: ✅ Created (default Expo config)

## 🔍 Build Error: "Bundle JavaScript build phase failed"

### Status
- **Local bundling works**: The code bundles successfully locally
- **EAS build fails**: Error occurs during EAS cloud build

### Possible Causes

1. **Environment Variables**: Already configured in `eas.json` ✅
2. **Metro Bundler Cache**: EAS might have cached a bad build
3. **Node Version Mismatch**: EAS uses specific Node versions
4. **Dependency Resolution**: Some packages might resolve differently in EAS

## 🛠️ Solutions to Try

### Solution 1: Clear EAS Build Cache
```bash
# Cancel any running builds first
eas build:cancel

# Try building again
eas build --platform android --profile preview --clear-cache
```

### Solution 2: Check Build Logs
The build provides a URL like:
```
https://expo.dev/accounts/itsjohnranel/projects/astrological-sign-dating/builds/[BUILD_ID]
```
Check the "Bundle JavaScript" phase logs for specific errors.

### Solution 3: Try Development Profile
```bash
eas build --platform android --profile development
```
Development builds sometimes have better error messages.

### Solution 4: Local Build (Alternative)
If cloud builds keep failing, use local builds:
```bash
npm run build:android:apk
```
This requires Android Studio but gives you full control.

### Solution 5: Update EAS CLI
```bash
npm install -g eas-cli@latest
```
Then retry the build.

### Solution 6: Check for Large Files
EAS has file size limits. Check if any assets are too large:
- Images should be optimized
- Check `node_modules` size

## 📋 Current Configuration

### Files Verified ✅
- `app.json` - Android config correct
- `eas.json` - Build profiles configured
- `babel.config.js` - Reanimated plugin configured
- `metro.config.js` - Created with default Expo config
- `package.json` - All dependencies listed

### Environment Variables ✅
Configured in `eas.json` for all profiles:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## 🎯 Next Steps

1. **Wait for current build** to complete (running in background)
2. **Check build logs** if it fails again
3. **Try `--clear-cache` flag** on next attempt
4. **Consider local build** if cloud builds continue to fail

## 📝 Build Commands Reference

```bash
# Cloud build (preview)
eas build --platform android --profile preview

# Cloud build with cache clear
eas build --platform android --profile preview --clear-cache

# Local build (requires Android Studio)
npm run build:android:apk

# Check build status
eas build:list

# View specific build
eas build:view [BUILD_ID]
```

## 🔗 Useful Links

- EAS Build Dashboard: https://expo.dev/accounts/itsjohnranel/projects/astrological-sign-dating/builds
- EAS Build Docs: https://docs.expo.dev/build/introduction/
- Troubleshooting: https://docs.expo.dev/build/troubleshooting/

