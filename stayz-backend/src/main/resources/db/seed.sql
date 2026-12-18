-- ========================================================
-- Stayz Database Seed Script (INSERT Blocks Only)
-- ========================================================
-- Run this script once on an initialized empty `stayz` MySQL
-- schema (after Hibernate creates the tables on backend boot).
--
-- Contains ordered INSERT blocks across 15 tables:
--   1.  users                 (8 users: 1 Admin, 3 Hosts, 4 Guests)
--   2.  host_applications     (3 Approved, 1 Pending, 1 Declined)
--   3.  amenities             (18 amenities with Lucide icons)
--   4.  accommodations        (14 stays: 13 Published, 1 Draft)
--   5.  accommodation_amenity (listing <-> amenity links)
--   6.  photos                (42 curated photos)
--   7.  availabilities        (OPEN & BLOCKED periods)
--   8.  bookings              (13 bookings across all statuses & fees)
--   9.  payments              (11 Stripe payment records)
--   10. reviews               (8 bidirectional reviews)
--   11. compensation_coupons  (1 Used, 1 Active 10% apology promo)
--   12. wishlists             (3 wishlists)
--   13. wishlist_items        (9 saved items)
--   14. notifications         (10 notifications)
--   15. reports               (3 moderation reports)
--
-- Default Password for ALL accounts: Password123!
-- BCrypt Hash: $2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.
-- ========================================================

-- --------------------------------------------------------
-- 1. USERS (8 Users: 1 Admin, 3 Hosts, 4 Guests)
-- --------------------------------------------------------
INSERT INTO users (
    id, first_name, last_name, email, password, phone,
    role, account_status, avatar_url, bio,
    location, occupation, languages,
    identity_document_url, id_document_type, terms_accepted, terms_accepted_at,
    registration_date
) VALUES
-- 1. System Admin
(
    1, 'Admin', 'Stayz', 'admin@stayz.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 5 22 00 00 00', 'ADMIN', 'ACTIVE',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face',
    'System Administrator overseeing the Stayz vacation rental platform.',
    'Casablanca, Morocco', 'Platform Administrator', 'English, French, Arabic',
    NULL, NULL, FALSE, NULL,
    DATE_SUB(NOW(), INTERVAL 180 DAY)
),
-- 2. Host 1 - Amine (Marrakesh & Casablanca)
(
    2, 'Amine', 'El Hauari', 'amine@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 61 11 22 33', 'HOST', 'ACTIVE',
    'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=400&fit=crop&auto=format',
    'Architect and passionate host sharing Moroccan design, authentic riads, and sunlit villas.',
    'Marrakesh, Morocco', 'Architect & Interior Designer', 'Arabic, French, English',
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80',
    'NATIONAL_ID', TRUE, DATE_SUB(NOW(), INTERVAL 145 DAY),
    DATE_SUB(NOW(), INTERVAL 150 DAY)
),
-- 3. Host 2 - Mohamed (Fes, Rabat, Tangier & Chefchaouen)
(
    3, 'Mohamed', 'Alami', 'mohamed@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 62 33 44 55', 'HOST', 'ACTIVE',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face',
    'Heritage conservator born in Fes, dedicated to peaceful stays and authentic cultural hospitality.',
    'Fes, Morocco', 'Art Historian & Tour Guide', 'Arabic, French, Spanish',
    'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80',
    'PASSPORT', TRUE, DATE_SUB(NOW(), INTERVAL 135 DAY),
    DATE_SUB(NOW(), INTERVAL 140 DAY)
),
-- 4. Host 3 - Sophia (Paris, Madrid & Taghazout)
(
    4, 'Sophia', 'Laurent', 'sophia@stayz.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+33 6 12 34 56 78', 'HOST', 'ACTIVE',
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop&crop=face',
    'Hospitality professional managing boutique apartments across Europe and Morocco’s Atlantic surf coast.',
    'Paris, France', 'Hospitality Director', 'French, English, Spanish',
    'https://images.unsplash.com/photo-1586281380117-5a60ae2050cc?auto=format&fit=crop&w=900&q=80',
    'PASSPORT', TRUE, DATE_SUB(NOW(), INTERVAL 115 DAY),
    DATE_SUB(NOW(), INTERVAL 120 DAY)
),
-- 5. Guest 1 - Ayman (Active Traveler with Completed, Pending, Confirmed-Unpaid & Apology Promo)
(
    5, 'Ayman', 'El Ouazzani', 'ayman@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 63 55 66 77', 'GUEST', 'ACTIVE',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&h=400&fit=crop&crop=face',
    'Software engineer and digital nomad exploring inspiring architecture and coastal surf spots.',
    'Rabat, Morocco', 'Software Engineer', 'Arabic, English, French',
    NULL, NULL, FALSE, NULL,
    DATE_SUB(NOW(), INTERVAL 90 DAY)
),
-- 6. Guest 2 - Assel (Culture & Photography Enthusiast)
(
    6, 'Assel', 'Benali', 'assel@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 64 77 88 99', 'GUEST', 'ACTIVE',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop&crop=face',
    'Travel photographer looking for walkable neighborhoods, rooftop terraces, and local cuisine.',
    'Casablanca, Morocco', 'Travel Photographer', 'Arabic, French, English',
    NULL, NULL, FALSE, NULL,
    DATE_SUB(NOW(), INTERVAL 80 DAY)
),
-- 7. Guest 3 - Karim (Has a PENDING Host Application for Admin Review)
(
    7, 'Karim', 'Bennani', 'karim@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 65 88 99 00', 'GUEST', 'ACTIVE',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face',
    'Boutique property owner in Tangier excited to welcome guests on Stayz.',
    'Tangier, Morocco', 'Real Estate Consultant', 'Arabic, French, Spanish',
    NULL, NULL, FALSE, NULL,
    DATE_SUB(NOW(), INTERVAL 15 DAY)
),
-- 8. Guest 4 - Salma (Has a DECLINED Host Application ready to re-submit)
(
    8, 'Salma', 'Tazi', 'salma@gmail.com',
    '$2a$10$OCDjswawkeJtRQ1i3bWpleQfL2bWvP9EE1HMilJwHlzbbYjjI4CZ.',
    '+212 6 66 12 23 34', 'GUEST', 'ACTIVE',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&h=400&fit=crop&crop=face',
    'Interior stylist restoring traditional courtyard homes in Marrakesh.',
    'Marrakesh, Morocco', 'Interior Stylist', 'Arabic, French, English',
    NULL, NULL, FALSE, NULL,
    DATE_SUB(NOW(), INTERVAL 20 DAY)
);

