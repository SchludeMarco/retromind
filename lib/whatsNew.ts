// "Was ist neu?" is fed straight from CHANGELOG.md, so every change that is
// logged there (see CLAUDE.md) shows up in the app without extra work. The
// file is bundled as raw text and parsed here into plain entries.
import changelog from '../CHANGELOG.md?raw';
import { isGerman } from './i18n';

export interface WhatsNewEntry {
  id: string;
  /** "Zeitreise", "Gaming-Edition" … when the title starts with a module name. */
  module?: string;
  title: string;
  date?: string;
  text: string;
  /** true when the English UI shows this entry in German (no translation yet). */
  germanOnly?: boolean;
}

export interface WhatsNewSection {
  /** "Unreleased" or a version number such as "2.0.1". */
  version: string;
  entries: WhatsNewEntry[];
}

const MODULES = ['Zeitreise', 'Gaming-Edition'];

// Entries that only concern the repository, not the app people use.
const HIDDEN_TITLES = /^(Dokumentation|Entwicklung)\b/;

// English versions of the newest entries, keyed by the German bold title
// exactly as it stands in CHANGELOG.md. CHANGELOG.md stays German; entries
// without a translation here appear in German in the English UI, marked
// "German only". Only the newest entries ship (NEWS_IN_APP in vite.config.ts), so
// older translations can go.
const EN: Record<string, { title: string; text: string }> = {
  'RetroMind läuft flüssiger': {
    title: 'RetroMind runs smoother',
    text: 'Until now the slightest tremble of your hand had the whole room drawn anew, and fire, smoke and lamps kept running even where you were not. Both are over: only what you see is drawn. If your phone still can’t keep up, RetroMind takes the effects one step down by itself (from “Full” to “Normal”, then to “Eco”) and tells you so, even if you picked the step yourself. Turn it back up after that, and it stays.',
  },
  'Jedes Antippen ist sofort gespeichert': {
    title: 'Every tap is saved at once',
    text: 'If the phone restarts the app, say because the battery saver kicks in, nothing is lost any more: whatever you tap or type in a question is kept that very moment, not only with the last button. That goes for the stations and shows at the TV, the music and bands before the way to the S’Kneiple, the notes on what you find there, games, the train ride, life questions, the question of the day, the cookbook and feedback. When you come back, you go on where you were. There is also a second copy of everything saved on the device, because the browser writes its storage down only with a delay: memories, high scores and settings survive a sudden end now, too.',
  },
  'Ein roter Faden statt einer Frage zum Start': {
    title: 'A red thread instead of a question at the start',
    text: 'After the start RetroMind no longer asks “What are you into right now?” with twelve topics. You stand right in the living room, and one single thing glows: “Start here”, for example the TV, the radio or the window into the future. Once you have been there the next one glows, up to three little stops in all, shuffled anew for every day and destination. Nothing covers the room, and you can tap something else at any time. You still pick your topic on the card below the room.',
  },
  'Deine Sender, deine Sendungen': {
    title: 'Your stations, your shows',
    text: 'The first time you go to the TV in the Stube, RetroMind asks which stations were on at your place back then (for example Super RTL, RTL II, ProSieben, MTV) and then lists the shows from your childhood and youth. Pick several, add your own or skip. After that your shows are right there at the TV, sorted by station: tap one and its opening titles play; “Zap on” takes you to the next. You are only asked once and can change your choice at the TV.',
  },
  'Dinge am Weg als Aufkleber': {
    title: 'Things on the way as stickers',
    text: 'What appears on the way to the S’Kneiple is now cut out: no frame and no card, only a thick white line around the thing itself. Photos from which nothing can be cut out cleanly appear as a symbol; you see the real photo, and the name, after a tap.',
  },
  'Fundstücke vom Weg merken': {
    title: 'Keep what you find on the way',
    text: 'When something that mattered to you appears on the way to the S’Kneiple, tap it and then “That mattered to me: keep it”. It goes into your memory book with its picture, and you can add what you connect with it. Things you kept carry a heart on the street. You find them all in the photo album in your room under “Found on the way”, where you can also remove them. The pictures on the small cards along the way are no longer cut off at the bottom, either.',
  },
  'Deine Genres, deine Bands': {
    title: 'Your genres, your bands',
    text: 'The first time you leave the house, RetroMind asks what you liked to listen to most in your youth: first the genres (for example emocore, melodic death metal, heavy metal, rock), then the matching bands from those years. Pick several, add your own, or skip. On the way to the S’Kneiple, short clips of songs by exactly these bands play, from the years when you were 12 to 20. You are asked only once and your choice is saved; to change it, tap the boom box that is playing on the street.',
  },
  'Der Soundtrack deiner Jugend auf dem Weg zum S’Kneiple': {
    title: 'The soundtrack of your youth on the way to the S’Kneiple',
    text: 'Three boom boxes now stand along the way, first new, then full of stickers, at the end rusty. Real songs come out of them, different ones every time: first emo (Silverstein and others), by the video shop Slipknot, and shortly before the pub Corey Taylor, Stone Sour and the bands of Christian Älvestam. The speakers jump to the beat. They are 30-second clips; tap the boom box to play the whole song in Spotify or to skip to the next one. Favorite bands from your profile turn up, too. The things from back then now sit higher, so the music bar no longer covers them on a phone.',
  },
  'Echter Regen auf dem Weg zum S’Kneiple': {
    title: 'Real rain on the way to the S’Kneiple',
    text: 'When it rains outside, you now hear a real recording of rain instead of an artificial sound.',
  },
  'Dein Leben am Wegesrand': {
    title: 'Your life along the way',
    text: 'On the way to the pub S’Kneiple, things from back then now appear, different ones every time: first from childhood, then from your youth, and shortly before the pub from grown-up life. What exactly appears is chance; if your year of birth is known, it fits your own years. Tap one to see it large.',
  },
  'Raus in Wind und Wetter': {
    title: 'Out into wind and weather',
    text: 'The front door is now in the side wall. Tap it and you are asked first: “Sure you want out? (Caution: dangerous)”. On “Yes” a gust tears the door open, leaves blow in, and outside the wind takes hold of you, with its sound and a strong vibration. Along the way to the pub S’Kneiple there are now trees whose hanging branches move with the wind you hear. Sometimes it rains, purely by chance. Outside, the light always matches the real time of day, even while the room stays dark, and you can already see it through the panes of the door.',
  },
  'Eine Haustür zwischen Kaminzimmer und Straße': {
    title: 'A front door between the fireside room and the street',
    text: 'To the right of the fireside room there is now a small hallway with coats and a heavy front door. You can no longer just swipe past it: tap the door, hear it open, and you stand outside on the street to the pub S’Kneiple. You get back through the front door outside, with a swipe to the left or with the back button.',
  },
  'Schnelldurchlauf auch bei „Dein Thema“ unten': {
    title: 'The quick tour is at the bottom of “Your topic” too',
    text: 'Right after the start you now see the question and all the topics first. The button for the quick tour is below them.',
  },
  'Schnelldurchlauf steht jetzt unter der Stube': {
    title: 'The quick tour is now below the room',
    text: 'On the start page the room now comes right after the greeting. The button “No time? Take the quick tour!” is now below it.',
  },
  'Eine Straße zum S’Kneiple, die unterwegs alt wird': {
    title: 'A street to the S’Kneiple that grows old on the way',
    text: 'Between the fireside room and the pub S’Kneiple there is now a street. It begins brand-new, with fresh asphalt and a glass front, and ends with cracks, puddles, rubbish and a flickering lamp. You hear it, too: your steps are crisp at first, then they crunch and splash, and birdsong turns into wind and a barking dog. “Iron House” ages along with it, from a clear sound to a wobbly cassette to a crackling radio, until the pub music takes over at the door. On the way the telephone box rings, and you can get chewing gum, kick a can, jump into the puddle, tease the cat and more. On New Year’s Eve rockets go up. The pub’s entrance is run-down now as well: corrugated iron, broken panes, beer crates, cigarette ends and a rusty chain instead of the rope.',
  },
  'Stube und S’Kneiple: Viel mehr Platz': {
    title: 'Much more space in the room and the pub',
    text: 'The room now opens into a fireside room with a flickering fire, a sofa, an armchair and a view into the night. The pub S’Kneiple is much bigger, too: between the counter and the pool table lies a proper taproom with tables, candles, a tiled stove and windows onto the town. On a computer the room reaches almost from edge to edge, and you see far more of it at once. On the phone you simply swipe on into the new rooms.',
  },
  'Auf dem PC nutzt RetroMind jetzt die ganze Breite': {
    title: 'On a computer RetroMind now uses the whole width',
    text: 'On the welcome screen the clock and the car now stand large in the middle, with the time circuits on the left and the music on the right, and the double scroll bar is gone. The topic question shows all twelve topics in two wide rows, and quiz answers lie side by side. The room is wider still, and Present, TV, radio, games, memories, friends, the train ride, the date picker, the quick tour, heroes, Then & Now and the arcade fill the screen. On the phone everything stays as it was.',
  },
  'Stube: Auf dem PC schön breit': {
    title: 'The room is nice and wide on a computer',
    text: 'On a computer the room was only a narrow strip in the middle. Now you see almost the whole room at once, in the pub S’Kneiple, too. On the phone everything stays as it was.',
  },
  'Stube: Alle Bereiche und „Als Nächstes“ im Dunkeln': {
    title: 'All areas and “Next” in the dark',
    text: 'Tap something in the room and it now stays dark there, too: Present, TV, radio, memories, friends and future have dark cards with an edge that shimmers in the colour of the area. The card “Next” is dark inside as well, its green frame keeps glowing. Riddle, habit and poll keep their colourful cards.',
  },
  'Stube: Auch die Seite drumherum bleibt dunkel': {
    title: 'The page around the room stays dark, too',
    text: 'After the start the background around the room jumped to a bright cream. Now the whole home page stays as dark as the start, with a warm shimmer. The greeting, buttons and hints are brighter and glow.',
  },
  'Stube: Es bleibt dunkel': {
    title: 'The room stays dark',
    text: 'After the start the room no longer turns bright all of a sudden. It stays dark at any time of day, while neon, fairy lights, TV and radio glow. The glaring flash at the end of the landing is gone, too. If you like it brighter, tap the ceiling lamp: real daylight, morning, day, evening, night and back to “Dark”.',
  },
  'S’Kneiple: Bestenliste in Kreideschrift': {
    title: 'S’Kneiple: the best players in chalk',
    text: 'The slate behind the pool table is now written by hand in chalk, and not too well: crooked letters, crumbly lines and badly wiped patches. The names in the big view, too.',
  },
  'S’Kneiple: Bestenliste hinter dem Billardtisch': {
    title: 'S’Kneiple: the best players behind the pool table',
    text: 'A slate on the wall behind the pool table now shows the real top five and their wins in a row against the landlord. Tap it to see everyone, with games played, wins, win rate and when they last played (counted from today). There you can also write up your nickname, up to 16 characters. It then shows on the pinball, table football and darts tables, too. The painted tally is gone.',
  },
  'Billard: Freie Sicht auf den Tisch': {
    title: 'Pool: a clear view of the table',
    text: 'Hints such as “Drag the white ball where you like” or “White is down!” now have a line of their own above the table. They used to lie right on the cloth and cover balls and the aiming line.',
  },
  'S’Kneiple: Vor der Tür hörst du die Kneipenmusik': {
    title: 'S’Kneiple: hear the pub music outside the door',
    text: 'When you stand at the pub door, the music from inside now comes through the wood, quiet but easy to hear, and so do the guests. Your own music makes room: it goes quiet, and where RetroMind can’t turn it down, as with the Spotify app on a phone, it stops and carries on once you walk back into the living room. Until now it stayed just as loud there. The way to the door is hard going now, too: the room follows your finger more slowly there, and you hear and feel every heavy step on the floorboards. Going back is as easy as ever.',
  },
  'S’Kneiple: Vor der Tür wird es finster und neblig': {
    title: 'S’Kneiple: dark and foggy outside the door',
    text: 'The closer you get to the pub door, the darker and foggier it becomes, and your music goes very quiet. An old bulb with a loose contact now hangs over the door: it flickers, crackles and sometimes goes out for a moment. A brick pillar with a lit sign and a red rope show where the living room ends, and you hear and feel it when you cross over. While you stand there, the TV, the train and the phone no longer call you away.',
  },
  'S’Kneiple: Die Tür knarzt': {
    title: 'S’Kneiple: the door creaks',
    text: 'Going in, you now hear and feel the handle, the long creak of a real old wooden door, your steps on the floorboards, the bell, and the door falling shut behind you. Walking in takes a moment longer for it. On some phones the door used to stay completely silent. It creaks on the way out, too.',
  },
  'S’Kneiple: Es wird gerülpst': {
    title: 'S’Kneiple: the regulars burp',
    text: 'After a sip, the regulars at the counter now sometimes let one out, with a half-hearted apology, and the others laugh. Tap a guest and every third answer is a burp, and after your own beer it happens to you every other time. Now and then somebody also cracks open a beer can somewhere in the room.',
  },
  'Hobbys von früher, mitten drin statt obendrauf': {
    title: 'Old hobbies, woven in instead of piled on',
    text: 'The topic “Toys” has become “Hobbies”: skateboard, LAN party, mixtapes, slot cars and more to tap, plus six new quiz questions. The card “Lost habit” brings an old hobby to dig out again every third day, the train ride asks about them, and Explore now has “Hobbies & Toys”. There is no extra area for it.',
  },
  'RetroMind ist aufgeräumt und leichter': {
    title: 'RetroMind is tidied up and lighter',
    text: 'The six tiles “More from back then” in the photo album are gone. Travel date and memory book are already in the room, decades and archive were only a preview. “Today, back then” and the family book are now right in the list. The app also no longer loads the old designs, and “What’s new?” shows only the newest 80 entries.',
  },
  'Gaming-Edition: Musikvideos in der Halle': {
    title: 'Gaming edition: music videos in the arcade',
    text: 'At the top right, next to “Play”, “Prizes” and “Advent”, a little TV now glows: “Videos”. One tap and the music video of the song playing starts, nice and large. Below it you pick videos from the 70s to the 2010s, for a certain year too, or more by the same band. The arcade music waits meanwhile. If the song has no video, some from the 80s start right away.',
  },
  'S’Kneiple: Marken von früher, die man sofort erkennt': {
    title: 'S’Kneiple: brands of old you recognize at once',
    text: 'Behind the counter there are now the VW Beetle, Game Boy, Walkman, Atari 2600, Polaroid, C64, Coca-Cola and the Michelin Man, larger, more colorful and with the name on top. Four hang there at a time, and on your next visit the other four. Tap one and the poster unrolls large. The pictures are well-known free ones from Wikimedia Commons.',
  },
  'Live-Nachrichten: Senderliste zum Wechseln': {
    title: 'Live news: a list of channels to switch between',
    text: 'Below the picture you now always find all channels in a list, and a tap switches. The channel you picked stays: if it is not live right now, its newest videos run instead of another channel. “Next” above the picture is new too: it takes you to the next channel, in the big picture as well.',
  },
  'Nur noch ein Feedback-Knopf': {
    title: 'Just one feedback button',
    text: 'The red “Feedback” button at the top, in the quick access, is gone. Send wishes, ideas, praise and criticism with “Give feedback” at the very bottom of the settings.',
  },
  'Musikvideos in der Stube laufen wieder von allein': {
    title: 'Music videos in the room run by themselves again',
    text: 'If you switch eco mode on and off again on the start screen, you now get your full effects back. Until now they stayed off, and the TV under the ceiling with them. Your phone remembers “Run in the room too”, even with data saver on. And if YouTube finds nothing for a moment, the TV soon looks again instead of possibly staying dark for a day.',
  },
  'Bilder zu den Fragen, zum Quiz und zur Damals-Umfrage': {
    title: 'Pictures for the questions, the quiz and the back-then poll',
    text: 'Many answers now carry a little picture: from the Walkman and the VW Beetle to the chopper bike. In the quiz the picture only shows with the solution, so it gives nothing away. “Pictures: Wikimedia Commons” names the authors.',
  },
  'Schnelldurchlauf gleich nach dem Start': {
    title: 'Quick tour right after the start',
    text: 'If you are short on time, you now find the quick tour right above the question “What are you into right now?” too, as soon as you have arrived.',
  },
  'Keine Zeit? Der Schnelldurchlauf': {
    title: 'No time? The quick tour',
    text: 'A new button at the top of the start page takes you through all of RetroMind in about a minute: the camera flies through the room from thing to thing, with one sentence each. Tap, swipe or “Next” goes on, “Try it” opens the thing right away. Afterwards the button carries on where you stopped, and at the end you jump straight to whatever you like.',
  },
  'Echte Bilder für alles auf dem Aushang': {
    title: 'Real pictures for everything on the notice board',
    text: 'The notice in the hobby room now shows real pictures almost everywhere: with all brands (including Quelle, Neckermann, Raider, ICQ, Grundig and Telefunken), with toys, snacks, tech and TV, plus the boxes of the games. New is the page “Consoles”, from the Atari 2600 to the Wii.',
  },
  'Wirklich jede Aktion ist zu spüren und zu sehen': {
    title: 'You really feel and see every action',
    text: 'The phone now also vibrates and the screen trembles while you swipe, scroll, type and move sliders, when you tap next to a button, press for long, pick from a list or use the back button. In the games the feedback already comes as you press. Only while aiming and on the playing field does the picture stay still; there you feel it in your hand alone.',
  },
  'Billard: genau zielen mit Plus und Minus': {
    title: 'Pool: aim exactly with plus and minus',
    text: 'You now fine-tune direction and power with plus and minus; hold them down to go faster. The shot only goes off with the new “Shoot!” button: letting go or touching something by accident no longer sets anything off or changes your aim.',
  },
  'Billard: Steuerung umgedreht': {
    title: 'Pool: controls turned around',
    text: 'When aiming you now move the cue itself: your finger is behind the white ball and the shot goes the opposite way. And you pull the power at the bottom to the left instead of the right.',
  },
  'Im S’Kneiple spürst du alles': {
    title: 'In the S’Kneiple you feel everything',
    text: 'The door, the beer running into the glass, the gurgling coffee machine, the music box and the grumbling of the regulars now reach your hand, and so do every dart you throw and every ball at pool.',
  },
  '„The power of your past“ zum Spüren': {
    title: '“The power of your past” to feel',
    text: 'When the slogan is sung in the intro or whispered at “Go back in time”, the phone vibrates along, strongest at the last word.',
  },
  'Viel stärkeres Feedback, und der Bildschirm wackelt mit': {
    title: 'Much stronger feedback, and the screen shakes along',
    text: 'Every vibration is now clearly longer and stronger, a tap about twice as long as before. The screen shakes at the same moment: lightly when you tap, hard when you arrive in a time and at the shout “RetroMind”. While scrolling and typing the picture stays still. The “Vibration on/off” switch turns off both together.',
  },
  'Kräftiger Stoß beim Ruf „RetroMind“': {
    title: 'A strong jolt at the shout “RetroMind”',
    text: 'When the singer shouts “RetroMind” in the intro, the phone gives you a strong jolt with an aftershock at that very moment, just like when you arrive in a time.',
  },
  'Kräftiger Stoß bei der Ankunft': {
    title: 'A strong jolt on arrival',
    text: 'As soon as you arrive in a time and the year locks in, the phone gives you a long, strong jolt with an aftershock, both at the start and on every journey to another year.',
  },
  'Du spürst jetzt wirklich alles, was du tust': {
    title: 'Now you really feel everything you do',
    text: 'In the Android app only the rumble at the start could be felt, because Android swallows short vibrations when touch feedback is off on the phone. Now the short ones get through too: with every tap, while swiping and scrolling, and with every letter you type. You don’t need a new RetroMind.apk.',
  },
  'RetroMind vibriert überall und kräftiger': {
    title: 'RetroMind vibrates everywhere, and stronger',
    text: 'You can now clearly feel every tap in your hand, in the time journey, in the gaming hall and in Back to the Future, and sliders tick under your finger too. In the Android app, the engine rumbles as soon as it opens, before you even touch anything. For that, install the new RetroMind.apk over the old one once.',
  },
  'Vibration mit einem Tipp ausschalten': {
    title: 'Switch vibration off with one tap',
    text: 'The start screen now has a labelled “Vibration on/off” switch at the bottom right. It is on until you switch it off, and the app remembers your choice.',
  },
  'Die Android-App vibriert jetzt auch': {
    title: 'The Android app now vibrates too',
    text: 'In the browser the phone already vibrated along, but the installed app stayed still because it lacked the permission. To get it, download the new RetroMind.apk once and install it over the old one.',
  },
  'Stammgäste ohne alte Bilder und ohne Naht': {
    title: 'Regulars without old pictures and without a seam',
    text: 'In the S’Kneiple pub, phones still showed the old, stored pictures of the regulars hanging in front of the stools. Now the new ones are sure to load. The fine line across the figures is gone too.',
  },
  'Die Stammgäste sitzen jetzt richtig': {
    title: 'The regulars now sit properly',
    text: 'In the S’Kneiple pub they were floating in front of the stools. Now they sit on the leather, knees at the counter and feet on the ring. The smoke hangs higher up, so you can see the stools and the counter clearly.',
  },
  'Soul-Ballade in der Kneipe': {
    title: 'A soul ballad in the pub',
    text: 'The music box in the S’Kneiple pub now plays a romantic soul ballad with guitar instead of the piano. Who made it is written at the bottom of the notice.',
  },
  'Leben am Tresen': {
    title: 'Life at the counter',
    text: 'The regulars in the S’Kneiple pub no longer sit there stiffly. They sway to the music, turn to each other, talk with their hands, laugh and raise their glasses until they clink. Somebody is always moving, even in economy mode. Tap one and he turns round and talks. There are now always two or three of them, so nobody drinks alone.',
  },
  'Echtes Klavier im S’Kneiple': {
    title: 'A real piano in the S’Kneiple pub',
    text: 'The music box now plays a calm jazz piano instead of the artificial waltz. The artificial murmur is gone too; in the background only the real bar remains.',
  },
  'Im S’Kneiple startet der Walzer jetzt wirklich immer': {
    title: 'The waltz in the S’Kneiple pub now really always starts',
    text: 'With the music slider at zero, the music box stayed silent and your own music simply played on. Now your music always stops when the door opens, and the waltz starts by itself. The background sounds and the clinking glasses are quieter again, so the music is in front.',
  },
  'Sanfter Übergang und besserer Mix im S’Kneiple': {
    title: 'Smooth change and a better mix in the S’Kneiple pub',
    text: 'As soon as the pub door opens, your own music gets quieter and stops, while the waltz first comes out muffled and is fully there once you are inside. In the Android app, the gentle fade needs the new RetroMind.apk once; with the old one your music stops all at once as before. The sounds of the pub and the clinking glasses can now be heard clearly, and the waltz leaves them more room.',
  },
  'Echte Kneipengeräusche im S’Kneiple': {
    title: 'Real bar sounds in the S’Kneiple pub',
    text: 'In the background you now hear a real bar with voices and clatter, already muffled through the door. Every few seconds somebody clinks glasses somewhere, sometimes with a “Cheers!”, and when your beer is ready, yours clinks too. Who made the recordings is written at the bottom of the notice.',
  },
  'Im S’Kneiple spielt die Musik wieder von allein': {
    title: 'The music in the S’Kneiple pub plays by itself again',
    text: 'The waltz from the music box was far too quiet and drowned in the murmur of the guests, while your own music was already paused. Now you can hear it clearly, and it starts by itself on every visit as soon as you are inside. Your own music only makes way once the waltz really plays. Tap the music box and, as before, your own music plays until you leave.',
  },
  'Dichter Rauch in der Kneipe': {
    title: 'Thick smoke in the pub',
    text: 'The cigarette smoke was hardly visible. Now real veils of it drift through the bar and past the green lamp over the pool table.',
  },
  'Billard im S’Kneiple': {
    title: 'Pool in the S’Kneiple pub',
    text: 'To the right of the music box is the back room with a pool table under the green lamp. The game is eight-ball, against the landlord or for two on one phone: aim on the table, pull the cue at the bottom and let go. With every win in a row the landlord plays better, and your run goes to the leaderboard.',
  },
  'Zwielichtige Gestalten am Tresen': {
    title: 'Shady characters at the counter',
    text: 'On every visit, one to three different regulars sit at the bar, drink their beer and smoke. Tap one and he mumbles something to you.',
  },
  'Eine Tür zum S’Kneiple': {
    title: 'A door to the S’Kneiple pub',
    text: 'You now enter the pub through an old wooden door at the right end of the room, with a slightly crooked tin sign on it. In front of it you already hear the guests, muffled. Tap the door: the handle goes down, it creaks open, and you are inside. To leave, use “Go out”, the back button, or keep swiping at the left edge. The matching sign hangs inside.',
  },
  'Der Hobbyraum ist jetzt eine Eckkneipe': {
    title: 'The hobby room is now a corner pub',
    text: 'An old bulb on the ceiling, cigarette smoke in the air, full ashtrays and worn bar stools with cracks and tape. As you go in, the doorbell rings, the light flickers on, the guests murmur, and a pub waltz comes from the music box. Tap the music box and it stops, and your own music plays on. New at the counter is a beer tap you can tap. When you leave, everything is as usual again.',
  },
  'Echte alte Werbung hinter der Theke': {
    title: 'Real old advertising behind the counter',
    text: 'In the hobby room, real posters now hang instead of the four made-up ones: Coca-Cola from the 1890s, Kaffee Hag from 1913 above the coffee machine, the very first Michelin Man from 1898 and Cinzano from 1912. Tap one and it unrolls large in front of you, with its story.',
  },
  'Alte Zeitungen statt gemalter Bilder': {
    title: 'Old newspapers instead of painted pictures',
    text: 'Yellowed newspapers now hang framed in the room, with real press photos of the time: Sputnik, the moon landing, the Beetle’s record, the 1974 World Cup final, the fall of the Wall, the solar eclipse of 1999 and more. Tap one and it comes spinning at you like in an old film, large enough to read. Above the pinball machine and in the hall of the Gaming edition hang newspapers about Pong, the Game Boy and the PlayStation. The painted pictures are gone. Fixed along the way: free photos, for example on the notice in the hobby room and on the hero pages, no longer stay empty.',
  },
  'Lebendige Bilder an der Wand': {
    title: 'Living pictures on the wall',
    text: 'Framed pictures with real scenes of the time now hang in the room: Zermatt 1955, Apollo 11, Bella Italia, Loch Ness, the Nürburgring, Berlin 1989, the solar eclipse of 1999, the summer of 2006 and more. Something is always moving in them. Tap a picture and it really gets going, with sound: the rocket flies out of its frame, Nessie surfaces, the ball comes right at you. Living pictures also hang in the hobby room and in the hall of the Gaming edition.',
  },
  'Jederzeit zu einem anderen Datum reisen': {
    title: 'Travel to another date at any time',
    text: 'At the very top left there is now a glowing button, “Another date”. Below it you see which time you are in right now. One tap, pick a decade and a year, and the journey starts. New: you can also choose the day and month; your birthday is preset. You no longer have to wait for the speedometer.',
  },
  'Fernseher stumm, Musik an': {
    title: 'TV muted, music on',
    text: 'Turn off the sound of a TV and your music now carries on by itself while the video plays silently. That goes for the TV under the ceiling, the large view of the music videos and the TV in the room. The large view and the TV in the room now have a sound button for it at the top.',
  },
  'Musikvideos in groß, mit Liste zum Aussuchen': {
    title: 'Music videos nice and large, with a list to pick from',
    text: 'Tap the TV under the ceiling and the music video that is on opens large and plays on from the same spot, with sound. Below it is a list of videos that fit: from the year you travelled to, more by the same band, from the years around it and the best of the decade. One tap and the video starts. Close it and it runs on in the room. This now works without full effects too. The small speaker on the TV turns its sound in the room on and off.',
  },
  'Neues Feedback meldet sich aufs Handy': {
    title: 'New feedback now shows up on the phone',
    text: 'When someone sends feedback, Marco gets a notification right away with its type and the first words, and a tap opens the list. It is switched on in the admin area under “Feedback”. So no wish and no idea gets lost any more.',
  },
  'Feedback ganz unten in den Einstellungen': {
    title: 'Feedback at the very bottom of the settings',
    text: 'A glowing “Give feedback” button now sits at the very bottom of the settings. That is where we collect your wishes, ideas, praise and criticism. “Suggestion” is now called “Idea”, in the Gaming edition too. And when you open feedback from the welcome screen, the window now sits in front instead of behind it.',
  },
  'Direkt in die Stube': {
    title: 'Straight to the room',
    text: 'When RetroMind asks “What are you into right now?” after the start, the X now says where it leads: “Straight to the room”. Tap the text or the X and you are in your room without any questions.',
  },
  'Auch beim Spielen siehst du, was läuft': {
    title: 'See what is playing during a game too',
    text: 'With pinball, table football and darts in the hobby room, the song now shows at the top above the game, with back, pause, next and the green heart for Spotify. Tap the title to open the player, and the game waits for you. The notice and the cards of the present, such as the year riddle, show the song at the bottom too.',
  },
  'Die Musik bleibt da, auch am Telefon': {
    title: 'The music stays with you, on the phone too',
    text: 'Open an area of your room, such as the phone, the radio, the photo album or the present, and you still see which song is playing at the bottom. Back, pause and next are there too, and the green heart puts the song into your Spotify Liked Songs. Tap the title to add it to one of your playlists. Long texts also no longer spill over the edge of their card, for example at “Chat with the other guests”, and the player keeps everything inside its window without a Spotify sign-in too.',
  },
  'Der Hobbyraum: Flipper, Kicker, Dart und ein Tresen': {
    title: 'The hobby room: pinball, table football, darts and a counter',
    text: 'Your room now has a second one next to it. Just swipe on to the right, or tap “Hobby room” under the room. A pinball machine and a football table stand there, and a dartboard hangs on the wall. You can play all of them: pinball with an extra ball, table football against the computer or two on one phone, darts from 301 to zero. Records go on a table with your friends. At the counter the coffee machine makes a coffee when you tap it. On the note on the wall you page through the brands, games, toys, snacks, tech and TV of back then and tick what you had. The light changes as in the living room; in the evening the lamps and the neon sign shine.',
  },
  'Musikvideos rund um die Uhr: der Fernseher unter der Decke': {
    title: 'Music videos around the clock: the TV under the ceiling',
    text: 'A TV now hangs from the ceiling of your room, playing music videos from the year you travelled to and the years around it, one after another, without end. In the rooms up to the 90s it is a tube TV, from 2000 on a flat screen. It runs without sound so your music keeps playing. Tap it to turn the sound on, and the music pauses meanwhile. It only runs with the effects on “⚡ Full”. Otherwise it hangs there switched off, and a tap offers you the switch.',
  },
  'Jede Frage: auswählen, selbst schreiben oder überspringen': {
    title: 'Every question: pick, write your own or skip',
    text: 'If nothing comes to mind, tap “Skip this question”. If none of the answers fits, write your own. That goes for all questions about you; the quiz questions can be skipped. Game series now show the full name too: “Knights of the Old Republic II” instead of just “II”.',
  },
  'Was interessiert dich gerade am meisten?': {
    title: 'What are you into right now?',
    text: 'At every start, right after you arrive, RetroMind asks what you feel like: gaming, music, film & TV, cars, sports, food, toys, fashion, tech, friends, the world or the future. One tap, and three questions about just that follow, one about you and two to guess. A glowing button at the top right takes you straight to where the topic lives; for gaming that is RetroMind Gaming. Your topic also sits under the room, with new questions and a way to change it. The daily gaming question is now part of the gaming topic.',
  },
  'Sieben neue Programme im Fernseher': {
    title: 'Seven new channels on the TV',
    text: 'Cars, sports, gaming, toys, snacks, fashion and tech, always from the year you travelled to.',
  },
  'Dein Zimmer ist jetzt ein Raum aus einem Guss': {
    title: 'Your room is now all of a piece',
    text: 'The wooden post in the middle of the room is gone. Wall, floor and blanket run through as you swipe, and the light of the desk lamp reaches over to the other side. In the 2000s teen room the sweater and jeans lie there only once now. This goes for all five wide rooms, at any time of day, and for the landing too.',
  },
  'Eigene Games hinzufügen, mit oder ohne Reihe': {
    title: 'Add games of your own, in a series or not',
    text: 'If a game comes to mind that is missing, you can now write it down yourself, even if the archive doesn’t know it. Put it on the shelf on its own, add it to a known series such as Burnout, or start a series of your own. It works right at the question after you arrive, on the shelf and inside every series.',
  },
  'Mehrere Lieblinge pro Spielereihe': {
    title: 'Several favorites per game series',
    text: 'In the little questions about your games you now tap as many answers as you like. The star can go to several parts of a series, too.',
  },
  'Noch viel mehr Spielereihen aus deiner Jugend': {
    title: 'Many more game series from your youth',
    text: '“Your games” now knows about 170 games and series, from Splinter Cell and Dragon Ball Z: Budokai to Stronghold and Snake on the Nokia. To find quickly what you played, filter by racing, sports, action and more.',
  },
  'Deine Gaming-Jugend: Was hast du früher gezockt?': {
    title: 'Your gaming youth: what did you play back then?',
    text: 'Once a day, right after you arrive, RetroMind asks about the games of your youth. Six covers to tap, one little question, then on to the lightning mission. Everything lands on your shelf, sorted by year and with the age you were. Open the new area through the games console in the teen room or the pink card below the room.',
  },
  'EA Sports BIG und ganze Spielereihen': {
    title: 'EA Sports BIG and whole game series',
    text: 'SSX, NBA Street, Def Jam and the other BIG series have a collection of their own with the button “I had them all!”. For every series, such as Need for Speed or Burnout, you tick the parts you played, watch videos and can write your story into the memory book. If a game is missing, you can search for it and add it.',
  },
  'Spotify lädt nicht mehr endlos': {
    title: 'Spotify no longer loads forever',
    text: 'If Spotify doesn’t respond, RetroMind tries once more by itself. If that fails too, the player says so, and a tap on play starts another try. If Spotify’s one-time permission is missing in the Android app, there is now just one short sentence with the button “Allow in Spotify” instead of a long error message.',
  },
  'Der Player zeigt wieder, was wirklich läuft': {
    title: 'The player shows what really plays again',
    text: 'Sometimes music played although the player said “Paused” and named another song. Now the beat of the landing always ends when the landing is over. After the arcade your own song comes back instead of the last one from the hall, the next fitting song follows right at the end of a song, and pause means pause even if the connection to Spotify was gone for a moment. In the Android app the bar for the position in the song now moves along too.',
  },
  'Du siehst, in welcher Zeit du gerade bist': {
    title: 'You can see which time you are in',
    text: 'Below “To another time” it now says which year you are in.',
  },
  'Start ohne NOS Injection': {
    title: 'Starting without NOS Injection',
    text: 'No NOS button waits for you after the arrival any more. Once the lights are on, the lightning mission begins right away, and the speedometer suggests NOS only at the very end. If you still want to light it: the small round button keeps hanging at the top right of the room.',
  },
  'Einstellungen: am Griff rechts, in jedem Raum': {
    title: 'Settings: at the handle on the right, in every room',
    text: 'The handle at the right edge is now there at home, too. One tap opens all settings, and a red dot tells you about news. The round letter at the top right is gone.',
  },
  'Nur noch Fotoalbum, dafür die Farbe der Stube wählen': {
    title: 'Photo album only, but you pick the color of the living room',
    text: 'RetroMind now always wears the photo album. The other designs and the slider from blue to orange have left the settings. Instead you pick the color of the living room there. It holds until your next time jump.',
  },
  'Jede Zeit bringt ihre eigene Dekoration mit': {
    title: 'Every time brings its own decoration',
    text: 'When you travel to another time, the right things hang on the wall as soon as you arrive. The 50s now have decoration of their own and no longer the rocket and the peace sign of the 60s.',
  },
  'In eine andere Zeit: du bestimmst, wohin': {
    title: 'To another time: you decide where to',
    text: 'At 88 MPH you no longer jump blindly into a surprise year. Tap “To another time”, pick a decade and a year, see how old you turned back then, and off you go. If you would still like to be surprised, tap “Surprise me”.',
  },
  'Der Tacho sitzt jetzt klein unter dem Zimmer': {
    title: 'The speedometer is now small and below the room',
    text: 'It used to hang at the top of the picture and was in the way. Now it is a slim bar right below the room and covers nothing any more. The round NOS button has moved up to the top in return.',
  },
  'Future ist jetzt immer einen Tipp entfernt': {
    title: 'Future is now always one tap away',
    text: 'The “Future” button glows larger out of the bar at the bottom. After the lightning mission “Off into the future” leads straight on, and below the living room a card opens the new think lab. There you ask your own “What if …”, follow the consequences step by step, or turn the dials of big theories yourself.',
  },
  'NOS Injection: kleiner, sanfter, immer da': {
    title: 'NOS Injection: smaller, gentler, always there',
    text: 'The button after the landing is smaller. The room only shakes a little, flames, flash, blast and vibration are much tamer, and stage 2 burns shorter. In return a small round button with a flame now always hangs in the room: hold it for 3 seconds and NOS lights, as often as you like.',
  },
  'Tägliche Karten überspringen': {
    title: 'Skip the daily cards',
    text: 'Not in the mood for the lost habit, the riddle, the poll or the question of the day? There is now a “Skip” button at the top left of the card. It takes you straight to the next open card, and the skipped one no longer counts as open today. It doesn’t earn a tick, but you can still do it later the same day.',
  },
  'Blitz-Mission gleich nach der Landung': {
    title: 'A lightning mission right after the landing',
    text: 'As soon as you arrive in the living room there is something to do: three quick questions about the year you travelled to, one tap each. They come right after NOS Injection, even if you close it or don’t press it. The mission puts 22 MPH on the speedometer, and then a big button leads straight to the next task. The X takes you into the room at once.',
  },
  'Metal Christmas statt Weihnachtslieder': {
    title: 'Metal Christmas instead of Christmas songs',
    text: 'Christmas Eve is over: from December 25 the radio plays the same music as the arcade, “Metal Christmas”. The jingles and “Ho ho ho” are silent then. The usual Christmas songs return on November 1.',
  },
  'Ruhigerer Tacho': {
    title: 'A calmer speedometer',
    text: 'The “Step on the gas” hint and the NOS button now lie firmly on a layer of their own above the room, to stop the flickering. The red boxes behind the digits are gone.',
  },
  'Sparmodus für schwächere Handys': {
    title: 'Eco mode for weaker phones',
    text: 'At the bottom of the start screen there is now an “Eco mode” button. With it nothing in the room is computed live any more and the decoration stands still; the films and NOS Injection stay. If RetroMind notices that your phone can’t keep up, it switches on by itself. The settings offer three steps: Eco, Normal and Full. “Normal” runs much smoother too: the room behind the start screen is no longer drawn, and the wind rests during NOS Injection.',
  },
  'Aufgeräumt rund um NOS Injection': {
    title: 'Tidied up around NOS Injection',
    text: 'The greeting and the signs disappear as soon as you hold the button. It fills up cleanly to the X. The flames are no longer distorted, and in the small card they stand above the bar at the bottom instead of behind it. The party lights no longer drown the room. The ragged strip at the wooden post in the 90s room is gone as well.',
  },
  'Noch einmal drücken zum Beenden': {
    title: 'Press back again to leave',
    text: 'If you press the back button in the living room or during the landing, RetroMind no longer closes at once. “Press back again to leave” appears at the bottom, and only the second press leaves the app.',
  },
  'Großer Rundgang: sicherer und sparsamer': {
    title: 'The big check: safer and leaner',
    text: 'The whole app was checked for mistakes and weak spots. It now clears old program parts off your phone instead of collecting them forever. Larger AI videos can be loaded without running into a size limit. Pale little signs such as “NEW” are easier to read. Several gaps in links and interfaces are closed, and outdated building blocks were renewed.',
  },
  'Typisches an den Wänden, für jedes Jahrzehnt': {
    title: 'Things typical of each decade on the walls',
    text: 'The living room now shows what belongs to the time: a sunburst clock and a 45 in the 60s, an orange clock, flower stickers and a disco ball in the 70s, a mixtape, a giant wristwatch and a neon bolt in the 80s, CDs, a dreamcatcher and a basketball hoop in the 90s, a dartboard and a station clock after 2000, then a photo line, a penny board and HOME, and glowing LED panels today. In the children’s room hang a rocket, a kite, a pixel heart and more. Everything follows the light in the room, and what glows also glows at night.',
  },
  'Ruhe mit Leben: das Zimmer ruft': {
    title: 'Calm that is alive: the room calls',
    text: 'If you do nothing for a while, something in the living room makes itself heard: the phone rings, the TV flickers or the railway whistles. At most three times a visit, never while you read, write or play, and any tap ends it. And if you start the app again on the same day, you land in the room twice as fast.',
  },
  'Die Dinge in der Stube erwachen': {
    title: 'The things in the living room wake up',
    text: 'Tap something and a short film grows out of it: the TV comes on with snow and pulls you into the sunset, the radio booms, the days tear off the calendar, the engine with the 88 rushes out of the tunnel, and the pictures fly out of the photo album. A tap skips the film, and from the second time on it runs faster. The window and the arcade keep their own time tunnel.',
  },
  'Die Zurück-Taste führt in die Stube': {
    title: 'The back button leads into the living room',
    text: 'Pressing back in “Then & Now”, with your heroes or at any other station used to throw you out of the app. Now it takes you back into the living room, right at the top. The back button leads out of the train ride into the room, too.',
  },
};

