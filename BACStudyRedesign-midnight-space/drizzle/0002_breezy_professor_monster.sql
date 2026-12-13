CREATE TABLE `my_space_announcements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`body` text NOT NULL,
	`imageUrl` text,
	`publishedAtMs` bigint NOT NULL,
	`publishedBy` int NOT NULL,
	CONSTRAINT `my_space_announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `my_space_books` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`storageKey` varchar(1024) NOT NULL,
	`url` text NOT NULL,
	`mimeType` varchar(255) NOT NULL,
	`size` int NOT NULL,
	`publishedAtMs` bigint NOT NULL,
	`publishedBy` int NOT NULL,
	CONSTRAINT `my_space_books_id` PRIMARY KEY(`id`)
);
