# Industrial machinery and operational technology

40 defensive lessons from public reporting reviewed through December 18, 2026. Some incidents directly affected industrial controls. Others disrupted the business services a plant needs to run. A shutdown alone does **not** establish that anyone took control of a machine.

Read these as questions for the plant's operations, safety and security leads. Use existing records, not live equipment. Only qualified site personnel can authorize operating changes under the facility's safety procedures. PLC means programmable logic controller.

## Water systems and process safety

### 01. An unexpected release can outlast the initial incident

**Observed:** In April 2025 a gate at Norway’s Bremanger dam released water for about four hours before the incident was detected and stopped. No injuries were reported.  
**Lesson:** How long an abnormal state persists matters as much as the first change.  
**Review:** Compare the last abnormal-flow exercise timeline with the safety team’s maximum response time. [Reuters · 2025](https://www.reuters.com/technology/norway-spy-chief-blames-russian-hackers-dam-sabotage-april-2025-08-13/)

### 02. A small utility can lose service at the household level

**Observed:** Reporting on a 2024 incident near Køge, Denmark, described pressure changes and several hours without water for about 50 households.  
**Lesson:** An equipment event can be a public-service failure even if most of the network still works.  
**Review:** Check how the utility identifies affected streets and prioritizes medically dependent customers without sharing personal records. [The Record · 2025](https://therecord.media/denmark-summons-russian-ambassador-cyberattack-elections)

### 03. Permission to change a process is different from changing it

**Observed:** Poland’s domestic intelligence service reported incidents at water facilities in five towns in 2025. Some involved access to controls; the account described a risk to supply.  
**Lesson:** Access, an actual process change and customer harm require different evidence.  
**Review:** Request the decision record separating access history, approved parameter changes and independent water-quality readings. [The Record · 2026](https://therecord.media/polish-intelligence-warns-hackers-attacked-water-treatment)

### 04. The equipment is powered but not doing its job

**Observed:** In July 2026 a Braham, Minnesota operator noticed that a well with power was not replenishing the water tower. The city reported a cyber incident.  
**Lesson:** Electrical availability cannot stand in for actual delivery.  
**Review:** Look for a shift log that reconciles equipment status with the quantity delivered. [MPR News · 2026](https://www.mprnews.org/story/2026/07/28/30-minnesota-municipal-water-systems-targeted-cyberattack)

### 05. A reserve buys a limited response window

**Observed:** During the July 2026 Braham outage, officials asked residents to conserve water while workers restored operation in about 90 minutes.  
**Lesson:** Local storage can protect continuity while the cause is still unknown.  
**Review:** Ask for the signed reserve-duration estimate at peak demand and the authority for issuing and lifting notices. [MPR News · 2026](https://www.mprnews.org/story/2026/07/28/30-minnesota-municipal-water-systems-targeted-cyberattack)

### 06. Manual monitoring needs people in the right locations

**Observed:** Plymouth, Minnesota assigned additional staff to check water towers and lift stations when automated operations were disrupted in July 2026.  
**Lesson:** A manual procedure is only viable if trained people can cover the site safely.  
**Review:** Check the last coverage exercise for travel time, handover records and overnight staffing. [MPR News · 2026](https://www.mprnews.org/story/2026/07/28/30-minnesota-municipal-water-systems-targeted-cyberattack)

### 07. An automation outage need not become a water-quality incident

**Observed:** South St. Paul said its July 2026 contingency procedures sustained water and wastewater service despite disruptions to automated controls.  
**Lesson:** Operators need a basis for distinguishing service status from product safety.  
**Review:** Request the quality authority's criteria for continuing normal public advice during degraded automation. [MPR News · 2026](https://www.mprnews.org/story/2026/07/27/braham-cyberattack-knocked-water-system-offline)

### 08. Several operators may need the same support team

**Observed:** Minnesota reported more than 30 municipal systems targeted in July 2026 and activated a coordinated response. The number targeted is not the number that lost water.  
**Lesson:** Regional incidents can exhaust shared contractors and emergency support.  
**Review:** Ask for the mutual-aid allocation plan covering simultaneous requests and named alternates. [MPR News · 2026](https://www.mprnews.org/story/2026/07/28/30-minnesota-municipal-water-systems-targeted-cyberattack)

### 09. A monitoring asset and a controlling asset have different consequences

**Observed:** In July 2026 the FBI and EPA reported that the impact across US utilities varied with the affected controller’s role and available fallback.  
**Lesson:** Two units of the same model may have very different safety responsibilities.  
**Review:** Check the asset register for a documented process role, consequence rating and accountable operator for each safety-relevant unit. [FBI/EPA · 2026](https://www.ic3.gov/PSA/2026/PSA260730.pdf)

### 10. Physical side effects need their own follow-up

**Observed:** US agencies reported pressure loss and flooding among affected water operators in July 2026. They described water intrusion as a potential consequence, not confirmed contamination.  
**Lesson:** Restoring a dashboard does not establish that the physical process is safe.  
**Review:** Check whether the return-to-service form includes site inspection and water-quality sign-off where required. [FBI/EPA · 2026](https://www.ic3.gov/PSA/2026/PSA260730.pdf)

## Control integrity and evidence

### 11. Operator displays can disagree with reality

**Observed:** A 2026 US joint advisory documented manipulated information on industrial operator displays.  
**Lesson:** Two screens fed from the same source are not two independent observations.  
**Review:** Request a design review identifying which measurements independently corroborate each critical display. [CISA · 2026](https://www.cisa.gov/news-events/cybersecurity-advisories/aa26-097a)

### 12. No alarm does not prove normal operation

**Observed:** US investigators reported impairment of alarm functions in the 2026 industrial controller campaign.  
**Lesson:** A silent alarm system and a normal process can look identical to an operator.  
**Review:** Ask for the latest alarm-health assurance record, overdue exceptions and the roles notified of a failure. [CISA · 2026](https://www.cisa.gov/news-events/cybersecurity-advisories/aa26-097a)

### 13. Protection functions deserve separate assurance

**Observed:** In July 2026 investigators described interference with protective shutdown functions at affected industrial facilities.  
**Lesson:** Production output can appear normal even when an important safety barrier is impaired.  
**Review:** Ask the functional-safety lead for current independent verification records and sign-off on any deferred work. [CISA · 2026](https://www.cisa.gov/news-events/cybersecurity-advisories/aa26-097a)

### 14. Configuration records can disagree across sites

**Observed:** In July 2026 at least one US water operator identified discrepancies between sites and reported changes to controller project files.  
**Lesson:** A common project name is not evidence that deployed configurations match authorized revisions.  
**Review:** Reconcile the engineering release register with the last approved site-specific revision attestations and change tickets. [FBI/EPA · 2026](https://www.ic3.gov/PSA/2026/PSA260730.pdf)

### 15. Shared engineering templates can concentrate risk

**Observed:** The July 2026 FBI/EPA notice described similar third-party network designs at several water utilities. It did not establish supplier wrongdoing.  
**Lesson:** Sites may inherit common assumptions from an integrator.  
**Review:** Look for customer-specific acceptance records and a process for notifying all affected owners when a shared design changes. [FBI/EPA · 2026](https://www.ic3.gov/PSA/2026/PSA260730.pdf)

### 16. Maintenance timing can obscure a separate incident

**Observed:** At a Polish heat plant in December 2025, staff initially attributed unexpected turbine and water-treatment shutdowns to contractor error. A subsequent review identified a cyber incident.  
**Lesson:** An open work order is context, not a root cause.  
**Review:** Ask how investigators reconcile the approved scope of maintenance with unplanned equipment changes. [The Record · 2026](https://therecord.media/poland-uncovers-critical-infrastructure-attack-hidden)

### 17. An unexplained failure may matter beyond the facility

**Observed:** The same Polish plant reported a short disruption for information only. Its timing relative to other incidents prompted a deeper investigation.  
**Lesson:** Local severity alone can hide a coordinated event.  
**Review:** Examine the criteria for preserving and sharing unexplained faults with the sector response team, even when no customer loses service. [The Record · 2026](https://therecord.media/poland-uncovers-critical-infrastructure-attack-hidden)

### 18. A private communications service is still shared infrastructure

**Observed:** The 2026 investigation of the smaller Polish heat plant identified a private cellular service connecting otherwise unrelated facilities.  
**Lesson:** A service labeled private does not by itself establish separation between customers.  
**Review:** Request the provider’s current isolation assurance and the facility's signed responsibility matrix for shared services. [The Record · 2026](https://therecord.media/poland-uncovers-critical-infrastructure-attack-hidden)

### 19. Restoration work can begin before containment is complete

**Observed:** Reporting on the Polish heat plant described staff starting recovery while unauthorized activity was still occurring in December 2025.  
**Lesson:** Emergency service restoration and investigative containment may run on different timelines.  
**Review:** Check who documents residual risk, authorizes emergency recovery and verifies the recovered state after containment. [The Record · 2026](https://therecord.media/poland-uncovers-critical-infrastructure-attack-hidden)

### 20. Local evidence may not survive equipment damage

**Observed:** The Polish heat plant investigation reported damaged communications equipment and loss of forensic evidence. Analysis took more than three months.  
**Lesson:** The device that fails may also hold the evidence explaining why.  
**Review:** Inspect retention approvals and a past retrieval record for independently retained, time-aligned operational logs. [The Record · 2026](https://therecord.media/poland-uncovers-critical-infrastructure-attack-hidden)

## Energy networks and physical distribution

### 21. Remote supervision can stop while generation continues

**Observed:** On December 29, 2025 Polish renewable installations lost communication with the distribution operator, but electricity production continued.  
**Lesson:** Generated output is not proof that operators can still supervise the equipment.  
**Review:** Check whether operational reports separately show control availability, data freshness and metered production. [CERT Polska · 2026](https://cert.pl/en/posts/2026/01/incident-report-energy-sector-2025/)

### 22. Recovery may require physical replacements

**Observed:** CERT Polska documented damage to industrial devices at renewable-energy connection points during the December 2025 incident.  
**Lesson:** System backups alone cannot replace a failed field unit.  
**Review:** Ask for stock counts and lead times for approved replacements, including engineering approval for substitute models. [CERT Polska · 2026](https://cert.pl/en/posts/2026/01/incident-report-energy-sector-2025/)

### 23. A blocked event is still an incident

**Observed:** At a large Polish combined heat and power plant in December 2025, endpoint protection blocked destructive activity. Heating continued, but investigators reported earlier loss of operational information.  
**Lesson:** Availability and confidentiality can have different outcomes.  
**Review:** Check whether the incident closure checklist requires an information-impact assessment even when the process remains online. [CERT Polska · 2026](https://cert.pl/en/posts/2026/01/incident-report-energy-sector-2025/)

### 24. Weather changes the cost of delay

**Observed:** The December 2025 campaign occurred during low temperatures and snowstorms and included a heat supplier serving almost half a million customers. CERT Polska reported no interruption of that heat supply.  
**Lesson:** The same outage duration can have very different human consequences in winter.  
**Review:** Request a seasonal recovery plan with priority services, emergency partners and escalation triggers. [CERT Polska · 2026](https://cert.pl/en/posts/2026/01/incident-report-energy-sector-2025/)

### 25. A generator outage is not necessarily a blackout

**Observed:** In August 2026 Reuters covered reports that a small British generator had gone offline for four days. The energy minister said the wider grid was not threatened and no customers lost power.  
**Lesson:** An asset outage must be distinguished from lost service across a network.  
**Review:** Ask for separate reporting fields for affected capacity, available reserve and actual customer impact. [Reuters · 2026](https://www.reuters.com/business/energy/uk-briefs-energy-chiefs-after-iran-linked-cyber-attack-reports-2026-08-24/)

### 26. A single communications dependency can span thousands of machines

**Observed:** Enercon reported loss of remote monitoring and control for 5,800 wind turbines during a satellite outage in February 2022.  
**Lesson:** Counting sites can overstate resilience when sites rely on the same carrier.  
**Review:** Review the fleet dependency map for shared providers and documented limits on unattended operation. [Reuters · 2022](https://www.reuters.com/business/energy/satellite-outage-knocks-out-control-enercon-wind-turbines-2022-02-28/)

### 27. A supplier incident can cross national borders

**Observed:** The UK government’s May 2022 assessment linked the Viasat incident in Ukraine to effects on wind farms and other users in central Europe.  
**Lesson:** The geography of the original disruption may not match that of dependent equipment.  
**Review:** Check whether provider incident notifications cover all dependent regions and out-of-hours site contacts. [UK government · 2022](https://www.gov.uk/government/news/russia-behind-cyber-attack-with-europe-wide-impact-an-hour-before-ukraine-invasion)

### 28. A precautionary shutdown is a safety decision

**Observed:** Colonial Pipeline proactively shut its system down in May 2021 in response to ransomware. The shutdown itself does not show that pipeline controls were manipulated.  
**Lesson:** Uncertainty can justify pausing a hazardous operation.  
**Review:** Review who may order a precautionary stop and what evidence the safety authority needs before authorizing a restart. [US Department of Energy · 2021](https://www.energy.gov/ceser/colonial-pipeline-cyber-incident)

### 29. Product delivery needs its own recovery plan

**Observed:** During the 2021 Colonial interruption, US responders coordinated alternative fuel movements while the pipeline was being restored.  
**Lesson:** Technical recovery and meeting immediate demand are separate tasks.  
**Review:** Ask for the approved alternative distribution agreements and evidence that receiving locations can handle the planned volumes safely. [US Department of Energy · 2021](https://www.energy.gov/ceser/colonial-pipeline-cyber-incident)

### 30. A global production halt may reflect uncertain scope

**Observed:** In December 2026 LG Energy Solution halted operations across 15 battery plants as a precaution after detecting an incident. This is not evidence that all 15 plants were compromised.  
**Lesson:** Decision-makers need current evidence about which facilities may safely operate independently.  
**Review:** Request site-by-site records showing the business services required for safe production and the decision-maker for each. [TechTarget · 2026](https://www.techtarget.com/news/lg-cyberattack-shows-how-uncertainty-can-drive-plant-shutdowns/877149/)

## Manufacturing, logistics and recovery

### 31. Each site has to pass its own restart checks

**Observed:** By December 7, 2026 LG Energy Solution reported that seven of 15 facilities had completed inspections and resumed production; the others would restart in phases.  
**Lesson:** A corporate recovery announcement does not qualify every production line.  
**Review:** Request a sample release record covering inspection results, local quality approval and open exceptions. [CNBC TV18 · 2026](https://www.cnbctv18.com/technology/south-korean-battery-maker-lg-energy-solution-partially-resumes-production-after-cyberattack-20049671.htm)

### 32. The order queue can outlive the disruption

**Observed:** During Stryker’s March 2026 disruption, some replenishment orders went through representatives while electronic orders awaited processing and earlier orders needed reconciliation.  
**Lesson:** Two ordering channels can leave duplicate or missing jobs after recovery.  
**Review:** Ask for a reconciliation report linking temporary order references to final production orders and cancelled duplicates. [Stryker · 2026](https://www.stryker.com/us/en/about/news/2026/a-message-to-our-customers-03-2026.html)

### 33. Time-critical products need explicit priority

**Observed:** Stryker reported that some patient-specific cases were rescheduled after shipping delays in March 2026.  
**Lesson:** Average order delay can conceal urgent downstream effects.  
**Review:** Request the approved priority rules for time-sensitive products and an anonymized escalation record showing customer notification. [Stryker · 2026](https://www.stryker.com/us/en/about/news/2026/a-message-to-our-customers-03-2026.html)

### 34. Restarted lines may still be below useful capacity

**Observed:** On March 26, 2026 Reuters reported that most Stryker sites and critical lines had been restored while manufacturing was still moving toward full capacity.  
**Lesson:** A running machine is not a measure of usable output.  
**Review:** Ask for demand coverage based on approved finished units per shift, not just a count of machines online. [Reuters · 2026](https://www.reuters.com/business/stryker-says-manufacturing-mostly-restored-after-cyberattack-2026-03-26/)

### 35. Backup availability does not prove backup integrity

**Observed:** After its September 2025 ransomware incident, Asahi reported using backups judged safe and progressively restoring systems following verification.  
**Lesson:** A recent copy may not represent an approved state.  
**Review:** Request the restore-point selection record, independent validation and quality sign-off before release. [Asahi · 2026](https://www.asahigroup-holdings.com/en/newsroom/detail/20260218-0201.html)

### 36. A working ordering system is not a normal supply chain

**Observed:** Asahi resumed electronic ordering in December 2025. Delivery lead times returned to normal by February 2026, while the company still planned to expand the list of shippable items.  
**Lesson:** Restoring software, clearing backlogs and restoring product range are distinct milestones.  
**Review:** Check the recovery scorecard for order age and unavailable product lines alongside system uptime. [Asahi · 2026](https://www.asahigroup-holdings.com/en/newsroom/detail/20260218-0201.html)

### 37. A workaround may be too labor-intensive to sustain

**Observed:** In 2019 several Hydro business areas maintained near-normal production with labor-intensive manual procedures, while Extruded Solutions suffered greater losses.  
**Lesson:** Headline throughput can conceal fatigue and the unequal burden on different sites.  
**Review:** Ask for staffing limits, relief rotations and the decision criteria for reducing workload during prolonged manual operation. [Hydro annual report · 2019](https://www.hydro.com/Document/Index?id=506433&name=Annualreport2019web.pdf)

### 38. A shutdown reaches suppliers that were not compromised

**Observed:** UK ministers met JLR and affected supplier Webasto in September 2025 while production restart was under discussion.  
**Lesson:** A supplier may have to change staffing, deliveries and inventory even if its own systems are healthy.  
**Review:** Examine the supplier notification log for acknowledged changes to delivery schedules and work-in-progress handling. [UK Department for Business and Trade · 2025](https://www.gov.uk/government/news/ministers-meet-jlr-bosses-and-supply-chain-companies-to-help-secure-future-of-car-industry)

### 39. Cargo coordination can stop a packaging line elsewhere

**Observed:** In July 2023 the Port of Nagoya could not move containers normally after ransomware. Toyota announced a planned suspension of an export-parts packaging line.  
**Lesson:** A shipping bottleneck can constrain production without a machinery fault.  
**Review:** Request the packaging area’s safe inventory limits and an approved plan for alternate dispatch or temporary production reduction. [Reuters · 2023](https://www.reuters.com/business/autos-transportation/japans-biggest-port-plans-resume-operations-thursday-after-cyberattack-2023-07-06/)

### 40. Shared processing software can disrupt several physical workflows

**Observed:** The September 2025 Collins Aerospace disruption affected a platform supporting airport check-in, baggage processing and boarding. Berlin reported difficulty restoring check-in and baggage systems.  
**Lesson:** Restoring one part of the passenger journey does not restore baggage accountability. This was not a reported aircraft-control incident.  
**Review:** Ask for the latest joint handover exercise documenting how passenger and bag records were reconciled before normal processing resumed. [Reuters · 2025](https://www.reuters.com/business/aerospace-defense/collins-aerospace-working-restoring-software-airlines-hit-by-cyber-attack-2025-09-24/)