-- --------------------------------------------------------
-- 2. HOST APPLICATIONS (3 Approved, 1 Pending, 1 Declined)
-- --------------------------------------------------------
INSERT INTO host_applications (
    id, user_id, identity_document_url, document_type, accept_terms,
    status, rejection_reason, creation_date, reviewed_at, reviewed_by_id
) VALUES
(
    1, 2,
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80',
    'NATIONAL_ID', TRUE, 'APPROVED', NULL,
    DATE_SUB(NOW(), INTERVAL 146 DAY), DATE_SUB(NOW(), INTERVAL 145 DAY), 1
),
(
    2, 3,
    'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80',
    'PASSPORT', TRUE, 'APPROVED', NULL,
    DATE_SUB(NOW(), INTERVAL 136 DAY), DATE_SUB(NOW(), INTERVAL 135 DAY), 1
),
(
    3, 4,
    'https://images.unsplash.com/photo-1586281380117-5a60ae2050cc?auto=format&fit=crop&w=900&q=80',
    'PASSPORT', TRUE, 'APPROVED', NULL,
    DATE_SUB(NOW(), INTERVAL 116 DAY), DATE_SUB(NOW(), INTERVAL 115 DAY), 1
),
(
    4, 7,
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80',
    'DRIVERS_LICENSE', TRUE, 'PENDING', NULL,
    DATE_SUB(NOW(), INTERVAL 2 DAY), NULL, NULL
),
(
    5, 8,
    'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80',
    'NATIONAL_ID', TRUE, 'REJECTED',
    'Identity document is blurry, cut off, or illegible: Please upload a clearer, uncropped photo showing all four corners.',
    DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY), 1
);

-- --------------------------------------------------------
-- 3. AMENITIES (18 Amenities with Lucide Icon Names)
--    Icons strictly match AMENITY_ICON_OPTIONS in amenity-icon.tsx
-- --------------------------------------------------------
INSERT INTO amenities (id, name, icon) VALUES
(1, 'Fast WiFi', 'Wifi'),
(2, 'Private Pool', 'Waves'),
(3, 'Air Conditioning', 'Wind'),
(4, 'Equipped Kitchen', 'Utensils'),
(5, 'Free Parking', 'Car'),
(6, 'Mountain View', 'Mountain'),
(7, 'Beach & Sea View', 'Umbrella'),
(8, 'Terrace / Balcony', 'Sun'),
(9, 'Dedicated Workspace', 'Laptop'),
(10, 'Jacuzzi / Hot Tub', 'Bath'),
(11, 'Traditional Hammam', 'Droplets'),
(12, 'EV Charger', 'Plug'),
(13, 'Smart TV & Streaming', 'Tv'),
(14, 'Washer', 'WashingMachine'),
(15, 'Coffee Maker', 'Coffee'),
(16, 'Fireplace / Heating', 'Flame'),
(17, '24/7 Security', 'ShieldCheck'),
(18, 'Baby Crib', 'Baby');

