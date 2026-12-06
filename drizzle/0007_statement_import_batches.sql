CREATE TABLE `statement_import_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_name` text NOT NULL,
	`created_at` text NOT NULL,
	`imported_count` integer NOT NULL,
	`undone_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `statement_import_batches_user_created_at_idx` ON `statement_import_batches` (`user_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `transactions` ADD `import_batch_id` text REFERENCES statement_import_batches(id);--> statement-breakpoint
CREATE INDEX `tx_import_batch_idx` ON `transactions` (`import_batch_id`);