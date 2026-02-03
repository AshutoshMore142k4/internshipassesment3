-- Fix the RLS policy for likes INSERT (has wrong condition)
DROP POLICY IF EXISTS "Authenticated users can create likes" ON public.likes;

CREATE POLICY "Authenticated users can create likes" 
ON public.likes 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = likes.user_id 
    AND profiles.user_id = auth.uid()
  )
);

-- Fix the RLS policy for likes DELETE
DROP POLICY IF EXISTS "Users can delete their own likes" ON public.likes;

CREATE POLICY "Users can delete their own likes" 
ON public.likes 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = likes.user_id 
    AND profiles.user_id = auth.uid()
  )
);

-- Drop the FK constraint on profiles.user_id so we can add sample data
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;

-- Add sample users
INSERT INTO public.profiles (id, user_id, username, avatar_url, created_at) VALUES
  ('11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'alice_dev', NULL, now() - interval '30 days'),
  ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'bob_coder', NULL, now() - interval '25 days'),
  ('33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', 'charlie_ui', NULL, now() - interval '20 days'),
  ('44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', 'diana_rust', NULL, now() - interval '15 days'),
  ('55555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555', 'evan_py', NULL, now() - interval '10 days')
ON CONFLICT (id) DO NOTHING;

-- Add sample posts
INSERT INTO public.posts (id, author_id, content, created_at) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Just finished building a new React component library! 🚀 Anyone interested in contributing?', now() - interval '2 hours'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'TIL: TypeScript 5.4 has some amazing new features. The infer keyword improvements are game-changing!', now() - interval '5 hours'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'Hot take: CSS-in-JS is overrated. Tailwind CSS + good component architecture is all you need. Fight me 😄', now() - interval '8 hours'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '44444444-4444-4444-4444-444444444444', 'Been learning Rust for 3 months now. The borrow checker is finally starting to make sense!', now() - interval '12 hours'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '55555555-5555-5555-5555-555555555555', 'Python tip: Use dataclasses for your DTOs. So much cleaner than manually writing __init__ methods!', now() - interval '18 hours')
ON CONFLICT (id) DO NOTHING;

-- Add sample comments (using valid UUID format)
INSERT INTO public.comments (id, post_id, author_id, parent_id, content, created_at) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', NULL, 'This looks awesome! What''s the tech stack?', now() - interval '1 hour'),
  ('c2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'React + TypeScript + Tailwind. All the good stuff!', now() - interval '45 minutes'),
  ('c3333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', NULL, 'The satisfies keyword is my favorite addition!', now() - interval '4 hours'),
  ('c4444444-4444-4444-4444-444444444444', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '44444444-4444-4444-4444-444444444444', NULL, 'Agree 100%! Tailwind is the way to go.', now() - interval '7 hours'),
  ('c5555555-5555-5555-5555-555555555555', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '55555555-5555-5555-5555-555555555555', NULL, 'Styled-components has its place though...', now() - interval '6 hours'),
  ('c6666666-6666-6666-6666-666666666666', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'c5555555-5555-5555-5555-555555555555', 'Fair point! It''s all about trade-offs.', now() - interval '5 hours')
ON CONFLICT (id) DO NOTHING;

-- Add sample likes (within last 24h for leaderboard)
INSERT INTO public.likes (id, user_id, likeable_type, likeable_id, created_at) VALUES
  ('11111111-1111-1111-1111-111111111100', '22222222-2222-2222-2222-222222222222', 'post', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now() - interval '1 hour'),
  ('22222222-2222-2222-2222-222222222200', '33333333-3333-3333-3333-333333333333', 'post', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now() - interval '2 hours'),
  ('33333333-3333-3333-3333-333333333300', '44444444-4444-4444-4444-444444444444', 'post', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now() - interval '3 hours'),
  ('44444444-4444-4444-4444-444444444400', '55555555-5555-5555-5555-555555555555', 'post', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', now() - interval '4 hours'),
  ('55555555-5555-5555-5555-555555555500', '11111111-1111-1111-1111-111111111111', 'post', 'cccccccc-cccc-cccc-cccc-cccccccccccc', now() - interval '5 hours'),
  ('66666666-6666-6666-6666-666666666600', '22222222-2222-2222-2222-222222222222', 'post', 'cccccccc-cccc-cccc-cccc-cccccccccccc', now() - interval '6 hours'),
  ('77777777-7777-7777-7777-777777777700', '11111111-1111-1111-1111-111111111111', 'comment', 'c3333333-3333-3333-3333-333333333333', now() - interval '3 hours'),
  ('88888888-8888-8888-8888-888888888800', '22222222-2222-2222-2222-222222222222', 'comment', 'c4444444-4444-4444-4444-444444444444', now() - interval '5 hours'),
  ('99999999-9999-9999-9999-999999999900', '33333333-3333-3333-3333-333333333333', 'comment', 'c1111111-1111-1111-1111-111111111111', now() - interval '1 hour')
ON CONFLICT (id) DO NOTHING;