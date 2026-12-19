# Internet of Things: lessons from connected devices and services

These 40 lessons cover consumer and commercial devices, their apps and their cloud services. Reporting runs through December 18, 2026. Several cases support more than one lesson. **Observed** summarizes the cited account; **Lesson** and **Review** are defensive judgments. An exposure, outage or service retirement alone does not establish an attack.

## Who can see through a camera?

### 01. Close out installer access

**Observed:** In June 2021, a former ADT technician was sentenced after admitting unauthorized access to roughly 200 customers’ home security accounts.

**Lesson:** Finishing an installation should also end the installer’s access.

**Review:** Compare the viewer list on a completed installation with the list the owner signed off on. [U.S. Justice Department · 2021](https://www.justice.gov/usao-ndtx/pr/adt-technician-sentenced-hacking-home-security-footage)

### 02. Look for repeat visits

**Observed:** In the 2021 ADT case, the technician admitted more than 9,600 unauthorized visits to customer accounts over four and a half years.

**Lesson:** A pattern of visits can reveal misconduct that a single service record would miss.

**Review:** Match a month of repeat staff viewing events to open service tickets for those homes. [U.S. Justice Department · 2021](https://www.justice.gov/usao-ndtx/pr/adt-technician-sentenced-hacking-home-security-footage)

### 03. Limit support to one customer

**Observed:** Verkada reported that intruders viewed camera images or video belonging to 97 customers through its support systems in March 2021.

**Lesson:** A single support role can put many otherwise independent organizations at risk.

**Review:** Check a sample of support grants for a named customer and an expiry time. [Verkada · 2021](https://www.verkada.com/security-update/report/)

### 04. Include building access in the assessment

**Observed:** Verkada’s March 2021 investigation found that eight affected camera customers also had access-control data, including badge credentials, accessed.

**Lesson:** A video incident can require action from the people responsible for doors.

**Review:** Check whether the incident record includes a facilities decision on replacing affected badges. [Verkada · 2021](https://www.verkada.com/security-update/report/)

### 05. Protect every sign-in route

**Observed:** In its 2023 complaint, the U.S. Federal Trade Commission (FTC) alleged that roughly 55,000 U.S. Ring customers suffered serious account compromises in 2019–2020.

**Lesson:** Camera privacy depends on consistent account protection across the app and website.

**Review:** Compare the web and mobile sign-in policies for any difference in required second factors. [FTC · 2023](https://search.ftc.gov/system/files/ftc_gov/pdf/complaint_ring.pdf)

### 06. Separate viewing from copying

**Observed:** In May 2023, the FTC alleged that Ring employees and contractors had been able to download and transfer private videos. Amazon disputed the allegations.

**Lesson:** Permission to help with a recording need not include permission to keep a copy.

**Review:** Inspect the permissions table for support roles that can export video without separate approval. [Reuters · 2023](https://www.reuters.com/legal/us-ftc-sues-amazoncoms-ring-2023-05-31/)

### 07. Protect previews like full recordings

**Observed:** On February 16, 2024, about 13,000 Wyze users received thumbnails from other customers’ cameras as service recovered from an outage.

**Lesson:** A still image can reveal a private scene even if nobody plays the video.

**Review:** Check the recovery test report for a separate owner-match result for thumbnails. [Wyze · 2024](https://forums.wyze.com/t/update-on-investigation-of-2-16-24-security-issue/291002)

### 08. Distinguish delivery from viewing

**Observed:** Wyze reported in February 2024 that 1,504 recipients tapped misplaced previews. Most taps enlarged a still; some made video available.

**Lesson:** Treating every delivery as a video view would misstate what happened.

**Review:** Reconcile the figures in customer notices with separate counts for preview delivery, opening and playback. [Wyze · 2024](https://forums.wyze.com/t/update-on-investigation-of-2-16-24-security-issue/291002)

### 09. Keep private areas out of frame

**Observed:** In December 2025, the BBC reported South Korean police allegations that more than 120,000 connected cameras in homes and businesses had been compromised.

**Lesson:** What a camera never captures cannot be disclosed by that camera.

**Review:** Check approved installation diagrams for fields of view extending into private areas. [BBC · 2025](https://www.bbc.com/news/articles/cj01q6p7ndlo)

### 10. Watch traffic leaving recorders

**Observed:** In March 2026, the U.S. Justice Department reported that four networks of compromised devices, including webcams and video recorders, had disrupted other services.

**Lesson:** A camera’s picture quality says little about whether its network activity is normal.

**Review:** Compare each recorder’s weekly outbound traffic totals with its documented recording and upload schedule. [U.S. Justice Department · 2026](https://www.justice.gov/usao-ak/pr/authorities-disrupt-worlds-largest-iot-ddos-botnets-responsible-record-breaking-attacks)

## What the service remembers

### 11. Account for the whole family

**Observed:** The November 2015 VTech breach put both parent records and children’s messages, photos and voice recordings at risk. VTech could not establish exactly what was copied.

**Lesson:** Counting adult account holders alone can understate the number of people affected.

**Review:** Compare the incident’s affected-person count with the number of linked adult and child profiles. [Office of the Privacy Commissioner of Canada · 2018](https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2018/pipeda-2018-001)

### 12. Give recordings a lifetime

**Observed:** In July 2023, Amazon settled U.S. allegations that Alexa retained children’s voice recordings indefinitely by default.

**Lesson:** A child can outgrow a device long before its cloud recordings disappear.

**Review:** Compare the oldest retained recording dates for inactive child profiles with the approved retention limit. [U.S. Justice Department · 2023](https://www.justice.gov/archives/opa/pr/amazon-agrees-injunctive-relief-and-25-million-civil-penalty-alleged-violations-childrens)

### 13. Follow deletion into transcripts

**Observed:** The 2023 Alexa case also alleged that Amazon sometimes failed to delete all requested voice information, including transcripts.

**Lesson:** A text copy can preserve the substance of a deleted conversation.

**Review:** Check one completed deletion receipt for confirmation from both the audio store and the transcript store. [U.S. Justice Department · 2023](https://www.justice.gov/archives/opa/pr/amazon-agrees-injunctive-relief-and-25-million-civil-penalty-alleged-violations-childrens)

### 14. Disclose human review

**Observed:** In February 2026, contractors told Swedish reporters they reviewed private footage from Meta smart glasses. The reporters did not see the footage themselves.

**Lesson:** People using an automated assistant may not expect another person to see what it records.

**Review:** Compare the notice shown at setup with the contractor agreement’s description of human review. [Svenska Dagbladet · 2026](https://www.svd.se/a/K8nrV4/metas-ai-smart-glasses-and-data-privacy-concerns-workers-say-we-see-everything)

### 15. Revisit privacy when features change

**Observed:** In February 2017, Vizio settled allegations of undisclosed viewing tracking that included TVs originally sold without the tracking software.

**Lesson:** An update can change the privacy terms a household understood at purchase.

**Review:** Check the release record for evidence that existing owners opted in before new viewing data collection began. [Ars Technica · 2017](https://arstechnica.com/tech-policy/2017/02/vizio-smart-tvs-tracked-viewers-around-the-clock-without-consent/)

### 16. Separate optional vehicle services

**Observed:** In January 2026, the FTC alleged that GM and OnStar had collected precise location and driving data without adequately informed consent.

**Lesson:** Agreeing to emergency assistance does not establish a driver’s choice about unrelated tracking.

**Review:** Check a vehicle enrollment record for a separate decision on optional driving analytics. [FTC · 2026](https://search.ftc.gov/system/files/ftc_gov/pdf/2423052c4828gmlexisfinalcomplaint.pdf)

### 17. Trace data to its final use

**Observed:** The FTC’s January 2026 GM complaint linked driving information shared with consumer reporting agencies to insurance denials and higher premiums.

**Lesson:** A sensor reading can influence a financial decision far from the vehicle.

**Review:** Compare the recipients in a month of vehicle data transfers with the approved recipient and purpose register. [FTC · 2026](https://search.ftc.gov/system/files/ftc_gov/pdf/2423052c4828gmlexisfinalcomplaint.pdf)

### 18. Treat location histories as sensitive

**Observed:** In May 2023, Toyota disclosed that vehicle identifiers, positions and timestamps had been externally accessible from 2013 to 2023. It reported no confirmed secondary harm.

**Lesson:** Repeated locations can reveal routines even without a driver’s name.

**Review:** Check the data inventory for location tables classified as low sensitivity solely because they omit names. [Toyota · 2023](https://global.toyota/jp/newsroom/corporate/39174380.html)

### 19. Extend the review to retired services

**Observed:** Toyota’s May 31, 2023 follow-up identified potentially exposed map-update records for a discontinued navigation service. These records did not include vehicle locations.

**Lesson:** Ending a subscription service does not prove every related data store has been retired.

**Review:** Match the service retirement checklist to closure or retention records for each associated cloud store. [Toyota · 2023](https://global.toyota/en/newsroom/corporate/39241625.html)

### 20. Reduce what analysts can read

**Observed:** Ultrahuman reported unauthorized read-only access on March 27, 2026 to an analytics system containing account, order and fitness information.

**Lesson:** Blocking edits protects accuracy but does not keep wellness information private.

**Review:** Compare the fields visible to an analytics role with the minimum fields its approved reports require. [Ultrahuman · 2026](https://oag.ca.gov/system/files/security-notice.pdf)

## Evidence and incident response

### 21. Track the notification decision

**Observed:** Ultrahuman told TechCrunch it detected the March 2026 intrusion within hours but delayed notifying affected users while it assessed the scope. Customers were notified in June.

**Lesson:** Fast detection and timely communication are separate responsibilities.

**Review:** Compare the first confirmed access time and notification decision time with the incident plan’s escalation deadline. [TechCrunch · 2026](https://techcrunch.com/2026/06/03/ultrahuman-says-hackers-accessed-customers-wellness-data-via-internal-tool/)

### 22. Count notes alongside measurements

**Observed:** On December 7, 2026, ELECOM disclosed potential exposure of weight records and notes that sometimes mentioned medical visits or medication.

**Lesson:** A note beside a scale reading can be more sensitive than the measurement.

**Review:** Check the health app’s field inventory for an explicit sensitivity rating for free-text notes. [ELECOM · 2026](https://www.elecom.co.jp/news/important/20261207-01/)

### 23. State where the evidence ends

**Observed:** ELECOM’s December 2026 report dated the possible exposure back to June 2023. Available logs went back only to September 2026 and showed no evidence of widespread collection.

**Lesson:** Quiet logs cannot rule out activity before the first retained entry.

**Review:** Compare the earliest available log date with the first day covered by each claim in the incident summary. [ELECOM · 2026](https://www.elecom.co.jp/news/important/20261207-01/)

### 24. Keep purchase records for small devices

**Observed:** In June 2025, the FBI reported that some devices in the BADBOX 2.0 campaign were compromised before purchase. Products included streaming boxes and digital picture frames.

**Lesson:** A new device is not necessarily a trustworthy device.

**Review:** Match a sample of installed devices to purchase records naming the supplier and exact model. [FBI · 2025](https://www.fbi.gov/investigate/cyber/alerts/2025/home-internet-connected-devices-facilitate-criminal-activity)

### 25. Include backups in access reviews

**Observed:** In a December 17, 2026 notice, Shelly reported unauthorized access to account database backups containing email and device network addresses. Its investigation was ongoing.

**Lesson:** Backup copies can disclose customer information independently of the live service.

**Review:** Compare the backup reader list with the approved recovery team roster. [Shelly · 2026](https://community.shelly.cloud/announcement/64-%E2%9A%A0%EF%B8%8F-security-notice-security-updates-and-cloud-api-integrations/)

### 26. Separate vendor systems from local operation

**Observed:** LOXONE reported that its October 2026 cyberattack affected internal systems while customers’ locally controlled building installations kept operating.

**Lesson:** Local control can preserve essential functions during disruption at the supplier.

**Review:** Check the latest continuity exercise for a record of which building functions remained available without vendor services. [LOXONE · 2026](https://security.loxone.com/enus/)

### 27. Keep a separate support channel

**Observed:** Garmin said its July 2020 cyberattack interrupted customer support, communications and online applications while offline product functions continued working.

**Lesson:** Customers may need guidance precisely when the usual help channel is unavailable.

**Review:** Check the last outage exercise for a successful customer notice sent independently of the affected platform. [Garmin · 2020](https://www.garmin.com/en-US/newsroom/press-release/uncategorized/2020-garmin-issues-statement-on-recent-outage/)

### 28. Report recovery site by site

**Observed:** On December 18, 2026, T2 Systems reported phased restoration after a cyber incident disrupted parking services. Parking Today said customer data loss was still unknown.

**Lesson:** Containment at the provider does not mean every parking facility is operating again.

**Review:** Compare the recovery dashboard with the latest successful payment timestamp from each affected site. [Parking Today · 2026](https://parkingtoday.com/topics/enforcement/t2-systems-outage-continues-its-widespread-impact/)

### 29. Make fallback payment usable

**Observed:** On December 15, 2026, Columbia, South Carolina, directed drivers to an alternative app while some T2 pay stations were unavailable.

**Lesson:** An alternative payment method is useful only if drivers can identify the correct parking zone.

**Review:** Compare the zone numbers in the fallback payment directory with the posted signs at affected locations. [City of Columbia · 2026](https://columbiasc.gov/city-of-columbia-provides-update-on-parking-payment-services/)

### 30. Measure the service a driver receives

**Observed:** On November 30, 2026, an SP Group update disrupted its app and electric vehicle charging services in Singapore. The electricity network remained operational.

**Lesson:** Power at a charger is not proof that a driver can start a session.

**Review:** Compare reported charger uptime with successful charging-session starts during the incident window. [The Straits Times · 2026](https://www.straitstimes.com/singapore/sp-app-and-utilities-portal-down-ev-charging-and-online-services-disrupted)

## Updates, recovery and end of support

### 31. Stage changes across a fleet

**Observed:** Hong Kong attributed its November 3, 2026 parking meter outage to a defective software update that interrupted communication with meters. Officials ruled out an attack.

**Lesson:** A limited first release can expose a service failure before it affects every district.

**Review:** Check the last rollout record for proof that a pilot group stayed connected before wider release. [Hong Kong Government · 2026](https://www.info.gov.hk/gia/general/202611/18/P2026111800155.htm)

### 32. Reconcile charges after recovery

**Observed:** Following the November 2026 Hong Kong meter outage, the operator arranged refunds for parking fees paid during the disruption.

**Lesson:** Restoring connectivity does not settle customer accounts.

**Review:** Match outage-period charges to the refund ledger and flag any unmatched payments. [Hong Kong Government · 2026](https://www.info.gov.hk/gia/general/202611/18/P2026111800155.htm)

### 33. Expire delayed commands

**Observed:** After Bambu Lab’s August 15, 2023 cloud outage, delayed print requests reached idle 3D printers and started jobs unexpectedly.

**Lesson:** A physical action that made sense when requested may no longer be safe later.

**Review:** Check the recovery test results for evidence that expired jobs were discarded before dispatch. [Bambu Lab · 2023](https://blog.bambulab.com/update-for-cloud-downtime/)

### 34. Verify delivery, not just connection

**Observed:** Bambu Lab reported that during its August 2023 outage, a cloud component indicated a successful reconnection while print requests were still accumulating.

**Lesson:** A green connection indicator can hide stalled work.

**Review:** Compare the service health timeline with the age of the oldest undelivered job. [Bambu Lab · 2023](https://blog.bambulab.com/update-for-cloud-downtime/)

### 35. Preserve a way back to neutral

**Observed:** During the October 2025 Amazon cloud outage, some Eight Sleep users reported beds stuck at uncomfortable temperatures or inclines.

**Lesson:** People need a way to stop heating or lower a bed without waiting for cloud recovery.

**Review:** Check the model’s offline acceptance record for a successful return to a flat, unheated state. [The Verge · 2025](https://www.theverge.com/news/804289/eight-sleep-smart-bed-aws-outage-overheating-offline)

### 36. Match firmware to hardware

**Observed:** In August 2017, LockState sent software intended for another model to some smart locks, leaving about 500 unable to receive further remote updates.

**Lesson:** A compatibility mistake can disable the very channel needed to correct it.

**Review:** Compare the release’s approved hardware list with the model identifiers in the deployment record. [Ars Technica · 2017](https://arstechnica.com/information-technology/2017/08/500-smart-locks-arent-so-smart-anymore-thanks-to-botched-update/)

### 37. Plan for physical handover

**Observed:** During the August 2017 LockState failure, physical keys still worked, but rental hosts had to arrange delivery to guests.

**Lesson:** A spare key has little value if no authorized person can deliver it.

**Review:** Check the latest after-hours access drill for a documented handover time and named key custodian. [BleepingComputer · 2017](https://www.bleepingcomputer.com/news/hardware/botched-firmware-update-bricks-hundreds-of-smart-door-locks/)

### 38. Follow safety reports after a fix

**Observed:** In January 2025, the U.S. Consumer Product Safety Commission reported that Fitbit continued receiving Ionic burn reports after initiating a 2020 firmware update to address overheating.

**Lesson:** Shipping a fix does not establish that a physical hazard has ended.

**Review:** Check the safety case for a trend of post-release injury reports broken down by installed firmware version. [U.S. CPSC · 2025](https://www.cpsc.gov/Newsroom/News-Releases/2025/Fitbit-Agrees-to-Pay-12-25-Million-Civil-Penalty-for-Failure-to-Immediately-Report-Serious-Burn-Hazard-with-Ionic-Smartwatches)

### 39. Track support by generation

**Observed:** In 2025, first- and second-generation Nest Learning Thermostats lost app control but retained manual heating controls. Later generations were unaffected by that change.

**Lesson:** A brand name alone cannot tell a property manager which rooms still have remote control.

**Review:** Match thermostat generations in the property inventory to the rooms listed for remote management. [The Irish Times · 2026](https://www.irishtimes.com/technology/2026/01/29/smart-home-becomes-a-harder-sell-when-device-makers-arbitrarily-pull-the-plug/)

### 40. Confirm migration before shutdown

**Observed:** Belkin ended cloud support for many Wemo devices on January 31, 2026. Some compatible devices retained local control through an existing Apple HomeKit setup.

**Lesson:** Compatibility on paper is different from a working replacement for the retired service.

**Review:** Check the migration register for a dated local-control confirmation for each device marked as retained. [Tuổi Trẻ via Vietnam.vn · 2026](https://www.vietnam.vn/en/thiet-bi-thong-minh-mat-tri-thong-minh-sau-khi-hang-dong-may-chu)
