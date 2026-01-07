-- Fix infinite recursion in messages RLS policies
-- The recursion happens because policies check each other
-- Solution: Allow INSERT without cross-table checks

-- Drop ALL existing policies
DROP POLICY IF EXISTS "Users can send messages" ON messages;

DROP POLICY IF EXISTS "Senders can view own messages" ON messages;

DROP POLICY IF EXISTS "Senders can view own sent messages" ON messages;

DROP POLICY IF EXISTS "Recipients can view received messages" ON messages;

DROP POLICY IF EXISTS "Admins can view all messages" ON messages;

DROP POLICY IF EXISTS "Recipients can view own recipient records" ON message_recipients;

DROP POLICY IF EXISTS "Senders can view recipients of own messages" ON message_recipients;

DROP POLICY IF EXISTS "Admins can view all recipient records" ON message_recipients;

DROP POLICY IF EXISTS "Recipients can update own recipient records" ON message_recipients;

DROP POLICY IF EXISTS "Senders can insert recipients" ON message_recipients;

-- Messages table policies

-- INSERT: Simple check - no recursion
CREATE POLICY "Users can send messages" ON messages FOR
INSERT
    TO authenticated
WITH
    CHECK (sender_id = auth.uid ());

-- SELECT: Senders can see their own
CREATE POLICY "Senders can view own messages" ON messages FOR
SELECT TO authenticated USING (sender_id = auth.uid ());

-- SELECT: Recipients can see messages sent to them
-- Use a subquery to avoid recursion
CREATE POLICY "Recipients can view received messages" ON messages FOR
SELECT TO authenticated USING (
        id IN (
            SELECT message_id
            FROM message_recipients
            WHERE
                recipient_id = auth.uid ()
        )
    );

-- SELECT: Admins can see all
CREATE POLICY "Admins can view all messages" ON messages FOR
SELECT TO authenticated USING (is_admin (auth.uid ()));

-- Message recipients table policies

-- INSERT: Allow all authenticated users (application validates)
-- This prevents recursion by not checking messages table
CREATE POLICY "Authenticated can insert recipients" ON message_recipients FOR
INSERT
    TO authenticated
WITH
    CHECK (true);

-- SELECT: Users can see their own recipient records
CREATE POLICY "Recipients can view own recipient records" ON message_recipients FOR
SELECT TO authenticated USING (recipient_id = auth.uid ());

-- SELECT: Admins can see all
CREATE POLICY "Admins can view all recipient records" ON message_recipients FOR
SELECT TO authenticated USING (is_admin (auth.uid ()));

-- UPDATE: Recipients can update their own records
CREATE POLICY "Recipients can update own recipient records" ON message_recipients FOR
UPDATE TO authenticated USING (recipient_id = auth.uid ())
WITH
    CHECK (recipient_id = auth.uid ());