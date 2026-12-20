# Background reminder feasibility

LOS-030 reviews options for the RM0/month target as of 20/12/2026. Prices and quotas can change. Check the linked pricing pages before enabling any service.

## Options

| Option | Behaviour | Cost and limitations |
| --- | --- | --- |
| In-app due checks | Process due reminders when LifeOS is open or opened again | Can stay on Spark within Firestore quotas. No notification is delivered while the app is closed |
| Scheduled Cloud Function and push | Cloud Scheduler invokes a function periodically to process due reminders, and FCM can deliver browser notifications | Scheduled functions require Blaze and a billing account. FCM itself is no-cost, but scheduling, function execution, storage and database usage can incur charges |
| Browser timers or periodic background sync | The browser may run work while the page is active or when it chooses to wake the app | Timers can be delayed or suspended and periodic sync has limited support. Neither guarantees reminders at a specific time after closing the app |
| Calendar export | A future user-initiated calendar event export could let a calendar app handle alerts | Requires the user to import or manage events. Delivery depends on the calendar app and its settings |

Web push also depends on browser support and user permission. On iPhone and iPad, WebKit introduced push for Home Screen web apps in iOS and iPadOS 16.4. Delivery can still be affected by device settings and connectivity.

## Cost estimate

Cloud Scheduler includes three jobs per billing account at no charge. Additional jobs cost USD 0.10 per job per month, prorated. Use one recurring job for a batch of reminders rather than one job per reminder. Existing jobs in the same billing account count toward the allowance.

For illustration, one job running every 15 minutes for 30 days makes 2,880 invocations. If each invocation reads 10 documents, that is 28,800 document reads per month, about 960 per day. This excludes writes, retries, index reads and normal app usage. Actual usage depends on the query and number of due reminders.

Firestore's free quota includes 50,000 document reads and 20,000 writes per day for one eligible database. Function free allowances and other Google Cloud charges depend on the service and usage. Deployment storage and build costs can also apply. Free allowances do not guarantee a zero bill on Blaze.

## Recommendation

Keep the next reminder processing work in-app on Spark. Show due reminders when the user opens LifeOS and clearly communicate that closed-app delivery is unavailable. Defer scheduled push until the owner explicitly approves billing or chooses another delivery approach. No billing plan or cloud resources were changed for this assessment.

## Sources

- [Firebase scheduled functions](https://firebase.google.com/docs/functions/schedule-functions)
- [Cloud Scheduler pricing](https://cloud.google.com/scheduler/pricing)
- [Firebase Functions FAQ](https://firebase.google.com/docs/functions/faq-and-troubleshooting)
- [Firestore pricing](https://cloud.google.com/firestore/pricing)
- [Firebase pricing](https://firebase.google.com/pricing)
- [WebKit web push on iOS and iPadOS](https://webkit.org/blog/13878/)
- [MDN browser timer delays](https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout#timeouts_in_inactive_tabs)
- [MDN periodic background sync](https://developer.mozilla.org/en-US/docs/Web/API/PeriodicSyncManager)
