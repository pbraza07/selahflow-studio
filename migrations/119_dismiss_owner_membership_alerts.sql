ALTER TABLE membership_requests ADD COLUMN owner_dismissed_at timestamptz;
ALTER TABLE membership_card_updates ADD COLUMN owner_dismissed_at timestamptz;