-- --------------------------------------------------------
-- 4. ACCOMMODATIONS (14 Stays: 13 Published, 1 Draft)
--    City names match Nominatim Accept-Language: en (e.g. Marrakesh)
-- --------------------------------------------------------
INSERT INTO accommodations (
    id, host_id, title, description, property_type, space_type,
    address, city, postal_code, country, latitude, longitude,
    max_capacity, bedrooms, beds, bathrooms, price_per_night,
    availability_window, advance_notice_days, instant_book,
    pets_allowed, smoking_allowed, events_allowed,
    check_in_time, check_out_time, additional_rules,
    cancellation_policy, non_refundable_option_enabled,
    min_nights, max_nights, publication_status, creation_date
) VALUES
-- 1. Marrakesh - Luxury Atlas Villa
(
    1, 2,
    'Luxury Atlas Villa with Heated Pool & Hammam',
    'Spectacular modern villa offering unobstructed panoramic views of the Atlas Mountains, private heated infinity pool, landscaped olive gardens, and cedarwood hammam.',
    'VILLA', 'ENTIRE_PLACE',
    'Route de l''Ourika Km 14', 'Marrakesh', '40000', 'Morocco', 31.523000, -7.989000,
    8, 4, 5, 4.5, 380.00,
    'MONTHS_12', 1, TRUE,
    TRUE, FALSE, TRUE,
    '15:00', '11:00', 'Small private gatherings permitted with prior notice. No glassware inside the pool deck.',
    'MODERATE', TRUE,
    2, 30, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 120 DAY)
),
-- 2. Marrakesh - Chic Studio in Gueliz
(
    2, 2,
    'Chic Designer Studio in Central Gueliz',
    'Bright sun-drenched studio apartment in trendy Gueliz, steps from contemporary art galleries, specialty coffee shops, Carré Eden, and dining.',
    'STUDIO', 'ENTIRE_PLACE',
    '24 Avenue Mohammed V', 'Marrakesh', '40010', 'Morocco', 31.634000, -8.012000,
    2, 1, 1, 1.0, 85.00,
    'MONTHS_6', 0, FALSE,
    FALSE, FALSE, FALSE,
    '14:00', '11:00', 'Quiet hours between 10:00 PM and 8:00 AM. Self check-in via concierge desk.',
    'FLEXIBLE', TRUE,
    1, 14, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 110 DAY)
),
-- 3. Fes - Authentic 18th-Century Riad
(
    3, 3,
    'Authentic 18th-Century Riad in Medina',
    'Restored historical riad featuring an open-air courtyard, carved marble fountain, traditional zellij mosaic tilework, and rooftop solarium over the Medina.',
    'HOUSE', 'ENTIRE_PLACE',
    '12 Derb El Miter, Medina', 'Fes', '30000', 'Morocco', 34.062000, -4.978000,
    6, 3, 4, 3.0, 175.00,
    'MONTHS_6', 2, TRUE,
    FALSE, FALSE, FALSE,
    '15:00', '12:00', 'Mint tea welcome on arrival. Kindly remove outdoor shoes on antique Berber rugs.',
    'MODERATE', TRUE,
    2, 21, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 100 DAY)
),
-- 4. Tangier - Seaside Suite Malabata
(
    4, 3,
    'Seaside Suite with Strait of Gibraltar Views',
    'Frontline beach apartment on the Malabata corniche with panoramic Mediterranean views and a sunny wrap-around balcony.',
    'APARTMENT', 'ENTIRE_PLACE',
    'Boulevard Mohammed VI, Malabata', 'Tangier', '90000', 'Morocco', 35.776000, -5.803000,
    4, 2, 2, 2.0, 145.00,
    'MONTHS_6', 1, FALSE,
    FALSE, TRUE, FALSE,
    '15:00', '11:00', 'Smoking is only allowed on the open sea balcony.',
    'FLEXIBLE', FALSE,
    2, 14, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 95 DAY)
),
-- 5. Casablanca - Modern Marina Loft
(
    5, 2,
    'Modern Marina Loft with Ocean Balcony',
    'Designer loft steps from the Casablanca Marina and Hassan II Mosque with floor-to-ceiling windows, fiber internet, and 24/7 concierge security.',
    'APARTMENT', 'ENTIRE_PLACE',
    'Boulevard des Almohades', 'Casablanca', '20000', 'Morocco', 33.606000, -7.625000,
    3, 1, 2, 1.5, 120.00,
    'MONTHS_6', 0, TRUE,
    FALSE, FALSE, FALSE,
    '15:00', '11:00', 'ID/passport registration required at building security desk upon arrival.',
    'FLEXIBLE', TRUE,
    1, 10, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 90 DAY)
),
-- 6. Rabat - Traditional Moorish Villa
(
    6, 3,
    'Traditional Moorish Villa with Orange Garden',
    'Prestigious residence nestled in leafy Souissi with private lap pool, Andalusian courtyard, cedarwood ceilings, and citrus trees.',
    'VILLA', 'ENTIRE_PLACE',
    'Avenue Mohammed VI, Souissi', 'Rabat', '10000', 'Morocco', 33.971600, -6.849800,
    7, 4, 5, 3.5, 260.00,
    'MONTHS_12', 2, FALSE,
    TRUE, FALSE, FALSE,
    '16:00', '11:00', 'Well-behaved pets welcome in the private garden. Please supervise children near the pool.',
    'STRICT', TRUE,
    2, 28, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 85 DAY)
),
-- 7. Taghazout - Boho Oceanfront Surf Penthouse
(
    7, 4,
    'Boho Oceanfront Surf Penthouse',
    'Cliffside surf retreat overlooking Anchor Point break. Includes private sun deck, outdoor rinse shower, surfboard rack, and blazing fiber WiFi.',
    'APARTMENT', 'ENTIRE_PLACE',
    'Anchor Point Coastal Road', 'Taghazout', '80022', 'Morocco', 30.545000, -9.711000,
    4, 2, 3, 2.0, 165.00,
    'MONTHS_6', 1, TRUE,
    TRUE, TRUE, FALSE,
    '14:00', '11:00', 'Please rinse wetsuits and surfboards at the ground-floor outdoor shower.',
    'FLEXIBLE', TRUE,
    2, 21, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 80 DAY)
),
-- 8. Essaouira - Historic Wind & Sea Riad
(
    8, 2,
    'Historic Wind & Sea Riad by the Ramparts',
    'Charming townhouse steps from the historic Skala ramparts and port, offering thuya-wood ceilings, cozy fireplace, and a 360-degree ocean rooftop.',
    'HOUSE', 'ENTIRE_PLACE',
    'Rue Skala, Old Medina', 'Essaouira', '44000', 'Morocco', 31.512500, -9.771000,
    5, 3, 3, 2.5, 150.00,
    'MONTHS_6', 1, TRUE,
    FALSE, FALSE, FALSE,
    '15:00', '11:00', 'Close rooftop shutters when strong Atlantic winds pick up at night.',
    'MODERATE', FALSE,
    2, 15, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 75 DAY)
),
-- 9. Chefchaouen - Blue Pearl Mountain Retreat
(
    9, 3,
    'Blue Pearl Mountain Retreat with Panoramic Terrace',
    'Iconic blue-washed traditional home nestled in the Rif mountain medina, complete with fireplace, cedarwood crafts, and a sunny valley terrace.',
    'HOUSE', 'ENTIRE_PLACE',
    'Derb El Assri, Medina', 'Chefchaouen', '91000', 'Morocco', 35.168800, -5.263600,
    4, 2, 2, 1.5, 95.00,
    'MONTHS_3', 1, FALSE,
    TRUE, FALSE, FALSE,
    '14:00', '11:00', 'Medina streets are pedestrian-only; luggage assistance is available from Bab El Ain.',
    'FLEXIBLE', FALSE,
    1, 10, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 70 DAY)
),
-- 10. Marrakesh - Royal Palm Grove Oasis
(
    10, 2,
    'Royal Palm Grove Oasis with Private Tennis Court',
    'Exclusive private estate in the Palmeraie with five en-suite bedrooms, Olympic-length pool, private clay tennis court, and daily concierge.',
    'VILLA', 'ENTIRE_PLACE',
    'Circuit de la Palmeraie', 'Marrakesh', '40016', 'Morocco', 31.662000, -7.945000,
    10, 5, 7, 5.5, 620.00,
    'MONTHS_12', 3, TRUE,
    TRUE, FALSE, TRUE,
    '16:00', '12:00', 'Private events require advance coordination. Amplified outdoor music ends at midnight.',
    'STRICT', TRUE,
    3, 30, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 65 DAY)
),
-- 11. Paris - Haussmannian Flat in Le Marais
(
    11, 4,
    'Haussmannian Luxury Flat in Le Marais',
    'Classic Parisian 2-bedroom residence featuring herringbone oak parquet, marble fireplaces, molded ceilings, and serene courtyard views.',
    'APARTMENT', 'ENTIRE_PLACE',
    '18 Rue des Francs-Bourgeois', 'Paris', '75004', 'France', 48.857500, 2.359500,
    4, 2, 2, 2.0, 310.00,
    'MONTHS_6', 1, TRUE,
    FALSE, FALSE, FALSE,
    '15:00', '10:00', 'Historic residential building—please respect neighbors with quiet hallways after 10 PM.',
    'MODERATE', TRUE,
    2, 21, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 60 DAY)
),
-- 12. Madrid - Sunlit Gran Via Penthouse
(
    12, 4,
    'Sunlit Gran Vía Penthouse with Skyline Terrace',
    'Contemporary top-floor penthouse overlooking Gran Vía with private wrap-around terrace, espresso bar, and walkable access to Plaza Mayor.',
    'APARTMENT', 'ENTIRE_PLACE',
    'Calle Gran Vía 32', 'Madrid', '28013', 'Spain', 40.420300, -3.704000,
    3, 1, 2, 1.0, 220.00,
    'MONTHS_6', 1, TRUE,
    FALSE, FALSE, FALSE,
    '15:00', '11:00', 'Digital keypad access code is shared 24 hours before check-in.',
    'FLEXIBLE', TRUE,
    2, 14, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 55 DAY)
),
-- 13. Marrakesh - Private Room & UNAVAILABLE_BY_DEFAULT showcase
(
    13, 3,
    'Sunlit Courtyard Suite in Dar El Bacha',
    'Private en-suite wing inside a restored boutique courtyard residence in Dar El Bacha. Ideal for solo travelers or couples seeking quiet Marrakesh charm.',
    'PRIVATE_ROOM', 'PRIVATE_ROOM',
    '7 Derb Sidi Ahmed Soussi', 'Marrakesh', '40000', 'Morocco', 31.631200, -7.991500,
    2, 1, 1, 1.0, 75.00,
    'UNAVAILABLE_BY_DEFAULT', 1, TRUE,
    FALSE, FALSE, FALSE,
    '14:00', '11:00', 'Continental Moroccan breakfast served in the courtyard from 8:30 AM to 10:30 AM.',
    'FLEXIBLE', FALSE,
    1, 10, 'PUBLISHED', DATE_SUB(NOW(), INTERVAL 30 DAY)
),
-- 14. Casablanca - DRAFT listing showcase (Host Dashboard)
(
    14, 2,
    'Minimalist Seafront Residence in Anfa',
    'Newly finished modern residence along Corniche Ain Diab with sunset ocean views, smart climate control, and private underground garage.',
    'APARTMENT', 'ENTIRE_PLACE',
    'Boulevard de l''Océan Atlantique, Anfa', 'Casablanca', '20180', 'Morocco', 33.597500, -7.669500,
    4, 2, 2, 2.0, 190.00,
    'MONTHS_9', 1, FALSE,
    FALSE, FALSE, FALSE,
    '15:00', '11:00', 'No smoking inside the apartment.',
    'MODERATE', FALSE,
    2, 14, 'DRAFT', DATE_SUB(NOW(), INTERVAL 5 DAY)
);

