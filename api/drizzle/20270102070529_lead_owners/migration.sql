-- Custom SQL migration file, put your code below! --

-- Sales no longer see a lead that nobody has. A lead with a quote is already somebody's work,
-- so it goes to the person who made the newest quote. The others wait for an admin.
UPDATE enquiries SET assigned_to = newest.created_by
FROM (
  SELECT DISTINCT ON (enquiry_id) enquiry_id, created_by
  FROM quotes
  ORDER BY enquiry_id, created_at DESC
) AS newest
WHERE newest.enquiry_id = enquiries.id AND enquiries.assigned_to IS NULL;
