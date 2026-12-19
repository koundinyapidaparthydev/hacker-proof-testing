# Web application incidents: who saw what, and what came back?

These 40 lessons draw on public reports through December 18, 2026. Cases recur when they raise different questions. **Observed** summarizes the cited report; **Lesson** gives a defensive interpretation; **Review** names evidence to check in your own service. Accidental disclosures and outages are included alongside confirmed intrusions.

## Keeping people and their data separate

### 01. Check ownership beyond sign-in

**Observed:** In May 2026, New Zealand’s Privacy Commissioner reported that documents from thousands of other patients’ accounts had been copied in the Manage My Health portal breach.  
**Lesson:** Knowing who signed in does not establish whose records they may read.  
**Review:** Check the latest access-control test report for a denied document read between unrelated patient accounts. [NZ Privacy Commissioner · 2026](https://www.privacy.org.nz/focus-areas/manage-my-health-inquiry/executive-summary-manage-my-health-phase-one/)

### 02. Keep personal pages out of shared caches

**Observed:** On December 25, 2015, a caching error showed some Steam Store customers pages prepared for other people, including purchase histories.  
**Lesson:** A copy kept to speed up a page can outlive the request that established its audience.  
**Review:** Check the deployed caching policy for an explicit exclusion covering personalized store pages. [Valve · 2015](https://store.steampowered.com/oldnews/19852)

### 03. Protect titles like content

**Observed:** On March 20, 2023, some ChatGPT users could see titles from another active user’s conversation history.  
**Lesson:** A title can disclose the subject of a private conversation even without the transcript.  
**Review:** Check that the data classification register gives history titles the same privacy rating as conversation text. [OpenAI · 2023](https://openai.com/index/march-20-chatgpt-outage/)

### 04. Match receipts to recipients

**Observed:** OpenAI reported that some ChatGPT subscription confirmations went to the wrong users on March 20, 2023. They included partial card information.  
**Lesson:** The obligation to keep accounts separate extends to mail sent after a web transaction.  
**Review:** In a redacted delivery audit, match each sampled receipt’s account identifier to the recipient’s account identifier. [OpenAI · 2023](https://openai.com/index/march-20-chatgpt-outage/)

### 05. Account for fields the screen never shows

**Observed:** In August 2022, Slack reported that a bug sent password hashes to other workspace members even though the app never displayed them.  
**Lesson:** A screen review cannot establish what information the browser received.  
**Review:** Compare the approved list of fields for workspace updates with the latest automated response-format report. [Slack · 2022](https://slack.com/blog/news/notice-about-slack-password-resets)

### 06. Honor privacy choices field by field

**Observed:** A November 2018 Google+ update gave connected apps access to nonpublic profile fields for six days. Google found no evidence of misuse.  
**Lesson:** Permission to read a profile need not include every field on it.  
**Review:** Check the release test results for a profile containing both public and private fields, with only the approved fields returned. [Google · 2018](https://blog.google/innovation-and-ai/technology/safety-security/expediting-changes-google-plus/)

### 07. Preserve the other person’s choice

**Observed:** Google reported in December 2018 that the Google+ error also made information shared privately by other people available to a user’s connected apps.  
**Lesson:** Sharing with a person does not imply consent to share with every service they use.  
**Review:** Find the rule in the app permission matrix that governs onward sharing of records owned by someone else. [Google · 2018](https://blog.google/innovation-and-ai/technology/safety-security/expediting-changes-google-plus/)

### 08. Remember the intended audience

**Observed:** In June 2018, Facebook said some new posts defaulted to a public audience suggestion. People could still change it, and earlier posts were unaffected.  
**Lesson:** A suggested audience matters because people may trust the app to remember their last choice.  
**Review:** Check release screenshots for the audience suggested on a new post after a friends-only post. [Facebook · 2018](https://about.fb.com/news/2018/06/audience-selector-error/)

## Publishing, collecting and retiring records

### 09. Explain when sharing means searchable

**Observed:** In July 2025, TechCrunch found public ChatGPT conversations in search results. OpenAI said discovery required opting in and removed the option.  
**Lesson:** Sending someone a link and inviting a search engine to list it reach different audiences.  
**Review:** Read the sharing dialog’s approved copy for an explicit statement of whether search engines may list the page. [TechCrunch · 2025](https://techcrunch.com/2025/07/31/your-public-chatgpt-queries-are-getting-indexed-by-google-and-other-search-engines/)

### 10. Review the file people download

**Observed:** In August 2023, the Police Service of Northern Ireland published a spreadsheet online with hidden personal information about all 9,483 officers and staff.  
**Lesson:** A summary can look anonymous while the downloadable file still contains individual records.  
**Review:** Check the last public export’s approval record for a complete worksheet inventory matched against the approved summary. [UK ICO · 2024](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/10/what-price-privacy-poor-psni-procedures-culminate-in-750k-fine/)

### 11. Check eligibility before importing data

**Observed:** The October 2026 Manage My Health inquiry found that hospital information had been saved to some portal accounts patients had never activated.  
**Lesson:** Matching a person to a record does not establish that their account should receive it.  
**Review:** Check the latest import reconciliation for any accepted records assigned to accounts that were inactive at import. [NZ Privacy Commissioner · 2026](https://www.privacy.org.nz/assets/DOCUMENTS/Manage-My-Health/20261030-Office-of-the-Privacy-Commissioner-Final-Manage-My-Health-Phase-2-report-A1197696.pdf)

### 12. Revisit accounts when relationships end

**Observed:** In October 2026, investigators reported that some patients affected by the Manage My Health breach had not realized their accounts remained live after changing practices.  
**Lesson:** An organization’s offboarding date and a user’s last login answer different questions about continued need.  
**Review:** Compare a sample of practice departure dates with the portal’s dated account-retention decisions. [NZ Privacy Commissioner · 2026](https://www.privacy.org.nz/assets/DOCUMENTS/Manage-My-Health/20261030-Office-of-the-Privacy-Commissioner-Final-Manage-My-Health-Phase-2-report-A1197696.pdf)

### 13. Age the order archive

**Observed:** A December 16, 2026 report on OMEGA’s online store breach identified affected orders from 2017–2021. OMEGA said card details were not compromised.  
**Lesson:** Old orders can carry personal information long after payment processing ends.  
**Review:** Compare the oldest identifiable orders in the store’s retention report with the approved tax and service retention periods. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/luxury-watchmaker-omega-discloses-data-breach-impacting-customers/)

### 14. Include forms in the privacy inventory

**Observed:** In November 2026, SBC Medical Group disclosed that data taken from its website databases included reservation requests and inquiries.  
**Lesson:** A web form can create a sensitive record before a visitor becomes a patient.  
**Review:** Trace one inquiry form in the data inventory to a named owner and deletion deadline for stored submissions. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/hackers-steal-data-of-16-million-sbc-medical-group-customers/)

### 15. Treat enrollment as private

**Observed:** In May 2026, Instructure said data taken in the April Canvas incident appeared to include course names, enrollments and messages. It had not identified submissions as involved.  
**Lesson:** Knowing who attends a course can matter even when no coursework is visible.  
**Review:** Check the approved roster export against the list of roles authorized to see course membership. [Instructure · 2026](https://www.instructure.com/sites/default/files/pdf/Instructure_by_Canvas_Incident_Fact_Sheet_5.13.26.pdf)

### 16. Give attachments their own retention rules

**Observed:** In October 2025, Discord said roughly 70,000 users may have had government ID photos exposed in a support provider incident involving age appeals.  
**Lesson:** Keeping a decision on file need not mean keeping the document used to make it.  
**Review:** Compare attachment deletion timestamps for closed appeals with the approved ID-image retention period. [Discord · 2025](https://discord.com/press-releases/update-on-security-incident-involving-third-party-customer-service)

## Following data into connected services

### 17. Track verification results as well as images

**Observed:** On December 17, 2026, BleepingComputer reported that Booking.com warned of possible access to identity images, document information and verification results at a provider.  
**Lesson:** A provider’s decision about someone is itself a personal record.  
**Review:** Check the provider’s data schedule for a separate entry covering verification outcomes and who receives them. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/bookingcom-warns-of-third-party-breach-exposing-id-verification-data/)

### 18. Limit detail in shopping analytics

**Observed:** In November 2026, New Balance Japan disclosed that an incident at analytics provider KARTE affected store data including customer numbers, birth dates and purchased product names.  
**Lesson:** Even without names, several attributes together can describe a shopper in detail.  
**Review:** Check the purchase event specification for a documented business need for each demographic field sent alongside products. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/new-balance-japan-suffers-breach-exposing-37-million-customer-records/)

### 19. Count users by interaction, not product label

**Observed:** In December 2025, OpenAI clarified that the Mixpanel analytics incident also affected some ChatGPT users, including people who had submitted help center tickets.  
**Lesson:** A product’s subscriber list may omit visitors whose activity reached the same provider.  
**Review:** Compare the notification population with the list of web features that supplied the affected analytics events. [OpenAI · 2025](https://openai.com/index/mixpanel-incident/)

### 20. Map shared features across brands

**Observed:** In December 2026, Barnes & Noble named the breached provider Yotpo as the reviews and ratings service for both Barnes & Noble and Paper Source.  
**Lesson:** A feature managed centrally can create obligations for more than one storefront.  
**Review:** Check the reviews provider’s integration register for a responsible incident contact at each listed brand. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/barnes-and-noble-discloses-data-breach-exposing-customer-info/)

### 21. Reassess combined internal views

**Observed:** In its November 2026 update, WorkOS said an internal sales tool exposed business contacts, account histories and excerpts from customer conversations.  
**Lesson:** A combined view may reveal more than any one source system’s owner expects.  
**Review:** Compare the sales role’s approved field list with the combined view’s inventory of conversation excerpts. [WorkOS · 2026](https://workos.com/security/bulletins/update-for-october-30th-2026-data-security-incident)

### 22. Separate confirmed facts from claimed totals

**Observed:** In March 2026, Crunchyroll confirmed an incident involving customer service tickets at a vendor. TechCrunch could not independently verify the claimed numbers.  
**Lesson:** Ticket counts, email addresses and affected people are different measures.  
**Review:** Check that each number in the incident brief has a unit, an evidence source and a verification status. [TechCrunch · 2026](https://techcrunch.com/2026/03/24/crunchyroll-confirms-data-breach-after-hacker-claims-unauthorized-access/)

### 23. Verify a vendor cutoff

**Observed:** In October 2025, Discord said it revoked its support provider’s access to the ticketing system after discovering unauthorized access.  
**Lesson:** A decision to suspend a relationship needs a corresponding change in the application.  
**Review:** Match the suspension ticket to a timestamped access-removal record for the provider in the ticketing system. [Discord · 2025](https://discord.com/press-releases/update-on-security-incident-involving-third-party-customer-service)

### 24. Give customers a trusted place to check

**Observed:** On December 18, 2026, Bitdefender reported that Hostelworld guests had received fraudulent messages about real reservations following the December 10 booking breach.  
**Lesson:** Accurate booking details alone cannot establish that a message is genuine.  
**Review:** Check the approved guest notice for directions to verify reservation status independently inside the signed-in app. [Bitdefender · 2026](https://www.bitdefender.com/en-us/blog/hotforsecurity/hostelworld-breach-whatsapp-booking-scam)

## Changes, detection and containment

### 25. Tie releases to independent approval

**Observed:** In December 2026, 1Password reported that its release process had deployed an unauthorized change to a production service on November 19.  
**Lesson:** A successful deployment shows that automation ran, not that someone independently approved the change.  
**Review:** Match one production release to an approval by a second person for that exact build. [1Password · 2026](https://1password.com/blog/security-incident-root-cause-remediation-nov-2026)

### 26. Check what configuration labels mean

**Observed:** In April 2026, Vercel reported that some customers’ environment variables classified as non-sensitive were compromised and recommended credential replacement.  
**Lesson:** A hosting platform’s storage label may not reflect the business value of the setting.  
**Review:** Compare the names of settings in the credential inventory with their protection labels in the deployment manifest, without reading values. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

### 27. Identify who maintains shipped components

**Observed:** In December 2026, Mixpanel attributed a new incident affecting some customers to third-party software in its web application and said it had corrected the issue.  
**Lesson:** Responders need to know who can replace a component in the version customers actually use.  
**Review:** Check that each third-party component in the current production build inventory has an assigned maintenance owner. [BleepingComputer · 2026](https://www.bleepingcomputer.com/news/security/mixpanel-discloses-new-security-breach-impacting-customers/)

### 28. Watch unusual volumes in internal apps

**Observed:** WorkOS traced unusually high sales-system activity to its internal tool on October 30, 2026. Its review dated the first confirmed unauthorized access to October 25.  
**Lesson:** The first conspicuous event may come days after an incident begins.  
**Review:** Check the internal tool’s monitoring report for a normal daily range of records read and an owner for exceptions. [WorkOS · 2026](https://workos.com/security/bulletins/update-for-october-30th-2026-data-security-incident)

### 29. Keep partner reports in the timeline

**Observed:** In May 2026, New Zealand’s Privacy Commissioner found that Health NZ alerted Manage My Health to the portal breach; the portal’s own systems had not detected it.  
**Lesson:** A partner may be the first reliable witness to a problem in your application.  
**Review:** Trace the most recent external warning from receipt to acknowledgment by the on-call team in the incident log. [NZ Privacy Commissioner · 2026](https://www.privacy.org.nz/focus-areas/manage-my-health-inquiry/executive-summary-manage-my-health-phase-one/)

### 30. Monitor what users actually see

**Observed:** On May 7, 2026, unauthorized changes affected pages shown to some signed-in Canvas users. Instructure reported no additional data access in that event.  
**Lesson:** A page can lose its integrity without a new disclosure of records.  
**Review:** Check the latest signed-in page monitoring report for confirmation that unexpected changes to critical notices reach an alert queue. [Instructure · 2026](https://www.instructure.com/incident_update)

### 31. Pause releases during rollback

**Observed:** On November 19, 2026, 1Password rolled back the affected service after 24 minutes and suspended deployments during its response.  
**Lesson:** Restoring an earlier version may be short-lived if queued releases can immediately replace it.  
**Review:** Check the last rollback exercise log for a deployment pause covering the entire verification period. [1Password · 2026](https://1password.com/blog/security-incident-root-cause-remediation-nov-2026)

### 32. Confirm removal of stale copies

**Observed:** In December 2015, Valve kept the Steam Store offline until its partner confirmed that corrected settings had reached all servers and cached copies had been cleared.  
**Lesson:** Correcting the original page does not necessarily remove copies already held elsewhere.  
**Review:** Compare the cache-clearing completion report with the full list of delivery regions before approving reopening. [Valve · 2015](https://store.steampowered.com/oldnews/19852)

## Measuring impact and restoring service

### 33. Keep unrelated findings separate

**Observed:** In April 2026, a wider log review found additional accounts affected by Vercel’s incident and other accounts showing apparently unrelated compromise.  
**Lesson:** Findings discovered together do not necessarily share a cause.  
**Review:** Check that each account added to the incident tally has a recorded reason linking it to that incident. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

### 34. State the denominator

**Observed:** OpenAI’s March 2023 estimate of possible billing information exposure was 1.2% of ChatGPT Plus subscribers active in a particular nine-hour window, not confirmed views.  
**Lesson:** A percentage without its time window and population can misstate both the scale and the certainty of harm.  
**Review:** Check the impact calculation for the exact activity period and subscriber group used as its denominator. [OpenAI · 2023](https://openai.com/index/march-20-chatgpt-outage/)

### 35. Separate restoration from privacy closure

**Observed:** In its December 15, 2026 filing, MetLife reported that its U.S. benefits portals were stable while the investigation into exposed portal data continued.  
**Lesson:** Returning online answers a service question, not which people need notice.  
**Review:** Check the incident record for separate sign-offs on service recovery and the affected-person assessment. [MetLife · 2026](https://www.sec.gov/Archives/edgar/data/1099219/000109921926000069/met-20261118.htm)

### 36. Measure outages by customer

**Observed:** In April 2022, more than 99.6% of Atlassian’s customers and users continued working without interruption, while some affected customers lost access for up to 14 days.  
**Lesson:** A healthy overall availability figure can hide a prolonged outage for individual organizations.  
**Review:** Compare the longest customer-level interruption in the service report with the duration shown on the global dashboard. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

### 37. Verify that backups exist

**Observed:** During GitLab’s January 31, 2017 database outage, responders found no recent scheduled database export. A version mismatch had caused the backup job to fail.  
**Lesson:** A scheduled job is not evidence of a usable recovery copy.  
**Review:** Check the backup destination’s inventory for a completed, nonempty copy within the required recovery window. [GitLab · 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)

### 38. Plan for returning traffic

**Observed:** On November 18, 2025, Cloudflare reported that most core traffic had recovered by 14:30 UTC, but returning demand kept teams busy until full recovery at 17:06.  
**Lesson:** A rush of returning users can put extra pressure on services that have just restarted.  
**Review:** Check the last recovery exercise graph for the time it took the application’s request backlog to return to normal. [Cloudflare · 2025](https://blog.cloudflare.com/18-november-2025-outage/)

### 39. Measure missing work separately from downtime

**Observed:** Atlassian reported that no affected customer lost more than five minutes of data in its April 2022 outage, although some waited days for access.  
**Lesson:** Time spent waiting and the amount of work that must be redone are independent measures of recovery.  
**Review:** Compare the last confirmed write before interruption with the latest recovered write in a restore exercise. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

### 40. Provide an exit when a feature closes

**Observed:** After the 2026 Canvas incidents, Instructure briefly restored Free-for-Teacher access on May 28–29 so educators could download course content before discontinuation.  
**Lesson:** Retiring a service can leave users without their own work unless recovery includes a way to take it with them.  
**Review:** Check the retirement rehearsal record for a completed course export that an educator could open without the original service. [Instructure · 2026](https://www.instructure.com/incident-update/faculty)