-- --------------------------------------------------------
-- 5. ACCOMMODATION AMENITIES
-- --------------------------------------------------------
INSERT INTO accommodation_amenity (accommodation_id, amenity_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 8), (1, 11), (1, 13), (1, 17),
(2, 1), (2, 3), (2, 4), (2, 8), (2, 9), (2, 13), (2, 15),
(3, 1), (3, 3), (3, 4), (3, 8), (3, 9), (3, 11), (3, 15), (3, 16),
(4, 1), (4, 3), (4, 4), (4, 5), (4, 7), (4, 8), (4, 13), (4, 14),
(5, 1), (5, 3), (5, 4), (5, 5), (5, 7), (5, 9), (5, 13), (5, 17),
(6, 1), (6, 2), (6, 3), (6, 4), (6, 5), (6, 8), (6, 14), (6, 17),
(7, 1), (7, 4), (7, 7), (7, 8), (7, 9), (7, 14), (7, 15),
(8, 1), (8, 4), (8, 7), (8, 8), (8, 10), (8, 16),
(9, 1), (9, 4), (9, 6), (9, 8), (9, 16),
(10, 1), (10, 2), (10, 3), (10, 4), (10, 5), (10, 8), (10, 10), (10, 12), (10, 17),
(11, 1), (11, 3), (11, 4), (11, 9), (11, 13), (11, 14), (11, 15),
(12, 1), (12, 3), (12, 4), (12, 8), (12, 9), (12, 13), (12, 15),
(13, 1), (13, 3), (13, 8), (13, 15),
(14, 1), (14, 3), (14, 4), (14, 5), (14, 7), (14, 17);

