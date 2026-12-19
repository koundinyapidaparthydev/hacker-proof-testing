# Servers, cloud hosting and infrastructure incidents

These 40 lessons draw on public reports available through December 18, 2026. Some incidents illustrate several controls. **Observed** summarizes the report; **Lesson** gives a defensive interpretation; **Review** names evidence to check in your own environment. An outage alone does not establish a breach.

## Access to hosted systems

### 01. Separate confirmed impact from suspicion

**Observed:** On December 17, 2026, HashiCorp confirmed exposure of internal automation credentials but found no evidence of customer data access through a compromise of the HCP Terraform platform.

**Lesson:** Internal exposure and customer data access are separate claims. Each needs its own evidence.

**Review:** Check the latest incident timeline for a supporting log entry or investigation finding beside each confirmed impact. [HashiCorp · 2026](https://status.hashicorp.com/incidents/01M9W3KK98B4ENHPNQQ8FFCM7A)

### 02. Resume automation deliberately

**Observed:** After its December 2026 security suspension, HashiCorp restored HCP Terraform with automatic application of infrastructure changes turned off.

**Lesson:** Work approved before a suspension may no longer match the servers that exist when service returns.

**Review:** Check the first deployment after a pause for approval of an updated change plan. [HashiCorp · 2026](https://status.hashicorp.com/incidents/01M9DS6RZCX399J3JDHHHVJ65W)

### 03. Check how settings are classified

**Observed:** In April 2026, Vercel reported that environment variables marked non-sensitive were compromised for a limited group of customers.

**Lesson:** A hosting platform’s label may not reflect the business sensitivity of a setting.

**Review:** Compare one production project’s variable classifications with its approved secrets inventory, using names only. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

### 04. Record reads as well as changes

**Observed:** In April 2026, Vercel’s expanded review of network requests and environment variable reads identified additional affected accounts.

**Lesson:** A history of configuration edits alone cannot establish who viewed settings.

**Review:** Check that a recorded configuration read identifies the account, project and time without recording the value. [Vercel · 2026](https://vercel.com/kb/bulletin/vercel-april-2026-security-incident)

### 05. Assign owners to service accounts

**Observed:** On April 24, 2024, Dropbox learned of unauthorized access to Dropbox Sign production systems. Its investigation identified a compromised service account with broad permissions.

**Lesson:** Software identities need the same scrutiny as human administrators because their permissions can reach customer records.

**Review:** Compare one production service account’s granted roles with the tasks its named owner approved. [Dropbox · 2024](https://www.sec.gov/Archives/edgar/data/1467623/000146762324000024/may2024exhibit991.htm)

### 06. Verify sign-in policy at the database

**Observed:** In June 2024, Mandiant reported data theft from Snowflake customer environments. The affected accounts it investigated lacked multifactor authentication.

**Lesson:** A company-wide sign-in rule may not cover every account in a hosted database.

**Review:** Check the database’s enforcement report for human accounts outside the multifactor policy. [Mandiant · 2024](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion)

### 07. Reconcile exposure notices with closure

**Observed:** Mandiant’s June 2024 Snowflake investigation found that some previously exposed customer credentials remained valid for years.

**Lesson:** Closing a notification without confirming revocation can leave the underlying risk unchanged.

**Review:** Match a closed exposure ticket to the identity provider’s dated revocation record. [Mandiant · 2024](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion)

### 08. Separate public files from private backups

**Observed:** On September 18, 2023, Microsoft reported accidental exposure of internal workstation backups and messages through cloud storage sharing. It reported no customer data exposure.

**Lesson:** Combining published material and private archives under one access policy can widen an accidental disclosure.

**Review:** Check the storage inventory for backup collections governed by a public distribution policy. [Microsoft · 2023](https://www.microsoft.com/en-us/msrc/blog/2023/09/microsoft-mitigated-exposure-of-internal-information-in-a-storage-account-due-to-overly-permissive-sas-token)

### 09. Account for deployment secrets

**Observed:** CircleCI’s January 2023 report confirmed that data taken in December 2022 included customer environment variables and keys stored by the build service.

**Lesson:** A build provider can hold access to production even when the servers run elsewhere.

**Review:** Check that each production credential listed in the build service’s inventory has a named replacement owner. [CircleCI · 2023](https://circleci.com/blog/jan-4-2023-incident-report/)

### 10. Route customer warnings to responders

**Observed:** On December 29, 2022, a customer alerted CircleCI to suspicious activity, prompting a deeper investigation with GitHub.

**Lesson:** A customer may see the first sign of a problem spanning multiple providers.

**Review:** Compare the receipt time of the last security-related support ticket with its acknowledgment by the incident team. [CircleCI · 2023](https://circleci.com/blog/jan-4-2023-incident-report/)

## Server fleets and shared changes

### 11. Track the health of host software

**Observed:** During the December 13, 2026 Azure Storage outage, Microsoft reported that management software on some storage servers stopped or failed to start.

**Lesson:** A powered-on server can still be unable to serve requests if a required background service fails.

**Review:** Check a fleet health report for a separate measure of successful management service starts. [The Register · 2026](https://www.theregister.com/off-prem/2026/12/13/microsoft-has-broken-its-own-cloud-again-this-time-azure-storage-and-a-dozen-downstream-services/5316267)

### 12. Trace shared storage dependencies

**Observed:** On December 13, 2026, the Azure Storage disruption also affected services including virtual machines, databases and Azure Backup.

**Lesson:** Several product names on a recovery plan can conceal a single dependency.

**Review:** Check the architecture diagram for storage shared by the primary workload and its recovery tools. [The Register · 2026](https://www.theregister.com/off-prem/2026/12/13/microsoft-has-broken-its-own-cloud-again-this-time-azure-storage-and-a-dozen-downstream-services/5316267)

### 13. Stage security content updates

**Observed:** On July 19, 2024, a CrowdStrike Falcon content update caused crashes on affected Windows hosts. Linux and Mac hosts were unaffected.

**Lesson:** Updates to detection content can interrupt an operating system even without a new software release.

**Review:** Check the last content rollout record for a healthy first group of Windows servers before wider distribution. [CrowdStrike · 2024](https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/)

### 14. Test valid configurations together

**Observed:** On June 8, 2021, a valid customer configuration change exposed a Fastly software defect. Much of its network returned errors.

**Lesson:** A setting can be valid on its own yet incompatible with other supported settings.

**Review:** Check the release test report for coverage of combinations used by current customers. [Fastly · 2021](https://www.fastly.com/blog/summary-of-june-8-outage)

### 15. Validate generated configuration

**Observed:** On November 18, 2025, a Cloudflare database permissions change doubled the size of a generated file beyond what its traffic software could handle.

**Lesson:** A change to the system producing a file can break servers that consume it.

**Review:** Check the last configuration release for a recorded size comparison against the receiving software’s limit. [Cloudflare · 2025](https://blog.cloudflare.com/18-november-2025-outage/)

### 16. Keep the last working version

**Observed:** On November 18, 2025, Cloudflare stopped distributing the faulty file and restored an earlier version as part of its recovery.

**Lesson:** Rebuilding configuration from the same faulty source may reproduce the problem.

**Review:** Verify that the release archive identifies a retained copy of the last configuration known to work. [Cloudflare · 2025](https://blog.cloudflare.com/18-november-2025-outage/)

### 17. Stage policy changes too

**Observed:** On June 12, 2025, a Google Cloud policy update spread globally and activated a fault that an earlier region-by-region software rollout had missed.

**Lesson:** Staging the software offers limited protection if the setting that activates it changes everywhere at once.

**Review:** Check one policy release history for a regional observation period before wider activation. [Google Cloud · 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)

### 18. Budget for restart demand

**Observed:** During Google Cloud’s June 12, 2025 recovery, many restarting services placed simultaneous demand on shared infrastructure in larger regions.

**Lesson:** A system sized for normal traffic may struggle when many servers initialize together.

**Review:** Compare peak database demand in the last fleet restart exercise with the database’s tested capacity. [Google Cloud · 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)

## Networks and name resolution

### 19. Check when certificates become valid

**Observed:** On November 18, 2026, a renewed RIPE NCC routing certificate became visible before its validity period began, according to a December 18 analysis.

**Lesson:** Monitoring expiry alone misses gaps at the start of a replacement certificate’s lifetime.

**Review:** Compare the last certificate activation timestamp with its recorded validity start in the same time zone. [Cloudflare · 2026](https://blog.cloudflare.com/bgp-during-rpki-outage/)

### 20. Monitor fresh name lookups

**Observed:** On May 5, 2026, incorrect signatures for Germany’s .de domain caused validating name servers to reject fresh answers while some cached answers still worked.

**Lesson:** Successful requests using stored addresses can mask a growing name resolution failure.

**Review:** Check that the DNS dashboard distinguishes fresh lookup failures from successful cached replies. [Cloudflare · 2026](https://blog.cloudflare.com/de-tld-outage-dnssec/)

### 21. Count affected users separately

**Observed:** During the May 5, 2026 .de disruption, Cloudflare saw repeated lookup attempts inflate the total number of DNS errors.

**Lesson:** Error totals measure workload, but one user can account for many errors.

**Review:** Compare the incident’s failed request count with its count of distinct affected clients. [Cloudflare · 2026](https://blog.cloudflare.com/de-tld-outage-dnssec/)

### 22. Monitor reachability from outside

**Observed:** On February 20, 2026, Cloudflare accidentally withdrew network routes for some customers using their own IP addresses, leaving their applications unreachable.

**Lesson:** Local server checks cannot tell whether outside users have a working network path.

**Review:** Check that the service dashboard includes end-to-end availability measurements from an independent network. [Cloudflare · 2026](https://blog.cloudflare.com/cloudflare-outage-february-20-2026/)

### 23. Reconcile state after rollback

**Observed:** On February 20, 2026, Cloudflare reversed its change and stopped further route withdrawals, but some configurations still required manual restoration.

**Lesson:** Stopping a faulty process does not necessarily undo changes it already made.

**Review:** Check the last rollback report for a comparison of expected and restored network configurations. [Cloudflare · 2026](https://blog.cloudflare.com/cloudflare-outage-february-20-2026/)

### 24. Split network health by protocol

**Observed:** Cloudflare’s January 22, 2026 routing incident affected IPv6 traffic only, causing congestion and packet loss.

**Lesson:** A combined availability figure can hide poor service for clients using one protocol.

**Review:** Check the monthly availability report for separate IPv4 and IPv6 success rates. [Cloudflare · 2026](https://blog.cloudflare.com/route-leak-incident-january-22-2026/)

### 25. Check compatibility with older clients

**Observed:** On January 8, 2026, a Cloudflare update changed the order of DNS records. Some client software could no longer resolve names.

**Lesson:** Different clients may interpret the same information differently even when the information itself is unchanged.

**Review:** Check the compatibility report for results from the oldest supported client’s DNS software. [Cloudflare · 2026](https://blog.cloudflare.com/cname-a-record-order-dns-standards/)

### 26. Keep recovery tools independent

**Observed:** On October 4, 2021, Facebook’s backbone outage disrupted internal diagnostic tools and both normal and backup remote access. Engineers went on site.

**Lesson:** An emergency access method that relies on the failed network may be unavailable when needed most.

**Review:** Check the last network recovery drill for evidence of authorized operator access without the primary network. [Meta Engineering · 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)

## Facilities, regions and capacity

### 27. Account for maintenance conditions

**Observed:** On October 20, 2026, in London, a Google Cloud facility lost its remaining utility feed during maintenance. Backup generators did not start automatically.

**Lesson:** A successful power transfer under normal conditions may say little about transfer during repairs.

**Review:** Check whether the facility’s latest power assurance report covers operation with one feed out of service. [Google Cloud · 2026](https://status.cloud.google.com/incidents/Xs2XTHzAVC9YnafnPyzj)

### 28. Allow room for displaced workloads

**Observed:** On October 20, 2026, workloads moving away from the affected Google Cloud London zone caused temporary delays and errors across the wider region.

**Lesson:** A healthy zone needs spare capacity for arriving workloads as well as its own users.

**Review:** Compare the last zone failover exercise’s peak demand with the receiving zones’ available capacity. [Google Cloud · 2026](https://status.cloud.google.com/incidents/Xs2XTHzAVC9YnafnPyzj)

### 29. Consider regional hazards together

**Observed:** On March 2, 2026, Reuters reported that physical damage affected AWS facilities in both the United Arab Emirates and Bahrain, disrupting cloud services.

**Lesson:** Different cloud regions can still face the same physical emergency.

**Review:** Check the disaster recovery risk register for shared hazards between the primary and standby regions. [Reuters · 2026](https://www.reuters.com/world/middle-east/amazon-cloud-unit-flags-issues-bahrain-uae-data-centers-amid-iran-strikes-2026-03-02/)

### 30. Plan for lasting loss of access

**Observed:** On September 15, 2026, Reuters reported that AWS could not restore access in Bahrain and one UAE hosting zone following the damage.

**Lesson:** Waiting for a region to reopen is not a complete recovery plan.

**Review:** Check the latest restore report for a successful recovery using only copies accessible outside the original region. [Reuters · 2026](https://www.reuters.com/world/middle-east/amazons-aws-is-unable-restore-access-bahrain-one-uae-cloud-data-zone-after-war-2026-09-15/)

### 31. Include sign-in in availability measures

**Observed:** On November 15, 2026, AWS reported authentication and connectivity problems affecting IAM Identity Center and dependent services. Its update did not establish a cause.

**Lesson:** Working application servers are little help to people who cannot sign in.

**Review:** Check the service report for a sign-in success rate measured separately from server uptime. [TechRepublic · 2026](https://www.techrepublic.com/article/news-november-2026-tech-outages-timeline/)

### 32. Distinguish running from scaling

**Observed:** During the October 19–20, 2025 AWS disruption in Northern Virginia, existing EC2 instances stayed healthy while new instance launches failed.

**Lesson:** Automatic scaling cannot guarantee extra capacity during a provisioning outage.

**Review:** Compare the running fleet’s tested throughput with peak essential traffic, excluding planned new servers. [AWS · 2025](https://aws.amazon.com/message/101925/)

### 33. Measure readiness after startup

**Observed:** On October 20, 2025, some new AWS EC2 instances in Northern Virginia still had connectivity problems after launches began succeeding again.

**Lesson:** A successful launch is not the same as a server being ready for users.

**Review:** Check a deployment trace for a successful application request before the new server entered service. [AWS · 2025](https://aws.amazon.com/message/101925/)

### 34. Check the age of replicas

**Observed:** During the October 19–20, 2025 DynamoDB disruption, customers could use replicas elsewhere, but replication to and from Northern Virginia fell behind.

**Lesson:** A reachable database may not contain the latest accepted changes.

**Review:** Compare the largest recorded replication delay with the business’s maximum acceptable data loss window. [AWS · 2025](https://aws.amazon.com/message/101925/)

## Backups and proof of recovery

### 35. Verify backup output

**Observed:** After GitLab’s January 31, 2017 database loss, staff found no recent scheduled database exports. A software version mismatch had stopped them.

**Lesson:** A scheduled job is evidence of intent, not evidence that a usable backup exists.

**Review:** Check the destination’s inventory for a completed, nonempty backup within the required interval. [GitLab · 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)

### 36. Track related records separately

**Observed:** On January 31, 2017, GitLab lost some account, issue and comment changes, while code repositories and wikis were unavailable but did not lose data.

**Lesson:** Recovering a service’s main files does not prove its associated records survived.

**Review:** Check a restore exercise for reconciliation of account and metadata records alongside file counts. [GitLab · 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)

### 37. Confirm effective expiry dates

**Observed:** In May 2024, Google Cloud reported that an unintended fixed term caused automatic deletion of one of UniSuper’s private clouds across two zones.

**Lesson:** Multiple zones cannot protect resources governed by the same expiration decision.

**Review:** Compare the provider’s recorded expiry for each long-lived environment with its approved lifetime. [Google Cloud · 2024](https://cloud.google.com/blog/products/infrastructure/details-of-google-cloud-gcve-incident)

### 38. Restore security settings too

**Observed:** In May 2024, UniSuper’s cloud storage backups survived the private cloud deletion. Recovery also required restoring network and security configurations.

**Lesson:** Restored data alone does not establish that the rebuilt service has the right access controls.

**Review:** Compare the recovered environment’s access policy with the last approved policy snapshot. [Google Cloud · 2024](https://cloud.google.com/blog/products/infrastructure/details-of-google-cloud-gcve-incident)

### 39. Measure downtime and data loss separately

**Observed:** Atlassian’s April 2022 outage lasted up to 14 days for some customers, although the company reported no more than five minutes of data loss.

**Lesson:** A recent backup can limit lost work while users still wait a long time for service.

**Review:** Check the recovery scorecard for both time to usable service and age of the restored data against their separate goals. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

### 40. Audit the restored timeline

**Observed:** After the April 2022 outage, Atlassian’s audit found that some databases for 57 customers had initially been restored to earlier points than intended.

**Lesson:** Individually successful restores can leave related systems describing different moments.

**Review:** Check the recovery manifest for one customer to confirm that all related databases reached the agreed recovery point. [Atlassian · 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)
