# WIMPD

**When Is My Next Payment Due?** A monthly payment tracker for Android 8.0 and newer. It works offline and stores payment details on the device. The APK requires an up-to-date Android System WebView.

[Download the latest WIMPD.apk](https://github.com/InstantAxtion/WIMPD/raw/refs/heads/main/downloads/WIMPD.apk) while signed in to an account with access to this repository. Android may ask you to allow installation from your browser. For updates, install the APK over the previous version. Uninstalling the app or clearing its storage deletes all payment data.

## Tracking bills

- Choose **Add payment**, enter a name and the monthly amount in USD, then choose a day, first due date, color and icon. For the 29th through 31st, the last day of shorter months is used.
- Turn on **Reminders** to select multiple alerts. By default, reminders are set for 7 days before, 3 days before and the due date. Custom lead times can be 1–90 days. Choose a local time and allow Android notifications. The bell shows upcoming reminders.
- Tap a bill to edit it, delete it or mark that month's payment paid. Marking it paid skips remaining reminders for that occurrence. WIMPD never moves money. Editing a bill updates its recurring details across months.
- Use the month arrows and calendar to see other dates. The home screen flags unpaid bills in earlier months.

Android can delay notifications during power saving. Alerts use local wall time, reschedule on boot, time changes and app updates, and catch up within the same day. If you force-stop WIMPD, open it again to restore reminders. Notification details may be visible according to your device settings.

## Development

Use a Linux shell with JDK 17 on PATH and the Android SDK with platform 35 and build-tools 35.0.0. Set ANDROID_HOME to the SDK directory.

    ./tests/run.sh
    ./build.sh

The build uses SDK tools directly. It writes build/WIMPD.apk and verifies the signature. By default the script creates a local debug signing key. For a release set WIMPD_KEYSTORE and WIMPD_PASSWORD to point to the original private signing key and its password. Keep these outside source control. Increment versionCode and versionName in app/src/main/AndroidManifest.xml before releasing an update. After testing the signed release, replace downloads/WIMPD.apk so the direct link continues to serve the latest build.

The app loads only its packaged HTML, JS, CSS and DM Sans font. Android handles storage, scheduling and notifications. The optional interface tests run with Python Playwright and Chromium via python tests/ui.py. The font license is in app/src/main/assets/OFL.txt.
