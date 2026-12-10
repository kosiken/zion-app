// Bundled starter content — shown until the Zion Admin dashboard has published
// content (and whenever the phone is offline with nothing cached yet).

import type { DevotionalItem, EventItem, SermonItem, UpdateItem, VerseItem } from "../types";

export const seedDevotionals: DevotionalItem[] = [
  {
    date: "", // empty date = "evergreen"; app rotates these by day-of-year
    title: "The God Who Sees You",
    verse: "You are the God who sees me.",
    reference: "Genesis 16:13",
    body:
      "Before Hagar had a plan, a provision, or a path forward, she had a Person. In the wilderness — unseen by everyone else — she was seen by God.\n\nYou may feel overlooked today. Unnoticed in the crowd, unthanked in the work, unseen in the waiting. But heaven is not blind to you. The same God who found a runaway maidservant by a spring in the desert knows exactly where you are, and exactly what you carry.\n\nYou are not a number to God. You are known, named, and seen.",
    prayer:
      "Father, thank You that I am never hidden from Your love. Open my eyes to see the One who sees me. Amen.",
    confession:
      "I am seen, known, and loved by God. I am never overlooked, never forgotten. The eyes of the Lord are upon me for good.",
  },
  {
    date: "",
    title: "Strength for the Small Hours",
    verse: "He gives power to the faint.",
    reference: "Isaiah 40:29",
    body:
      "Not everyone gets tired in the spotlight. Most of us get tired in the small hours — the unseen routines, the quiet obedience, the showing up when no one claps.\n\nGod's strength is not reserved for the mountaintop. He gives power to the faint and increases the strength of the weak. His grace meets you exactly where your own effort ends.\n\nDon't despise the day of small things. The God who multiplies loaves can multiply the little strength you bring Him.",
    prayer:
      "Lord, I bring You my tiredness. Exchange my weakness for Your strength today. Amen.",
    confession:
      "I am strong in the Lord and in the power of His might. When I am weak, then I am strong, for His grace is my sufficiency.",
  },
  {
    date: "",
    title: "Rooted, Not Rushed",
    verse: "He is like a tree planted by streams of water.",
    reference: "Psalm 1:3",
    body:
      "A tree does not hurry, yet it does not stop growing. Its secret is not speed — it is roots. Planted by the water, it draws from a source deeper than the weather.\n\nIn a world addicted to fast, God is forming you slow and deep. The fruit people see in due season is the overflow of roots no one sees.\n\nStay planted. Keep drawing from Him. The harvest will come.",
    prayer:
      "Father, root me deep in You. Let my life bear fruit in its season. Amen.",
    confession:
      "I am planted by the rivers of living water. My roots go deep in Christ, and I bear fruit in my season. I will not be moved.",
  },
  {
    date: "",
    title: "Grace Runs to You",
    verse: "While he was still a long way off...",
    reference: "Luke 15:20",
    body:
      "The father saw him a long way off — which means he was watching. And when he saw him, he ran. In a culture where dignified men did not run, this father hitched up his robe and sprinted toward a son who smelled of failure.\n\nThat is the heart of God toward you. You don't have to clean yourself up before you come. Grace is already running in your direction.\n\nTurn toward home. You will not meet a frown; you will meet an embrace.",
    prayer:
      "Thank You, Father, that You run to meet me. I turn my heart toward home today. Amen.",
    confession:
      "I am a child of a running Father. His grace meets me before I deserve it. I am welcomed, embraced, and brought home.",
  },
  {
    date: "",
    title: "The Fire That Doesn't Consume",
    verse: "The bush was on fire, but it did not burn up.",
    reference: "Exodus 3:2",
    body:
      "God revealed Himself in a fire that burned without destroying. The presence of God is like that — it sets you ablaze without burning you out.\n\nSo much of what we chase leaves us depleted. But the fire of God restores even as it refines. You can carry His presence and not be consumed.\n\nStand on holy ground today. Let Him burn in you.",
    prayer:
      "Holy Spirit, set me ablaze with a fire that restores. Let me burn for You and not burn out. Amen.",
    confession:
      "I carry the fire of God and I am not consumed. His presence restores me as it refines me. I burn for Him and I do not burn out.",
  },
  {
    date: "",
    title: "Known Before You Were Formed",
    verse: "Before I formed you in the womb I knew you.",
    reference: "Jeremiah 1:5",
    body:
      "Your existence is not an accident and your assignment is not an afterthought. Before your first breath, God had already written your name into His purposes.\n\nWhen the enemy whispers that you are too small, too late, or too unqualified, remember: the One who knew you before you were formed is the One who calls you now.\n\nYou are not auditioning for God's attention. You already have it.",
    prayer:
      "Lord, thank You for knowing me and calling me. Help me walk in the purpose You wrote before my first day. Amen.",
    confession:
      "I was known by God before I was formed. My life is no accident and my assignment is no afterthought. I am called and I am chosen.",
  },
  {
    date: "",
    title: "Peace That Guards",
    verse: "The peace of God will guard your hearts.",
    reference: "Philippians 4:7",
    body:
      "Paul doesn't say the peace of God will explain everything. He says it will guard you. Peace is not the absence of storms; it is a sentry posted at the door of your heart when the storms come.\n\nYou don't have to understand it to receive it. Bring the thing that's stealing your sleep to God in prayer, and let a peace that surpasses understanding stand watch over you.",
    prayer:
      "Father, I hand You what I've been carrying. Let Your peace guard my heart and mind in Christ. Amen.",
    confession:
      "The peace of God guards my heart and mind in Christ Jesus. I refuse anxiety. I rest in Him, for He cares for me.",
  },
];

