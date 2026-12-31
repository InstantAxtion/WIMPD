# WIMPD

**When Is My Next Payment Due?** A recurring payment tracker for Android 8.0 and newer. It works offline and stores payment details on the device. The APK requires an up-to-date Android System WebView.

[Download the latest WIMPD.apk](https://github.com/InstantAxtion/WIMPD/raw/refs/heads/main/downloads/WIMPD.apk). If the repository is private, this link requires GitHub access. Android may ask you to allow installation from your browser. For updates, install the APK over the previous version. Uninstalling the app or clearing its storage deletes all payment data.

## Tracking bills

- Choose **Add payment**, enter a name and amount per payment in USD, then choose a schedule, color and icon.
- **Monthly** uses a day of the month and moves to the last day of shorter months. Existing payments keep this schedule.
- **Every 2 weeks** repeats every 14 calendar days from the first due date. Each payment has its own reminders and paid status, even in months with three payments.
- **Yearly** repeats on the same month and day. February 29 moves to February 28 in non-leap years.
- Turn on **Reminders** to select multiple alerts. Only **3 days before** is preselected for new payments. Tap any option to add or remove it. Custom lead times can be 1–90 days. Choose a local time and allow Android notifications. The bell shows upcoming reminders.
- Tap a bill to edit it, delete it or mark that occurrence paid. Marking it paid skips remaining reminders for that occurrence. WIMPD never moves money. Editing a bill updates its recurring details across months.
- **To pay** lists the earliest unpaid occurrence of every bill across all months, ordered by due date. Overdue bills come first. After you mark a bill paid, its next unpaid date takes its place in the list. **Paid** shows your payment history by due date, most recent first.
- Tap the calendar icon to browse individual months and see every occurrence. Tap the list icon to return to all dates.
- A red dot on the bell indicates unread reminders that Android has posted. Tap the bell to read them together, or tap one Android notification to read just that reminder. **Received** keeps the most recent 100 reminders on this phone. **Upcoming** shows scheduled alerts and never triggers the dot by itself.

Android can delay notifications during power saving. Alerts use local wall time, reschedule on boot, time changes and app updates, and catch up within the same day. If you force-stop WIMPD, open it again to restore reminders. Notification details may be visible according to your device settings.

## Sound and updates

Select **Settings** to preview the WIMPD ding or change the Android notification sound. WIMPD keeps muted and customized channels where possible. Android controls volume, Do Not Disturb and notification display.

Version 1.1 and newer check the latest stable release on GitHub when opened, at most once every 12 hours, or when you tap **Check for updates**. This anonymous request requires a public repository. Only the release check uses the network. No account, payment details or GitHub credentials are sent. GitHub receives normal connection details such as your IP address. When a new version is available, tap the download button, open the downloaded APK and approve installation in Android.

## Development

Use a Linux shell with JDK 17 on PATH and the Android SDK with platform 35 and build-tools 35.0.0. Set ANDROID_HOME to the SDK directory.

    ./tests/run.sh
    ./build.sh

The build uses SDK tools directly. It writes build/WIMPD.apk and verifies the signature. By default the script creates a local debug signing key. For a release set WIMPD_KEYSTORE and WIMPD_PASSWORD to point to the original private signing key and its password. Keep these outside source control. Increment versionCode and versionName in app/src/main/AndroidManifest.xml before releasing an update. After testing the signed release, replace downloads/WIMPD.apk so the direct link continues to serve the latest build. Publish a stable GitHub release tagged vMAJOR.MINOR.PATCH at that commit. The app checks the version tag and downloads the tagged downloads/WIMPD.apk file or the WIMPD.apk release asset if attached.

The app loads only its packaged HTML, JS, CSS and DM Sans font. Android handles storage, scheduling and notifications. The optional interface tests run with Python Playwright and Chromium via `python tests/ui.py` and `python tests/overview.py`. The font license is in app/src/main/assets/OFL.txt.
