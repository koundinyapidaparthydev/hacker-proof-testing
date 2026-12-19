# Mobile apps and mobile platforms: 40 defensive lessons

These cases span 2013 through December 18, 2026, the reporting cutoff. Some incidents teach more than one lesson. **Observed** describes what the source reported; **Lesson** and **Review** offer defensive conclusions and evidence checks. An exposure, warning or outage alone does not establish an attack.

## Permissions, collection and sharing

### 01. Respect a skipped invitation
**Observed:** In February 2013, the FTC announced a settlement with Path over allegations that its iOS app collected address books even when users skipped friend finding.  
**Lesson:** An optional feature should leave other people's contact details untouched until the user chooses it.  
**Review:** Check the onboarding test report for zero contact uploads when a user skips the feature. [FTC · 2013](https://search.ftc.gov/sites/default/files/documents/public_statements/remarks-federal-trade-commission-chairman-jon-leibowitz-prepared-delivery/130201leibowitzmobileprivacy.pdf)

### 02. Account for time in the background
**Observed:** In June 2022, Canadian privacy regulators found that the Tim Hortons app collected most of its detailed location data while people were not using it.  
**Lesson:** The length of a visit to an app can badly understate the duration of tracking.  
**Review:** Compare an approved test device's location access timeline with the periods when the app was on screen. [Office of the Privacy Commissioner of Canada · 2022](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2022/pipeda-2022-001)

### 03. Retire collection with the project
**Observed:** The June 2022 Tim Hortons investigation found that the company never used the detailed location data for its planned advertising purpose after priorities changed.  
**Lesson:** A canceled project can leave a working collection process behind.  
**Review:** Match each active location feed in the data register to a current, approved business purpose. [Office of the Privacy Commissioner of Canada · 2022](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2022/pipeda-2022-001)

### 04. Separate navigation from advertising
**Observed:** In August 2026, EFF observed GPS Speedometer sending precise coordinates to BidMachine without a separate sharing prompt.  
**Lesson:** A person's decision to use a location feature says little about their willingness to share coordinates with advertisers.  
**Review:** Check the release configuration for an explicit ban on location sharing by advertising libraries. [EFF · 2026](https://www.eff.org/deeplinks/2026/07/developers-beware-ad-libraries-betray-your-users-location-privacy)

### 05. Verify store disclosures against actual data
**Observed:** In August 2026, EFF found that QR Scanner and GPS Speedometer sent precise location to BidMachine although neither Google Play listing disclosed location sharing with third parties.  
**Lesson:** Store labels can omit data sent by a component the app publisher did not write.  
**Review:** Reconcile the published Data safety form with the release's verified list of data types and recipients. [EFF · 2026](https://www.eff.org/deeplinks/2026/07/developers-beware-ad-libraries-betray-your-users-location-privacy)

### 06. Check the first launch
**Observed:** In July 2026, Mozilla Foundation reported that the Stardust period tracker sent data to third-party tracking services before the user entered any information.  
**Lesson:** A privacy choice late in onboarding may come after the first transfer.  
**Review:** Check the first-launch test timeline for optional tracking events before the consent decision. [Mozilla Foundation · 2026](https://www.mozillafoundation.org/en/nothing-personal/stardust-privacy-review/)

### 07. Treat coded health records as sensitive
**Observed:** In July 2026, TechCrunch reported that Stardust sent symptoms and reproductive goals to analytics provider RudderStack under a unique identifier instead of a name.  
**Lesson:** A stable identifier can connect entries over time even when a recipient never receives a name.  
**Review:** Inspect the approved analytics field list for health details paired with persistent identifiers. [TechCrunch · 2026](https://techcrunch.com/2026/07/16/period-tracker-stardust-shares-users-health-data-with-analytics-firm-says-mozilla-research/)

### 08. Consider what purchases reveal
**Observed:** In November 2026, McDonald's Japan disclosed a mobile app database breach involving purchase histories and device locations, but not names or card details.  
**Lesson:** Place and purchase records together may reveal routines without identifying someone by name.  
**Review:** Check the retention schedule for how long orders remain linked to precise device locations. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/mcdonalds-japan-data-breach-exposes-customer-location-information/)

## App features and the services behind them

### 09. Include widgets in privacy reviews
**Observed:** On December 4, 2026, LY Corporation said Yahoo! Mail's iPhone and iPad widgets had sent information including email subjects to an ad measurement service. It attributed this to settings, not an intrusion.  
**Lesson:** A widget can disclose private content even if the main screen's analytics are clean.  
**Review:** Check the widget's approved measurement fields for message text and correspondent details. [LY Corporation · 2026](https://www.lycorp.co.jp/ja/privacy-security/announcement/021037/)

### 10. Verify corrections across the app family
**Observed:** On December 4, 2026, LY Corporation also reported unintended transfers of sign-in information across nine apps and said it had changed settings and released corrections.  
**Lesson:** A fix in one product cannot establish that every related app has stopped sending the data.  
**Review:** Check the incident closure record for a verified correction against each affected app and release. [LY Corporation · 2026](https://www.lycorp.co.jp/ja/privacy-security/announcement/021037/)

### 11. Limit what a small feature receives
**Observed:** On December 7, 2026, Seibu reported that unauthorized access involving its Global Rewards app's member magazine had exposed information about approximately 2.86 million members.  
**Lesson:** A reading feature can carry the privacy risk of the full membership service behind it.  
**Review:** Compare the magazine's approved data fields with what it needs to display an issue. [Seibu Holdings · 2026](https://www.seibuholdings.co.jp/file/20261207_spcweb_eng.pdf)

### 12. Connect web and mobile investigations
**Observed:** Seibu's December 7, 2026 notice said suspicious website activity came to light on December 4, followed by discovery of unauthorized access involving the app.  
**Lesson:** A shared account service can make a web incident relevant to the mobile team before the cause is known.  
**Review:** Check the latest shared-account incident timeline for a documented mobile impact assessment. [Seibu Holdings · 2026](https://www.seibuholdings.co.jp/file/20261207_spcweb_eng.pdf)

### 13. Put an expiry date on identity images
**Observed:** In July 2025, Tea confirmed that leaked images included about 13,000 selfies or photos showing identification submitted during account verification.  
**Lesson:** Keeping the original image creates a lasting privacy risk after a verification decision.  
**Review:** Compare a sample of completed verification records with deletion receipts for the original images. [Associated Press · 2025](https://apnews.com/article/tea-app-women-breach-ids-selfies-dating-5433d5929bdfeb73f495d4775580a55f)

### 14. Protect internal copies of wellness data
**Observed:** In June 2026, Ultrahuman said an unauthorized party accessed customer wellness data in March through an internal analytics system. It said the rings themselves were unaffected.  
**Lesson:** Securing the wearable does not protect copies held by staff tools.  
**Review:** Match each analytics role that can read individual records to a current approval explaining why staff need that access. [TechCrunch · 2026](https://techcrunch.com/2026/06/03/ultrahuman-says-hackers-accessed-customers-wellness-data-via-internal-tool/)

### 15. Separate exposure from confirmed theft
**Observed:** In November 2026, Wyndham acknowledged a customer data exposure involving its Android app and said it had no evidence of unauthorized access. The number exposed remained unclear.  
**Lesson:** Neither the size of a loyalty program nor the size of a database establishes how many people suffered data theft.  
**Review:** Check that the impact statement gives a separate evidence source for each count of exposed or accessed records. [TechCrunch · 2026](https://techcrunch.com/2026/11/09/hotel-giant-wyndham-exposed-customer-data-after-app-security-lapse/)

### 16. Distinguish purchasers from people monitored
**Observed:** In February 2026, TechCrunch reported that over half a million payment records from Struktura's phone surveillance services were collected, exposing customer emails and partial payment details.  
**Lesson:** Billing records describe purchasers, who may be different from the people whose phones were monitored. Conflating them can make outreach unsafe.  
**Review:** Check that the notification plan identifies whose information each record represents before assigning a recipient. [TechCrunch · 2026](https://techcrunch.com/2026/02/09/hacktivist-scrapes-over-500000-stalkerware-customers-payment-records/)

## Software distribution and device trust

### 17. Record where build tools came from
**Observed:** In September 2015, Apple attributed the XcodeGhost incident affecting legitimate iOS apps to counterfeit development software.  
**Lesson:** Reviewing an app's own changes cannot establish the integrity of the tools that produced it.  
**Review:** Check the latest production build record for verified publisher and version information for the toolchain. [The Guardian · 2015](https://www.theguardian.com/technology/2015/sep/21/apple-removes-malicious-programs-after-first-major-attack-on-app-store)

### 18. Make a release recall traceable
**Observed:** In September 2015, Apple removed hundreds of apps affected by XcodeGhost from its store.  
**Lesson:** One faulty build environment can require coordinated withdrawals across unrelated products.  
**Review:** Check a recent recall exercise for a complete list of published app versions produced by the affected build environment. [The Guardian · 2015](https://www.theguardian.com/technology/2015/sep/21/apple-removes-malicious-programs-after-first-major-attack-on-app-store)

### 19. Cover both mobile stores
**Observed:** In October 2022, Meta reported finding more than 400 malicious apps across Apple's App Store and Google Play that put Facebook accounts at risk.  
**Lesson:** A campaign reported on one platform may have a counterpart on another.  
**Review:** Check the response record for separate disposition notes from both store operators. [Meta · 2022](https://about.fb.com/news/2022/10/protecting-people-from-malicious-account-compromise-apps/)

### 20. Verify the publisher behind the name
**Observed:** In October 2026, The Verge reported that Google removed a Chrome impersonator that appeared as a sponsored Play Store suggestion.  
**Lesson:** Display names and paid placement are poor evidence of who published an app.  
**Review:** Compare the publisher recorded for each approved mobile browser with the vendor's official distribution record. [The Verge · 2026](https://www.theverge.com/tech/1012117/a-fake-android-app-pretending-to-be-google-chrome-reportedly-got-100000-play-store-downloads-before-google-removed-it)

### 21. Count downloads separately from infections
**Observed:** In March 2026, McAfee reported at least 2.3 million downloads across more than 50 Google Play apps linked to Operation NoVoice.  
**Lesson:** Download totals measure distribution, not the number of distinct devices confirmed to be compromised.  
**Review:** Check the incident dashboard for separate counts of downloads, unique installations and confirmed device findings. [McAfee · 2026](https://www.mcafee.com/blogs/other-blogs/mcafee-labs/new-research-operation-novoice-rootkit-malware-android/)

### 22. Follow a store removal onto devices
**Observed:** In April 2026, Google told BleepingComputer that Play Protect removed NoVoice apps from devices and blocked new installs after the store takedown.  
**Lesson:** Preventing future downloads and clearing existing installations are separate outcomes.  
**Review:** Check the latest managed-device inventory for remaining installations after the removal notice. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/novoice-android-malware-on-google-play-infected-23-million-devices/)

### 23. Include factory software in procurement
**Observed:** In October 2026, Bitdefender reported finding Midnight Mimosa malicious software already present in the firmware of some new Android phones.  
**Lesson:** A new handset with no user-installed apps still depends on the integrity of its supplier's software.  
**Review:** Check the receiving record for a match between the delivered firmware and an independently approved device baseline. [Bitdefender · 2026](https://www.bitdefender.com/en-us/blog/labs/midnight-mimosa-malware)

## Account safety, notifications and local records

### 24. Define what account recovery can expose
**Observed:** In August 2022, Signal reported one account re-registration following the Twilio incident and said existing message histories and contact lists were unaffected.  
**Lesson:** Control of an account going forward and access to its past conversations are different questions.  
**Review:** Check the recovery design record for an explicit list of which historical data a newly registered device can receive. [Signal · 2022](https://support.signal.org/hc/en-us/articles/4850133017242-Twilio-Incident-What-Signal-Users-Need-to-Know)

### 25. Reconcile direct notices with the affected group
**Observed:** In August 2022, Signal said it notified about 1,900 potentially affected Twilio incident users directly and required fresh registration.  
**Lesson:** A precautionary action can cover more people than the confirmed cases. Each still needs clear instructions.  
**Review:** Reconcile the list selected for protective action with the notification log for missed recipients. [Signal · 2022](https://support.signal.org/hc/en-us/articles/4850133017242-Twilio-Incident-What-Signal-Users-Need-to-Know)

### 26. Keep warnings distinct from device findings
**Observed:** In March 2025, Citizen Lab reported that WhatsApp had issued about 90 Paragon warnings in January. It found evidence consistent with infection on two of three Android phones it examined.  
**Lesson:** A warning justifies support but does not confirm infection. A small examined group cannot establish the rate for all recipients.  
**Review:** Check case records for separate fields for platform notices and expert device assessments. [Citizen Lab · 2025](https://citizenlab.ca/research/a-first-look-at-paragons-proliferating-spyware-operations/)

### 27. Offer a voluntary support path
**Observed:** In its March 2025 Paragon report, Citizen Lab described working with WhatsApp to offer additional support and optional device analysis to people who received warnings.  
**Lesson:** People may need help interpreting an alert without consenting to a review of their personal phone.  
**Review:** Check the warning template for a support option that does not require handing over a device. [Citizen Lab · 2025](https://citizenlab.ca/research/a-first-look-at-paragons-proliferating-spyware-operations/)

### 28. Preserve the original notification
**Observed:** In January 2025, Apple announced a pause in AI news summaries after iPhones displayed inaccurate alerts bearing the BBC's logo.  
**Lesson:** Readers may attribute a system-generated claim to the publisher whose icon appears beside it.  
**Review:** Check the notification design review for a clearly labeled route to the publisher's original wording. [The Guardian · 2025](https://www.theguardian.com/technology/2025/jan/17/apple-suspends-ai-generated-news-alert-service-after-bbc-complaint)

### 29. Carry deletion decisions through upgrades
**Observed:** In May 2024, Apple said a rare local database problem caused some deleted photos to reappear after the iOS 17.5 update. It ruled out iCloud Photos as the source.  
**Lesson:** A successful upgrade must preserve intended absences as well as visible records.  
**Review:** Check the migration test report for confirmation that previously deleted sample media stayed absent. [9to5Mac · 2024](https://9to5mac.com/2024/05/23/apple-deleted-photos-resurfacing-explanation/)

### 30. Explain local storage's recovery limits
**Observed:** In March 2025, Google confirmed accidental loss of Maps Timeline data for some users and said lost history could not be recovered without previously enabled backups.  
**Lesson:** People choosing local storage need to know which losses the service cannot reverse.  
**Review:** Check the backup-off screen for a plain statement of the recovery limit. [Ars Technica · 2025](https://arstechnica.com/gadgets/2025/03/oops-google-says-it-might-have-deleted-your-maps-timeline-data/)

### 31. Verify how much history came back
**Observed:** During the March 2025 Maps Timeline incident, Android Police reported that one user recovered only recent weeks of activity from a backup.  
**Lesson:** A completed restore can still leave a gap in older records. One report does not establish how common that was.  
**Review:** Compare the oldest and newest dates in a documented sample restore with the backup's expected date range. [Android Police · 2025](https://www.androidpolice.com/google-maps-timeline-data-deletion-bug-fixed/)

## Availability and physical safety

### 32. Keep optional sign-in separate from startup
**Observed:** In July 2020, Facebook confirmed that a change to its iOS software library caused apps including Spotify and Pinterest to crash. Even people who did not use Facebook login could be affected.  
**Lesson:** An optional integration can become a requirement for opening the app.  
**Review:** Check startup test results for successful access to core features when optional login services are unavailable. [The Verge · 2020](https://www.theverge.com/2020/7/10/21319784/ios-apps-crashing-spotify-tiktok-pinterest-tinder-facebook-sdk-certification-issue)

### 33. Track shared system components
**Observed:** In March 2021, Google traced crashes across Android apps to Android System WebView and released updates to WebView and Chrome.  
**Lesson:** Grouping failures only by app release can hide a common platform problem.  
**Review:** Check a sample Android crash report for the installed WebView version alongside the app version. [The Verge · 2021](https://www.theverge.com/2021/3/22/22345696/google-android-apps-crashing-fix-system-webview)

### 34. Measure access to settings
**Observed:** On December 9, 2026, Android Authority reported that some Spotify Android users could still play music but crashes kept them from reaching settings through the profile menu.  
**Lesson:** Healthy playback figures can hide loss of access to account controls.  
**Review:** Check the release dashboard for a separate success measure for opening settings. [Android Authority · 2026](https://www.androidauthority.com/spotify-android-profile-menu-crash-3744685/)

### 35. Choose an independent outage channel
**Observed:** On December 14, 2026, Android Police reported overlapping disruptions to WhatsApp, Instagram, Facebook and Messenger. The cause was not yet public.  
**Lesson:** Several messaging apps from one provider can fail together, leaving an incident team without its planned fallback.  
**Review:** Check the last communications drill for delivery confirmation over a channel operated by a different provider. [Android Police · 2026](https://www.androidpolice.com/meta-outage-takes-down-whatsapp-instagram-facebook-worldwide/)

### 36. Separate freezes from crashes
**Observed:** On December 16, 2026, Android Authority documented ChatGPT Android users reporting both freezes and crashes. Some logs showed memory errors; a common cause was unconfirmed.  
**Lesson:** Counting only terminated sessions can miss people stuck in an unresponsive app.  
**Review:** Check the Android reliability report for a separate rate of unresponsive sessions by release. [Android Authority · 2026](https://www.androidauthority.com/chatgpt-android-app-crashing-3747027/)

### 37. Measure the paired device's battery
**Observed:** The FDA's t:connect iOS recall notice listed 224 reported injuries as of April 15, 2024. App crashes and restarts could drain the paired insulin pump's battery.  
**Lesson:** A phone app's reliability can affect the operating time of separate medical equipment.  
**Review:** Check the paired-device safety report for pump battery measurements during app recovery. [FDA · 2024](https://www.fda.gov/medical-devices/medical-device-recalls-and-early-alerts/tandem-diabetes-care-inc-recalls-version-27-apple-ios-tconnect-mobile-app-used-conjunction-tslim-x2)

### 38. Check outcomes after the first correction
**Observed:** In August 2024, Tandem warned that pump battery depletion might continue after the first t:connect update and released another correction.  
**Lesson:** An update count cannot establish that a safety problem has ended.  
**Review:** Check the post-release safety review for battery complaints grouped by installed app version. [FDA · 2024](https://www.fda.gov/medical-devices/medical-device-recalls-and-early-alerts/tandem-diabetes-care-inc-recalls-version-27-apple-ios-tconnect-mobile-app-used-conjunction-tslim-x2)

### 39. Measure emergency service end to end
**Observed:** In November 2025, TPG Telecom reported failed Australian Triple Zero calls while its network was operational. Its preliminary assessment pointed to incompatible handset software.  
**Lesson:** Carrier uptime alone cannot establish whether a phone can complete an emergency call.  
**Review:** Check carrier certification records for emergency calling coverage of each supported handset and software combination. [ABC News Australia · 2025](https://www.abc.net.au/news/2025-11-18/nsw-tpg-telecom-sydney-person-samsumg-triple-0-death/106021692)

### 40. Separate replacement from updating
**Observed:** In October 2025, Telstra's Triple Zero testing identified older Samsung phones requiring replacement and other models requiring software updates. This was a compatibility finding, not a count of failed calls.  
**Lesson:** An update campaign alone can leave owners of unsupported phones without a remedy.  
**Review:** Check replacement receipts against the carrier's list of phones that software updates cannot fix. [ABC News Australia · 2025](https://www.abc.net.au/news/2025-10-22/samsung-mobile-devices-triple-0-telstra-network/105920816)
