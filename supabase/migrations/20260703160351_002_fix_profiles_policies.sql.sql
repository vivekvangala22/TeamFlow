/*
# Fix profiles table policies for registration flow

1. Purpose
- Add policy for anonymous users to read profiles (needed during signup flow)
- This allows the frontend to verify a user's profile was created

2. Security Changes
- Add SELECT policy for anon role (profiles are not sensitive - name, email, role are visible)
- Keep existing authenticated policies

3. Notes
- The trigger creates profiles automatically on signup
- Email confirmation may be required depending on Supabase settings
*/

-- Add anon read policy so unauthenticated users can verify their profile was created
DROP POLICY IF EXISTS "anon_read_profiles" ON profiles;
CREATE POLICY "anon_read_profiles" ON profiles FOR SELECT
  TO anon, authenticated USING (true);
