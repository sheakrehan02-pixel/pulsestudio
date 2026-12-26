# Putting PulseStudio on the App Store

Everything in the repository is ready. What's left needs a Mac and an adult's Apple account.

## Who has to do what

Apple only lets someone who is a legal adult join the Apple Developer Program, so a parent or guardian enrolls,
pays and presses Submit. Rehan can do the building. Apple's own rule: you must be
"the legal age of majority in your region", and a parent can enroll and share the account with a 13-to-17-year-old.

The seller name shown on the App Store is the account holder's legal name.

| Step | Who | Cost |
|---|---|---|
| Enroll at developer.apple.com/programs/enroll (two-factor on, own credit card) | Parent | $99 a year |
| Install Xcode 26 or later from the Mac App Store | Either | free |
| Build and upload | Either | free |
| Fill in the listing and press Submit | Parent | free |

## Before the first build

1. Open `lib/brand.ts` and put a real address in `SUPPORT_EMAIL`. Until it has one, the privacy and help
   pages point to the GitHub issues page instead, which is public. Apple requires a working support contact.
2. The bundle ID is `com.rehansheak.pulsestudio`. Change it in `capacitor.config.json` and in Xcode's
   Signing and Capabilities if you want a different one, and keep the two the same.

## Build

```bash
npm install
npm run build:ios     # builds the web app and copies it into the iOS project
npm run ios           # opens Xcode
```

In Xcode, select the App target, then Signing and Capabilities, and choose the parent's team. Then
Product > Archive, and Distribute App > App Store Connect.

Apple requires every upload to be built with Xcode 26 or later against the iOS 26 SDK, and the app
must target iOS 13 or later. This project targets iOS 15, so that is already satisfied.

## What is already done

- `PrivacyInfo.xcprivacy` is in the project and declares no data collection and the one required-reason
  API the app uses (saving your progress on the device).
- Sound plays when the ring switch is on silent. Without this the app is silent for anyone whose phone
  is on vibrate, and WebKit mutes Web Audio in that case.
- No fonts, images or sounds are fetched from another website, so the app works with no connection.
- The app icon and launch screen are drawn from the app's own design.
- A privacy page at `/privacy` and a help page at `/support`, which are also the two URLs Apple asks for.
- Nothing in the app sells anything, so there is no in-app purchase to declare.

## The listing

Copy the text from `APP_STORE_LISTING.md`. Screenshots at the required size are in the
`appstore` folder that came with the project files.

## The one risk worth knowing

Guideline 4.2 rejects apps that are "a repackaged website". This app answers that with things a
website can't do: it works with no connection, the phone taps your hand on the beat, and it can remind
you to practise. If it is rejected anyway, reply in App Store Connect naming those three, and say that
the web version exists as a demo rather than as the product.
