-- ============================================================
-- Net-Learning — starter curriculum seed (Phase 1)
-- Idempotent: safe to run more than once.
-- ============================================================

insert into public.modules (id, title, what_is_it, why_we_need_it, how_it_works, difficulty_level, order_index)
values
(
  '00000000-0000-4000-8000-000000000001',
  'What Is a Network?',
  'A network is two or more computers connected together so they can share things — files, messages, printers, or internet access. If you have ever sent a photo to a friend over Wi-Fi, you have already used a network.

In one sentence: a network is a group of devices that agreed to talk to each other.',
  'Think of a network like the mail system inside a large apartment building. Before networks, sharing a file meant walking to another room and copying it onto a disk. With a network, a device can simply drop a letter into another device''s mailbox — instantly, no matter where it sits.

Networks turn lonely, isolated computers into a team. Every app you love — messaging, video calls, cloud gaming — exists because devices can talk to each other.',
  'Devices on a network agree on shared rules (called protocols) and connect through cables or radio waves. Each device gets a way to identify itself, like a name on a mailbox, and messages are split into small envelopes, addressed, and delivered.

A basic network needs three things:

Devices (computers, phones, printers), a medium (Wi-Fi or cable), and rules (protocols) that everyone follows.

Start by spotting the network around you right now: your router, your phone, your laptop — all quietly talking to each other.',
  'beginner',
  1
),
(
  '00000000-0000-4000-8000-000000000002',
  'IP Addresses: The Home Addresses of Devices',
  'An IP address is a unique number assigned to every device on a network, for example 192.168.1.24. It works exactly like a house address: it tells the network precisely where a message should be delivered.

IPv4 looks like four numbers separated by dots. The newer IPv6 looks longer, like 2001:db8::1, because we ran out of IPv4 addresses.',
  'Imagine a postal worker trying to deliver a letter with no address written on it — impossible, right? Without IP addresses, the network would have no idea which device asked for a webpage or which device should receive a photo.

The address is what makes delivery possible: for your laptop, for your phone, and for the server holding your favorite video.',
  'When a device joins a network, it asks for an IP address — usually from your router, which acts like the local post office. This happens automatically via DHCP.

When you visit a website, your device sends a request stamped with its own IP address, and the server replies stamped with its own. Routers read these stamps hop by hop and forward the message closer to its destination, like postal sorting centers.

Most home devices use private addresses (192.168.x.x) inside your home, and your router swaps in a public address when traffic heads out to the internet — a trick called NAT.',
  'beginner',
  2
),
(
  '00000000-0000-4000-8000-000000000003',
  'Packets: How Data Travels',
  'A packet is a small chunk of data with a label attached. The label says where the packet came from, where it is going, and which piece of the whole message it is.

Your 500 MB video file does not travel as one giant blob — it travels as thousands of tiny packets that all know how to find their way back together.',
  'Sending a huge file as one piece would be like mailing an entire sofa in a single box: expensive, fragile, and it would clog the whole road.

Packets break data into boxes that fit on any road. Because pieces are small, many conversations can share the same cable at the same time without jamming the traffic — exactly like many cars sharing a highway.',
  'Your device chops the data into packets, numbers them, and sends them out. Routers forward each packet independently — different packets of the same message may even travel different routes.

At the destination, the numbers reassemble everything in order, and any missing piece is requested again.

Watch for three things: the header (the label with addresses), the payload (your actual data), and the fact that packets from two different videos can interleave on the same cable and still arrive perfectly intact.',
  'beginner',
  3
),
(
  '00000000-0000-4000-8000-000000000004',
  'Routers & Switches: The Traffic Directors',
  'A switch connects devices inside one network and delivers frames to exactly the right device using MAC addresses. A router connects different networks together and forwards packets between them using IP addresses.

Simple rule: switches move traffic inside a neighborhood, routers move traffic between neighborhoods.',
  'Picture an office building. The switch is the internal mailroom — it knows which desk is which and hand-delivers internal letters only to the right person. The router is the front desk that sends mail out to the city and receives deliveries from outside.

You need both: one to organize traffic inside, and one to connect you to the outside world.',
  'When a device wants to talk to another device on the same network, the switch reads the destination MAC address and sends the frame only to that port — nobody else''s traffic is disturbed.

When the destination lives on a different network, like a website, the device hands the packet to the default gateway — the router. The router consults its routing table, picks the best next hop, and keeps forwarding until the packet reaches its network.

Each hop is a decision point, like a series of traffic officers passing the parcel along the way.',
  'intermediate',
  4
),
(
  '00000000-0000-4000-8000-000000000005',
  'The OSI Model: Networking''s Seven-Layer Map',
  'The OSI model is a seven-layer diagram that splits network communication into steps — from the physical cable at layer 1 up to the application you use at layer 7.

It is a shared vocabulary, not a real device. Engineers use it to describe exactly where something happened or where something broke.',
  'If your car makes a strange noise, you and the mechanic need shared words — engine, tires, transmission — or you will talk past each other.

The OSI model gives engineers the same shared map for networks. When something fails, saying "it fails at layer 2" instantly tells your colleague whether to check cables, switches, or software.',
  'Each layer adds a header (and sometimes a trailer) to the data — a process called encapsulation. Data flows down from layer 7 to layer 1 on the sender, crosses the medium, and is unpacked back up on the receiver.

The seven layers, top to bottom: 7 Application, 6 Presentation, 5 Session, 4 Transport, 3 Network, 2 Data Link, 1 Physical.

Memory trick: "Please Do Not Throw Sausage Pizza Away."',
  'intermediate',
  5
),
(
  '00000000-0000-4000-8000-000000000006',
  'DNS: The Internet''s Phonebook',
  'DNS (the Domain Name System) translates human-friendly names like example.com into machine-friendly IP addresses like 93.184.216.34.

Every time you type a website name, DNS quietly looks up the number for you.',
  'You remember names, not numbers. Nobody memorizes 93.184.216.34.

DNS is the internet''s phonebook: you look up a name, it returns the number, and your device connects. Without it, you would have to memorize the IP address of every website you visit — and so would every app on your phone.',
  'When you type a URL, your device first asks its configured DNS resolver. If the answer is not already cached, the resolver walks a chain: a root server points to the .com servers, those point to the servers for that exact name, and finally the IP address comes back.

Your device caches (remembers) the answer for a while, so the next visit is instant.

Analogy: asking the front desk for "Room 214" — they look it up in the register once, then remember it every time you ask.',
  'beginner',
  6
)
on conflict (id) do update set
  title = excluded.title,
  what_is_it = excluded.what_is_it,
  why_we_need_it = excluded.why_we_need_it,
  how_it_works = excluded.how_it_works,
  difficulty_level = excluded.difficulty_level,
  order_index = excluded.order_index;

