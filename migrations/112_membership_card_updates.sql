CREATE TABLE membership_card_updates (
 id TEXT PRIMARY KEY,
 business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 membership_id TEXT NOT NULL REFERENCES customer_memberships(id) ON DELETE CASCADE,
 stripe_session_id TEXT NOT NULL UNIQUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 completed_at TIMESTAMPTZ,
 owner_read_at TIMESTAMPTZ,
 retired_at TIMESTAMPTZ
);
CREATE INDEX membership_card_updates_membership ON membership_card_updates(membership_id,created_at DESC);
CREATE INDEX membership_card_updates_inbox ON membership_card_updates(business_id,completed_at DESC) WHERE completed_at IS NOT NULL;