const cleanText = (s: string) =>
  s
    // a parenthesis holding only a file path is meaningless in the app
    .replace(/\s*\(`[^`]*`(?:,\s*[^)]*)?\)/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

const parseEntry = (raw: string, index: number): WhatsNewEntry | null => {
  const body = raw.replace(/^-\s*/, '').replace(/\n\s*/g, ' ').trim();
  const bold = body.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  let title = bold ? bold[1].trim() : '';
  const english = bold ? EN[title] : undefined;
  let rest = bold ? bold[2] : body;

  if (HIDDEN_TITLES.test(title)) return null;

  // "(2026-10-03, PR #81): …" right after the title
  let date: string | undefined;
  const meta = rest.match(/^\(([^)]*)\)\s*:?\s*/);
  if (meta) {
    date = meta[1].match(/\d{4}-\d{2}-\d{2}/)?.[0];
    rest = rest.slice(meta[0].length);
  }
  rest = rest.replace(/^:\s*/, '');
  title = title.replace(/:$/, '').trim();

  let module: string | undefined;
  const prefix = MODULES.find((m) => title.startsWith(`${m}:`));
  if (prefix) {
    module = prefix;
    title = title.slice(prefix.length + 1).trim();
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  const text = cleanText(rest);
  if (!title && !text) return null;
  const id = `${index}:${title || text.slice(0, 40)}`;
  if (isGerman) return { id, module, title: cleanText(title), date, text };
  if (english) return { id, module, title: english.title, date, text: english.text };
  return { id, module, title: cleanText(title), date, text, germanOnly: true };
};

export const parseChangelog = (md: string): WhatsNewSection[] => {
  const sections: WhatsNewSection[] = [];
  let current: WhatsNewSection | null = null;
  let entry: string[] | null = null;
  let index = 0;

  const flush = () => {
    if (current && entry) {
      // hidden entries take no index, so the newest visible id stays stable
      const parsed = parseEntry(entry.join('\n'), index);
      if (parsed) {
        current.entries.push(parsed);
        index++;
      }
    }
    entry = null;
  };

  for (const line of md.split('\n')) {
    const heading = line.match(/^## (.+)$/);
    if (heading) {
      flush();
      current = { version: heading[1].trim(), entries: [] };
      sections.push(current);
      continue;
    }
    if (!current) continue;
    if (line.startsWith('- ')) {
      flush();
      entry = [line];
    } else if (entry && /^\s+\S/.test(line)) {
      entry.push(line);
    } else {
      // blank line, sub-heading or free paragraph ends the entry
      flush();
    }
  }
  flush();
  return sections.filter((s) => s.entries.length);
};

export const WHATS_NEW: WhatsNewSection[] = parseChangelog(changelog);

/** Titles of entries logged after the given day (YYYY-MM-DD), newest first, for the "since your last visit" letter. */
export const newsSince = (day: string, max = 4): string[] =>
  WHATS_NEW.flatMap((s) => s.entries)
    .filter((e) => e.date && e.date > day)
    .slice(0, max)
    .map((e) => e.title);
