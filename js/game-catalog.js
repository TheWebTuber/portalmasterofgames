// Add a game with its Steam app number or a custom cover name and website.
// Artwork lives in images/game-library. A video is an optional PMOG YouTube ID.
// Set steam for entries visible in my Steam library and played for confirmed gameplay.
// Price is the listed edition’s standard access model (Free, Paid or Unavailable), excluding sales and optional purchases.
// Modes can overlap. Use Solo, Co-op and PvP, with an optional modeNote for restrictions.
const gameCatalog = [
  {
    id: "minecraft", price: "Paid", played: true, title: "Minecraft", genre: "Sandbox",
    modes: ["Solo", "Co-op", "PvP"],
    site: "https://www.minecraft.net/en-us", video: "Z_f1LrmqaEA",
    intro: "Build a base, explore caves and survive the night.",
    about: "Start with an empty inventory and a world made of blocks. Gather materials to build a shelter, wire up redstone contraptions or take a portal to the Nether. On a shared server, one tiny house can turn into a whole town."
  },
  {
    id: 3527290, price: "Paid", steam: true, played: true, title: "PEAK", genre: "Adventure", video: "ctzWUrmhWP0",
    modes: ["Solo", "Co-op"],
    intro: "Climb a mountain with friends and try to get everyone to the summit.",
    about: "A plane crash leaves a group of scouts stranded on an island. The only way out is up. Share food, watch your stamina and reach down to pull a friend over a ledge. The mountain changes every day."
  },
  {
    id: "star-rail", price: "Free", played: true, title: "Honkai: Star Rail", aliases: "HSR", genre: "RPG",
    modes: ["Solo"],
    site: "https://hsr.hoyoverse.com/en-us/", video: "7_h0GwKemd8",
    intro: "Ride the Astral Express across worlds in a turn-based RPG.",
    about: "Join the Trailblazers on a journey from a frozen city to a planet of dreams. Build a team of four, break enemy weaknesses and time your ultimates to interrupt the turn order."
  },
  {
    id: 381210, price: "Paid", steam: true, played: true, title: "Dead by Daylight", aliases: "DBD", genre: "Horror", video: "T4YdMaNpJlE",
    modes: ["Co-op", "PvP"], modeNote: "Survivors work together against a player-controlled Killer.",
    intro: "One Killer, four Survivors and a race to open the exit gates.",
    about: "Survivors repair generators, rescue teammates and try to lose the Killer in a chase. On the other side, each Killer has a unique power that changes how the group has to play."
  },
  {
    id: "genshin", price: "Free", played: true, title: "Genshin Impact", genre: "RPG",
    modes: ["Solo", "Co-op", "PvP"], modeNote: "Explore with friends in co-op or challenge them to a card duel.",
    site: "https://genshin.hoyoverse.com/en/", video: "H4L6hNxpo6I",
    intro: "Explore Teyvat and combine elemental powers in battle.",
    about: "The Traveler crosses seven nations in search of a missing sibling. Switch between party members to chain elemental reactions, solve puzzles tucked into the landscape and follow each region’s story."
  },
  {
    id: 1975580, price: "Paid", steam: true, played: true, title: "Wild Woods", genre: "Adventure", video: "VEYkA7SuQYo",
    modes: ["Solo", "Co-op"],
    intro: "Keep a wagon rolling through a forest full of trouble.",
    about: "A crew of tiny cats has a big job. Gather supplies before dark, feed the campfire and defend the wagon when the forest wakes up. At each fork, choose between stocking up and taking a risk for better rewards."
  },
  {
    id: "rocket-league", price: "Free", played: true, title: "Rocket League", genre: "Sports", aliases: "RL rocket leuge",
    modes: ["Solo", "Co-op", "PvP"], modeNote: "Team up against bots or other players, or play offline against bots.",
    site: "https://www.rocketleague.com/en",
    intro: "Play football with rocket-powered cars and a giant ball.",
    about: "A five-minute match starts with a race to the centre circle. Pick up boost, drive up the walls and fly across the pitch for a last-second save. If the ball is still in the air at zero, there’s time for one more goal."
  },
  {
    id: "zzz", price: "Free", played: true, title: "Zenless Zone Zero", genre: "RPG", aliases: "ZZZ",
    modes: ["Solo", "Co-op", "PvP"], modeNote: "Multiplayer is available in arcade minigames. The main story is solo.",
    site: "https://zenless.hoyoverse.com/en-us/",
    intro: "Run a video store and guide Agents through the Hollows.",
    about: "In New Eridu, siblings Belle and Wise lead a double life as the Proxy known as Phaethon. Get to know the city’s factions between missions, then swap between Agents to dodge, stun enemies and chain attacks."
  },
  {
    id: "wuwa", price: "Free", played: true, title: "Wuthering Waves", genre: "RPG", aliases: "WuWa", steam: true,
    modes: ["Solo", "Co-op"], modeNote: "Explore the open world together. Some quests and activities are solo.",
    site: "https://wutheringwaves.kurogames.com/en/",
    intro: "Explore Solaris-3 as Rover and collect Echoes of defeated foes.",
    about: "Rover wakes up with missing memories in a world reshaped by the Lament. Run up cliffs, glide across valleys and build a team of Resonators. Each Echo lets you borrow an ability from a creature you’ve fought."
  },
  {
    id: 641990, price: "Paid", steam: true, played: true, title: "The Escapists 2", genre: "Strategy",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Hide your escape plans behind a spotless prison routine.",
    about: "Make roll call, show up to work and squeeze a little exploring into free time. Each prison is a puzzle with several ways out. Coordinate with friends or try to slip away alone."
  },
  {
    id: 322330, price: "Paid", steam: true, played: true, title: "Don’t Starve Together", genre: "Survival", video: "ZCtdXyVQfkA",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Gather supplies with friends before the fire goes out.",
    about: "Wake up in a strange wilderness where darkness is dangerous and winter comes quickly. Divide the chores between foraging, farming and exploring, then make it back to camp before nightfall."
  },
  {
    id: "fortnite", price: "Free", played: true, title: "Fortnite", genre: "Action",
    modes: ["Solo", "Co-op", "PvP"],
    site: "https://www.fortnite.com/", video: "8P40B9sz3LI",
    intro: "Drop onto the island and stay ahead of the storm.",
    about: "In Battle Royale, everyone starts on the same flying bus. Pick a landing spot, gather gear and adapt as the safe zone shrinks. Build your own cover or play Zero Build and use the terrain."
  },
  {
    id: 1866980, price: "Paid", steam: true, played: true, title: "Worlds of Aria", genre: "RPG", video: "8bSYE24AoIw",
    modes: ["Solo", "Co-op"],
    intro: "Roll the dice and argue over the fate of a fantasy kingdom.",
    about: "Each player takes a role in a narrated tabletop adventure. The party decides how to handle each encounter, but a bad roll or a friend with a secret agenda can send the story down a different path."
  },
  {
    id: 386940, price: "Paid", steam: true, played: true, title: "Ultimate Chicken Horse", genre: "Party", video: "YNfNNA7EM_4",
    modes: ["Co-op", "PvP"],
    intro: "Build an obstacle course you can still finish yourself.",
    about: "Everyone adds a platform, trap or moving part before racing to the flag. If the route is too easy, nobody scores. If it’s too hard, you might be the first to fall into your own trap."
  },
  {
    id: "firered", price: "Paid", played: true, title: "Pokémon FireRed", genre: "RPG",
    modes: ["Solo", "PvP"],
    site: "https://www.pokemon.com/us/pokemon-video-games/pokemon-firered-version-and-pokemon-leafgreen-version", video: "08qLwEHyOPo",
    intro: "Catch a team in Kanto and challenge the Pokémon League.",
    about: "Choose a starter, earn eight Gym Badges and take on the Elite Four. My randomized Nuzlocke adds a twist to the original adventure. Encounters are unpredictable, and a fainted teammate has to retire."
  },
  {
    id: 4252290, price: "Paid", steam: true, played: true, title: "Meowgic", genre: "Adventure",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Cast spells out loud as a team of cat wizards.",
    about: "Your microphone doubles as a spellbook. Explore magical lands with friends, shout spells at monsters and get the loot back to your hot-air balloon before the expedition falls apart."
  },
  {
    id: 438100, price: "Free", steam: true, played: true, title: "VRChat", genre: "Sandbox",
    modes: ["Co-op", "PvP"],
    intro: "Jump between worlds built by other players.",
    about: "Pick an avatar and step through a portal. A quiet hangout, a puzzle map and a stage for a live performance can all be a world apart. You can play on a desktop or in VR."
  },
  {
    id: 2064870, price: "Free", steam: true, played: true, title: "Deceit 2", genre: "Horror",
    modes: ["Co-op", "PvP"], modeNote: "Each faction works together against the others.",
    intro: "Work out who’s lying before the ritual ends.",
    about: "Players trapped together receive hidden roles. The Innocent try to gather clues and escape while the Infected work against them. Every conversation gives the group another reason to trust someone or turn on them."
  },
  {
    id: 674940, price: "Paid", steam: true, played: true, title: "Stick Fight: The Game", genre: "Action",
    modes: ["PvP"],
    intro: "Survive a physics brawl on an arena that won’t sit still.",
    about: "Two to four stick figures face off in tiny arenas. Platforms crumble, new hazards drop in and a perfectly timed jump can turn a losing round into a win."
  },
  {
    id: 4566330, price: "Paid", steam: true, played: true, title: "Sussy Cat", genre: "Party", video: "8t_NOTFWN5U",
    modes: ["Co-op", "PvP"], modeNote: "Work with teammates while trying to spot the opposing players.",
    intro: "Finish your tasks and find the impostors among the cats.",
    about: "A group of cats has missions to complete, but some players are secretly sabotaging the team. Compare stories, watch who disappears and decide whose innocent act is a little too convincing."
  },
  {
    id: 2835570, price: "Paid", steam: true, played: true, title: "Buckshot Roulette", genre: "Horror",
    modes: ["Solo", "PvP"],
    intro: "A tense game of odds across the table from the Dealer.",
    about: "Under the lights of an underground club, you face a masked opponent in a series of short rounds. Limited information and strange items turn each decision into a gamble."
  },
  {
    id: 442070, price: "Paid", steam: true, title: "Drawful 2", genre: "Party",
    modes: ["PvP"],
    intro: "Sketch an odd prompt and fool friends with fake captions.",
    about: "Draw on your phone, then try to explain everyone else’s artwork. Your caption goes into a pile with the real prompt. Earn points when someone picks your answer or when you spot the original."
  },
  {
    id: 663240, price: "Paid", steam: true, played: true, title: "All You Can Eat", genre: "Adventure", video: "75wFXqvfP4w",
    modes: ["Solo"],
    intro: "Save a buffet in a playable black-and-white comic.",
    about: "One customer has stretched a single meal into years of free food. When the diner faces closure, it’s time to venture outside. Each point-and-click decision adds another panel to the comic."
  },
  {
    id: 1111940, price: "Paid", steam: true, played: true, title: "Quiplash 2 InterLASHional", genre: "Party", video: "2uWyC4Vl6KA",
    modes: ["PvP"],
    intro: "Write the funniest answer and win the room’s vote.",
    about: "Two people get the same strange prompt and type their best punchline. Everyone else votes for a favorite. This multilingual edition brings a different set of jokes to each language."
  },
  {
    id: 657730, price: "Unavailable", steam: true, title: "Wolflord: Werewolf Online", genre: "Party",
    modes: ["Co-op", "PvP"], modeNote: "These are the modes from the original Steam listing.",
    intro: "Read the room and uncover the village’s hidden monsters.",
    about: "When night falls, players use their secret abilities. By day, the village compares clues and votes on whom to banish. A convincing story can be just as useful as a special power."
  },
  {
    id: 286160, price: "Paid", steam: true, played: true, title: "Tabletop Simulator", genre: "Simulation", video: "tzkk-hMZTCg",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Bring board games, cards and dice to a shared virtual table.",
    about: "Pull up a chair, deal a hand and move the pieces yourself. The physics sandbox lets friends play classics, try community creations or build a tabletop game from scratch."
  },
  {
    id: 1141120, price: "Paid", played: true, title: "Scarlet Hood and the Wicked Wood", genre: "Adventure", video: "QGqsubpQXQQ",
    modes: ["Solo"],
    intro: "Guide a troupe of Munchkins through a fairy-tale time loop.",
    about: "Scarlet wakes in a magical land with a witch standing in her way. Explore hand-drawn scenes, solve puzzles and carry what you learn into the next version of the same day."
  },
  {
    id: "feud", price: "Free", played: true, title: "Google Feud", genre: "Party",
    modes: ["Solo"],
    site: "https://googlefeud.com/", video: "2jPxLpsb940",
    intro: "Guess how people finish a Google search.",
    about: "Pick a category and read the first few words of a search. Try to reveal the most popular autocomplete suggestions before you run out of guesses. The obvious answer is rarely the funniest one."
  },
  {
    id: 2683150, price: "Paid", steam: true, title: "Ale & Tale Tavern", genre: "Simulation",
    modes: ["Solo", "Co-op"],
    intro: "Run a fantasy inn with friends and explore beyond the bar.",
    about: "Your tavern doubles as a home base for adventures. Fish, grow ingredients and take on quests before heading back to cook dinner for a room full of hungry guests."
  },
  {
    id: 949200, price: "Paid", steam: true, title: "Ambition: A Minuet in Power", genre: "Adventure",
    modes: ["Solo"],
    intro: "Navigate high society in Paris on the eve of revolution.",
    about: "A party invitation can open doors or put you in danger. Choose where to spend your evenings, trade secrets and decide which relationships are worth risking your reputation for."
  },
  {
    id: 945360, price: "Paid", steam: true, title: "Among Us", genre: "Party",
    modes: ["Co-op", "PvP"], modeNote: "Crewmates cooperate against the Impostors.",
    intro: "Finish your tasks and figure out who’s faking theirs.",
    about: "Crewmates split up to keep the ship running while Impostors create chaos. When a meeting starts, compare routes and alibis. An innocent trip through Electrical can suddenly need a very good explanation."
  },
  {
    id: 1086940, price: "Paid", steam: true, title: "Baldur’s Gate 3", genre: "RPG", aliases: "BG3",
    modes: ["Solo", "Co-op"],
    intro: "Gather a party and face a mind flayer parasite in D&D’s Forgotten Realms.",
    about: "A strange power is growing inside your head. Seek a cure with companions who have their own reasons to keep going. Dice rolls shape conversations, and clever use of the environment can change a turn-based encounter."
  },
  {
    id: 3419430, price: "Free", steam: true, title: "Bongo Cat", genre: "Casual",
    modes: ["Solo", "Co-op"],
    intro: "Give your taskbar a tiny, hat-wearing percussionist.",
    about: "Every click or keystroke makes the cat tap along. The taps add up while you work or play, earning little accessories to dress up your desktop companion."
  },
  {
    id: 2567870, price: "Paid", steam: true, title: "Chained Together", genre: "Adventure",
    modes: ["Solo", "Co-op"],
    intro: "Climb out of the underworld while chained to your friends.",
    about: "Moving platforms and narrow ledges are tricky enough alone. With a chain between you, one badly timed jump can pull everyone down. Count down together and use the tension to swing across gaps."
  },
  {
    id: 1903340, price: "Paid", steam: true, title: "Clair Obscur: Expedition 33", genre: "RPG", aliases: "E33",
    modes: ["Solo"],
    intro: "Join an expedition to stop the Paintress before the next Gommage.",
    about: "Every year the Paintress writes a smaller number, and everyone of that age vanishes. Expedition 33 sets out to end the cycle. Pick your actions in turns, then time each dodge and parry as enemies strike."
  },
  {
    id: 939100, price: "Paid", steam: true, title: "Darksburg", genre: "Survival",
    modes: ["Solo", "Co-op"],
    intro: "Escape a medieval town overrun by the undead.",
    about: "Each run rearranges the streets between your party and the exit. Choose survivors with complementary abilities, pick upgrades along the way and stay close enough to help when the horde closes in."
  },
  {
    id: 2870790, price: "Paid", steam: true, played: false, title: "Dumpster Gang", genre: "Sandbox",
    modes: ["Solo", "Co-op"], modeNote: "Play alone or in a group of up to four.",
    intro: "Raid the neighbourhood as a raccoon with an eye for shiny junk.",
    about: "Climb walls, squeeze through vents and turn a quiet street into a raccoon playground. Take on odd jobs alone or split up with friends to grab the loot before the Exterminator catches up."
  },
  {
    id: 4150720, price: "Paid", steam: true, played: false, title: "Drunken Goddess Reflux", genre: "Casual",
    modes: ["Solo"],
    intro: "Face a demon across a bar table with your soul on the line.",
    about: "A supernatural drinking contest starts with a few suspicious glasses. As the night gets stranger, the rules change and new tricks become available. Read your opponent and decide when to take a chance."
  },
  {
    id: 2999030, price: "Paid", steam: true, title: "Exploding Kittens 2", genre: "Party",
    modes: ["Solo", "PvP"],
    intro: "Try to be the last player left in a very unlucky card game.",
    about: "Each turn ends with a draw unless a card lets you change the rules. Peek at the deck, skip your turn or make a friend draw instead. A Defuse card gives you a second chance when a kitten appears."
  },
  {
    id: 3892270, price: "Paid", steam: true, title: "Gamble With Your Friends", genre: "Party",
    modes: ["Solo", "Co-op"],
    intro: "Climb a casino tower with one shared balance and a growing debt.",
    about: "Every player spends from the same pot. Decide together how to tackle each floor, weigh strange offers and watch a teammate’s decision change the fortunes of the whole group."
  },
  {
    id: 3478870, price: "Free", steam: true, title: "GeoGuessr Steam Edition", genre: "Puzzle",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Pinpoint a mystery location using clues from the street.",
    about: "Look closely at the road markings, language on a sign or shape of the landscape. Drop a pin on the map and see how close your guess came to the real spot."
  },
  {
    id: 1568590, price: "Free", steam: true, title: "Goose Goose Duck", genre: "Party",
    modes: ["Co-op", "PvP"],
    intro: "Spot the ducks hiding in a flock of very suspicious geese.",
    about: "The geese are trying to finish their chores. Ducks are trying to stop them, and neutral players have plans of their own. Special roles can turn a perfectly reasonable accusation into a disaster."
  },
  {
    id: 367520, price: "Paid", steam: true, title: "Hollow Knight", genre: "Adventure",
    modes: ["Solo"],
    intro: "Descend beneath Dirtmouth into a forgotten kingdom of bugs.",
    about: "A tiny Knight explores the connected tunnels of Hallownest. Sketch out a map, find charms and learn new ways to move. A gap that once seemed impossible might lead back to a familiar bench."
  },
  {
    id: 1030300, price: "Paid", steam: true, title: "Hollow Knight: Silksong", genre: "Adventure",
    modes: ["Solo"],
    intro: "Follow Hornet on a climb through the kingdom of Pharloom.",
    about: "Captured far from Hallownest, Hornet sets off toward the citadel above. Her acrobatic movement, silk abilities and craftable tools open routes through unfamiliar towns and dangerous caverns."
  },
  {
    id: 477160, price: "Paid", steam: true, title: "Human Fall Flat", genre: "Puzzle",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Solve physics puzzles with a character who can barely stand.",
    about: "Each hand moves independently, turning a simple climb into a little coordination puzzle. Drag objects, swing from ledges or let a friend haul you over the final hurdle in a series of floating dream worlds."
  },
  {
    id: 341800, price: "Paid", steam: true, title: "Keep Talking and Nobody Explodes", genre: "Puzzle",
    modes: ["Co-op"],
    intro: "Race the clock in a co-op puzzle built around communication.",
    about: "One player sees the puzzle while everyone else has the instructions. The group has to describe unfamiliar symbols and agree on what they mean, all while a timer counts down."
  },
  {
    id: 4704690, price: "Paid", steam: true, title: "MECCHA CHAMELEON", genre: "Party",
    modes: ["PvP"],
    intro: "Paint your character to disappear into the scenery.",
    about: "Find a hiding place, match the colours around you and strike a pose. The seekers have to tell the difference between the real scenery and a player pretending to be part of it."
  },
  {
    id: 4954970, price: "Paid", steam: true, title: "No Body No Problem!", genre: "Party",
    modes: ["Co-op", "PvP"],
    intro: "One friend plays detective while the others scramble for an alibi.",
    about: "A group of suspects has a very short time to agree on a story. When the investigator arrives, every awkward pause and contradictory answer gives them another clue."
  },
  {
    id: 2694490, price: "Free", steam: true, title: "Path of Exile 2", genre: "RPG", aliases: "POE2",
    modes: ["Solo", "Co-op"],
    intro: "Build a character and battle through the ruins of Wraeclast.",
    about: "Pick a class and combine skill gems, equipment and a sprawling passive tree to shape how you play. Explore alone or bring a party to face bosses and hunt for gear that changes your build."
  },
  {
    id: 2644470, price: "Paid", steam: true, title: "PICO PARK 2", genre: "Puzzle",
    modes: ["Co-op"],
    intro: "Get every tiny cat to the exit with a single shared key.",
    about: "Two to eight players stack on top of each other, hold switches and time jumps as a group. Each level changes the rules, so the hardest part is often getting everyone to move at once."
  },
  {
    id: 3347910, price: "Paid", steam: true, played: false, title: "Rat Game", genre: "Horror",
    modes: ["Co-op", "PvP"], modeNote: "Team up against a computer-controlled chef or let another player take the role.",
    intro: "Wreck a restaurant as a pack of rats or play the chef trying to stop them.",
    about: "From floor level, a busy restaurant becomes a maze of hiding spots and shortcuts. Split up to cause trouble in different rooms, or take the chef’s side and work out where the next squeak will come from."
  },
  {
    id: 471710, price: "Unavailable", steam: true, title: "Rec Room", genre: "Sandbox",
    modes: ["Co-op", "PvP"], modeNote: "These modes were available before the service closed.",
    intro: "A social playground filled with rooms made by its players.",
    about: "Players could meet in the Rec Center, join a round of dodgeball or build a world with the Maker Pen. The online service closed in June 2026. This entry is part of my collection’s history."
  },
  {
    id: 3171380, price: "Free", steam: true, title: "Shenaniguns", genre: "Action",
    modes: ["Co-op", "PvP"],
    intro: "Compete in a top-down arena where the rules keep changing.",
    about: "Random combinations of items and abilities give each round a different rhythm. Adapt to the next surprise and try to outlast your friends in a crowded arena."
  },
  {
    id: 308600, price: "Free", steam: true, title: "Skillshot City", genre: "Action",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Mix wild abilities in a citywide battle royale.",
    about: "Level up during a match and combine skills as the city descends into chaos. Quick revivals let you jump back into the action and try a new approach."
  },
  {
    id: 1096530, price: "Paid", steam: true, title: "Solasta: Crown of the Magister", genre: "RPG",
    modes: ["Solo", "Co-op"],
    intro: "Create a party of four for a dice-driven fantasy campaign.",
    about: "Take a custom party through the ruins of an ancient empire. Light, height and positioning matter in turn-based encounters, and each adventurer’s background brings a different voice to conversations."
  },
  {
    id: 306130, price: "Paid", steam: true, title: "The Elder Scrolls Online", genre: "RPG", aliases: "ESO",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Explore Tamriel in a shared world of guilds and ancient ruins.",
    about: "Choose a province and follow its local stories at your own pace. Between quests, collect materials for crafting, furnish a home or meet up with other adventurers for a dungeon."
  },
  {
    id: 3238780, price: "Paid", steam: true, title: "The Red Hood: Hunting the Wolf", genre: "Adventure",
    modes: ["Solo"],
    intro: "Take a darker path through Little Red Riding Hood’s forest.",
    about: "Red sets out to confront the wolf herself. Travel through woodland paths and caves, collect supplies and face the fairy-tale creatures standing between her and the end of the hunt."
  },
  {
    id: 1139980, price: "Paid", steam: true, title: "Travellers Rest", genre: "Simulation",
    modes: ["Solo", "Co-op"],
    intro: "Grow the ingredients, brew the drinks and run a cosy tavern.",
    about: "Spend the morning tending crops and preparing recipes before opening the doors. A good evening’s service pays for better equipment, new furniture and more space for guests."
  },
  {
    id: 391540, price: "Paid", steam: true, played: false, title: "Undertale", genre: "RPG",
    modes: ["Solo"],
    intro: "Find your way home through a world of monsters you can befriend.",
    about: "A child falls into the Underground, where every monster has a personality. Dodge patterns of attacks, learn what makes each opponent tick and decide whether to fight or show mercy. The people you meet remember your choices."
  },
  {
    id: 1574820, price: "Paid", steam: true, title: "Until Then", genre: "Adventure",
    modes: ["Solo"],
    intro: "Unravel a mystery through school days and late-night messages.",
    about: "Mark and his friends navigate everyday life in the Philippines as memories start to disagree and people disappear. Explore pixel-art streets, follow conversations and piece together what changed."
  },
  {
    id: 3564740, price: "Free", steam: true, title: "Where Winds Meet", genre: "RPG",
    modes: ["Solo", "Co-op", "PvP"],
    intro: "Trace a young wanderer’s past through a wuxia world.",
    about: "Explore the rivers, villages and busy cities of tenth-century China. Learn martial arts, meet travellers and follow local mysteries while searching for clues to your identity."
  },
  {
    id: 3834090, price: "Paid", steam: true, played: false, title: "YAPYAP", genre: "Horror",
    modes: ["Solo", "Co-op"], modeNote: "Play alone or with up to five friends.",
    intro: "Sneak into a rival wizard’s tower and cause magical mayhem.",
    about: "Your wizard boss wants a certain amount of damage done by morning. Try spells on the furniture, make a mess of the rooms and listen for the creatures patrolling the tower. A noisy spell can bring trouble straight to your door."
  },
  {
    id: 601510, price: "Free", steam: true, title: "Yu-Gi-Oh! Duel Links", genre: "Strategy",
    modes: ["Solo", "PvP"],
    intro: "Duel as familiar anime characters in fast card battles.",
    about: "Unlock characters from different Yu-Gi-Oh! series and build decks around their signature skills. Speed Duels use a smaller field, so every space counts."
  },
  {
    id: 1449850, price: "Free", steam: true, title: "Yu-Gi-Oh! Master Duel", genre: "Strategy",
    modes: ["Solo", "PvP"],
    intro: "Build a deck and test it in full-format Yu-Gi-Oh! duels.",
    about: "Try out card archetypes in solo stories, craft the cards you need and take a deck online. Learn how effects chain together and when to interrupt an opponent’s combo."
  }
];
