CREATE TABLE `generic_food_micros` (
	`generic_food_id` text PRIMARY KEY NOT NULL,
	`micros_json` text NOT NULL,
	`model` text,
	`updated_by` text,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
