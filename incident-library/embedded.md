# Embedded software, firmware and the hardware lifecycle

These 40 lessons draw on public reports available through December 18, 2026. Some cases recur because different decisions left different evidence. **Observed** summarizes the cited report; **Lesson** and **Review** are defensive interpretations and checks. A recall identifies a risk, not proof of an attack or of harm to every unit.

## Embedded software and safety functions

### 01. Recheck inherited assumptions

**Observed:** In June 1996, Ariane 501 failed after guidance software inherited from Ariane 4 encountered flight conditions outside its expected range.

**Lesson:** A component’s service history only covers the conditions it has experienced.

**Review:** Compare the reused component’s documented operating limits with the new vehicle’s flight profile. [ESA inquiry board · 1996](https://esamultimedia.esa.int/docs/esa-x-1819eng.pdf)

### 02. Account for inactive features

**Observed:** The July 1996 Ariane 501 inquiry found that a prelaunch alignment function kept running after liftoff, although simulations had omitted it.

**Lesson:** A feature can affect safety long after its output stops being useful.

**Review:** Compare the flight-phase simulation checklist with the list of tasks that actually run in each phase. [ESA · 1996](https://www.esa.int/media-advisories/news-media/media/media-advisories/n-33-1996-ariane-501-presentation-of-inquiry-board-report)

### 03. Check what backups share

**Observed:** On Ariane 501 in June 1996, the backup navigation unit had already failed for the same reason when the primary unit failed.

**Lesson:** Two physical units can share a single software failure.

**Review:** Check whether the redundancy assessment identifies software shared by the primary and backup units. [ESA inquiry board · 1996](https://esamultimedia.esa.int/docs/esa-x-1819eng.pdf)

### 04. Budget for years of accumulated state

**Observed:** The November 2026 iLet Bionic Pancreas recall described a dose counter defect that could interrupt delivery after months of use.

**Lesson:** Short acceptance tests can miss limits that depend on cumulative use.

**Review:** Check the counter design record for a capacity calculation covering the full intended service life. [FDA · 2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=222744)

### 05. Count the delay before an alarm

**Observed:** In its November 2026 iLet recall record, the FDA described a roughly 30-minute delay between the pump becoming unresponsive and its malfunction alarm.

**Lesson:** An alarm can work as designed yet arrive too late to protect the user.

**Review:** Compare the recorded time from lost function to warning with the maximum delay in the safety assessment. [FDA · 2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=222744)

### 06. Group symptoms by component

**Observed:** Mitsubishi’s August 2026 Outlander filing described reports of frozen screens, unexpected restarts and unintended scrolling involving the same display system.

**Lesson:** Separate complaint categories can hide a pattern in one embedded component.

**Review:** Inspect the warranty summary grouped by display revision to see whether it includes all three symptom categories. [Mitsubishi via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V549-3979.pdf)

### 07. Verify that a picture is current

**Observed:** Toyota’s January 2026 Tundra recall warned that a display could remain on a camera view or go black instead of showing the required rear view.

**Lesson:** A visible picture alone does not establish that the driver sees the right scene.

**Review:** Check the display acceptance report for a measured time to the first current rear-view image. [Toyota · 2026](https://pressroom.toyota.com/toyota-recalls-certain-toyota-tundra-and-tundra-hybrid-vehicles/)

### 08. Trace functions beyond the screen

**Observed:** Toyota’s August 2026 Camry recall linked a blank instrument panel at startup to possible loss of turn signals, hazard lamps and some warning sounds.

**Lesson:** A fault labeled as a display problem may also affect outputs outside the cabin.

**Review:** Check the instrument panel’s dependency diagram for every external lamp and audible warning it controls. [Toyota · 2026](https://pressroom.toyota.com/toyota-recalls-certain-model-year-2025-2026-camry-vehicles/)

## Suppliers, factory software and replacement parts

### 09. Verify component grades independently

**Observed:** In October 2011, the US Justice Department reported a sentencing in the VisionTech case involving counterfeit integrated circuits sold as military grade.

**Lesson:** A printed grade cannot establish that a part passed the required environmental tests.

**Review:** Match a received lot’s claimed grade to the original manufacturer’s qualification record. [US Department of Justice · 2011](https://www.justice.gov/archive/usao/dc/news/2011/oct/11-472.html)

### 10. Distinguish condition from age

**Observed:** In January 2025, heise reported that Seagate drives sold as new passed routine health checks despite records indicating thousands of hours of use.

**Lesson:** A working drive may have much less service life left than the buyer paid for.

**Review:** Compare the purchase order’s new-equipment requirement with the manufacturer’s warranty classification for a sampled serial number. [heise · 2025](https://www.heise.de/en/news/Used-Seagate-hard-disks-in-circulation-as-new-goods-10254518.html)

### 11. Review the final factory image

**Observed:** In June 2019, Google reported that some Android phones shipped with Triada malware already present in software assembled with third-party contributions.

**Lesson:** Approval of individual suppliers cannot establish the integrity of the finished software.

**Review:** Compare the factory image’s component list with the signed release approval and flag unexplained additions. [The Verge · 2019](https://www.theverge.com/2019/6/6/18655755/google-android-malware-triada-ota-rom-ads-spam-oem)

### 12. Requalify supplier substitutions

**Observed:** Hyundai’s January 2026 investigation linked intermittent dashboard restarts to possible electrical interference in a power chip from a new second-tier supplier.

**Lesson:** A substitute chip can change how a system interprets temperature readings.

**Review:** Check the substitution approval for temperature-sensor accuracy results from the assembled dashboard. [Hyundai via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V047-9175.pdf)

### 13. Follow shared parts across brands

**Observed:** In August 2026, Geely recalled vehicles under both Lynk & Co and Galaxy after reports of sensor failures and concerns about production damage to a power chip.

**Lesson:** A supplier’s manufacturing problem can extend beyond the brand that first received complaints.

**Review:** Look up the affected sensor assembly in the parts register and compare every listed brand with the recall scope. [CarNewsChina · 2026](https://carnewschina.com/2026/08/25/geely-recalls-nearly-93000-vehicles-due-to-lidar-failures-primarily-affecting-lynk-co-models/)

### 14. Separate defects from suspected fraud

**Observed:** Ford’s November 2026 Ranger filing documented out-of-specification display capacitors. Ford described counterfeiting as suspected, not established.

**Lesson:** Measured defects can justify holding stock while the question of origin remains open.

**Review:** Check that the material hold record distinguishes the laboratory finding from the pending authenticity decision. [Ford via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V605-1407.pdf)

### 15. Preserve the link from lot to unit

**Observed:** In November 2026, Ford described tracing the Ranger capacitor lot through circuit boards and display assemblies to individual vehicle identification numbers.

**Lesson:** Production dates alone can include unaffected units and miss exceptions.

**Review:** Trace one finished unit back through its assembly records to the original capacitor lot. [Ford via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V605-1407.pdf)

### 16. Include the repair channel

**Observed:** Ford’s November 2026 Ranger equipment filing identified 46 replacement displays potentially affected by the capacitor issue, including parts for earlier model years.

**Lesson:** Factory build records do not describe every device after repairs.

**Review:** Reconcile affected replacement-part serial numbers against service orders and remaining depot stock. [Ford via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26E065-9100.pdf)

## Firmware releases and field corrections

### 17. Measure success after installation

**Observed:** In May 2023, HP OfficeJet owners reported that printers displayed a blue screen and could no longer print after a firmware update.

**Lesson:** An installer’s completion message says little about whether the product still works.

**Review:** Look for a successful print result from each pilot model in the release sign-off. [Ars Technica · 2023](https://arstechnica.com/gadgets/2023/05/hp-breaks-its-own-printers-again-with-firmware-update/)

### 18. Verify the supplier fix reached the board

**Observed:** In September 2024, Intel distributed a processor stability correction to manufacturers for inclusion in motherboard firmware.

**Lesson:** A chip supplier’s release and an installed system’s protection are separate milestones.

**Review:** Match the processor microcode revision recorded on a deployed board to the board maker’s approved firmware release. [Intel · 2024](https://community.intel.com/t/intel-core-13th-and-14th-gen-desktop-instability-root-cause-update/127016)

### 19. Record uncertainty in precautionary decisions

**Observed:** In November 2025, Airbus requested precautionary A320 family changes after an event raised concern that intense solar radiation could corrupt flight-control data.

**Lesson:** A credible hazard can warrant action before investigators establish what caused a particular event.

**Review:** Inspect the safety decision record for a clear distinction between the observed event and the proposed explanation. [Airbus · 2025](https://www.airbus.com/en/newsroom/press-releases/2025-11-airbus-update-on-a320-family-precautionary-fleet-action)

### 20. Keep approved fallback releases

**Observed:** Reuters reported in November 2025 that the Airbus A320 correction mainly involved returning aircraft to earlier software.

**Lesson:** A previous release may be needed quickly, but its approval may depend on the installed hardware.

**Review:** Check that the release archive identifies an approved fallback for each supported computer revision. [Reuters · 2025](https://www.reuters.com/business/aerospace-defense/airbus-issues-major-a320-recall-after-flight-control-incident-2025-11-28/)

### 21. Count units outside automatic delivery

**Observed:** FCA’s October 2026 rear-camera recall provided for radio software updates through automatic delivery where available or dealer service otherwise.

**Lesson:** A high success rate among connected units can hide equipment that never received the correction.

**Review:** Compare completed updates from both routes with the full list of affected vehicle identifiers. [FCA via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V531-7817.pdf)

### 22. Separate installation from activation

**Observed:** Australia’s July 2025 Pixel 6a recall reported serious burns and explained that new battery protections activate only on affected phones once they reach a specified cycle count.

**Lesson:** Identical firmware versions can have different active protections.

**Review:** Check that the service report distinguishes an installed update from an active battery safeguard. [ACCC · 2025](https://www.productsafety.gov.au/search-consumer-product-recalls/google-pixel-6a-smartphone)

### 23. Validate warnings on aged batteries

**Observed:** In February 2026, the FDA described Ivenix pumps that could overstate remaining charge and shut down without normal warnings, especially with heavily used batteries.

**Lesson:** A warning schedule based on estimated capacity depends on the accuracy of that estimate as batteries age.

**Review:** Compare recorded warning times with measured remaining runtime in the oldest battery group in the qualification report. [FDA · 2026](https://www.fda.gov/medical-devices/medical-device-recalls-and-early-alerts/infusion-pump-software-correction-fresenius-kabi-issues-correction-ivenix-large-volume-pump-software)

### 24. Reassess the correction itself

**Observed:** A separate June 2026 FDA recall record identified a false battery-health reading in Ivenix software 5.10.2 that could lead to an unnecessary shutdown.

**Lesson:** Preventing missed warnings is only half the problem when false warnings can also interrupt service.

**Review:** Check the corrected release’s validation record for false shutdowns with independently verified healthy batteries. [FDA · 2026](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRES/res.cfm?id=220229)

## Hardware limits and service life

### 25. Match test articles to production

**Observed:** After the January 2013 Japan Airlines 787 battery fire in Boston, investigators found that the supplier’s test battery differed from the final certified design.

**Lesson:** A passing result may not apply after a design change.

**Review:** Compare the tested battery’s drawing revision with the production revision named in the approval file. [NTSB · 2014](https://www.ntsb.gov/investigations/AccidentReports/Reports/AIR1401.pdf)

### 26. Verify physical containment

**Observed:** In the January 2013 Boston 787 fire, overheating spread from one battery cell to the others, contrary to the safety assessment’s assumption.

**Lesson:** A single-component failure can become a whole-assembly emergency when neighboring parts share heat.

**Review:** Locate evidence supporting the safety assessment’s claimed limit on heat transfer between cells. [NTSB · 2014](https://www.ntsb.gov/investigations/AccidentReports/Reports/AIR1401.pdf)

### 27. Include long periods of light use

**Observed:** In May 2025, Intel issued a further desktop processor stability update after investigating reports involving prolonged low activity.

**Lesson:** Peak-load results can miss operating conditions that dominate a device’s actual life.

**Review:** Check the endurance report for sustained light-use periods representative of field records. [Intel · 2025](https://community.intel.com/t/intel-core-13th-and-14th-gen-vmin-shift-instabilty-update-new-microcode-update-0x12f/132113)

### 28. Estimate flash life from actual writes

**Observed:** Tesla’s March 2021 Model S and X recall described cumulative flash memory wear that could interrupt the center display and related safety functions.

**Lesson:** The useful life of embedded storage depends on write activity, not just calendar age.

**Review:** Compare projected lifetime writes from field usage records with the installed memory’s rated endurance. [Tesla via NHTSA · 2021](https://static.nhtsa.gov/odi/rcl/2021/RCLRPT-21V035-3301.PDF)

### 29. Allow time for replacement

**Observed:** In March 2021, Tesla reported that newer firmware could warn most affected vehicles of approaching flash wear roughly one to six months in advance.

**Lesson:** Advance notice helps only if parts and service are available within the warning period.

**Review:** Compare the shortest documented warning interval with actual repair lead times in service tickets. [Tesla via NHTSA · 2021](https://static.nhtsa.gov/odi/rcl/2021/RCLRPT-21V035-3301.PDF)

### 30. Check data integrity across power changes

**Observed:** A May 2026 court order in the SanDisk SSD litigation summarized reports of unreadable drives and evidence concerning power management in the drives’ internal firmware.

**Lesson:** Power savings have a hidden cost if data is not reliably preserved when the device resumes work.

**Review:** Check the storage qualification report for verified file integrity across normal power-state changes. [US District Court via Justia · 2026](https://law.justia.com/cases/federal/district-courts/california/candce/3:2023cv04152/416910/236/)

### 31. Reserve usable memory for repairs

**Observed:** In April 2024, NASA reported that a failed Voyager 1 memory chip left no single free region large enough for the affected software.

**Lesson:** The total amount of free memory can overstate the room available for recovery.

**Review:** Compare the largest free region in the deployed memory map with the space required by the recovery plan. [NASA JPL · 2024](https://www.jpl.nasa.gov/news/nasas-voyager-1-resumes-sending-engineering-updates-to-earth/)

### 32. Plan which functions can retire first

**Observed:** After an unexpected power drop in February 2026, NASA chose in April to shut down a Voyager 1 science instrument to conserve power.

**Lesson:** A planned reduction in capability can preserve essential functions as available power declines.

**Review:** Check the end-of-life power budget for a documented order of shutdown that preserves essential heating. [NASA · 2026](https://science.nasa.gov/blogs/voyager/2026/04/17/nasa-shuts-off-instrument-on-voyager-1-to-keep-spacecraft-operating/)

## Recovery, records and retirement

### 33. Keep returned hardware with its history

**Observed:** Mitsubishi’s August 2026 Outlander filing described engineers analyzing a returned display unit alongside its system logs after intermittent failures in Canada.

**Lesson:** A replacement can resolve a customer complaint while separating investigators from the evidence they need.

**Review:** Check one return record for a link between the unit’s serial number and the original event log. [Mitsubishi via NHTSA · 2026](https://static.nhtsa.gov/odi/rcl/2026/RCLRPT-26V549-3979.pdf)

### 34. Confirm each function recovered

**Observed:** In June 2024, NASA reported that only two of Voyager 1’s four science instruments resumed normal operation immediately during the May recovery effort.

**Lesson:** A shared computer returning to service does not establish that every dependent function recovered.

**Review:** Check the recovery record for a usable output sample from each instrument before closure. [NASA JPL · 2024](https://www.jpl.nasa.gov/news/voyager-1-returning-science-data-from-all-four-instruments/)

### 35. Measure useful output separately

**Observed:** On November 14, 2026, Voyager 1 still emitted a radio signal, but NASA received neither engineering nor science data.

**Lesson:** A sign of life can persist after the device stops doing useful work.

**Review:** Check whether the health record shows the age of the last valid measurement separately from the last sign of activity. [NASA · 2026](https://science.nasa.gov/blogs/voyager/2026/11/18/voyager-1-engineers-analyze-data-issue-ready-to-confirm-light-day/)

### 36. Keep incident records readable for decades

**Observed:** NASA reported in December 2026 that records from 1981 helped engineers restore Voyager 1 engineering data on December 8. Why the settings changed remained under investigation.

**Lesson:** A recovery record can remain valuable even when the original cause is uncertain.

**Review:** Confirm that the oldest relevant incident file still opens and identifies the configuration associated with recovery. [NASA · 2026](https://science.nasa.gov/blogs/voyager/2026/12/10/nasas-voyager-1-sending-data-to-earth-again/)

### 37. Inventory storage inside leased equipment

**Observed:** In August 2013, US health officials reported that Affinity Health Plan returned leased copiers with health information still on their internal drives.

**Lesson:** Equipment that appears to handle paper can retain sensitive digital records after the lease ends.

**Review:** Compare the leased equipment register with the storage inventory for every copier model due for return. [HHS · 2013](https://www.hhs.gov/hipaa/for-professionals/compliance-enforcement/examples/health-plan-photocopier-breach-case/index.html)

### 38. Verify the actual disposal contractor

**Observed:** In its September 2022 Morgan Stanley Smith Barney order, the SEC found that a mover stopped using the designated disposal firm and sold unwiped equipment elsewhere.

**Lesson:** The contractor named in an agreement may differ from the party that receives the drives.

**Review:** Match the receiving company on a signed transfer receipt to the approved disposal subcontractor. [SEC · 2022](https://www.sec.gov/files/litigation/admin/2022/34-95832.pdf)

### 39. Check protection of older records

**Observed:** The SEC’s September 2022 Morgan Stanley Smith Barney order found that a software flaw left some existing data unencrypted after encryption was enabled.

**Lesson:** A current status indicator may describe only newly stored data.

**Review:** Check the encryption migration report for explicit coverage of records written before activation. [SEC · 2022](https://www.sec.gov/files/litigation/admin/2022/34-95832.pdf)

### 40. Account for every retired unit

**Observed:** In September 2022, the SEC reported that Morgan Stanley Smith Barney could not locate 42 storage devices when reconciling retirement records.

**Lesson:** A completed refresh can leave unresolved custody gaps even after the replacement equipment is in use.

**Review:** Match every outgoing serial number to a verified disposition record and identify any unmatched units. [SEC · 2022](https://www.sec.gov/files/litigation/admin/2022/34-95832.pdf)
