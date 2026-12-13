CREATE TABLE `program_categories` (
	`category` enum('SM','PC','SVT') NOT NULL,
	`version` varchar(36) NOT NULL,
	`zipName` varchar(255) NOT NULL,
	`fileCount` int NOT NULL,
	`totalBytes` int NOT NULL,
	`updatedAtMs` bigint NOT NULL,
	`updatedBy` int NOT NULL,
	CONSTRAINT `program_categories_category` PRIMARY KEY(`category`)
);
--> statement-breakpoint
CREATE TABLE `program_files` (
	`id` int AUTO_INCREMENT NOT NULL,
	`category` enum('SM','PC','SVT') NOT NULL,
	`subject` enum('Math','Physics','SVT','English','Philosophy') NOT NULL,
	`version` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`relativePath` text NOT NULL,
	`storageKey` varchar(1024) NOT NULL,
	`url` text NOT NULL,
	`mimeType` varchar(255) NOT NULL,
	`size` int NOT NULL,
	`sortOrder` int NOT NULL,
	`updatedAtMs` bigint NOT NULL,
	CONSTRAINT `program_files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE INDEX `program_files_category_version_idx` ON `program_files` (`category`,`version`);--> statement-breakpoint
CREATE INDEX `program_files_subject_idx` ON `program_files` (`category`,`subject`);