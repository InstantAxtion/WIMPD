# WIMPD

**When Is My Next Payment Due?** A recurring payment tracker for Android 8.0 and newer. It works offline and stores payment details on the device. The APK requires an up-to-date Android System WebView.

[Download the latest WIMPD.apk](https://github.com/InstantAxtion/WIMPD/raw/refs/heads/main/downloads/WIMPD.apk). Android may ask you to allow installation from your browser. For updates, install the APK over the previous version. Uninstalling the app or clearing its storage deletes the on-device records.

## Tracking bills

- Choose **Add payment**, enter a name and amount per payment in USD, then choose a schedule, color and icon. Swipe the color row to browse 16 colors. Tap a color to select it.
- For **Monthly**, choose a **Due day** and tap **Starts**. Select the year, then tap the month of your first payment. Check the first due date shown below the fields. Shorter months use their last day.
- **Every 2 weeks** repeats every 14 calendar days from the first due date. Each payment has its own reminders and paid status, even in months with three payments.
- **Yearly** repeats on the same month and day. February 29 moves to February 28 in non-leap years.
- Turn on **On autopay?** when adding or editing a bill to label it **Autopay** in To pay. It starts off. WIMPD leaves reminders and paid status under your control. Manage actual automatic payments with your bank or biller.
- Turn on **Reminders** to select multiple alerts. Only **3 days before** is preselected for new payments. Tap any option to add or remove it. Custom lead times can be 1–90 days. Choose a local time and allow Android notifications. The bell shows upcoming reminders.
- Tap a bill to edit it, delete it or mark that occurrence paid. Marking it paid skips remaining reminders for that occurrence. To undo this, open **Paid**, tap the bill and choose **Mark unpaid**. WIMPD never moves money. Editing a bill updates its recurring details across months.
- Choose **Mark paid off in full** to end the entire schedule and stop its reminders. WIMPD keeps past payments and marks the selected installment paid today if it was unpaid. To undo this, tap the bill in **Paid** and choose **Reopen payment**. This restores the schedule, reminder settings and the installment’s previous paid status. PDF backups preserve both payoff status and the autopay label.
- **To pay** lists the earliest unpaid occurrence of every bill across all months, ordered by due date. Overdue bills come first. After you mark a bill paid, its next unpaid date takes its place in the list.
- **Paid** lists the most recently paid bills first. **Mark paid** records today’s local date. To correct it, tap a paid bill, tap the date next to **Paid on**, choose the payment date and tap **Save**. Marking an installment unpaid clears that date.
- Earlier versions saved the paid status without the payment date. Those entries stay at the end of the Paid list until you tap the bill and choose **Add date**. The Paid calendar shows payments on their recorded payment dates. PDF backups preserve those dates.
- Tap the calendar icon to see every occurrence in a month. Swipe left on the dates or month heading for the next month, or right for the previous month. Tap **Today** to return to this month, or the list icon to return to all dates.
- A red dot on the bell indicates unread reminders that Android has posted. Tap the bell to read them together, or tap one Android notification to read just that reminder. **Received** keeps the most recent 100 reminders on this phone. **Upcoming** shows scheduled alerts and never triggers the dot by itself.

Android can delay notifications during power saving. Alerts use local wall time, reschedule on boot, time changes and app updates, and catch up within the same day. If you force-stop WIMPD, open it again to restore reminders. Notification details may be visible according to your device settings.

## Back up and restore

Use **Settings → Export backup PDF** and save the file in Documents or another location you control outside WIMPD. Open the PDF to read the payment schedule, paid history and reminder inbox. The same file stores the payment amounts, icons, colors, schedules, paid dates and reminder settings for restore.

The PDF is **unencrypted**. Anyone with a copy can read the records. Keep the original file private. Printing, editing or re-saving it in a PDF viewer can remove the backup data. This is a snapshot, so export a new copy after changes.

After reinstalling WIMPD, choose **Settings → Restore from PDF** and pick the original file. Review the date and counts before confirming. A restore replaces the records on this phone. WIMPD checks the embedded backup for damage and reschedules reminders. Android notification permissions and system sound preferences may need to be set again.

## Sound and updates

Open **Settings → What’s changed** to read the update history offline. The installed version appears first. Tap the heading again or press Back to collapse the list.

Select **Settings** to preview the WIMPD ding or change the Android notification sound. WIMPD keeps muted and customized channels where possible. Android controls volume, Do Not Disturb and notification display.

Version 1.1 and newer check the latest stable release on GitHub when opened, at most once every 12 hours, or when you tap **Check for updates**. This anonymous request requires a public repository. Only the release check uses the network. No account, payment details or GitHub credentials are sent. GitHub receives normal connection details such as your IP address. When a new version is available, tap the download button, open the downloaded APK and approve installation in Android.

## Development

Use a Linux shell with JDK 17 on PATH and the Android SDK with platform 35 and build-tools 35.0.0. Set ANDROID_HOME to the SDK directory.

    ./tests/run.sh
    ./build.sh

The build uses SDK tools directly. It writes build/WIMPD.apk and verifies the signature. By default the script creates a local debug signing key. For a release set WIMPD_KEYSTORE and WIMPD_PASSWORD to point to the original private signing key and its password. Keep these outside source control. Increment versionCode and versionName in app/src/main/AndroidManifest.xml before releasing an update. After testing the signed release, replace downloads/WIMPD.apk so the direct link continues to serve the latest build. Publish a stable GitHub release tagged vMAJOR.MINOR.PATCH at that commit. The app checks the version tag and downloads the tagged downloads/WIMPD.apk file or the WIMPD.apk release asset if attached.

For each release, add the new version, title and short summary at the top of `releases` in `app/src/main/assets/app.js`. The interface test checks that the first version matches the Android manifest.

The app loads only its packaged HTML, JS, CSS and DM Sans font. Android handles storage, scheduling and notifications. The optional interface tests run with Python Playwright and Chromium via `python tests/ui.py` and `python tests/overview.py`. The font license is in app/src/main/assets/OFL.txt.
