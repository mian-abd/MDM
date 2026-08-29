ALTER TABLE `sessions` ADD `current_step_id` text DEFAULT 'hook' NOT NULL;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `revision` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `audience_mode` text DEFAULT 'child_safe' NOT NULL;
--> statement-breakpoint
ALTER TABLE `sessions` ADD `accessibility_json` text DEFAULT '{}' NOT NULL;
--> statement-breakpoint
CREATE TABLE `decision_telemetry` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`quest_version` text NOT NULL,
	`step_id` text NOT NULL,
	`model_manifest_id` text NOT NULL,
	`confidence_bucket` text NOT NULL,
	`hint_level` integer NOT NULL,
	`fallback_reason` text,
	`provider_class` text NOT NULL,
	`authorized_tools_json` text NOT NULL,
	`denied_tools_json` text NOT NULL,
	`latency_bucket` text NOT NULL,
	`created_at` text NOT NULL
);
