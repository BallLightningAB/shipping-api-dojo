export const SUPPORT_EMAIL = "info@balllightning.cloud";
export const SUPPORT_CONTACT_LABEL = "Ball Lightning AB support";

export interface DisclosureCard {
	details: string[];
	summary: string;
	title: string;
}

export interface StorageDisclosureItem {
	name: string;
	purpose: string;
	required: string;
	retention: string;
	when: string;
	where: string;
}

export interface RetentionSummaryItem {
	category: string;
	notes: string[];
	retention: string;
}

export interface ConsentTriggerItem {
	examples: string[];
	requiredAction: string;
	trigger: string;
	whyItChangesThePosition: string;
}

export const privacyOverviewSections: DisclosureCard[] = [
	{
		title: "Anonymous progress in your browser",
		summary:
			"When you use the public learning product without signing in, progress stays in your current browser storage.",
		details: [
			"We store local lesson, drill, XP, streak, and scenario progress in browser localStorage.",
			"This data stays on the device and browser profile you are using until you clear or replace it. Signing in can merge local progress with your account.",
			"The anonymous experience does not require an account.",
		],
	},
	{
		title: "Signed-in accounts and server-backed progress",
		summary:
			"When you sign in, we also store account, session, and progress records on our hosted services so progress can persist across sessions and devices.",
		details: [
			"Better Auth manages sign-in, password resets and magic links. Session records can include your IP address and browser information. An active session can renew after one day and expires after 30 days without renewal.",
			"We store signed-in progress, practice seeds that reproduce your exercises, and snapshots from merging browser progress into your account.",
			"Entitlement and subscription state can also be associated with your account when paid features are enabled.",
		],
	},
	{
		title: "Billing and payment-provider records",
		summary:
			"For existing subscriptions, Creem handles billing and we store the subscription and webhook records needed to reflect billing state inside the app.",
		details: [
			"Creem acts as the payment and subscription system for paid plans.",
			"We receive billing events, subscription status, and plan information needed to update account entitlements and handle disputes, fraud checks, or accounting obligations.",
			"Payment-card handling stays with the payment provider.",
		],
	},
	{
		title: "Transactional email and delivery events",
		summary:
			"We send sign-in, password-reset, welcome, and billing lifecycle email through Resend and record tracked delivery events that help us operate those messages safely.",
		details: [
			"Transactional emails can include sign-in links, password resets, welcome messages, payment-failure notices, subscription confirmations, or subscription-cancellation notices.",
			"We store tracked delivery, bounce, complaint, and suppression webhook events when Resend reports them back to us.",
			"These records help us troubleshoot delivery issues, avoid repeat sends to bad destinations, and respond to abuse or support requests.",
		],
	},
];

export const browserStorageItems: StorageDisclosureItem[] = [
	{
		name: "Anonymous progress local storage",
		purpose:
			"Remember anonymous lesson, drill, streak, XP, and scenario progress in the browser you are using.",
		required: "Yes. This is part of the progress feature you requested.",
		retention:
			"Until you reset/import progress, clear browser storage, or your browser removes it.",
		when: "When you record or import progress, migrate existing progress or sync a signed-in account. A fresh public page visit does not create a progress record.",
		where: "Browser localStorage key `shipping-api-dojo-progress`.",
	},
	{
		name: "Legacy progress migration storage",
		purpose:
			"Migrate older anonymous progress into the current browser storage key without losing prior progress.",
		required: "Yes, but only for users with older saved progress.",
		retention:
			"Read only during migration and removed once data is copied into the current key.",
		when: "Only if an older `api-trainer-progress` key still exists in the browser.",
		where: "Browser localStorage key `api-trainer-progress`.",
	},
	{
		name: "Sign-in and session cookies",
		purpose:
			"Authenticate you, keep your session active, and secure account-related requests.",
		required:
			"Yes. These are strictly necessary when account features are used.",
		retention:
			"Until sign-out, cookie expiry, or browser removal, subject to the configured session lifetime.",
		when: "When you sign in, keep a session active, reset a password, or use other account-related auth flows.",
		where:
			"First-party cookies issued through Better Auth on `shipping.apidojo.app`.",
	},
];

export const serverRecordItems: StorageDisclosureItem[] = [
	{
		name: "Account, session, and verification records",
		purpose:
			"Create and secure user accounts, keep sessions active, and support password-reset or magic-link verification flows.",
		required: "Yes for signed-in features.",
		retention:
			"While the account remains active, plus a limited period where needed for security, abuse prevention, or legal compliance.",
		when: "When you sign up, sign in, reset a password, or use magic-link flows.",
		where:
			"Hosted database records for `user`, `session`, `account`, and `verification`.",
	},
	{
		name: "Signed-in progress and merge-event records",
		purpose:
			"Persist progress across sessions and devices and record how anonymous local progress was merged into an account.",
		required: "Yes for server-backed progress.",
		retention:
			"While the account remains active, subject to deletion-request handling and operational exceptions.",
		when: "When a signed-in user syncs progress or when anonymous local progress is merged into an account.",
		where:
			"Hosted database records for `user_progress`, `practice_seeds` and `progress_merge_events`.",
	},
	{
		name: "Subscriptions, entitlements, and billing events",
		purpose:
			"Reflect plan status, enable or disable paid capabilities, and keep an audit trail for billing operations.",
		required: "Yes for paid features.",
		retention:
			"As needed for contract performance, accounting, tax, fraud prevention, disputes, and legal obligations.",
		when: "When Creem reports subscription or billing webhook events, or when account entitlements are updated.",
		where:
			"Hosted database records for `subscriptions`, `user_entitlements`, and `billing_events`.",
	},
	{
		name: "Transactional email event records",
		purpose:
			"Track delivery, bounce, complaint, and suppression events so account and billing email can be operated safely.",
		required: "Yes for transactional email operations.",
		retention:
			"As needed to troubleshoot delivery, maintain suppression safety, and respond to abuse or support issues.",
		when: "When Resend reports tracked webhook events for transactional email we send.",
		where: "Hosted database records for `email_events`.",
	},
];