-- ---------- Labs ----------
-- initial_topology_json EXACTLY matches the TypeScript `Topology` type
-- (src/lib/simulator/types.ts): { devices: Device[], links: Link[] }.
-- lab_type: 'guided' | 'sandbox' | 'challenge' (Phase 3B).
insert into public.labs (
  id, module_id, title, initial_topology_json, success_criteria, created_at,
  lab_type, mission, target_source_id, target_destination_id, hints
)
values
(
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000001',
  'Lab 1: First Ping',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch",
      "mac": "02:00:00:00:00:10"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.1.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0b"
    }
  ],
  "links": [
    {
      "id": "l-a-sw",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l-sw-b",
      "source": "switch-1",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Watch the ARP request find PC-B''s address.
Send the ping and see the reply come all the way back.',
  '2026-12-09 14:20:00+00',
  'guided',
  null,
  null,
  null,
  '[]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000102',
  '00000000-0000-4000-8000-000000000004',
  'Lab 2: Cross the Router',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "defaultGateway": "192.168.1.1",
      "mac": "02:00:00:00:00:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch 1",
      "mac": "02:00:00:00:00:10"
    },
    {
      "id": "router-1",
      "kind": "router",
      "name": "Router 1",
      "ip": "192.168.1.1",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:01"
    },
    {
      "id": "router-2",
      "kind": "router",
      "name": "Router 2",
      "ip": "192.168.2.1",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:02"
    },
    {
      "id": "switch-2",
      "kind": "switch",
      "name": "Switch 2",
      "mac": "02:00:00:00:00:20"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.2.20",
      "subnetMask": "255.255.255.0",
      "defaultGateway": "192.168.2.1",
      "mac": "02:00:00:00:00:0b"
    }
  ],
  "links": [
    {
      "id": "l1",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l2",
      "source": "switch-1",
      "target": "router-1"
    },
    {
      "id": "l3",
      "source": "router-1",
      "target": "router-2"
    },
    {
      "id": "l4",
      "source": "router-2",
      "target": "switch-2"
    },
    {
      "id": "l5",
      "source": "switch-2",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Count how many times the MAC addresses change at the routers.
Notice the IP addresses never change.',
  '2026-12-09 14:21:00+00',
  'guided',
  null,
  null,
  null,
  '[]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000103',
  '00000000-0000-4000-8000-000000000003',
  'Lab 3: Find the Broken Cable',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch",
      "mac": "02:00:00:00:00:10"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.1.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0b"
    }
  ],
  "links": [
    {
      "id": "l-a-sw",
      "source": "pc-a",
      "target": "switch-1"
    }
  ]
}'::jsonb,
  'Understand why the packet dropped',
  '2026-12-09 14:22:00+00',
  'guided',
  null,
  null,
  null,
  '[]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000104',
  '00000000-0000-4000-8000-000000000003',
  'Free Build Sandbox',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch 1",
      "mac": "02:00:00:00:00:cc"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.1.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:00:0b"
    }
  ],
  "links": [
    {
      "id": "l-a",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l-b",
      "source": "switch-1",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Add at least 2 devices to the canvas.
Connect them with a cable by dragging between handles.
Open a device and set its IP address.
Send a ping from one PC to another and read the narration.',
  '2026-12-09 14:23:00+00',
  'sandbox',
  null,
  null,
  null,
  '[]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000301',
  '00000000-0000-4000-8000-000000000002',
  'Challenge 1: The Wrong IP',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:01:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch 1",
      "mac": "02:00:00:00:01:10"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "10.0.0.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:01:0b"
    }
  ],
  "links": [
    {
      "id": "l-a",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l-b",
      "source": "switch-1",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Make PC-A and PC-B talk to each other on the same network.',
  '2026-12-09 14:30:00+00',
  'challenge',
  'PC-A can''t reach PC-B, even though they''re plugged into the same switch. Find what''s wrong and fix it so the ping works.',
  'pc-a',
  'pc-b',
  '["Hint 1: Look at both IP addresses. Are they on the same network?", "Hint 2: Two computers on the same switch usually need IP addresses that start the same way (like 192.168.1.___).", "Hint 3: PC-B''s IP address is on the wrong network. Try changing it to 192.168.1.20."]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000302',
  '00000000-0000-4000-8000-000000000004',
  'Challenge 2: The Missing Gateway',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:02:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch 1",
      "mac": "02:00:00:00:02:10"
    },
    {
      "id": "router-1",
      "kind": "router",
      "name": "Router 1",
      "ip": "192.168.1.1",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:02:01"
    },
    {
      "id": "switch-2",
      "kind": "switch",
      "name": "Switch 2",
      "mac": "02:00:00:00:02:20"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.2.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:02:0b"
    }
  ],
  "links": [
    {
      "id": "l1",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l2",
      "source": "switch-1",
      "target": "router-1"
    },
    {
      "id": "l3",
      "source": "router-1",
      "target": "switch-2"
    },
    {
      "id": "l4",
      "source": "switch-2",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Give PC-A the router address it needs to reach another network.',
  '2026-12-09 14:31:00+00',
  'challenge',
  'PC-A wants to ping PC-B, but they are on different networks. A router connects the networks — but PC-A doesn''t know how to reach it. Fix the settings so the ping gets through.',
  'pc-a',
  'pc-b',
  '["Hint 1: PC-A and PC-B are on different networks. When that happens, PC-A needs a router to help.", "Hint 2: Open PC-A and look at the \"Default Gateway\" field. Is it empty?", "Hint 3: The router''s address on PC-A''s side is 192.168.1.1. Type that into PC-A''s Default Gateway."]'::jsonb
),
(
  '00000000-0000-4000-8000-000000000303',
  '00000000-0000-4000-8000-000000000004',
  'Challenge 3: The Unplugged Cable',
  '{
  "devices": [
    {
      "id": "pc-a",
      "kind": "pc",
      "name": "PC-A",
      "ip": "192.168.1.10",
      "subnetMask": "255.255.255.0",
      "defaultGateway": "192.168.1.1",
      "mac": "02:00:00:00:03:0a"
    },
    {
      "id": "switch-1",
      "kind": "switch",
      "name": "Switch 1",
      "mac": "02:00:00:00:03:10"
    },
    {
      "id": "router-1",
      "kind": "router",
      "name": "Router 1",
      "ip": "192.168.1.1",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:03:01"
    },
    {
      "id": "switch-2",
      "kind": "switch",
      "name": "Switch 2",
      "mac": "02:00:00:00:03:20"
    },
    {
      "id": "pc-b",
      "kind": "pc",
      "name": "PC-B",
      "ip": "192.168.2.20",
      "subnetMask": "255.255.255.0",
      "mac": "02:00:00:00:03:0b"
    }
  ],
  "links": [
    {
      "id": "l1",
      "source": "pc-a",
      "target": "switch-1"
    },
    {
      "id": "l3",
      "source": "router-1",
      "target": "switch-2"
    },
    {
      "id": "l4",
      "source": "switch-2",
      "target": "pc-b"
    }
  ]
}'::jsonb,
  'Connect the missing cable so the ping can travel through the router.',
  '2026-12-09 14:32:00+00',
  'challenge',
  'Everything looks set up correctly, but the ping still can''t get through. Something is missing between the devices. Find it and fix it.',
  'pc-a',
  'pc-b',
  '["Hint 1: The IP addresses and gateway look right. What about the cables?", "Hint 2: Follow the path from PC-A to PC-B. Is there a gap anywhere?", "Hint 3: The switch on PC-A''s side is not connected to the router. Drag a cable from Switch 1 to Router 1 to connect them."]'::jsonb
)
on conflict (id) do update set
  module_id = excluded.module_id,
  title = excluded.title,
  initial_topology_json = excluded.initial_topology_json,
  success_criteria = excluded.success_criteria,
  created_at = excluded.created_at,
  lab_type = excluded.lab_type,
  mission = excluded.mission,
  target_source_id = excluded.target_source_id,
  target_destination_id = excluded.target_destination_id,
  hints = excluded.hints;