export const seedVerses: VerseItem[] = [
  { text: "I can do all things through Christ who strengthens me.", reference: "Philippians 4:13" },
  { text: "The Lord is my shepherd; I shall not want.", reference: "Psalm 23:1" },
  { text: "Be strong and courageous. Do not be afraid; the Lord your God goes with you.", reference: "Deuteronomy 31:6" },
  { text: "Come to me, all who are weary, and I will give you rest.", reference: "Matthew 11:28" },
  { text: "Those who hope in the Lord will renew their strength.", reference: "Isaiah 40:31" },
  { text: "The joy of the Lord is your strength.", reference: "Nehemiah 8:10" },
  { text: "Cast all your anxiety on him because he cares for you.", reference: "1 Peter 5:7" },
  { text: "Trust in the Lord with all your heart.", reference: "Proverbs 3:5" },
  { text: "The name of the Lord is a strong tower; the righteous run to it and are safe.", reference: "Proverbs 18:10" },
  { text: "Weeping may stay for the night, but rejoicing comes in the morning.", reference: "Psalm 30:5" },
  { text: "He who began a good work in you will carry it on to completion.", reference: "Philippians 1:6" },
  { text: "In all things God works for the good of those who love him.", reference: "Romans 8:28" },
  { text: "Greater is He who is in you than he who is in the world.", reference: "1 John 4:4" },
  { text: "The Lord will fight for you; you need only to be still.", reference: "Exodus 14:14" },
  { text: "My grace is sufficient for you, for my power is made perfect in weakness.", reference: "2 Corinthians 12:9" },
  { text: "Let everything that has breath praise the Lord.", reference: "Psalm 150:6" },
  { text: "Seek first the kingdom of God, and all these things will be added to you.", reference: "Matthew 6:33" },
  { text: "Your word is a lamp to my feet and a light to my path.", reference: "Psalm 119:105" },
  { text: "Be still, and know that I am God.", reference: "Psalm 46:10" },
  { text: "The steadfast love of the Lord never ceases; his mercies are new every morning.", reference: "Lamentations 3:22-23" },
];

export const seedUpdates: UpdateItem[] = [
  {
    date: "2026-10-18",
    title: "Anniversary — Zion at One",
    category: "Anniversary",
    body:
      "We are celebrating one year of God's faithfulness! Join us as Zion turns one — a season of thanksgiving for all He has done and holy anticipation for all He is about to do. Come and celebrate with the family.",
    image: "",
  },
  {
    date: "2026-10-15",
    title: "Sunday Momentum: Holy Hunger",
    category: "Teaching",
    body:
      "This month we are cultivating the kind of hunger Heaven cannot ignore. Join us Sunday at 9:00 AM as we prepare the ground of our hearts for everything God is about to do.",
    image: "",
  },
  {
    date: "2026-10-12",
    title: "Welcome to the Zion app!",
    category: "Announcement",
    body:
      "You can now carry the house in your pocket — daily devotionals, sermons, prayer reminders, and a community of consistency. Invite a friend and grow together.",
    image: "",
  },
];

export const seedSermons: SermonItem[] = [
  {
    title: "The Anointing",
    series: "The Anointing",
    speaker: "Pastor Ayo Shobowale",
    date: "2026-09-20",
    youtube: "https://www.youtube.com/@ZionTCOG",
    spotify: "https://open.spotify.com/show/6Ov6dNTGsauCgIBumdnMWH",
    apple: "https://podcasts.apple.com/ng/podcast/zion-the-city-of-god/id6783227639",
    thumb: "",
  },
  {
    title: "The Science of Revival",
    series: "Sunday Service",
    speaker: "Pastor Ayo Shobowale",
    date: "2026-08-30",
    youtube: "https://www.youtube.com/@ZionTCOG",
    spotify: "https://open.spotify.com/show/6Ov6dNTGsauCgIBumdnMWH",
    apple: "https://podcasts.apple.com/ng/podcast/zion-the-city-of-god/id6783227639",
    thumb: "",
  },
  {
    title: "Sons of Righteousness III",
    series: "All Men's Meeting",
    speaker: "Pastor Ayo Shobowale",
    date: "2026-08-16",
    youtube: "https://www.youtube.com/@ZionTCOG",
    spotify: "https://open.spotify.com/show/6Ov6dNTGsauCgIBumdnMWH",
    apple: "https://podcasts.apple.com/ng/podcast/zion-the-city-of-god/id6783227639",
    thumb: "",
  },
];

// Events — posted from the dashboard. Starter list is the anniversary record.
export const seedEvents: EventItem[] = [
  {
    title: "Zion at One — Anniversary",
    date: "2026-10-25",
    endDate: "",
    time: "9:00 AM",
    location: "Zion HQ, Opebi, Ikeja",
    description: "One year of God's faithfulness. Thanksgiving, worship and holy anticipation for all He is about to do.",
    image: "",
    link: "",
  },
];