export const retentionSummaryItems: RetentionSummaryItem[] = [
	{
		category: "Requests, diagnostics and support",
		retention:
			"Retention depends on provider log windows, how long an incident or request takes to resolve, and any legal record-keeping duties.",
		notes: [
			"Support messages include your contact details and the information you choose to send.",
			"Use the offline tool to avoid page requests during an audit.",
		],
	},
	{
		category: "Anonymous browser progress",
		retention:
			"Stored in your browser until you clear it, reset/import over it, or the browser removes it.",
		notes: [
			"No server-side account is required for this data.",
			"You can clear it immediately through browser storage controls or the settings reset action.",
		],
	},
	{
		category: "Signed-in account and progress data",
		retention:
			"Kept while the account is active and while the service needs it to provide account features.",
		notes: [
			"Deletion requests are handled manually in this phase so we can review linked progress, auth, billing, and support records together.",
			"Session expiry ends access. Account deletion is a separate process. The database is configured for six hours of point-in-time recovery. Logs and other provider backups may have different retention periods.",
		],
	},
	{
		category: "Billing, subscription, and dispute records",
		retention:
			"Kept as long as needed for accounting, tax, fraud prevention, contractual record-keeping, or dispute handling.",
		notes: [
			"New callback records keep event and subscription references, types and processing times. Older records may include more of the original billing notification.",
			"Where deletion is restricted, we will explain the legal or operational basis for retaining the record.",
		],
	},
	{
		category: "Transactional email delivery records",
		retention:
			"Kept as long as needed to operate email safely, investigate delivery problems, and maintain suppression hygiene.",
		notes: [
			"New delivery records can include the recipient, account reference, provider identifier, event type and time. Older records may contain the original email notification. Bounce and complaint records may remain after account closure.",
			"This helps prevent repeated delivery attempts to unsafe or unavailable destinations.",
		],
	},
];

export const consentTriggerItems: ConsentTriggerItem[] = [
	{
		trigger: "Product analytics",
		examples: [
			"Page analytics, product analytics, or attribution tooling that stores identifiers beyond the requested service flow.",
			"Examples include GA4, PostHog analytics mode, Mixpanel, Amplitude, or similar analytics SDKs.",
		],
		whyItChangesThePosition:
			"These tools are not required to deliver the lesson, arena, account, billing, or transactional-email features the user explicitly requested.",
		requiredAction:
			"Add consent controls before enabling them in production, classify the related cookies or storage as optional, and block loading until consent is granted where required.",
	},
	{
		trigger: "Remarketing and ad pixels",
		examples: [
			"Ad conversion pixels, audience syncing, retargeting tags, or affiliate tracking identifiers.",
			"Examples include Meta Pixel, LinkedIn Insight Tag, Google Ads remarketing, or similar ad-tech tags.",
		],
		whyItChangesThePosition:
			"These tools are marketing-oriented rather than strictly necessary to provide the requested service.",
		requiredAction:
			"Ship a consent banner or equivalent consent gate before deployment and keep the tags disabled until the user opts in.",
	},
	{
		trigger: "Personalization storage beyond requested-service functionality",
		examples: [
			"Cross-session preference profiling, personalization experiments, or recommendation state that is not necessary to deliver the current requested feature.",
			"Examples include marketing personalization profiles or non-essential remembered behavior across visits.",
		],
		whyItChangesThePosition:
			"Once storage moves from core service operation into optimization or profiling, it stops fitting the current strictly-necessary stance.",
		requiredAction:
			"Assess the storage as optional, disclose the profiling purpose clearly, and add consent gating before enabling it for production users.",
	},
	{
		trigger: "Session replay or behavioral tooling",
		examples: [
			"Replay tools, heatmaps, scroll tracking, rage-click detection, or similar behavioral observation systems.",
			"Examples include Hotjar, FullStory, LogRocket replay mode, or Microsoft Clarity session capture.",
		],
		whyItChangesThePosition:
			"These tools observe user behavior for optimization or diagnostics rather than providing the core requested learning/account service itself.",
		requiredAction:
			"Introduce consent controls before deployment, keep capture disabled until consent is recorded, and document the behavioral data category explicitly.",
	},
	{
		trigger: "Third-party tracking identifiers",
		examples: [
			"Third-party tags, embedded widgets, or external scripts that set or read identifiers for their own tracking purposes.",
			"Examples include social embeds with tracking cookies, marketing chat widgets, or externally hosted personalization tags.",
		],
		whyItChangesThePosition:
			"Third-party identifiers create tracking exposure beyond the first-party, strictly necessary storage currently disclosed for auth and requested-service functionality.",
		requiredAction:
			"Block the third-party identifier until consent exists, update the disclosure pages, and re-check whether a consent banner becomes mandatory before launch.",
	},
];
