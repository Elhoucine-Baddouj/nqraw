CREATE TABLE `student_space_files` (
	`id` varchar(36) NOT NULL,
	`studentId` int NOT NULL,
	`folderId` varchar(36),
	`name` varchar(180) NOT NULL,
	`mimeType` varchar(64) NOT NULL,
	`size` int NOT NULL,
	`storageKey` varchar(1024) NOT NULL,
	`uploadedAtMs` bigint NOT NULL,
	CONSTRAINT `student_space_files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `student_space_folders` (
	`id` varchar(36) NOT NULL,
	`studentId` int NOT NULL,
	`parentId` varchar(36),
	`name` varchar(80) NOT NULL,
	`createdAtMs` bigint NOT NULL,
	CONSTRAINT `student_space_folders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `student_space_files_owner_folder_idx` ON `student_space_files` (`studentId`,`folderId`);--> statement-breakpoint
CREATE INDEX `student_space_folders_owner_parent_idx` ON `student_space_folders` (`studentId`,`parentId`);