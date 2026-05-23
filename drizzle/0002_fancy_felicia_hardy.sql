DROP INDEX `accounts_archived_at_idx`;--> statement-breakpoint
DROP INDEX `accounts_type_idx`;--> statement-breakpoint
ALTER TABLE `accounts` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `accounts` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `accounts_user_archived_at_idx` ON `accounts` (`user_id`,`archived_at`);--> statement-breakpoint
CREATE INDEX `accounts_user_type_idx` ON `accounts` (`user_id`,`type`);--> statement-breakpoint
DROP INDEX `balance_account_as_of_idx`;--> statement-breakpoint
ALTER TABLE `balance_snapshots` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `balance_snapshots` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `balance_user_account_as_of_idx` ON `balance_snapshots` (`user_id`,`account_id`,`as_of`);--> statement-breakpoint
DROP INDEX `categories_parent_idx`;--> statement-breakpoint
DROP INDEX `categories_nature_idx`;--> statement-breakpoint
ALTER TABLE `categories` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `categories` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `categories_user_parent_idx` ON `categories` (`user_id`,`parent_id`);--> statement-breakpoint
CREATE INDEX `categories_user_nature_idx` ON `categories` (`user_id`,`nature`);--> statement-breakpoint
DROP INDEX `tags_name_unique`;--> statement-breakpoint
ALTER TABLE `tags` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `tags` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `tags_user_name_unique` ON `tags` (`user_id`,`name`);--> statement-breakpoint
DROP INDEX `tx_tags_tag_idx`;--> statement-breakpoint
ALTER TABLE `transaction_tags` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `transaction_tags` SET `user_id` = (SELECT `user_id` FROM `transactions` WHERE `transactions`.`id` = `transaction_tags`.`transaction_id`) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `tx_tags_user_tag_idx` ON `transaction_tags` (`user_id`,`tag_id`);--> statement-breakpoint
DROP INDEX `tx_occurred_at_idx`;--> statement-breakpoint
DROP INDEX `tx_account_occurred_at_idx`;--> statement-breakpoint
DROP INDEX `tx_category_occurred_at_idx`;--> statement-breakpoint
DROP INDEX `tx_kind_occurred_at_idx`;--> statement-breakpoint
DROP INDEX `tx_sync_status_idx`;--> statement-breakpoint
ALTER TABLE `transactions` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `transactions` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `tx_user_occurred_at_idx` ON `transactions` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `tx_user_account_occurred_at_idx` ON `transactions` (`user_id`,`account_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `tx_user_category_occurred_at_idx` ON `transactions` (`user_id`,`category_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `tx_user_kind_occurred_at_idx` ON `transactions` (`user_id`,`kind`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `tx_user_sync_status_idx` ON `transactions` (`user_id`,`sync_status`);--> statement-breakpoint
ALTER TABLE `debts` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `debts` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `debts_user_closed_idx` ON `debts` (`user_id`,`closed_at`);--> statement-breakpoint
ALTER TABLE `installments` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `installments` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `installments_user_completed_idx` ON `installments` (`user_id`,`completed_at`);--> statement-breakpoint
ALTER TABLE `recurring_rules` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `recurring_rules` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `recurring_rules_user_paused_idx` ON `recurring_rules` (`user_id`,`paused_at`);--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
UPDATE `subscriptions` SET `user_id` = (SELECT `id` FROM `users` WHERE `role` = 'admin' ORDER BY `created_at` LIMIT 1) WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE INDEX `subscriptions_user_canceled_idx` ON `subscriptions` (`user_id`,`canceled_at`);
