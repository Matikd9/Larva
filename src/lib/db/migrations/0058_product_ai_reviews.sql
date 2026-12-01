CREATE TABLE `product_ai_reviews` (
	`barcode` text PRIMARY KEY NOT NULL,
	`input_hash` text NOT NULL,
	`review_json` text NOT NULL,
	`model` text NOT NULL,
	`created_by` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
