-- Custom SQL migration file, put your code below! --

-- The notes from the Word confirmation and the Word voucher
UPDATE settings SET
  booking_notes = E'Your booking is confirmed against the payment we received.\nA change to the plan, vehicle, hotel or travel dates depends on availability and on our terms.\nPlease keep this confirmation. The balance is payable as we agreed.',
  voucher_notes = E'Please show this voucher and a valid photo ID when you check in.\nCheck-in and check-out follow the hotel''s own policy.\nAnything extra, such as meals, room service, the minibar or personal expenses, is paid to the hotel by the guest, unless it is written above.'
WHERE id = 1 AND booking_notes = '' AND voucher_notes = '';