-- ---------- Glossary ----------
insert into public.glossary_terms (id, term, definition, example, order_index)
values
('00000000-0000-4000-8000-000000000201', 'Network', 'Two or more devices connected so they can share information.', 'Your phone and laptop talking over home Wi-Fi form a network.', 1),
('00000000-0000-4000-8000-000000000202', 'IP Address', 'A unique number that identifies a device on a network, like a home address for mail.', '192.168.1.24 is the address your laptop might use at home.', 2),
('00000000-0000-4000-8000-000000000203', 'Packet', 'A small labeled chunk of data that travels across a network and is reassembled at the destination.', 'A photo you send is split into many packets and put back together on the other side.', 3),
('00000000-0000-4000-8000-000000000204', 'Router', 'A device that connects different networks and forwards packets toward their destination.', 'Your home router connects your devices to your internet provider.', 4),
('00000000-0000-4000-8000-000000000205', 'Switch', 'A device that connects devices inside one network and sends frames only to the intended recipient.', 'An office switch delivers print jobs to the right computer.', 5),
('00000000-0000-4000-8000-000000000206', 'MAC Address', 'A permanent hardware ID burned into every network card.', 'Two laptops can share a network but always keep their own MAC addresses.', 6),
('00000000-0000-4000-8000-000000000207', 'DNS', 'The system that turns website names into IP addresses so you do not have to memorize numbers.', 'Typing example.com works because DNS looks up its IP for you.', 7),
('00000000-0000-4000-8000-000000000208', 'DHCP', 'The service that automatically hands out IP addresses to devices that join a network.', 'Your phone gets 192.168.1.30 the moment it connects to Wi-Fi.', 8),
('00000000-0000-4000-8000-000000000209', 'Protocol', 'An agreed set of rules that devices follow to communicate.', 'TCP guarantees delivery; HTTP defines how web pages are requested.', 9),
('00000000-0000-4000-8000-000000000210', 'Bandwidth', 'The maximum amount of data a connection can move per second.', 'A 100 Mbps line can move about 100 megabits every second.', 10),
('00000000-0000-4000-8000-000000000211', 'Latency', 'How long a message takes to travel somewhere and come back, usually in milliseconds.', 'A 20 ms ping means your action reaches the game server in 20 ms.', 11),
('00000000-0000-4000-8000-000000000212', 'Firewall', 'A gatekeeper that filters network traffic by rules — allowing what is safe and blocking the rest.', 'A firewall can block all inbound traffic except your web server.', 12),
('00000000-0000-4000-8000-000000000213', 'Subnet', 'A smaller network carved out of a bigger one so traffic stays organized.', 'Separating office Wi-Fi guests from staff devices uses subnets.', 13),
('00000000-0000-4000-8000-000000000214', 'Server', 'A computer that provides data or services to other devices on demand.', 'When you stream a video, a server sends the packets to you.', 14)
on conflict (id) do update set
  term = excluded.term,
  definition = excluded.definition,
  example = excluded.example,
  order_index = excluded.order_index;