-- --------------------------------------------------------
-- 6. PHOTOS (42 Curated Photos = 3 per Accommodation)
-- --------------------------------------------------------
INSERT INTO photos (id, accommodation_id, url, display_order) VALUES
-- 1. Luxury Atlas Villa
(1, 1, 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80', 1),
(2, 1, 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80', 2),
(3, 1, 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80', 3),
-- 2. Studio Gueliz
(4, 2, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80', 1),
(5, 2, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80', 2),
(6, 2, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80', 3),
-- 3. Riad Fes
(7, 3, 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80', 1),
(8, 3, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', 2),
(9, 3, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80', 3),
-- 4. Suite Tangier
(10, 4, 'https://images.unsplash.com/photo-1515263487990-61b07816b324?auto=format&fit=crop&w=1200&q=80', 1),
(11, 4, 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80', 2),
(12, 4, 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80', 3),
-- 5. Marina Loft Casablanca
(13, 5, 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80', 1),
(14, 5, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80', 2),
(15, 5, 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80', 3),
-- 6. Villa Rabat
(16, 6, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', 1),
(17, 6, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80', 2),
(18, 6, 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80', 3),
-- 7. Surf Penthouse Taghazout
(19, 7, 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80', 1),
(20, 7, 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80', 2),
(21, 7, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', 3),
-- 8. Riad Essaouira
(22, 8, 'https://images.unsplash.com/photo-1544984243-ec57ea16fe25?auto=format&fit=crop&w=1200&q=80', 1),
(23, 8, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80', 2),
(24, 8, 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80', 3),
-- 9. House Chefchaouen
(25, 9, 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80', 1),
(26, 9, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80', 2),
(27, 9, 'https://images.unsplash.com/photo-1519643381401-22c77e60520e?auto=format&fit=crop&w=1200&q=80', 3),
-- 10. Palm Grove Oasis
(28, 10, 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80', 1),
(29, 10, 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80', 2),
(30, 10, 'https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?auto=format&fit=crop&w=1200&q=80', 3),
-- 11. Paris Le Marais
(31, 11, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80', 1),
(32, 11, 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80', 2),
(33, 11, 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=1200&q=80', 3),
-- 12. Madrid Gran Via
(34, 12, 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80', 1),
(35, 12, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80', 2),
(36, 12, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80', 3),
-- 13. Courtyard Suite Marrakesh
(37, 13, 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80', 1),
(38, 13, 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80', 2),
(39, 13, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80', 3),
-- 14. Seafront Anfa Draft
(40, 14, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80', 1),
(41, 14, 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80', 2),
(42, 14, 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=80', 3);

-- --------------------------------------------------------
-- 7. AVAILABILITIES (Custom OPEN & BLOCKED Periods)
-- --------------------------------------------------------
INSERT INTO availabilities (
    id, accommodation_id, start_date, end_date, type
) VALUES
-- Open window for Accommodation 13 (UNAVAILABLE_BY_DEFAULT showcase)
(1, 13, DATE_ADD(CURRENT_DATE, INTERVAL 1 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 90 DAY), 'OPEN'),
-- Host-blocked periods (disjoint from all confirmed bookings)
(2, 1, DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 34 DAY), 'BLOCKED'),
(3, 3, DATE_ADD(CURRENT_DATE, INTERVAL 18 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 21 DAY), 'BLOCKED'),
(4, 5, DATE_ADD(CURRENT_DATE, INTERVAL 22 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 25 DAY), 'BLOCKED');

-- --------------------------------------------------------
-- 8. BOOKINGS (13 Stays Across All Lifecycle States & Pricing Rules)
--    10% Platform Fee / 90% Host Payout, 10% Non-Refundable Discount,
--    Guest Breakdowns (adults/children/infants/pets), Cancellation Snapshots
-- --------------------------------------------------------
INSERT INTO bookings (
    id, accommodation_id, guest_id, check_in_date, check_out_date,
    number_of_guests, adults, children, infants, pets,
    total_price, platform_fee, host_payout, discount_amount, coupon_code,
    non_refundable, cancellation_policy, refund_amount, cancellation_reason,
    status, creation_date
) VALUES
-- 1. Past COMPLETED stay (Villa Marrakesh, 4 nights * $380 = $1520, Reviewed)
(
    1, 1, 5,
    DATE_SUB(CURRENT_DATE, INTERVAL 60 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 56 DAY),
    4, 3, 1, 1, 1,
    1520.00, 152.00, 1368.00, 0.00, NULL,
    FALSE, 'MODERATE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 65 DAY)
),
-- 2. Past COMPLETED stay (Studio Marrakesh, 3 nights * $85 * 0.90 Non-Refundable = $229.50, Reviewed)
(
    2, 2, 6,
    DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 42 DAY),
    2, 2, 0, 0, 0,
    229.50, 22.95, 206.55, 0.00, NULL,
    TRUE, 'FLEXIBLE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 50 DAY)
),
-- 3. Past COMPLETED stay (Riad Fes, 3 nights * $175 = $525, Reviewed)
(
    3, 3, 5,
    DATE_SUB(CURRENT_DATE, INTERVAL 35 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 32 DAY),
    3, 2, 1, 0, 0,
    525.00, 52.50, 472.50, 0.00, NULL,
    FALSE, 'MODERATE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 40 DAY)
),
-- 4. Past COMPLETED stay (Suite Tangier, 3 nights * $145 = $435, Reviewed)
(
    4, 4, 6,
    DATE_SUB(CURRENT_DATE, INTERVAL 28 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 25 DAY),
    2, 2, 0, 0, 0,
    435.00, 43.50, 391.50, 0.00, NULL,
    FALSE, 'FLEXIBLE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 30 DAY)
),
-- 5. Past COMPLETED stay (Marina Loft Casablanca, 3 nights * $120 = $360, Reviewed)
(
    5, 5, 5,
    DATE_SUB(CURRENT_DATE, INTERVAL 20 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 17 DAY),
    2, 2, 0, 0, 0,
    360.00, 36.00, 324.00, 0.00, NULL,
    FALSE, 'FLEXIBLE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 25 DAY)
),
-- 6. Past COMPLETED stay (Surf Penthouse Taghazout, 4 nights * $165 = $660, Reviewed)
(
    6, 7, 5,
    DATE_SUB(CURRENT_DATE, INTERVAL 14 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY),
    3, 2, 1, 0, 1,
    660.00, 66.00, 594.00, 0.00, NULL,
    FALSE, 'FLEXIBLE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 18 DAY)
),
-- 7. Past COMPLETED stay (Paris Le Marais, 3 nights * $310 = $930, Reviewed)
(
    7, 11, 6,
    DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 7 DAY),
    2, 2, 0, 1, 0,
    930.00, 93.00, 837.00, 0.00, NULL,
    FALSE, 'MODERATE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 15 DAY)
),
-- 8. Past COMPLETED stay with USED Apology Coupon (Madrid, 3 nights * $220 = $660 - $66 coupon = $594, Platform Fee absorbed, Host Payout $594)
(
    8, 12, 5,
    DATE_SUB(CURRENT_DATE, INTERVAL 6 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 3 DAY),
    2, 2, 0, 0, 0,
    594.00, 0.00, 594.00, 66.00, 'APOLOGY-9X4K2M',
    FALSE, 'FLEXIBLE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 10 DAY)
),
-- 9. Upcoming CONFIRMED & Paid stay (Villa Marrakesh, 4 nights * $380 = $1520)
(
    9, 1, 6,
    DATE_ADD(CURRENT_DATE, INTERVAL 12 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 16 DAY),
    4, 3, 1, 0, 0,
    1520.00, 152.00, 1368.00, 0.00, NULL,
    FALSE, 'MODERATE', NULL, NULL,
    'CONFIRMED', DATE_SUB(NOW(), INTERVAL 2 DAY)
),
-- 10. Upcoming PENDING host approval (Villa Rabat non-instant, 3 nights * $260 = $780)
(
    10, 6, 5,
    DATE_ADD(CURRENT_DATE, INTERVAL 20 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 23 DAY),
    4, 4, 0, 0, 1,
    780.00, 78.00, 702.00, 0.00, NULL,
    FALSE, 'STRICT', NULL, NULL,
    'PENDING', DATE_SUB(NOW(), INTERVAL 1 DAY)
),
-- 11. CANCELLED by Host in Marrakesh (triggers active 10% Apology Coupon + rebooking suggestions)
(
    11, 2, 5,
    DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 8 DAY),
    2, 2, 0, 0, 0,
    255.00, 25.50, 229.50, 0.00, NULL,
    FALSE, 'FLEXIBLE', 255.00,
    'Cancelled by host due to unexpected plumbing maintenance.',
    'CANCELLED', DATE_SUB(NOW(), INTERVAL 3 DAY)
),
-- 12. Upcoming CONFIRMED awaiting guest payment (Suite Tangier non-instant, 2 nights * $145 = $290)
(
    12, 4, 5,
    DATE_ADD(CURRENT_DATE, INTERVAL 26 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 28 DAY),
    2, 2, 0, 0, 0,
    290.00, 29.00, 261.00, 0.00, NULL,
    FALSE, 'FLEXIBLE', NULL, NULL,
    'CONFIRMED', DATE_SUB(NOW(), INTERVAL 12 HOUR)
),
-- 13. Past COMPLETED stay WITHOUT review yet (Essaouira, 3 nights * $150 = $450 — ready to review!)
(
    13, 8, 6,
    DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY),
    2, 2, 0, 0, 0,
    450.00, 45.00, 405.00, 0.00, NULL,
    FALSE, 'MODERATE', NULL, NULL,
    'COMPLETED', DATE_SUB(NOW(), INTERVAL 8 DAY)
);

-- --------------------------------------------------------
-- 9. PAYMENTS (11 Payments for Paid/Refunded Bookings -> Invoices Ready)
-- --------------------------------------------------------
INSERT INTO payments (
    id, booking_id, amount, currency, payment_method, payment_status,
    stripe_payment_intent_id, card_last4, transaction_date
) VALUES
(1,  1,  1520.00, 'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000001', '4242', DATE_SUB(NOW(), INTERVAL 65 DAY)),
(2,  2,  229.50,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000002', '1881', DATE_SUB(NOW(), INTERVAL 50 DAY)),
(3,  3,  525.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000003', '4242', DATE_SUB(NOW(), INTERVAL 40 DAY)),
(4,  4,  435.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000004', '1881', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(5,  5,  360.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000005', '4242', DATE_SUB(NOW(), INTERVAL 25 DAY)),
(6,  6,  660.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000006', '4242', DATE_SUB(NOW(), INTERVAL 18 DAY)),
(7,  7,  930.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000007', '1881', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(8,  8,  594.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000008', '4242', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(9,  9,  1520.00, 'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000009', '1881', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(10, 11, 255.00,  'usd', 'STRIPE_CARD', 'REFUNDED',  'pi_stayz_seed_000011', '4242', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(11, 13, 450.00,  'usd', 'STRIPE_CARD', 'VALIDATED', 'pi_stayz_seed_000013', '1881', DATE_SUB(NOW(), INTERVAL 8 DAY));

-- --------------------------------------------------------
-- 10. REVIEWS (8 Bidirectional Reviews; Booking 13 left unreviewed)
-- --------------------------------------------------------
INSERT INTO reviews (
    id, booking_id, rating, comment, guest_rating, guest_comment, creation_date
) VALUES
(
    1, 1, 5,
    'Breathtaking villa! The heated infinity pool overlooking the Atlas Mountains was out of this world. Amine was an exceptional host with great concierge recommendations.',
    5,
    'Ayman and his family were model guests—respectful of the villa and wonderful communicators.',
    DATE_SUB(NOW(), INTERVAL 55 DAY)
),
(
    2, 2, 5,
    'Super clean and chic studio in central Gueliz. Steps from specialty coffee shops and restaurants, with fast WiFi for remote work.',
    5,
    'Assel was a fantastic guest with clear communication. Welcome back anytime!',
    DATE_SUB(NOW(), INTERVAL 41 DAY)
),
(
    3, 3, 5,
    'Incredible historical architecture! Waking up in the Medina courtyard to fresh mint tea was pure serenity, and the rooftop sunset view is unbeatable.',
    5,
    'Ayman is a warm, thoughtful guest who deeply appreciated our riad heritage.',
    DATE_SUB(NOW(), INTERVAL 31 DAY)
),
(
    4, 4, 4,
    'Mesmerizing views over the Strait of Gibraltar! Spacious and modern flat; the balcony was breezy one evening, otherwise an extraordinary stay.',
    5,
    'Assel left the apartment spotless and coordinated check-in seamlessly.',
    DATE_SUB(NOW(), INTERVAL 24 DAY)
),
(
    5, 5, 5,
    'Top-notch designer loft near the Casablanca Marina. Floor-to-ceiling windows showcase gorgeous Atlantic sunsets.',
    5,
    'Ayman was a stellar guest—highly recommended to any Stayz host.',
    DATE_SUB(NOW(), INTERVAL 16 DAY)
),
(
    6, 6, 5,
    'The ultimate surf getaway in Taghazout! Checking Anchor Point waves from our private terrace every morning was unforgettable.',
    5,
    'Ayman and his group were friendly, tidy, and respectful of house guidelines.',
    DATE_SUB(NOW(), INTERVAL 9 DAY)
),
(
    7, 7, 5,
    'Quintessential Parisian charm in the heart of Le Marais—herringbone floors, bright courtyard, and artisan bakeries around the corner.',
    5,
    'Assel was polite, neat, and a pleasure to host.',
    DATE_SUB(NOW(), INTERVAL 6 DAY)
),
(
    8, 8, 4,
    'Splendid Gran Vía penthouse with a sunlit terrace! Central location made exploring Madrid on foot effortless.',
    5,
    'Ayman was courteous and took great care of the apartment.',
    DATE_SUB(NOW(), INTERVAL 2 DAY)
);

-- --------------------------------------------------------
-- 11. COMPENSATION COUPONS (1 USED, 1 ACTIVE Apology Promo)
-- --------------------------------------------------------
INSERT INTO compensation_coupons (
    id, code, guest_id, source_booking_id, used_booking_id,
    discount_percent, original_city, original_check_in_date, original_check_out_date,
    reason, status, creation_date, expires_at, used_at
) VALUES
(
    1, 'APOLOGY-9X4K2M', 5, NULL, 8,
    10, 'Casablanca',
    DATE_SUB(CURRENT_DATE, INTERVAL 18 DAY), DATE_SUB(CURRENT_DATE, INTERVAL 15 DAY),
    'Stayz Apology Coupon after prior host cancellation',
    'USED', DATE_SUB(NOW(), INTERVAL 22 DAY), DATE_ADD(NOW(), INTERVAL 38 DAY),
    DATE_SUB(NOW(), INTERVAL 10 DAY)
),
(
    2, 'STAYZ-APOLOGY10', 5, 11, NULL,
    10, 'Marrakesh',
    DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY), DATE_ADD(CURRENT_DATE, INTERVAL 8 DAY),
    'Host cancelled reservation in Marrakesh — 10% Stayz apology promo',
    'ACTIVE', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 58 DAY),
    NULL
);

-- --------------------------------------------------------
-- 12. WISHLISTS & WISHLIST ITEMS
-- --------------------------------------------------------
INSERT INTO wishlists (id, user_id, name, creation_date) VALUES
(1, 5, 'Morocco Summer Picks', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(2, 5, 'European City Breaks', DATE_SUB(NOW(), INTERVAL 14 DAY)),
(3, 6, 'Coastal Getaways', DATE_SUB(NOW(), INTERVAL 20 DAY));

INSERT INTO wishlist_items (id, wishlist_id, accommodation_id, creation_date) VALUES
(1, 1, 1,  DATE_SUB(NOW(), INTERVAL 30 DAY)),
(2, 1, 3,  DATE_SUB(NOW(), INTERVAL 28 DAY)),
(3, 1, 7,  DATE_SUB(NOW(), INTERVAL 25 DAY)),
(4, 1, 10, DATE_SUB(NOW(), INTERVAL 15 DAY)),
(5, 2, 11, DATE_SUB(NOW(), INTERVAL 14 DAY)),
(6, 2, 12, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(7, 3, 4,  DATE_SUB(NOW(), INTERVAL 20 DAY)),
(8, 3, 7,  DATE_SUB(NOW(), INTERVAL 19 DAY)),
(9, 3, 8,  DATE_SUB(NOW(), INTERVAL 18 DAY));

-- --------------------------------------------------------
-- 13. NOTIFICATIONS (Unread & Read Alerts for Hosts, Guests & Admin)
-- --------------------------------------------------------
INSERT INTO notifications (
    id, user_id, type, message, link, is_read, creation_date
) VALUES
(
    1, 5, 'BOOKING_CONFIRMED',
    'Mohamed approved your reservation request for "Seaside Suite with Strait of Gibraltar Views". Complete payment to lock in your dates.',
    '/bookings', FALSE, DATE_SUB(NOW(), INTERVAL 12 HOUR)
),
(
    2, 5, 'BOOKING_CANCELLED',
    'Your reservation for "Chic Designer Studio in Central Gueliz" was cancelled by the host. A full $255.00 refund and a 10% apology coupon (STAYZ-APOLOGY10) were issued.',
    '/bookings', FALSE, DATE_SUB(NOW(), INTERVAL 2 DAY)
),
(
    3, 5, 'NEW_REVIEW',
    'Sophia left a guest evaluation following your stay at "Sunlit Gran Vía Penthouse with Skyline Terrace".',
    '/users/5', TRUE, DATE_SUB(NOW(), INTERVAL 2 DAY)
),
(
    4, 3, 'BOOKING_REQUEST',
    'New booking request from Ayman El Ouazzani for "Traditional Moorish Villa with Orange Garden" (3 nights).',
    '/host/6/bookings', FALSE, DATE_SUB(NOW(), INTERVAL 1 DAY)
),
(
    5, 2, 'BOOKING_CONFIRMED',
    'New confirmed booking from Assel Benali at "Luxury Atlas Villa with Heated Pool & Hammam" (4 nights).',
    '/host/1/bookings', FALSE, DATE_SUB(NOW(), INTERVAL 2 DAY)
),
(
    6, 2, 'NEW_REVIEW',
    'Ayman left a 5-star review for "Luxury Atlas Villa with Heated Pool & Hammam".',
    '/accommodations/1', TRUE, DATE_SUB(NOW(), INTERVAL 55 DAY)
),
(
    7, 6, 'NEW_REVIEW',
    'You recently completed your stay at "Historic Wind & Sea Riad by the Ramparts". Share how your trip went!',
    '/bookings', FALSE, DATE_SUB(NOW(), INTERVAL 1 DAY)
),
(
    8, 7, 'HOST_APPLICATION_SUBMITTED',
    'Your host application has been received and is currently under review by Stayz administration.',
    '/settings?tab=hosting', FALSE, DATE_SUB(NOW(), INTERVAL 2 DAY)
),
(
    9, 8, 'HOST_APPLICATION_REJECTED',
    'Your host verification document could not be approved. Please upload a clearer document in Account Settings.',
    '/settings?tab=hosting', FALSE, DATE_SUB(NOW(), INTERVAL 8 DAY)
),
(
    10, 1, 'HOST_APPLICATION_SUBMITTED',
    'Karim Bennani submitted a new host verification application awaiting review.',
    '/admin/host-applications', FALSE, DATE_SUB(NOW(), INTERVAL 2 DAY)
);

-- --------------------------------------------------------
-- 14. MODERATION REPORTS (Admin Moderation Center)
-- --------------------------------------------------------
INSERT INTO reports (
    id, reporter_id, target_type, target_id, reason, status, creation_date
) VALUES
(
    1, 5, 'ACCOMMODATION', 10,
    'Listing description mentions a clay tennis court, which is undergoing resurfacing for two weeks.',
    'OPEN', DATE_SUB(NOW(), INTERVAL 2 DAY)
),
(
    2, 3, 'REVIEW', 4,
    'Host dispute: guest rating mentioned coastal wind weather rather than any issue with the apartment.',
    'OPEN', DATE_SUB(NOW(), INTERVAL 1 DAY)
),
(
    3, 2, 'USER_PROFILE', 6,
    'Inquiry message requested communication outside the Stayz platform; resolved after policy reminder.',
    'RESOLVED', DATE_SUB(NOW(), INTERVAL 5 DAY)
);
