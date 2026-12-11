CREATE TABLE `app_meta` (
	`key` varchar(64) NOT NULL,
	`value` text,
	CONSTRAINT `app_meta_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token` varchar(40) NOT NULL,
	`printId` varchar(64) NOT NULL,
	`printTitle` varchar(160) NOT NULL,
	`size` varchar(16) NOT NULL,
	`material` varchar(16) NOT NULL,
	`frame` varchar(24) NOT NULL,
	`priceCents` int NOT NULL,
	`editionNo` int NOT NULL,
	`status` enum('received','printing','shipped','cancelled') NOT NULL DEFAULT 'received',
	`name` varchar(120) NOT NULL,
	`email` varchar(320) NOT NULL,
	`phone` varchar(32),
	`address1` varchar(160) NOT NULL,
	`address2` varchar(160),
	`city` varchar(80) NOT NULL,
	`state` varchar(2) NOT NULL,
	`zip` varchar(10) NOT NULL,
	`note` text,
	`trackingCarrier` varchar(24),
	`trackingNumber` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`printingAt` timestamp,
	`shippedAt` timestamp,
	`cancelledAt` timestamp,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `print_settings` (
	`printId` varchar(64) NOT NULL,
	`available` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `print_settings_printId` PRIMARY KEY(`printId`)
);
--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `orders_print_idx` ON `orders` (`printId`);