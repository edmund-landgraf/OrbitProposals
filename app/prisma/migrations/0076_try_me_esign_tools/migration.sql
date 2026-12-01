-- Hosted signing tools (unw_send_esign, unw_get_esign_status, unw_cancel_esign) must appear
-- in a Try me plan. The sandbox has no contract, so each call is refused.

INSERT INTO "try_me_task_call" ("task_id", "seq", "tool_name", "arguments", "capture", "expect", "note") VALUES
  ('7d0f0007-0000-4000-8000-000000000003', 160, 'unw_send_esign', '{"contractId":"{zeroId}"}', '{}', 'refused', 'Send a hosted signature request (no such contract)'),
  ('7d0f0007-0000-4000-8000-000000000003', 161, 'unw_get_esign_status', '{"contractId":"{zeroId}"}', '{}', 'refused', 'Read hosted signature status (no such contract)'),
  ('7d0f0007-0000-4000-8000-000000000003', 162, 'unw_cancel_esign', '{"contractId":"{zeroId}"}', '{}', 'refused', 'Cancel a hosted signature request (no such contract)')
ON CONFLICT DO NOTHING;

INSERT INTO "try_me_exercise_tool" ("exercise_code", "tool_name") VALUES
  ('contract', 'unw_send_esign'),
  ('contract', 'unw_get_esign_status'),
  ('contract', 'unw_cancel_esign')
ON CONFLICT DO NOTHING;
