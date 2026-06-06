-- Add new trigger types to the enum
ALTER TYPE trigger_kind ADD VALUE 'tag_added' BEFORE 'birthday';
ALTER TYPE trigger_kind ADD VALUE 'tag_removed' BEFORE 'birthday';
ALTER TYPE trigger_kind ADD VALUE 'member_joined' BEFORE 'birthday';
ALTER TYPE trigger_kind ADD VALUE 'custom' BEFORE 'birthday';

-- Add trigger_condition column to store tag names or custom conditions
ALTER TABLE automations ADD COLUMN IF NOT EXISTS trigger_condition VARCHAR(255);

-- Add WhatsApp to channel_kind enum
ALTER TYPE channel_kind ADD VALUE 'whatsapp' AFTER 'telegram';
