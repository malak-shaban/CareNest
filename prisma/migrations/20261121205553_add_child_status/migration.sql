-- AlterTable
ALTER TABLE `children` ADD COLUMN `status` ENUM('active', 'closed') NOT NULL DEFAULT 'active';
