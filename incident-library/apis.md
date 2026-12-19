# APIs, data exchanges and integration incidents

These 40 lessons draw on public reports through December 18, 2026. Some incidents appear more than once because they raise different questions. **Observed** summarizes the cited account; **Lesson** gives a defensive interpretation; **Review** names evidence to check in your own organization.

## Who can use the connection?

### 01. Verify the intended audience

**Observed:** On December 18, 2026, Mercari reported that part of an internal records API had been accessible from outside the company. It reported possible data loss.  
**Lesson:** Calling a system internal says who should use it, not who can reach it.  
**Review:** Compare the audience in one API’s approved design with the access policy recorded for its latest deployment. [Mercari · 2026](https://about.mercari.com/press/news/articles/20261218_incidentreport/)

### 02. Require approval for maintenance changes

**Observed:** In December 2026, SourceNext reported that a maintenance change affecting its member API had gone ahead without its approval or an impact assessment. Account data was taken in October.  
**Lesson:** Routine maintenance can change what an integration discloses.  
**Review:** Check the last contractor release ticket for a data owner’s approval of changes to returned fields. [emailexpert · 2026](https://emailexpert.com/sourcenext-final-report-unauthenticated-api-readable-passwords/)

### 03. Keep account boundaries intact during recovery

**Observed:** On February 16, 2024, as Wyze cameras reconnected after an outage, a caching component linked some devices to the wrong accounts. Around 13,000 users received other cameras’ thumbnails.  
**Lesson:** A service can come back online while still sending data to the wrong people.  
**Review:** Check the last recovery drill for a recorded match between each sample image’s owner and its recipient. [Wyze · 2024](https://forums.wyze.com/t/update-on-investigation-of-2-16-24-security-issue/291002)

### 04. Measure reach across accounts

**Observed:** In January 2023, T-Mobile estimated that unauthorized access through one API involved about 37 million accounts, even though the API provided only limited account details.  
**Lesson:** Counting fields alone can understate the scale of an incident.  
**Review:** Check whether the monthly usage report shows the number of distinct accounts served to each integration alongside request totals. [T-Mobile · 2023](https://www.sec.gov/Archives/edgar/data/1283699/000119312523010949/d641142d8k.htm)

### 05. Give old API versions an end date

**Observed:** After an unauthorized download of order data on December 16, 2026, Daou Technology retired the affected version of its Sabangnet API.  
**Lesson:** Older versions need an owner who can coordinate retirement with dependent merchants.  
**Review:** Check the lifecycle register for a named owner and retirement date for each superseded version still in use. [ChosunBiz · 2026](https://biz.chosun.com/en/en-it/2026/12/18/M3CZKJOXDVDBXINMR4X2G3VPSU/)

### 06. Assign responsibility across providers

**Observed:** On December 17, 2026, JPX Market Innovation & Research confirmed unauthorized access at the J-Quants DataCube payment provider and disabled the API key it managed.  
**Lesson:** The organization that can stop a connection may differ from the one that holds the records.  
**Review:** Check the payment integration’s incident plan for the team authorized to disconnect it outside business hours. [Japan Exchange Group · 2026](https://www.jpx.co.jp/english/corporate/news/news-releases/0060/20261218-01.html)

### 07. Map every connected service

**Observed:** On August 28, 2025, Google expanded its Salesloft Drift findings beyond Salesforce. It confirmed email access involving a small number of connected Google Workspace accounts.  
**Lesson:** A vendor’s best-known integration may be only one of several affected connections.  
**Review:** Reconcile one vendor’s entry in the integration register against the list of services that have granted it access. [Google Threat Intelligence Group · 2025](https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift)

### 08. Include employee-connected tools

**Observed:** Vercel traced its April 2026 incident to a compromise of Context.ai, a third-party tool used by an employee. An employee’s work account was affected.  
**Lesson:** A purchasing list alone may miss applications connected by individuals.  
**Review:** Match a sample of employee-approved work applications to documented business approvals. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

## What travels with the data?

### 09. Account for free text

**Observed:** In its December 18, 2026 notice, Mercari said staff notes in the potentially exposed system contained personal details for 7,216 people, despite the system not being a registration database.  
**Lesson:** Staff can copy sensitive details into fields with ordinary labels.  
**Review:** Check whether the data inventory classifies support notes separately from structured account fields. [Mercari · 2026](https://about.mercari.com/press/news/articles/20261218_incidentreport/)

### 10. Classify identifiers in context

**Observed:** On November 6, 2026, SSG.com reported an API disclosure involving mainly customer names and internal customer numbers.  
**Lesson:** An internal reference number paired with a name identifies a person across records.  
**Review:** Check the classification decision for an export that pairs customer numbers with names. [ChosunBiz · 2026](https://biz.chosun.com/en/en-retail/2026/11/06/B4AOIWI27FCAFIV3GR5Q64M2AE/)

### 11. Separate proof from the decision

**Observed:** On December 18, 2026, TechRadar reported that Booking.com’s identity verification provider suffered a breach involving submitted images, document details and verification results.  
**Lesson:** A decision may remain useful long after the supporting images are needed.  
**Review:** Check the provider’s retention schedule for separate deletion deadlines for images and verification results. [TechRadar · 2026](https://www.techradar.com/pro/security/booking-com-says-third-party-data-breach-could-have-led-to-some-customer-details-being-breached-including-id-details)

### 12. Include people who never signed up

**Observed:** Daou Technology’s December 2026 Sabangnet disclosure listed recipients’ names, phone numbers and addresses among the order details potentially involved.  
**Lesson:** The person receiving an order may be different from the account holder.  
**Review:** Check the order exchange’s privacy assessment for a separate entry covering delivery recipients. [ChosunBiz · 2026](https://biz.chosun.com/en/en-it/2026/12/18/M3CZKJOXDVDBXINMR4X2G3VPSU/)

### 13. Distinguish analytics from API traffic

**Observed:** In November 2025, OpenAI said an unauthorized export at Mixpanel may have included profile and browser details from its API website. API requests and keys were not exposed.  
**Lesson:** Website analytics can identify customers independently of the underlying API traffic.  
**Review:** Compare the analytics event dictionary with the approved list of customer attributes for measurement. [OpenAI · 2025](https://openai.com/index/mixpanel-incident/)

### 14. Match each disclosure to a promise

**Observed:** In 2023, the US Federal Trade Commission alleged that GoodRx shared medication and health information with advertising platforms contrary to its privacy promises.  
**Lesson:** A working integration can still send information for a purpose users were told was excluded.  
**Review:** Compare the recorded purpose of each advertising data transfer with the privacy notice in effect on its approval date. [FTC · 2023](https://search.ftc.gov/system/files/ftc_gov/pdf/goodrx_complaint_for_permanent_injunction_civil_penalties_and_other_relief.pdf)

### 15. Treat case text and attachments separately

**Observed:** In September 2025, Cloudflare said the Salesloft Drift incident exposed Salesforce support case text, including correspondence, but not case attachments.  
**Lesson:** Restrictions on attachments alone leave the body of a support conversation unaccounted for.  
**Review:** Check the support connector’s field permissions for an explicit decision on sharing message bodies. [Cloudflare · 2025](https://blog.cloudflare.com/response-to-salesloft-drift-incident/)

### 16. Keep payment data out of reservation copies

**Observed:** In November 2026, Kobo confirmed a leak of bus reservation information. It said the affected integration server did not store card or bank account details.  
**Lesson:** Keeping payment records separate can narrow the consequences of a booking disclosure.  
**Review:** Check the reservation service’s storage inventory for evidence that it retains only the payment reference it needs. [Kobo · 2026](https://japanbusonline.com/en/Home/Notice/001)

## Can the receiver trust the exchange?

### 17. Agree on units

**Observed:** In September 1999, NASA’s Jet Propulsion Laboratory reported that two Mars Climate Orbiter teams had used different measurement systems for a critical operation before the spacecraft was lost.  
**Lesson:** A number can arrive intact and still mean the wrong thing.  
**Review:** Check a signed integration test report for the expected and received units of one critical measurement. [NASA JPL · 1999](https://www.jpl.nasa.gov/news/mars-climate-orbiter-team-finds-likely-cause-of-loss/)

### 18. Identify the kind of record

**Observed:** In April 2022, Atlassian confused site identifiers with application identifiers during a cleanup. The operation deleted entire sites instead of just the retired app.  
**Lesson:** A valid identifier can refer to the wrong kind of resource.  
**Review:** Check a bulk change approval for a preview that names the resource type as well as the record count. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

### 19. Check intermediate capacity

**Observed:** In October 2020, the BBC reported that Public Health England’s spreadsheet conversion omitted cases when an older format reached its row limit. Each case occupied several rows.  
**Lesson:** A transfer that fits at the source can outgrow an intermediate file.  
**Review:** Compare the largest recorded batch after conversion with the intermediate format’s documented row limit. [BBC News · 2020](https://www.bbc.co.uk/news/technology-54423988)

### 20. Reconcile each destination

**Observed:** On October 4, 2020, Public Health England said people received their test results normally, but 15,841 cases were missing from daily figures and transfers to contact tracing were delayed.  
**Lesson:** One successful delivery cannot certify every branch of a data exchange.  
**Review:** Check one batch reconciliation for separate receipt totals from each destination. [Public Health England · 2020](https://www.gov.uk/government/news/phe-statement-on-delayed-reporting-of-covid-19-cases)

### 21. Validate policy data before distribution

**Observed:** During Google Cloud’s June 12, 2025 outage, a policy update containing unintended blank fields spread across regions and disrupted API requests.  
**Lesson:** Shared configuration deserves the same validation as customer data because many services may rely on it at once.  
**Review:** Check the most recent policy release record for a completed required-field validation before distribution. [Google Cloud · 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)

### 22. Limit the size of each change

**Observed:** On February 20, 2026, Cloudflare automation unintentionally withdrew customer network routes. Cloudflare said applying changes in stages kept the incident from reaching every customer using the service.  
**Lesson:** Smaller batches give operators a chance to stop a harmful change.  
**Review:** Check a rollout log for a recorded service health decision between the first and second batches. [Cloudflare · 2026](https://blog.cloudflare.com/cloudflare-outage-february-20-2026/)

### 23. Track the oldest undelivered event

**Observed:** During GitHub’s October 21, 2018 outage, webhook delivery was unavailable for much of the incident and some displayed information was out of date.  
**Lesson:** A quiet feed can mean delayed notifications, not a lack of changes.  
**Review:** Check the webhook delivery dashboard for the age of the oldest event still awaiting delivery. [GitHub · 2018](https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/)

### 24. Budget for the backlog

**Observed:** In its November 2018 account of GitHub’s October outage, InfoQ reported that more than five million webhook events had queued during recovery.  
**Lesson:** Capacity that handles ordinary arrivals may leave little room to catch up.  
**Review:** Check the last recovery exercise for the measured time to clear queued events while new events continued to arrive. [InfoQ · 2018](https://www.infoq.com/news/2018/11/github-incident-analysis/)

## What does recovery actually restore?

### 25. Pace restarts

**Observed:** On June 12, 2025, Google Cloud reported that many restarting services overloaded a shared database, prolonging API recovery in a large region.  
**Lesson:** Simultaneous retries can delay recovery even after the original fault is corrected.  
**Review:** Check recovery telemetry for the peak number of concurrent reconnects against the database’s approved capacity. [Google Cloud · 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)

### 26. Verify the monitoring feed

**Observed:** On June 12, 2025, Google reported that its security products had recovered but warned that some security data might still need to be imported again.  
**Lesson:** A healthy service indicator does not prove that historical records are complete.  
**Review:** Compare source and destination event totals for each hour of the outage in the ingestion report. [Google Security Products · 2025](https://status.cloud.google.com/security/incidents/yRSgKSjhxbQNjJQURM7E)

### 27. Reconcile state after rollback

**Observed:** In Cloudflare’s February 2026 routing outage, reverting the change stopped further withdrawals. Restoring the affected configurations took most of the incident.  
**Lesson:** Stopping automation does not undo its completed work.  
**Review:** Check the recovery record for a comparison of restored settings with the last approved configuration snapshot. [Cloudflare · 2026](https://blog.cloudflare.com/cloudflare-outage-february-20-2026/)

### 28. Measure downtime separately from data loss

**Observed:** Atlassian reported that some customers lost access for up to 14 days in April 2022, although no customer lost more than five minutes of data.  
**Lesson:** Recent backups and quick restoration answer different business needs.  
**Review:** Check the latest restore drill for elapsed time until a customer could complete a normal transaction, not just the age of the backup. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

### 29. Plan for emergency disconnection

**Observed:** In November 2026, Apify replaced at-risk API credentials without advance notice, explicitly prioritizing customer confidentiality over availability.  
**Lesson:** A necessary protective action can interrupt legitimate integrations.  
**Review:** Check the continuity plan for a named fallback process for one essential exchange during emergency disconnection. [Apify · 2026](https://blog.apify.com/apify-security-incident-november-2026/)

### 30. Separate user protection from permanent repair

**Observed:** SourceNext invalidated passwords on October 15, 2026. Its affected API stopped returning them on October 18, according to coverage of the final report.  
**Lesson:** A customer protection measure and a fix to the data flow can finish at different times.  
**Review:** Check the incident record for separate completion evidence for immediate protection and the corrected response fields. [emailexpert · 2026](https://emailexpert.com/sourcenext-final-report-unauthenticated-api-readable-passwords/)

### 31. Close out precautionary actions

**Observed:** In September 2025, Cloudflare reported replacing all 104 Cloudflare API tokens identified in exposed support data, despite finding no suspicious activity associated with them.  
**Lesson:** Exposure can warrant protection without evidence of subsequent misuse.  
**Review:** Reconcile the incident’s count of exposed credentials with completed replacement records using inventory IDs only. [Cloudflare · 2025](https://blog.cloudflare.com/response-to-salesloft-drift-incident/)

### 32. Verify that vendor transfers ended

**Observed:** Following the November 2025 Mixpanel incident, OpenAI reported removing the analytics provider from production and ending its use of the service.  
**Lesson:** Ending a vendor relationship should have a measurable effect on outgoing data.  
**Review:** Check the transfer summary for the first full reporting period after termination for any continuing deliveries. [OpenAI · 2025](https://openai.com/index/mixpanel-incident/)

## How strong is the impact assessment?

### 33. Label upper bounds

**Observed:** On December 18, 2026, JPX reported two unauthorized accesses involving J-Quants DataCube payments. Up to 200 records were potentially involved, but JPX could not confirm whether any were obtained.  
**Lesson:** Confirmed access and confirmed acquisition are different findings.  
**Review:** Check that the impact statement labels the maximum possible count separately from any verified count. [Japan Exchange Group · 2026](https://www.jpx.co.jp/english/corporate/news/news-releases/0060/20261218-01.html)

### 34. Preserve the geographic scope

**Observed:** Osaic Wealth’s November 30, 2026 notice to Iowa reported that data acquired through its APIs included information about 68,899 Iowa residents.  
**Lesson:** A regional notice can give an exact number without stating the total incident population.  
**Review:** Check that each count in the notification register carries the jurisdiction used to calculate it. [Osaic Wealth · 2026](https://www.iowaattorneygeneral.gov/media/cms/11302026_Osaic_Wealth_Inc_29F7E2F5A626F.pdf)

### 35. Count people separately from records

**Observed:** In November 2026, Kobo gave provisional maximums of 8,341 reservation records and 5,614 individuals for its highway bus integration incident.  
**Lesson:** One traveler can have several bookings, so a record count can overstate the number of people involved.  
**Review:** Check the impact worksheet for the rule used to count repeat customers once. [Kobo · 2026](https://japanbusonline.com/en/Home/Notice/001)

### 36. Distinguish listings from contents

**Observed:** In its December 2026 report, Apify said the November incident involved dataset or storage listings for 5,051 accounts. Dataset contents were read for 627 of those accounts.  
**Lesson:** Combining these groups can overstate content exposure while obscuring the sensitivity of names and dates.  
**Review:** Check that the access summary distinguishes listing records from reading their contents. [Apify · 2026](https://blog.apify.com/apify-security-incident-november-2026/)

### 37. Identify both sides of a misdelivery

**Observed:** In February 2024, Wyze sent different notices to people whose thumbnails were shared and to people who only received another account’s images.  
**Lesson:** An unintended recipient and the person depicted may need different explanations and support.  
**Review:** Check the notification log for a recipient-role label tied to each message template. [Wyze · 2024](https://forums.wyze.com/t/update-on-investigation-of-2-16-24-security-issue/291002)

### 38. Separate related findings from coincidences

**Observed:** In its April 2026 incident review, Vercel identified additional affected accounts and also found signs of compromise it assessed as probably unrelated.  
**Lesson:** Finding two events during the same investigation does not establish a shared cause.  
**Review:** Check the case register for a documented basis for including each newly identified account in the incident total. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

### 39. Protect the evidence handoff

**Observed:** In July 2026, Instructure described plans to deliver institution-specific files from the Canvas incident through restricted links to designated security contacts. The first wave included API provisioning records.  
**Lesson:** Sending evidence to customers creates another sensitive data exchange.  
**Review:** Match the recipient on one delivery approval to the institution’s authorized contact record. [Instructure · 2026](https://www.instructure.com/incident_update)

### 40. Close the loop with partners

**Observed:** In November 2026, Kobo reported notifying bus operators and travel websites connected to its reservation system about the data leak.  
**Lesson:** A central provider may not be the only organization customers turn to for answers.  
**Review:** Reconcile the partner notification log with the roster of organizations connected during the incident period. [Kobo · 2026](https://japanbusonline.com/en/Home/Notice/001)
