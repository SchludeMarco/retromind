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
// "German only".
const EN: Record<string, { title: string; text: string }> = {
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
  'Der Tacho in der Stube: Gib Gas bis 88 MPH': {
    title: 'The speedometer in the living room: step on the gas to 88 MPH',
    text: 'The speedometer from the start now hangs at the top of the room. It always shows exactly one next thing to do, and a tap takes you there. NOS Injection, year riddle, memory, poll, old habit and arcade give 22 MPH each, a look at the TV, the radio, your heroes and the other things 11. Sparks fly to the dial, the engine howls, the room shakes. At 88 the time jump lights, into a surprise year of your life, and the next round begins. If you would rather look around in peace, tap the dial and it gets small.',
  },
  'NOS Injection und „Damals & heute“ reagieren sofort': {
    title: 'NOS Injection and “Then & Now” react at once',
    text: 'While music played, the music bar lay unseen over the button and caught your finger. Now it lights on the first press. Once the room is back in its card, the button hangs at the ceiling and covers nothing: the bookshelf with “Then & Now” can be tapped again.',
  },
  'Jede Zeitreise ist jetzt ein Film': {
    title: 'Every time travel is a film now',
    text: 'Not just the 90s any more: from the 60s to today, every decade has its own neon tunnel with its own colors and things. And in every room you come out of the TV: in the 70s out of colorful swirls, in the children’s room out of the test picture, in the living room out of the sunset, from 2000 on out of glowing waves. Then the lights of that room go on to the beat. Still, only what your trip needs is loaded.',
  },
  'NOS Injection zündet beim ersten Druck': {
    title: 'NOS Injection fires on the first press',
    text: 'Sometimes you had to press twice: when your finger was already there before the button came up, or landed just beside it. Both count now, and the button lights up and vibrates at once. If you let go for a moment, the gauge falls back more slowly.',
  },
  'Vier neue kleine Animationen': {
    title: 'Four new little animations',
    text: 'On arrival, the line about the year is deciphered letter by letter, and so is the answer of the year riddle. When you pick a year in the riddle, the digits roll like an old mileage counter. What is done gets a check mark that draws itself. And deleted chat messages slide away instead of just vanishing.',
  },
  'NOS Injection: 3 Sekunden halten, dann zündet Stufe 2': {
    title: 'NOS Injection: hold for 3 seconds, then stage 2 lights',
    text: 'After the landing, “NOS Injection” now waits for you in the living room. Hold the button for three seconds: flames shoot up, an engine winds up, and the room shakes harder and harder. Then stage 2 lights: a blast wave, two blue jets, sparks, party lights and the chorus. Not in the mood? The X on the far right closes it.',
  },
  'Reise in die 90er: mitten durch den Neon-Tunnel': {
    title: 'Trip to the 90s: right through the neon tunnel',
    text: 'The time travel to the 90s is a real film now. You race through a neon tunnel while a virtual pet, a CD, a floppy disk and snapshots of the rooms fly past. Then you come backwards out of the TV into the dark teen room, the lights go on to the beat, and the camera turns to the radio. All of it is rendered ahead, your phone only plays it. Only the film for your destination is loaded, while the engine and the jingle play. If it isn’t there yet, or you travel to another time, you get the landing as before.',
  },
  'Die Landung hält den Schwung': {
    title: 'The landing keeps the momentum',
    text: 'Nothing slows down after the time travel any more. The tunnel keeps rushing behind the time circuits, you fly right through the year and land in a dark room that fills the whole screen. Its lights come on to the beat: TV, neon, fairy lights, radio, ceiling lamp. Then the radio calls “Turn up 1994!”: hold the button until the room shakes, the chorus drops and the party lights go on. The beat is Marco’s song “Iron House”. If you touch nothing, the room turns back into its card after a few seconds. The frost on arrival is gone. And the cassette, the joystick and the other things of the decade fly out of the year again; lately they were stuck in the middle.',
  },
  'Das 70er-Jugendzimmer ist doppelt so breit': {
    title: 'The 70s teen room is twice as wide',
    text: 'Swipe past the window: on the desk, a little TV runs a video game with two paddles, your way into the arcade. There is also a pinboard (heroes of your youth), a bookshelf (“Then & now”) and a model railway (train ride), with neon frames and fairy lights. The room now also has real depth when you swipe or tilt. And in all wide rooms, the gray strip beside the wooden post is gone.',
  },
  'Erst der Motor, dann geht das Tor auf': {
    title: 'First the engine, then the door opens',
    text: 'After you tapped “Start”, everything went by far too fast. Now the key turns first, the starter rattles, and the engine roars up with smoke and sparks. Only then does the garage door roll up and the RetroMind jingle begin.',
  },
  'Das Öl läuft jetzt am Logo herunter': {
    title: 'The oil now runs down the logo',
    text: 'On the start screen the engine oil runs slowly and thickly over the RetroMind logo, shining as it goes, and now and then a drop falls from the tip in the middle. The oil stains are gone: the puddle on the ground, the oil on the start button and the splashes when you press “Start”.',
  },
  'Motor und Beamer beim Start der Zeitreise': {
    title: 'Engine and beam at the start of the journey',
    text: 'When you press “Go back in time”, an engine now roars up while the speedometer races to 88, and a beam strikes with the white light. Over the engine the voice still whispers “The power of your past”.',
  },
  'Die Schilder in der Stube lassen sich antippen': {
    title: 'The labels in the living room can be tapped',
    text: 'Until now nothing happened when you tapped the text beside or below a thing, for example “Then & Now” next to the bookshelf. Now the label opens the area as well. And “Then & Now” and “Heroes of your youth” show their content right away instead of making you scroll far down first.',
  },
  'Die Stube leuchtet, mit Neon und Partylicht': {
    title: 'The room glows, with neon and party lights',
    text: 'Now things really glow and move in every room. The TV and the computer are running, with a drive into the sunset, a test card, swirling colors, a little space game and a maze, and their light colors the wall behind them. Colorful fairy lights chase along the wall, posters wear neon frames, the speakers of the radio pulse, with an equalizer in between. The little station house is lit, the signal blinks, and in the 90s room the glow stars twinkle. Every era has its own bold colors, and everything shines brightest at night. New below the room is the “Party” button: it gets darker, colored spotlights wander through the room, and a disco ball throws its dots.',
  },
  'Zehn neue Animationen in RetroMind und Gaming': {
    title: 'Ten new animations in RetroMind and Gaming',
    text: 'Switches squash and spring back when you flip them, big buttons follow your finger a little, and in tab rows the highlight glides to the new tab. Windows grow out of the button you tapped, the heart next to a song fills up like a glass, and rows of pictures lean when you swipe fast. While something loads, grey lines hold its place and fade softly into the text, a button you send with turns into its own progress bar, and in the dictionary the magnifier opens into the search field. You now delete by holding the button until it is full: in the chat, in the family book and in the settings; “Delete all my data” still asks once more. If your phone is set to reduced motion, everything stays calm.',
  },
  'Aufgeräumte Ladeanzeige beim Start': {
    title: 'Tidier loading display at the start',
    text: 'Below the start button you now only see RetroMind. The Gaming edition and Back to the Future are gone from the display, because they load only when you open them.',
  },
  'Ein Motor brummt in der Stube': {
    title: 'An engine hums in the living room',
    text: 'An engine now idles quietly in the living room. While music plays it steps back even further, and it is silent during TV, news and announcements. “Engine on / Engine off” below the room switches it off with one tap, and your device remembers the choice.',
  },
  'Das Logo bringt dich in die Stube': {
    title: 'The logo takes you to the living room',
    text: 'A tap on the winged clock at the top of the app now takes you straight back to the living room from any stop of the journey.',
  },
  'Song direkt zu Spotify': {
    title: 'Songs straight to Spotify',
    text: 'The music bar at the bottom now has a green button with a heart and the Spotify mark: one tap puts the current song into your Liked Songs on Spotify, another tap takes it out again. If you are not signed in to Spotify yet, you can do that right there or keep the song in RetroMind only.',
  },
  'Silberne Flügel auch in der Kopfleiste': {
    title: 'Silver wings in the top bar too',
    text: 'The small clock at the top of the app now has the same silver blade wings as the big logo instead of the orange rays. Where the buttons leave no room for the name on narrow phones, it is left out instead of being cut off.',
  },
  'Das App-Symbol zeigt jetzt das richtige Logo': {
    title: 'The app icon now shows the real logo',
    text: 'On your phone, RetroMind now carries the same logo as on the start screen: the clock with the silver blade wings and the name “RetroMind” below. In the Android app it appears once you install the new version of the app.',
  },
  'Die Stube schwenkt von selbst': {
    title: 'The room pans by itself',
    text: 'The view now wanders through the room very slowly, to one side and back. As soon as you tap something, swipe or use an arrow at the edge, it stops and you steer yourself. The next time you come to the room, it starts again. If your phone is set to reduce motion, the room stays still as before.',
  },
  'Power-Modus und sparsamere Animationen': {
    title: 'Power mode and lighter animations',
    text: 'RetroMind and the Gaming edition now run light by default: glows and blurs the phone would have to redraw picture by picture stand still, and smoke, sparks, fireworks and the wind in the room take less computing power. With a strong phone, turn on the power mode in the settings to get all effects in full. The switch only applies to the device you set it on.',
  },
  'RetroMind startet schneller': {
    title: 'RetroMind starts faster',
    text: 'The start button now only waits for the start sounds, no longer for the whole app including Gaming and Back to the Future. Those load when you open them, during the time jump. The logo and slogan are there at once, even before the app has loaded. The photos of the room are much smaller but just as sharp, and only the photo of the current time of day is loaded. This mostly helps weaker phones.',
  },
  'Kein Spotify-Hinweis mehr beim App-Start': {
    title: 'No more Spotify note when the app starts',
    text: 'Every time you opened the Android app, a box at the bottom said that Spotify was not connected in the background. It is gone. If the connection fails, the reason now only appears in the music player, with the “Open Spotify app” button to allow it.',
  },
  'Das 80er-Jugendzimmer ist doppelt so breit': {
    title: 'The 80s teen room is twice as wide',
    text: 'Swipe past the window: on the desk there is the home computer with its tape deck and joystick that takes you into the arcade; in the evening and at night its screen glows blue. Plus a pinboard (heroes of your youth), a bookshelf (“Then & Now”) and a model railway (train ride).',
  },
  'Das 90er-Jugendzimmer ist doppelt so breit': {
    title: 'The 90s teen room is twice as wide',
    text: 'Swipe past the window: on the desk there is now a beige 90s PC with a tube monitor that takes you into the arcade (before, it was the console). Plus a pinboard (heroes of your youth), a bookshelf (“Then & Now”) and a model railway (train ride). At night the stars on the ceiling glow here, too.',
  },
  'Auch das 2000er-Wohnzimmer ist doppelt so breit': {
    title: 'The 2000s living room is twice as wide, too',
    text: 'The living room now goes on beyond the window as well: a desk with a PC (arcade), a pinboard (heroes of your youth), a bookshelf (“Then & Now”) and a model railway (train ride).',
  },
  'Das 2000er-Jugendzimmer ist doppelt so breit': {
    title: 'The 2000s teen room is twice as wide',
    text: 'Swipe right and the room goes on behind the window: there is a real PC on the desk that takes you into the arcade. The pinboard leads to the heroes of your youth, the bookshelf to “Then & Now”, and the model railway on the floor starts the train ride through your life. The new half has its own light in the morning, by day, in the evening and at night. The other rooms will follow.',
  },
  'Fernsehen aus deiner Zeit, Spielhalle am Computer': {
    title: 'TV from your time, arcade at the computer',
    text: 'The TV in the living room now shows videos from the year you travelled to, on six channels: The year, Commercials, Music, Series, Kids’ TV and Cinema, and you can zap on. The way into the arcade is now the computer: the home computer in the 80s teen room, the console in the 90s one, the laptop in the 2000s one. From the other rooms the bar at the bottom still takes you there.',
  },
  'Durchs Zimmer wischen': {
    title: 'Swipe through the room',
    text: 'The living room is now larger than the picture: swipe left or right to look around. It glides on softly and stays where you let go. In the rooms of the 2000s, 90s and 80s, near things pass by much faster than far ones. Arrows at the edge show what is waiting there, for example “Present, 4 open”; tap one to go there. This works in every room and on every phone.',
  },
  'Wandkalender: aus „Heute“ wird „Gegenwart“, mit Live-Nachrichten': {
    title: 'Wall calendar: “Today” becomes “Present”, with live news',
    text: 'The wall calendar in the living room and its button in the bar are now called “Present”. At the top you can switch on live news, with a choice of channels and a big picture; today’s games wait below as usual. The live video is gone from Back to the Future, which only looks ahead again. The music pauses while the video runs.',
  },
  'Die Stube bekommt Tiefe': {
    title: 'The living room gets depth',
    text: 'Tilt your phone, swipe sideways across the picture or move the mouse, and near things now move differently from far ones: armchairs, bed and coffee table drift one way, the wall, the TV and the street outside the window the other. The room feels like a real space instead of a flat photo. Now and then the view also wanders a little by itself. This works in the rooms of the 2000s, 90s and 80s. If your phone cannot keep up, the picture stays as it was.',
  },
  'Einsteigen und Aussteigen mit Überblendung': {
    title: 'Getting on and off the train with a slow dissolve',
    text: 'When you get back on the train in the living room, the room slowly dissolves into the train ride while the train gives a loud “toot tooooot”. After that it rattles along the whole time, even at a stop, and now and then it toots at random. When you get off, the ride dissolves back into the living room just as slowly and the sounds fade away. The wooden door with the lamp light is gone. And if you start the ride from the photo album, the album no longer covers the train.',
  },
  'Die Stube passt zu deinem Alter und zum Jahr': {
    title: 'The living room fits your age and the year',
    text: 'If you were 0 to 12 at your destination, you arrive in the new children’s room full of toys, from 13 to 21 in the messy teen room, otherwise in the tidy living room. The teen room now comes in 70s, 80s, 90s and 2000s style, and from 2000 on the living room is modern too. The wallpaper, and in the living room the curtains and armchairs too, wears the colors of the decade. You can still switch the room yourself; that holds until the next destination.',
  },
  'Willkommen zurück in deiner Kindheit oder Jugend': {
    title: 'Welcome back to your childhood or youth',
    text: 'After the time travel the living room now greets you in big letters while the ice thaws, to match your age at the destination: from 0 to 12 in many colors with “Welcome back to your childhood!”, from 13 to 21 in blues with “Welcome back to your youth!”, otherwise in light tones with “Welcome back!”. Each letter bobs up and down on its own. The greeting goes away by itself after five seconds.',
  },
  'Zielzeit: heute, als du 16 warst': {
    title: 'Destination: today, when you were 16',
    text: 'Every day the time machine now sets itself to today’s date in the year you were 16, instead of your birthday. The living room, the music and the arrival follow it. You can still pick any other date; it then holds until the end of the day.',
  },
  'Wind in der Stube': {
    title: 'Wind in the living room',
    text: 'The living room is no longer a still picture: the window is tilted open now, and the wind billows the lace curtains, moves the drapes, the plants and the calendar and makes the ceiling lamp sway a little. How hard it blows changes at random, from almost calm to a strong gust. This goes for the 80s living room and the 90s teen room.',
  },
  '„Ist bereit“ verdeckt nichts mehr': {
    title: '“Is ready” no longer covers anything',
    text: 'On the start screen the notes now appear between the start button and the loading status. On small phones the sound and vibration buttons no longer cover the status either.',
  },
  '„Ab in die Vergangenheit“ leuchtet im Kreis': {
    title: '“Go back in time” lights up in a circle',
    text: 'Two lights now chase each other around the button, and they speed up when you tap it.',
  },
  'Das Garagentor geht auf': {
    title: 'The garage door opens',
    text: 'There is now a real change of scene between the start screen and the clock: tap “Start” and the start screen turns into a steel garage door, jerks loose and rattles up. Behind it, the clock steps out of the dark.',
  },
  'Die Zielzeit zittert mit, und die Abreise sprüht Funken': {
    title: 'The destination time shakes, and departure throws sparks',
    text: 'On the welcome screen, the display with the destination and present time now vibrates like on a running engine. Tap “Go back in time” and sparks fly from the button and the display.',
  },
  'Der Startbildschirm läuft wie ein Motor': {
    title: 'The start screen runs like an engine',
    text: 'The logo, the start button and everything around them now shake like an idling engine. Two rusty tailpipes smoke at the bottom left, rust and dirt sit in the corners, engine oil drips from the start button into a puddle, and sparks fly now and then. Tap “Start” and the engine revs: everything rattles, flames and sparks shoot out, oil splashes on the screen, a cloud of smoke rolls over it, and the phone vibrates along (if vibration is on).',
  },
  'Back to the Future: Live-Nachrichten im Video': {
    title: 'Back to the Future: live news on video',
    text: '“Start broadcast” in the “Now” area now shows real live streams from news channels, with a choice of channels and a big picture. The music pauses meanwhile and comes back by itself afterwards.',
  },
  'Android-App: neues Symbol und neuer Startmoment': {
    title: 'Android app: new icon and a new opening moment',
    text: 'The app icon with the metal clock now fills its whole space on the phone instead of sitting small in a white frame, and when the app opens, the background is dark right away instead of white. To get it, download the new RetroMind.apk and install it over the old one.',
  },
  'Back to the Future im Metal-Look': {
    title: 'Back to the Future goes metal',
    text: 'Now all three apps have matching logos: RetroMind the clock, RetroMind Gaming the joystick, and Back to the Future a lightning bolt striking through a time portal. In RetroMind you see it on the Future button, the Future page and during the time jump; in Back to the Future itself at the start and as the app icon.',
  },
  'Auch RetroMind Gaming bekommt ein Metal-Logo': {
    title: 'RetroMind Gaming goes metal too',
    text: 'The arcade now has a sibling of RetroMind’s logo: the same blade wings and lettering, but with a joystick instead of the clock and “Gaming” in neon colors. You see it when the door opens, at the top of the hall, on the Gaming button in RetroMind and as the app icon.',
  },
  'Neues Logo: RetroMind in Metal': {
    title: 'New logo: RetroMind goes metal',
    text: 'RetroMind has a new logo: a clock with blade wings and lightning bolts for hands, with the name in chrome and fire below. You see it on the start screen, the home page, at the guests’ door and as the new app icon. The name still lights up yellow when the singer shouts “Retro Mind”. In the Android app, the new icon only appears once you install the new RetroMind.apk.',
  },
  'Spielhalle: Bilder bleiben am Handy ganz': {
    title: 'Arcade: pictures stay whole on phones',
    text: 'On some phones, parts of the picture stayed black when you entered the arcade: the living room and the time-jump tunnel were still being drawn unseen in the background, and the graphics memory ran out. Now only what you can see is drawn, which helps Back to the Future too. Also, the ARCADE sign is no longer cut off on tall phones, the greeting and hint at the entrance stand on a readable plate of their own, and short notes such as the daily visit use the full width.',
  },
  'Starten erst, wenn alles geladen ist': {
    title: 'Start only once everything is loaded',
    text: 'The start button now stays gray and cannot be pressed ("Loading …") until RetroMind, RetroMind Gaming and Back to the Future have finished loading. The bars below show how far it is. Only if the loading makes no progress at all for 30 seconds, for example without internet, can you start anyway.',
  },
  '„Bling“ beim Vorladen': {
    title: 'A "bling" while preloading',
    text: 'When a part has finished preloading, a short "bling" now comes with the little note. Once all three are done (RetroMind, RetroMind Gaming, Back to the Future), a bigger confirmation sound plays. With sound off it stays quiet; before the first tap on the start button the phone does not allow any sound yet.',
  },
  'Kurzer Hinweis, wenn ein Teil fertig vorgeladen ist': {
    title: 'A quick note when a part has finished preloading',
    text: 'As soon as RetroMind, RetroMind Gaming or Back to the Future has finished preloading, a small note with a check mark pops up at the bottom, e.g. "✓ RetroMind Gaming is ready – runs smoothly now". So you know you can go ahead, wherever you are in the app.',
  },
  'Neuer Sound beim Wechsel zu Back to the Future': {
    title: 'New sound for the switch to Back to the Future',
    text: 'Tap "Future" and the time jump now plays a dramatic, slightly wistful music loop instead of the level-up sound. It carries you through the tunnel and fades out gently after the arrival, so Back to the Future\'s start sound comes through clearly. The switch to the gaming hall stays as it was.',
  },
  'Direkt in die Spielhalle': {
    title: 'Straight into the arcade',
    text: 'Tap "Arcade" in the bar at the bottom or the tube TV in the Stube, and you now jump right into RetroMind Gaming, without a page in between.',
  },
  'Die Zeitreise geht sofort los': {
    title: 'The time travel starts right away',
    text: 'Tap the window in the Stube or "Future" in the bar at the bottom, and the journey to Back to the Future now starts straight away with the time jump, without a page of choices first. Its areas (time jump, what is happening now, guesses, time capsule) are waiting over in Back to the Future.',
  },
  'Neue Leiste unten: Heute und Radio statt Zugfahrt und Erinnerungen': {
    title: 'New bottom bar: Today and Radio instead of Train ride and Memories',
    text: 'The bar at the bottom of the Stube now holds what you need almost every day: Home, Today, Radio, Arcade and Future. "Today" opens the wall calendar with the daily games right away, and a red number shows how many are still open. "Radio" opens the boombox. While one of them is open, it lights up in the bar too. The train ride and your memories are still in the photo album on the coffee table. And while music plays, the song with back, pause and next now sits right above the bar instead of hiding behind it.',
  },
  'Die Lampe schwingt beim Antippen': {
    title: 'The lamp swings when you tap it',
    text: 'Tap the ceiling lamp and it swings back and forth on its chain and slowly settles while the light changes. This also fixes a bug that hid the TV flicker, the lamp glow and the lava lamp behind the photo since the smooth fade.',
  },
  'Fließender Übergang beim Lichtwechsel': {
    title: 'Smooth change of light',
    text: 'When you change the time of day at the lamp, the room no longer jumps but slowly moves into the new light over a little more than two seconds. The next picture is fully loaded first so nothing stutters, and the lamp glow, the dust in the sunlight, the TV flicker and the night fade along. The hourly change with the real sun is just as smooth.',
  },
  'Tageszeit per Tipp auf die Lampe': {
    title: 'Change the time of day with the lamp',
    text: 'Tap the ceiling lamp in the room to change the time of day: morning, day, evening, night and back to "Auto", where the light follows the real sun. The sign on the lamp shows what is set, and "back to real daylight" below the room takes you straight back. The pictures fade softly into each other. Works in the living room and the teen room.',
  },
  'Jugendzimmer der 90er als zweiter Raum': {
    title: 'A 90s teen room as a second room',
    text: 'Below the living room you can now switch between "80s living room" and "90s teen room". The teen room comes with the usual mess: clothes and socks on the floor, a pizza box, chips and cans, a game console with tangled cables, a see-through phone, a stereo with CDs, posters, glow-in-the-dark stars on the ceiling and the friendship book on the beanbag. Every area sits on the same things, the light follows the real sun as before, and the lava lamp glows in the evening. Your choice is remembered.',
  },
  'Auto neben der Uhr näher herangezoomt': {
    title: 'Zoomed in on the car next to the clock',
    text: 'The picture now shows the rear of the 80s coupe up close, so the plate "RTRMIND" and the "TURBO" sticker are much bigger and easy to read. The clock is a little smaller and further left to make room.',
  },
  'Echtes 80er-Auto rechts neben der Uhr': {
    title: 'A real-looking 80s car right of the clock',
    text: 'Instead of the drawn toy car, a photorealistic dark red 80s coupe now stands to the right of the mantel clock, at night on a wet road, seen at an angle from behind. The plate "RTRMIND" is easy to read, a white "TURBO" sticker sits on the rear window, the tail lights glow softly and the picture fades gently into the night. The clock moved a little to the left to make room.',
  },
  '80er-Auto neben der Uhr': {
    title: 'An 80s car next to the clock',
    text: 'On the start screen, a boxy 80s coupe now stands in the night to the left of the mantel clock, seen at an angle from behind, with glowing tail lights, a little exhaust and the plate "RTRMIND". When you go back in time, it drives off.',
  },
  'Startbildschirm pulsiert langsamer': {
    title: 'The start screen pulses more slowly',
    text: 'The name, the slogan and the Start button now pulse at half the speed, calm and unhurried, still all on the same beat.',
  },
  'Ton und Vibration direkt am Startbildschirm ausschalten': {
    title: 'Sound and vibration off right on the start screen',
    text: 'At the bottom right of the start screen there are now two round buttons: one for sound off/on and one for vibration off/on. Both work instantly: the sound goes quiet on the spot, and a running vibration stops at once. Your choice counts for the whole app and is remembered, the Gaming edition included.',
  },
  'Startbildschirm pulsiert im Gleichtakt': {
    title: 'The start screen pulses in step',
    text: 'The name RetroMind, the slogan and the Start button now pulse on exactly the same beat, also while the button still says “Warming up …”.',
  },
  'Startbildschirm pulsiert, Schlüssel rüttelt': {
    title: 'The start screen pulses, the key rattles',
    text: 'On the start screen the name RetroMind, the slogan and the word “Start” in the button now pulse gently. When you press Start, the ignition key turns with a swing and rattles in the lock like a starter, the button shakes along, and Android phones vibrate with it.',
  },
  'Die Stube als echtes Wohnzimmer': {
    title: 'The living room looks real now',
    text: 'The living room on the start page now looks like a real photo: an early-80s living room with patterned wallpaper, a tube TV, a rotary phone and a fringed lamp. Everything can still be tapped and lights up briefly. The picture is alive: the TV flickers, the lamp glows, dust dances in the sunlight, notes rise from the radio, and when you tilt your phone you look around the room a little. On every full hour the light changes with the real sun: sunrise in the window, bright daylight, dusk with the lamp on and the moon at night.',
  },
  'Die Stube als Startseite': {
    title: 'The living room is your start page',
    text: 'In the photo album the start page is no longer one long scroll. At the top there is now a pixel living room, and every thing in it is an area: the calendar holds today’s games, the TV leads to the arcade, the radio to the music, the photo album to your memories and the train ride, the window to Back to the Future and the phone to the other guests. A tap zooms into the area, “Back to the living room” takes you out again. Red notes show what is still open. The light in the room changes on every full hour and follows the real sun: dawn in the morning, a sunbeam on the floor at noon, the lamp comes on in the evening, and at night the moon and stars are in the window.',
  },
  'Edler Leder- und Hochglanz-Look im Fotoalbum': {
    title: 'A noble leather and high-gloss look in the photo album',
    text: 'The bar at the bottom is now a strip of dark, grained leather with light stitching, and the active area sits in it like a polished brass button. The round “M” for the menu shines like a gold medal, the orange buttons (“Get on the train”, “Enter the hall”) like lacquered enamel with a reflection that runs across now and then, and the arcade card like black piano lacquer.',
  },
  'Spielhalle: Regen ohne schwarzen Block': {
    title: 'Arcade: rain without the black block',
    text: 'On some phones the wall behind the rain at the arcade entrance stayed black. The entrance now draws more sparingly, and the tilt effect turns itself off on phones that are too slow.',
  },
  'Vorladen beim Start, mit Anzeige': {
    title: 'Preloading at the start, with a display',
    text: 'While the start button is on screen, RetroMind already quietly loads everything it will need later: the start sounds, the rest of the app, then RetroMind Gaming and Back to the Future. Only one or two files at a time, so your phone isn’t overwhelmed, and loading pauses during the big animations. Under the start button you see a bar for each app showing how far along it is; afterwards a small line shows what is still loading. The key only turns once the start sounds are ready. Gaming and Back to the Future then open noticeably faster and smoother, and from the second start on it costs hardly any data.',
  },
  'Spielhalle: Regen, Spiegelungen und durch die Tür hinein': {
    title: 'Arcade: rain, reflections and walking in through the door',
    text: 'The arcade entrance comes alive: rain falls in front of the door, drops splash on the street, the ARCADE sign ripples in the puddles and tints the wall and the awning. When the door opens, red light rays burst out, dust dances in the light, and you walk through the door until you stand right inside the hall, instead of everything turning white. Tilt your phone and the scene shifts a little in depth.',
  },
  'Spielhallen-Tür: echter Raum statt rotem Kasten': {
    title: 'Arcade door: a real room instead of a red box',
    text: 'When the arcade door swung open, a flat red area used to glow behind it that looked stuck on. Now you look into the real, dark hall, lit from inside by a flickering red emergency lamp; the door frame casts shadows inward, and the red light falls onto the wet street in front of the door instead of glowing as a rim around it.',
  },
  'Neuer Startsound: Golf-3-Zündung': {
    title: 'New start sound: a Golf 3 ignition',
    text: 'At app start you now hear a real ignition: a 1996 VW Golf 3 is started and the engine catches, instead of an engine stalling twice.',
  },
  'Zündung beim App-Start, Intro mit „Start“': {
    title: 'Ignition at app start, intro with “Start”',
    text: 'When you open the app, the engine now stalls instead of the guitar playing. Pressing “Start” silences it and the intro melody kicks in; once you’re in, “Retro Mind” is sung.',
  },
  'Gitarre schon beim App-Start': {
    title: 'Guitar right from the app start',
    text: 'Opening the app was silent until you pressed “Start”. Now the guitar already plays while the start button waits; after “Start” it turns into the jingle, and once you’re in, “Retro Mind” is sung.',
  },
  '„Retro Mind“ erst, wenn du drin bist': {
    title: '“Retro Mind” only once you’re in',
    text: 'After pressing “Start” you now hear just the guitar, without the stalling engine. Only once the start screen is gone and you’re in is “Retro Mind” sung, half a second later.',
  },
  'Spotify bleibt beim App-Start im Hintergrund': {
    title: 'Spotify stays in the background when the app starts',
    text: 'Opening the Android app brought Spotify to the front every time. Now RetroMind never brings Spotify forward on its own: it connects invisibly, and if that fails, a short note at the bottom says why. Spotify only asks for permission when you tap “Open Spotify” yourself.',
  },
  '„Retro Mind“ gleich nach dem Start': {
    title: '“Retro Mind” right after Start',
    text: 'After pressing “Start”, the stalling engine played first and then part of the jingle before “Retro Mind” was sung – a good seven seconds. Now the singer sings “Retro Mind” just half a second after the tap; the engine stalls underneath at the same time.',
  },
  'App-Start bleibt ruhig, bis du reingehst': {
    title: 'The app start stays quiet until you go in',
    text: 'Since the app connects to Spotify in the background, Spotify started playing the last song right away at launch and drowned out the guitar on the start screen. Now RetroMind holds Spotify until you go in: first the guitar, then the sung “RetroMind”, and after that your journey’s music.',
  },
  'App läuft auf dem Handy flüssiger': {
    title: 'Smoother on phones',
    text: 'On phones RetroMind stuttered everywhere, in the Android app too. The main culprit was the CRT look over the whole app, which blurred and recoloured the entire screen on every frame and every scroll step. On phones and tablets the stripes, edge and flicker stay, but without those expensive filters; the Christmas lights blink more sparingly and half as many snowflakes fall. If the app can’t connect to Spotify in the background, a short note at the bottom now says why.',
  },
  'Android-App: Spotify spielt im Hintergrund': {
    title: 'Android app: Spotify plays in the background',
    text: 'In the RetroMind app, Spotify used to jump to the front so full songs could play. Now RetroMind connects to the Spotify app invisibly when it starts: RetroMind stays in front, Spotify plays the full songs in the background, and play, pause and skip in the player control Spotify directly – even without signing in to Spotify in RetroMind. The very first time, Spotify asks for permission once. Install the new `RetroMind.apk` once for this; if the connection doesn’t work, Spotify opens as before.',
  },
  'Google-Anmeldung in der Android-App': {
    title: 'Google sign-in in the Android app',
    text: 'In the RetroMind app, tapping “Sign in with Google” did nothing, because Google blocks sign-ins in browsers built into apps. Now the sign-in opens in Chrome; afterwards one tap (or nothing at all) takes you back into the app and you’re in – including Google sync that stays signed in. Install the new `RetroMind.apk` once for this.',
  },
  'RetroMind als Android-App': {
    title: 'RetroMind as an Android app',
    text: 'RetroMind is now also an app for Android phones, to download as `RetroMind.apk` from the GitHub release “android”. When the app starts, Spotify opens once by itself, so the journey plays full songs; back in RetroMind the ignition key is waiting. Everything else is the same RetroMind as in the browser and stays up to date by itself.',
  },
  'Zeitsprung zu Back to the Future: langsamer, hin und zurück': {
    title: 'Time jump to Back to the Future: slower, there and back',
    text: 'Opening Back to the Future now takes a little over 3 seconds instead of 2, and the jump back to RetroMind almost 3 instead of just over 1. The year counter starts slowly, races in the middle and brakes before the target, so you see the years go by – on the way back to today too.',
  },
  'Heute im Spiel': {
    title: 'Today’s games',
    text: 'The start page is no longer an endless scroll. The year riddle, the lost habit, the back-then poll and the question of the day no longer sit one under the other but as four colourful tiles right below the green box. You see at a glance what is still open today (x/4) and what is ticked off. A tap opens the card in a window from below, and once you are done, “Next” takes you straight to the next one.',
  },
  'Herz im Player speichert bei Spotify': {
    title: 'The heart in the player saves to Spotify',
    text: 'Signed in with Spotify, the heart next to the song title now puts the song straight into your Spotify Liked Songs instead of only into RetroMind. If the song is already there, the heart is filled right away; a second tap takes it out again. Without a Spotify login, the heart keeps saving songs in the app as before.',
  },
  'Spotify-Anmeldung bleibt': {
    title: 'Your Spotify login stays',
    text: 'RetroMind now remembers that you were signed in with Spotify. If the login gets lost, the app signs you back in by itself when you open it: if you are still signed in at Spotify, it just looks like a quick reload. And the login no longer drops out on all your devices just because one device held an outdated key.',
  },
  'Damals-Umfrage': {
    title: 'Back-then poll',
    text: 'The start screen now has a question about back then every day, with four answers to tap: What did you love to eat as a kid? Which console was yours? What was cool, what was totally uncool? Only after your tap do you see what the other guests picked, as bars with their initials. You can still change your answer during the day.',
  },
  'Vergessene Gewohnheit des Tages': {
    title: 'Lost habit of the day',
    text: 'Under the year riddle there is now a new card every day with something we all used to do and hardly do any more, even though it is worth it: knowing phone numbers by heart, writing a letter by hand, finding the way with a map and much more. The card shows how it was back then, why it is still good and a small challenge. Tap “I did it” and your initials land on the weekly table “Old-school heroes this week” that all guests can see.',
  },
  'Feuerwerk bei jedem Knopfdruck': {
    title: 'Fireworks on every button press',
    text: 'Tapping a button in RetroMind now sets off a small firework: sparks in gold, orange and red shoot out from your finger, leave glowing trails, fall and twinkle out. Big buttons pop bigger than small ones.',
  },
  'Level-up-Sound statt Power-up': {
    title: 'Level-up sound instead of power-up',
    text: 'Tapping Gaming or Back to the Future now sounds like a real level change instead of the earlier power-up.',
  },
  'Power-up-Sound beim Klick auf Gaming und Back to the Future': {
    title: 'Power-up sound when you tap Gaming or Back to the Future',
    text: 'Tapping Gaming or Back to the Future now plays a real power-up sound instead of the old charging hum.',
  },
  'Start-Knopf bei jedem App-Start': {
    title: 'A start button every time the app opens',
    text: 'When you open RetroMind, you now always see a clean screen first with the RetroMind logo, the slogan and one big "Start" button with an ignition key, whether or not the browser already allows sound, and even with sound off. The button looks like the rest of the app (warm night light, chrome logo, metal button). One tap turns the key, the engine cranks and the metal jingle kicks in.',
  },
  'Hallenmusik springt nicht mehr im Sekundentakt': {
    title: 'Arcade music no longer skips every second',
    text: "Since Gaming opens right over RetroMind, RetroMind's music and the arcade music fought over the same Spotify access: each thought the other's song had ended and started a new one, so in the arcade a different song began almost every second. Now RetroMind's music stays quiet while you're in the arcade, and the arcade goes silent as soon as you're back in RetroMind. Songs play all the way through again.",
  },
  'Der Motor startet sofort': {
    title: 'The engine starts right away',
    text: 'The broken engine cranks (and dies) as soon as you open the app, then the metal jingle follows. If the browser doesn\'t allow sound yet, a dark screen shows just one button, "Let\'s go", with a key that turns when you tap it, and the engine cranks at once. "Go back in time" is there from the start again.',
  },
  "Erst den Schlüssel umdrehen, dann rockt's": {
    title: 'Turn the key first, then it rocks',
    text: 'The first time you open RetroMind, the welcome screen shows an ignition lock with "Turn the key" instead of "Go back in time". Tap it and the key turns, the starter cranks, the engine coughs and dies, a second, weaker try fails too (the screen judders along), and right then the band of the metal jingle kicks in. After that, "Go back in time" appears as usual. With sound off there is no key and the clock runs at once. The engine sound is a real recording (source in the imprint).',
  },
  'Leiseres, geheimnisvolleres Flüstern beim Start': {
    title: 'A softer, more mysterious whisper at the start',
    text: '"The power of your past" when you press "Go back in time" now sounds like a real, breathy whisper: quieter, a little slower, with a wide, soft echo that slowly fades away. The time machine\'s pull steps back even further.',
  },
  'Future- und Gaming-Symbol stehen wieder gerade': {
    title: 'Future and Gaming symbols stand straight again',
    text: 'After tapping "Future" or "Gaming" in the corner, the symbol stayed tilted on phones, even after coming back. Now it only tilts briefly when you hover over it with a mouse on a computer.',
  },
  'Der Sprung startet in deinem Reisejahr': {
    title: 'The jump starts in your travel year',
    text: 'The year counter when switching to Gaming and to Back to the Future now starts at the year the time machine has taken you to, instead of always at today. If you are in 1989, for example, it counts from 1989 to 1982 on the jump into the arcade, and on the way back you land in 1989 again. Without a journey it starts at the current year as before.',
  },
  'Jahreszähler springt beim Sprung nicht mehr zurück': {
    title: 'The year counter no longer jumps back during the jump',
    text: 'When switching to Gaming (and to Back to the Future), the year counted to its target – 1982 or 30 years into the future – but briefly jumped back to the current year at the moment of arrival. Now the target year stays until the app is there.',
  },
  'Musik blendet aus, wenn du zu Gaming wechselst': {
    title: 'Music fades out when you switch to Gaming',
    text: 'When you jump into the arcade, RetroMind\'s music slowly gets quieter and then stops, so it doesn\'t play into the hall. When you jump back to RetroMind it gently fades back in after the landing (if it was playing before). The music bar no longer shows under Gaming.',
  },
  'Gaming gehört jetzt richtig zu RetroMind': {
    title: 'Gaming is now truly part of RetroMind',
    text: 'RetroMind Gaming now opens right over RetroMind, just like Back to the Future, without leaving the page: tap "Gaming", the arcade machine in the living room, the arcade in the photo album or "Go to module: Gaming" and a time jump with sound starts – this time in pink and yellow back into the arcade years, the counter racing to 1982. "Back to RetroMind" in the hall, the back button or Esc jump you back to today. The music keeps playing, and next time you are right where you left off. A middle click still opens Gaming in its own tab.',
  },
  'Musikplayer unten jetzt über die ganze Breite': {
    title: 'Music player at the bottom now spans the full width',
    text: 'On phones the player still kept room on the right for the round "?", which no longer exists (the help sits in the side menu). Now it reaches from edge to edge, and the song title has even more room.',
  },
  'Mehr Platz für den Musikplayer unten': {
    title: 'More room for the music player at the bottom',
    text: 'On phones the player at the bottom was indented on both sides, although there is no button on the left any more. Now it uses the full width up to the "?", and the song title gets more than twice the room and is easy to read.',
  },
  '„The power of your past“ geflüstert beim Start': {
    title: '"The power of your past" whispered at the start',
    text: 'When you press "Go back in time", the metal singer no longer shouts: instead a voice mysteriously whispers "The power of your past" with a light echo. The time machine\'s pull is a little quieter while it does, so you hear every word.',
  },
  'Intro so laut wie die Musik danach': {
    title: 'Intro as loud as the music after it',
    text: 'The metal jingle at the start and the shout "The power of your past!" are a bit louder (about 3.5 dB), so the music after the start no longer kicks in clearly louder than the intro.',
  },
  'Slogan leuchtet genau beim Gesang': {
    title: 'Slogan lights up right with the singing',
    text: "In the intro song, \"The power of your past\" no longer lights up a second early, but only when the singer really sings the line.",
  },
  '„Welcome to“ statt „Willkommen bei“': {
    title: '"Welcome to" in every language',
    text: 'Above the RetroMind logo it now always says "Welcome to", even with the app set to German, to match the English slogan.',
  },
  'Slogan leuchtet auch im Intro-Song': {
    title: 'Slogan lights up in the intro song too',
    text: "When the singer shouts \"The power of your past\" as the intro song plays on, the line under the name on the welcome screen lights up yellow, not only after you press start.",
  },
  'Kein Spotify-Hinweis mehr über dem Logo': {
    title: 'No more Spotify hint over the logo',
    text: "The hint \"Only previews: open your Spotify app for full songs\" no longer sits at the top over the RetroMind logo. The way to full songs stays at the bottom of the welcome screen and in the music panel.",
  },
  'Das Metal läuft am Stück weiter': {
    title: 'The metal plays on in one piece',
    text: "After the intro the music no longer starts over more quietly: Marco's song simply plays on, without a break or a jump in volume. Only at the end of the song does it loop back seamlessly to the guitar part.",
  },
  'Name und Slogan leuchten beim Ruf': {
    title: 'Name and slogan light up with the shout',
    text: "When the singer shouts \"Retro Mind\" in the intro, the big \"RetroMind\" lettering on the welcome screen lights up bright yellow for that moment. And when he shouts \"The power of your past!\" after you press start, the line \"The power of your past\" lights up yellow.",
  },
  'Kein Gong mehr beim Start': {
    title: 'No more gong at the start',
    text: "After \"Go back in time\" it now goes straight from the metal shout into the Stube's music, without the gong in between. Switching the decade still strikes it.",
  },
  'Metal statt Tick-Tack': {
    title: 'Metal instead of tick-tock',
    text: "After the intro, the welcome screen now keeps the metal playing instead of the mantel clock's ticking: the guitars from Marco's jingle (after the singing), as a seamless loop of about half a minute. The clock's hands keep running, only the ticking is gone. When you press start, the music stops and the singer shouts \"The power of your past!\".",
  },
  'Der ganze Ruf beim Start': {
    title: 'The whole shout at the start',
    text: "When you press \"Go back in time\", the singer now shouts the whole line \"The power of your past!\" (before, it stopped after \"The power\"). While he shouts, the time machine's pull is much quieter, and the gong only strikes once he is done. Switching the decade doesn't bring the shout, only the start does.",
  },
  'Slogan „The power of your past“': {
    title: 'Slogan "The power of your past"',
    text: "Under \"RetroMind\" you now find the slogan from the intro jingle, \"The power of your past\": on the welcome screen (instead of \"The ticket to your past\") and under the big logo on the start page (instead of \"… welcome back to the past\").",
  },
  '„The power of your past!“ beim Start': {
    title: '"The power of your past!" at the start',
    text: "When you start the time travel, the metal singer from the intro now shouts \"The power of your past!\", exactly as long as the pull into the time machine lasts, until the gong strikes.",
  },
  'Intro kürzer, Spruch ganz': {
    title: 'Shorter intro, the whole shout',
    text: "The intro with the singer now starts right with the band (the soft opening is gone) and only ends after the whole shout \"RetroMind – The power of your past!\"; before, it broke off after \"Retro\". After about six seconds the mantel clock starts ticking.",
  },
  'Neues Intro mit Sänger': {
    title: 'New intro with a singer',
    text: "The welcome screen's intro is now Marco's own metal jingle: it starts softly, then the band kicks in and a metal singer shouts \"RetroMind – The power of your past!\". After about eight seconds it ends and the mantel clock starts ticking.",
  },
  'Metal-Intro, dann läuft die Uhr': {
    title: 'Metal intro, then the clock starts',
    text: "The time travel welcome screen now opens with its own five-second 80s metal intro: a crash, a galloping guitar riff with double kicks, a screaming lead guitar playing the hook, a snare roll into the finale and a big final chord with a high guitar scream. Then the mantel clock starts ticking, and only then do its hands start to move. The intro plays once per visit as soon as the browser allows sound (otherwise after the first tap) and stays silent with sound off.",
  },
  'Jahresrätsel passt wieder aufs Handy': {
    title: 'Year riddle fits on your phone again',
    text: 'On narrow phones the year riddle was wider than the screen, so jumping to it made the page look too big and cut off on the left. The year display and the −10/−1/+1/+10 buttons now shrink to fit, text and spacing are a bit more compact on small screens, and the page no longer slides sideways.',
  },
  'Startton beim Öffnen von Back to the Future': {
    title: 'Start sound when Back to the Future opens',
    text: 'When Back to the Future appears after the time-jump flash, the app now starts with sound and light: a ring of twelve lights switches on with rising beeps, then it ignites with a flash, a shockwave, a bright chord and a chime, and the logo and name appear. The music stays down meanwhile so you can hear the start sound. A tap skips the animation.',
  },
  'Gast-Link ohne E-Mail': {
    title: 'Guest link without e-mail',
    text: 'In the admin area under “Guests” there is now a “Guest link without e-mail” button. It makes links that let someone without a Google account straight into RetroMind, RetroMind Gaming and Back to the Future, no sign-in needed. The guest shows up on the guest list as “gast-…@gast.retromind”; “Link” shows the link again later, “Remove” switches it off.',
  },
  'Neu: das Jahresrätsel „Welches Jahr ist das?“ und „Heute“ auf einen Blick': {
    title: 'New: the year riddle “Which year is this?” and “Today” at a glance',
    text: 'Under the living room there is a new riddle every day, the same for all guests. You get hints about a year (what happened then, the No. 1 hit, the decade) and five tries. Every miss tells you “later” or “earlier” and reveals one more hint. The quicker you get it, the more points. With your initials you land on today’s table next to the other guests, the flame counts your days in a row, and “Challenge your friends” sends your result without the answer via WhatsApp and the like. At the top of the green “Next” box you now see what is due today: year riddle, Advent door and question of the day to tick off, with “Today: 1 of 3 done”, a progress bar and a red “New” until you have played your first riddle.',
  },
  'Zeitsprung-Klänge deutlich lauter, Musik tritt zurück': {
    title: 'Louder time-jump sounds, the music steps back',
    text: 'When you switch to Back to the Future and back again, the charge-up, the boom and the chime used to get lost in the music. The effects are now more than twice as loud, and the music turns down during the jump (the embedded Spotify player, which has no volume, pauses for a moment) and comes back by itself after the arrival sound.',
  },
  'Playlist-Liste lässt sich wieder zuklappen': {
    title: 'The playlist list folds up again',
    text: 'When the list of your playlists in the music controls is open, the button now reads “− Close playlists”, highlighted in yellow, and one tap closes it again. The cover of the song that plays is centred again instead of sitting at the left edge.',
  },
  'Songs wechseln mit einem Wisch': {
    title: 'Change songs with a swipe',
    text: 'In the music bar and the big music controls (time travel, arcade and Back to the Future) you can now just swipe sideways: left plays the next song, right the one before. The song title slides in from that side. Up and down still scroll the page, and the sliders for the song position and volume still move without changing the song.',
  },
  'Songs aus dem Radio direkt in deine Spotify-Playlist': {
    title: 'Songs from the radio straight into your Spotify playlist',
    text: 'The music controls (also in Back to the Future and the arcade) have two new buttons under the song. “Open in Spotify” shows the song on Spotify; on a phone the Spotify app opens, where one tap adds it to a playlist. Signed in with Spotify, you don’t even have to leave RetroMind: “Add to playlist” shows your own playlists and your Liked Songs, and one tap puts the song in. The first time, sign in with Spotify once more, because RetroMind needs permission for your playlists.',
  },
  'Zeitreise: die Stube taut beim Start schneller auf': {
    title: 'Time travel: the living room thaws faster at the start',
    text: 'Warming up after the arrival now takes about 2½ seconds instead of more than 6. The living room is only frozen briefly, the ice melts more quickly and the drops run down faster. So the first question comes sooner, too.',
  },
  'Einheitliche Verknüpfungen zu den Modulen': {
    title: 'Consistent links to the modules',
    text: 'In quick access the ways out are now called “Go to module: Gaming” (before: “Arcade”) and “Go to module: Future” (before: “Back to the Future”). Settings also says “Go to module: Gaming”.',
  },
  'Auch der Rückweg zu RetroMind ist ein Zeitsprung': {
    title: 'The way back to RetroMind is a time jump too',
    text: 'When you tap “RetroMind” in Back to the Future, the time machine audibly powers down (a falling hum while the rush swells), the tunnel, lightning and stars run backwards, and the year counter races from the future back to today with the RetroMind symbol in the middle. On landing there is a boom with a falling chime, a flash and a shockwave, then the circle closes onto the spot you started from. With the sound in RetroMind turned off, it stays silent.',
  },
  'Der Sprung zu Future kracht jetzt richtig': {
    title: 'The jump to Future really bangs now',
    text: 'When you switch to Back to the Future, the time machine audibly charges up (a rising hum and rush), lightning flickers around the symbol, stars shoot out of the middle, the screen shakes when the energy peaks, and on arrival there is a boom with a bright chime, a white flash, a shockwave and two fire trails. Going back to RetroMind lands with a soft thud. With the sound in RetroMind turned off, it stays silent.',
  },
  'Back to the Future statt Horizon': {
    title: 'Back to the Future instead of Horizon',
    text: 'Horizon is gone. In its place “Back to the Future” opens now, an app of its own that is only about the future: a time jump 1 to 50 years ahead, confirmed dates and trends, guesses and “what if”, where you tap “I believe it” or “Never”, and the time capsule. Getting there is a time jump now: a neon grid, streaks of light, the year counter racing ahead, a flash – and you are in. The music keeps playing. In the photo album look the area at the bottom is now called “Future”.',
  },
  'Das nächste große Ereignis unter „Als Nächstes“': {
    title: 'The next big event under “Next”',
    text: 'Below the next step, the green “Next” box now shows the next big event after the date you travelled to, with a picture and the month, for example “Nov 1989 · The Berlin Wall falls”. Tap it for a window with a bigger picture, a few sentences about it and a link to Wikipedia. Pick another travel date and the event changes with it. It stays visible even when the box is folded up.',
  },
  'Musik auch in Horizon': {
    title: 'Music in Horizon too',
    text: 'When you are in RetroMind Horizon, the same music bar as in RetroMind now shows at the bottom edge: back, pause/play, next, the song playing and the heart to save it. Tapping the song opens the full music controls, right over Horizon. Horizon ends above the bar, so nothing is covered.',
  },
  'Premium wird wieder erkannt': {
    title: 'Premium is recognized again',
    text: 'Since its changes in February 2026, Spotify no longer tells apps whether an account has Premium. RetroMind therefore took every account for Spotify Free, Premium accounts included, and only played 30-second previews. Now an account only counts as Free if Spotify explicitly says so; for all others RetroMind tries full songs, and if Spotify refuses, the regular player takes over by itself as before.',
  },
  'Startbildschirm lässt sich scrollen, Premium-Konto wählbar': {
    title: 'Start screen scrolls, Premium account selectable',
    text: 'If the start screen doesn’t fit on your phone (small display or large text), you can now scroll it down, so the “Full songs” switch is no longer cut off. If Spotify reports an account without Premium, there is now the button “Sign in with your Premium account” next to the note: Spotify then asks which account you want to use.',
  },
  'Schalter „Ganze Songs“ gut sichtbar, Spotify-Knopf immer da': {
    title: '“Full songs” switch easy to see, Spotify button always there',
    text: 'The “Full songs (Spotify Premium)” switch on the start screen is now as big as the music switch above it, glows Spotify green when it is on and is easy to hit with a finger. And the green button no longer stays away when RetroMind can’t tell right away whether full songs will play: after three seconds at most it offers to sign you in to Spotify or (on a phone) to open the Spotify app.',
  },
  'Timetravel heißt jetzt RetroMind Horizon': {
    title: 'Timetravel is now called RetroMind Horizon',
    text: 'RetroMind itself is already the time journey, so “Timetravel” said the same thing twice. The module for what just happened and what is coming is now called “Horizon”: the look ahead. The new name shows in the corner at the top, in the photo album tab, on the start card, in the menu and in the controls, and the logo has the new lettering. The address stays the same.',
  },
  'Was seitdem geschah': {
    title: 'What happened since',
    text: 'Under “Welcome to the year …” there is now, next to the video, the button “✨ What happened since”. It shows a timeline of the big sensations from your destination date up to today, year by year with the month: from the Moon landing and the fall of the Berlin Wall to the first iPhone and the 2026 World Cup. Only what happened after your date counts. The first eight come first, “Show all … up to today” opens the rest. At the end stands “Today”, with the way into RetroMind Timetravel, where it goes on with what’s coming. In the photo album look you find it under “Your year”.',
  },
  'Schalter „Ganze Songs“ beim Start': {
    title: '“Full songs” switch at the start',
    text: 'Under “Real hits of your decade” there is now the switch “Full songs (Spotify Premium)”. When it is on, RetroMind checks before the time journey, on phone and computer, whether the songs will play in full. If not, a green button offers to sign you in to Spotify or to open the Spotify app; with Spotify Free or a browser without full playback, RetroMind says there are only 30-second previews. With the switch off, the journey starts without a check, with the previews.',
  },
  'Symbole im Zeitstrudel jetzt gut zu sehen': {
    title: 'Symbols in the time vortex now easy to see',
    text: 'The symbols of the destination decade were hiding behind the clock and the time display and were too faint. Now they float in front, bigger, brighter and a little longer, but still washed-out, glowing outlines.',
  },
  'Symbole des Ziel-Jahrzehnts im Zeitstrudel': {
    title: 'Symbols of the destination decade in the time vortex',
    text: 'When the time journey starts, at the beginning and with every new destination, a few symbols of the decade you are travelling to flash up in the vortex: just washed-out, warmly glowing outlines, each for a moment, then the vortex pulls them along. For the 80s a Walkman, a puzzle cube and a video tape, for example; for the 90s a Tamagotchi, a CD and a floppy disk. With reduced motion they stay away.',
  },
  'Timetravel und RetroMind werden eins': {
    title: 'Timetravel and RetroMind become one',
    text: 'Timetravel no longer opens in a new tab but right here, with a little time journey in between: a time tunnel opens from the spot you tap, the hourglass turns, the years count up to today, and then you are in Timetravel. “RetroMind” at the top takes you back (so does the back button), and the tunnel closes again. Your music keeps playing all the time. Timetravel now wears your look: the paper and fonts of Classic, Night shift, Retro Warm or Photo album. The second time it opens faster, and Timetravel is where you left it.',
  },
  'Timetravel und Gaming tauschen die Plätze': {
    title: 'Timetravel and Gaming swap places',
    text: 'In the classic look and in Night shift Timetravel now sits at the top right and Gaming at the top left. In Retro Warm Timetravel is at the far right of the top strip, with the joystick just left of it.',
  },
  'Timetravel-Knopf oben links': {
    title: 'Timetravel button at the top left',
    text: 'In the classic look and in Night shift the Timetravel symbol with “Timetravel” underneath now sits at the top left, opposite “Gaming”; in Retro Warm it sits in the top strip next to the joystick. A tap opens RetroMind Timetravel in a new tab, and a dot shows it is new until you have opened it once.',
  },
  'Der Weg in RetroMind Timetravel klappt': {
    title: 'The way into RetroMind Timetravel works',
    text: 'Opening Timetravel used to show “No valid guest pass”. Timetravel now has its own key for the guest list, so the door lets your guests through again. The other apps stay as they are.',
  },
  'Die Zeitachse ist jetzt eine eigene App: RetroMind Timetravel': {
    title: 'The time line is now an app of its own: RetroMind Timetravel',
    text: 'Like RetroMind Gaming it now has its own address (retromind-timetravel.vercel.app) and opens in a new tab, so the music here keeps playing. In the photo album look it has its own area “Timetravel” at the bottom, between “Memories” and “Arcade”, with a dot until you have opened it once; from there you jump straight to “What’s coming”, “Just happened”, “Back then they thought…” or the time capsule. In the other looks the card is on the start page, plus the entry in the menu and in the controls. The same guests as here get in, without signing in again; in Omni Admin the app can be enabled for single guests. What you guessed or put in capsules in the built-in time line does not carry over. Timetravel has its own pixel logo in the RetroMind style: the light bulb with a brain on an hourglass.',
  },
  'Zeitachse: Musik läuft weiter, und die App erklärt sich': {
    title: 'Time line: the music keeps playing, and it explains itself',
    text: 'The time line now opens right over the living room instead of as a page of its own, so the music no longer stops; “Back to RetroMind” or your phone’s back button take you straight back. You find it on the start page as a dark card “Time line: what just happened, what’s coming?” and in the menu (your initial at the top right) under “Your journey”, both marked “New” until you have opened it once. On your first visit a short introduction explains the four areas (later again behind the ? at the top). Every area has a “How it works here” box, the start area shows “Your next step” with where you stand (guesses, capsules, points), new news are marked “New”, and after every button a short note says what happened. When the AI has used up its quota, it now says so, and that “Back then” and the time capsule still work.',
  },
  'Neu: die Zeitachse – zurück, jetzt, nach vorn': {
    title: 'New: the time line – back, now, forward',
    text: 'Under “Time line: what’s coming” in the controls (or straight at /zeitachse) a new area opens in a dark retro-future look. One line shows the past solid and the future dashed, because it is still open. “Just happened” shows what really went on in the last 30 days, and “What’s coming” sorts the future by how certain it is: “Confirmed” (confirmed dates, as a calendar reminder if you like), “Emerging” and “What if”. The AI finds the news with Google Search, and the sources are listed below. In “Back then they thought…” you guess whether old predictions such as the picture phone or the nuclear car came true. In the time capsule you seal your own predictions for 1, 5 or 10 years; only then can they be opened again. Right guesses earn fortune-teller points.',
  },
  '„Als Nächstes“ verrät, was morgen kommt': {
    title: '“Next” tells you what tomorrow brings',
    text: 'Once everything for today is done, the line under “Everything done for today.” now also says what is waiting tomorrow, for example “Tomorrow: door 10 of your Advent calendar and a new question of the day.” After December 24 it only mentions the new question of the day.',
  },
  '„Als Nächstes“ klappt beim ersten Tippen auf': {
    title: '“Next” opens on the first tap',
    text: 'On phones the folded “Next” box sometimes needed two taps before it opened. Now it reacts as soon as your finger leaves the screen, so the first tap is enough.',
  },
  'Advent steht unter Gaming': {
    title: 'Advent now sits under Gaming',
    text: 'The “Advent” Christmas tree at the top right now sits right under the Gaming joystick instead of to its left, the two neatly stacked. That keeps it clear of the RetroMind logo. This applies to the designs without a top bar (Classic and Night shift).',
  },
  '„Als Nächstes“ klappt ein, wenn alles erledigt ist': {
    title: '“Next” folds up when everything is done',
    text: 'Once everything for today is done, the green “Next” box shrinks to a single slim line. Tap it to open it and get the button to your book again; tap again to fold it back. While something is still due it stays open as before.',
  },
  'Endgegner der Woche statt des Tages': {
    title: 'Boss of the week instead of the day',
    text: 'The arcade now has one boss per week instead of a new one every day. Every Monday a new boss moves in and stays until Sunday, so you can wear him down over several days: he keeps his wounds, and your three hearts are full again every day. Because he comes less often he pays more: +10 coins per round, +120 for the win, +50 without missing a goal and +30 as the first in the hall that week, up to 230 coins. Every fifth week the Arcade Overlord comes with four rounds and double coins. The table of boss slayers now covers the whole week.',
  },
  'Menü lässt sich immer schließen': {
    title: 'The menu can always be closed',
    text: 'In the controls and settings panel the ✕ at the top right now stays in place, even when you scroll far down. And the handle at the right edge no longer disappears when the panel opens: it moves along to the panel’s left edge, and one tap on it closes the menu again. In every design, on phones and in the Gaming edition.',
  },
  '„Next:“-Rahmen blinkt nur, wenn heute noch etwas ansteht': {
    title: 'The “Next:” frame only blinks when something is still due today',
    text: 'As long as something is still to do today (a train ride question, the Advent door, the question of the day), the green frame blinks faster and brighter. Once everything is done, the frame stays still.',
  },
  '„Next:“-Kasten: Tür öffnet sich, grüner Rahmen blinkt': {
    title: '“Next:” box: the door opens, the green frame blinks',
    text: '“Open door 8” in the “Next:” box did nothing while you were already in the Advent calendar. Now today’s door opens and its surprise shows, wherever you are. The frame is now a bold, thick green, the heading sits on a green label, and the frame blinks very slowly (with “reduce motion” it stays still).',
  },
  '„Next:“ steht jetzt auch über „Willkommen im Jahr …“': {
    title: '“Next:” now also stands above “Welcome to the year …”',
    text: 'The green-framed box with your next step now shows in every design and on every stop, right above “Welcome to the year …”, not only at the top of the photo album’s living room. It starts with “Next:” and names what is due: the next question of the train ride, today’s Advent door, the question of the day or your book. One tap on its button takes you straight there. Along the way, the “Next stop” button at the bottom of the stops has its old look back (it had accidentally picked up a green frame too).',
  },
  'Ein Adventskalender für RetroMind und die Spielhalle': {
    title: 'One Advent calendar for RetroMind and the arcade',
    text: 'The two Advent calendars are now one. The doors hang in the same order in RetroMind and in the arcade, and behind every door there are both: the RetroMind surprise (a song, Grandma’s recipe, a story or a memory question) and the arcade’s present (coins, a quiz, coin rain, a hall present …), with a button that takes you straight to the same door in the other app. A door you open in one app is open in the other too; in the arcade a red “!” shows the present there is still waiting to be collected. The 6 PM reminder now comes just once, for the shared calendar.',
  },
  'Die Stube ist der Einstieg, oben steht „Als Nächstes“': {
    title: 'The living room is where you start, with “Next:” at the top',
    text: 'Opening the app now always takes you to the living room. The train ride no longer starts by itself, only when you choose it. At the very top a green-framed box “Next:” shows exactly one next step: while questions are open, the train ride with station and question (say “Continue your train ride: Kinderwiese, question 1 of 9”), otherwise in December today’s Advent door, then the question of the day, and finally “Open your book”. Right below it is the living room, and everything else follows further down.',
  },
  'Heimkehr in die Stube': {
    title: 'Coming home to the living room',
    text: 'Leaving the train ride (“Off to the living room”, “Take a break in the living room”, “Get off”) no longer just drops you back on the start page. The train stops with a toot, the screen dims, a wooden door swings open and warm lamp light floods the screen, with “Last stop – Welcome back to the living room” and a little chime, then everything fades softly into the living room. With “reduce motion” only the greeting shows briefly.',
  },
  'Neues Menü im Fotoalbum-Design': {
    title: 'A new menu in the photo album look',
    text: 'Step 4, the last step of the new design: the round “M” at the top right now opens a tidy menu instead of the long side panel. At the top you see your name and whether your journey is backed up with Google. Below come clear groups: “Listen and look” (music, sound on/off, text size, look), “On the go” (notifications, language, install as an app), “Your journey” (timetable, life line, chat corner) and “Help” (what’s new, questions about the app, feedback, your data). Sound, text size, language and notifications switch right there. Everything else is under “All settings”. In December the arcade also shows which Advent door is new today.',
  },
  'Erinnerungen als Polaroid-Buch': {
    title: 'Memories as a polaroid book',
    text: 'Step 3 of the new design: the “Memories” area in the bar at the bottom now shows your book. Every memory is a little polaroid with your answer as a quote and where it came from underneath (say “Train ride · Childhood”); short answers show the question too. Everything is sorted by decade (“The 80s”, “The 90s” …), and at the top you can filter by childhood, youth and later. “Share” sends a small selection to family or friends, and “Leaf through as a book” opens the life line as before. While the book is still empty, a button takes you straight onto the train.',
  },
  'Die Zugfahrt im Fotoalbum-Look': {
    title: 'The train ride in the photo album look',
    text: 'Step 2 of the new design: the train ride now looks like the rest of the app. Light paper instead of dark wood, the window in a petrol frame like a photo glued into an album, headings in the album typeface. The answer cards lie straight and calm, picked ones turn petrol blue, and “All aboard” is the one orange button. The clock, station sign, landscape, weather, stamp and departure board are all still there. In the Classic and Night Shift designs the train ride stays as it was.',
  },
  'Station geschafft: Stempel, Funken und eine richtige Abfahrt': {
    title: 'Station done: a stamp, sparks and a proper departure',
    text: 'When you finish a station of the train ride, a round “Told” stamp lands on the card with a soft thump, little sparks fly and your phone buzzes briefly, with “Congratulations! Station … complete” underneath. Moving on is a moment of its own now: the view rises to the window, a board announces “The train is leaving – mind the doors! Next stop: Rainbow Avenue”, the conductor whistles, the horn sounds, and only then does the train roll. At the end of a station you can tap any answer to answer just that question again. “Repeat station” goes through all its questions once more with your answers filled in, and “Start over” clears the station (after asking) and begins it fresh. Both are in the timetable too, for every station you have started.',
  },
  'Auch bei Haustier und Traumberuf mehrere Antworten': {
    title: 'Several answers for pets and dream jobs too',
    text: 'For “Which pet did you have?” and “What did you want to be?” you can now tick several cards as well, say dog and cat, or first firefighter and then pilot. With several pets, the train ride then asks “What were their names?”.',
  },
  'Mehrere Antworten auf einmal': {
    title: 'Several answers at once',
    text: 'For questions where more than one answer fits, you can now tap several cards, for example “What did you collect?”, toys, sweets, favourite TV show, posters, fashion, hangout, music player, film and the big new gadget at home. Picked cards get a tick, and you can add something of your own. It all goes into your book together. Questions about a first or about exactly one thing keep one answer. Long words like “Kinder Surprise figures” no longer stick out of the card.',
  },
  'Neues Design „Fotoalbum“: die App sieht ganz neu aus': {
    title: 'New design “Photo album”: the app looks all new',
    text: 'RetroMind has a new look like a photo album from the living-room cupboard: cream paper, petrol, 70s orange and mustard, warm headings and a typeface that is especially easy to read. At the top the app greets you with the date and your destination, on the right sit the Advent calendar and the round “M” for the menu. At the bottom there is now a fixed bar with four areas: Home, Train ride, Memories and Arcade. On “Home” your next step on the train ride is on top, then the question of the day, “Your year” (tap for the year’s film), “Your book”, the parlour and “More from back then”. The arcade is a calm entrance; inside, RetroMind Gaming stays as it is. Snow no longer drifts over the text. The train ride and the memories get the new look in the next steps. You can still pick the previous designs in the settings.',
  },
  'Die Stube ist aufgeräumt': {
    title: 'The parlour is tidied up',
    text: 'The time travel start page used to be seven phone screens long. Now your next step is on top, the train ride with “Board the train”, followed by the parlour and the question of the day. Everything else sits under “More from back then” behind six tiles that open when you tap them: travel date, today back then, decades, archive, family book and memory book. The welcome text only shows on your first visit. “Install the app”, “Calendar” and “How RetroMind handles your data” are in the side panel. Instead of the handle at the right edge, the parlour has a “Menu” button at the bottom right of the ticker, so nothing covers the cards any more. The round “?” is now “Questions about the app” in the menu, and “Back to top” is gone on phones because the page is short enough. This applies to the “Retro Warm” design.',
  },
  'Leichter zu lesen und zu treffen': {
    title: 'Easier to read and to tap',
    text: 'After a walk through the whole app, a lot is bigger and easier to tap. The labels of the time display (month, day, year, destination, present) and the hints in the side panel are bigger. Small links like “Privacy” and “Legal notice”, the side panel’s ✕, the check boxes, “Timetable”, “My life line”, “Speak your answer” and the ticker arrows have a finger-sized touch area. On phones the side panel handle is slimmer and covers less. While you type in a field, the round “?” and “↑” buttons step aside. On the train ride, typing a favorite band is enough: “Ride on” takes it along, even without “+”.',
  },
  'Zugfahrt: der Knopf für die Seitenleiste funktioniert wieder': {
    title: 'Train ride: the side panel button works again',
    text: 'During the train ride (life interview) the side panel with all settings opened behind the train: you saw nothing, and the button at the edge was gone. Now it opens on top of everything as it does elsewhere, in the life line too.',
  },
  'Gaming: auch ein Tipp auf „Willkommen zurück“ öffnet die Tür': {
    title: 'Gaming: tapping “Welcome back” opens the door too',
    text: 'The greeting outside the arcade sits on top of the door. Tapping the “Welcome back, …!” text now takes you inside just like tapping the door itself.',
  },
  'Gaming: oben links geht es erst zum Eingang, dann zu RetroMind': {
    title: 'Gaming: top left takes you to the entrance first, then to RetroMind',
    text: 'In the arcade, the button top left above the logo now says “Back to the entrance” and takes you outside the door. There, top left, “Back to RetroMind” takes you to the time journey as before.',
  },
  'Zugfahrt: erst in Ruhe ankommen, dann zur Frage': {
    title: 'Train ride: arrive calmly first, then the question',
    text: 'When you board and at every new station, the window picture now stays for a while before the view slowly glides down to the question. When boarding it waits until the ice over the parlour has fully thawed, at a new station until the ride and the “ding-dong” are over. Then it glides down more gently. If you scroll yourself, it leaves you alone.',
  },
  'Gaming: kein Songwechsel mehr kurz nach dem Betreten der Halle': {
    title: 'Gaming: no more song switch right after entering the hall',
    text: 'Entering the arcade, a song sometimes started, broke off and another one began. If the Spotify app on your phone only wakes up after you walk in, the same song now carries on instead of a new random one. And the Spotify app gets more time to start before the hall skips to the next song on its own.',
  },
  'Zugfahrt: Bandauswahl wieder lesbar': {
    title: 'Train ride: band picker readable again',
    text: 'In the dark “Night Shift” design, the favorite bands block in the interview was dark on dark and hard to read (the input, the plus button, your bands and the ideas). The light interview card now keeps its light colors in every design.',
  },
  'Zugfahrt: Weiterfahren fühlt sich an wie Losfahren': {
    title: 'Train ride: “All aboard” really sets off',
    text: 'You can now feel every tap on “All aboard”: the button sinks in, glows briefly and says “🚂 Off we go …”, the phone gives a short buzz, the horn sounds and the landscape outside rushes past for a moment, even between two questions at the same station. Then the screen glides slowly to the next question, and when you board it sinks down to the question by itself after a look at the station and the window. If an answer is still missing, the cards wiggle and a hint tells you what is needed. The clatter of the rails can now always be heard softly, even during a short stop.',
  },
  'Zugfahrt: echtes Zughorn und Schienenrattern': {
    title: 'Train ride: a real train horn and clattering rails',
    text: 'The train sounds real now. Every departure and every arrival gets a train horn, and while the train rolls the rails keep clattering, a little faster on the way to the next station. It goes quiet during a short stop. Both recordings are free to use (Pixabay). The arrival chime is gone in return.',
  },
  'Zugfahrt: Überraschungswetter, Zauberregen und Fahrgeräusche': {
    title: 'Train ride: surprise weather, magic rain and train sounds',
    text: 'Weather can now blow up outside the train window at random: a storm, hail, a thunderstorm with lightning or snowfall, depending on the season (snow in winter, thunder in summer). Most of the time it stays calm. Rain is magic: glowing colorful drops, twinkling sparkles, drops trickling down the glass and a rainbow. When the train moves on or goes back, you see the ride: the landscape rushes past (backwards when you go back), then the new station fades in gently. Weather and time change slowly, and the station clock keeps ticking. With quiet sounds too: wheels clattering on the ride, a chime on arrival, rain, little bells in the magic rain, wind, hail and thunder. All made in the browser, free, and silent when sound is off.',
  },
  'Zeitreise als Zugfahrt: das Lebensinterview': {
    title: 'Time Travel as a train ride: your life interview',
    text: 'Time Travel is now a train ride through your own life, playful and round. You sit in the compartment while a landscape of its own passes the window at every station: morning mist and birds at Daybreak Station, summer sun with a kite and a sheep at Kids’ Meadow, rain at dusk over the city on Rainbow Avenue. Every station has a station clock with its own time, a round station sign, weather and a mood; when the train moves on, the hands spin and it goes “ding-dong”. At every station one question follows the next: answer with cards (as many as you like) or in your own words, also by voice. Follow-up questions pick up what you said. Your name and birthday are now the first questions at Daybreak Station, replacing the ticket and the three opening questions. Every few answers the train stops briefly in your year (No. 1 hit, what was in, then & now), each station ends with a look back, and the timetable shows all stations. “Get off” takes you to the living room, where “Board the train” waits. Star City, Autumnville, Snowy Bliss and the last stop, The Bindery, are coming.',
  },
  'Früher vs. heute: So machte man’s': {
    title: 'Then vs. now: How it was done',
    text: 'In Explore → “Then & Now” there is now a second tab next to the dictionary, “How it was done”. Each card shows how something was done back then and how it is done today, for example the wringer washer and the washing machine, or the road atlas and GPS. On the sense-o-meter from −5 to +5 you first guess how much more sense today’s way makes, then it is revealed: with the reasons (time, money, health, environment, togetherness), a fact to back it up and the other side. Sometimes back then was better, like fixing things or walking to school. About 26 American cards in English and their own German ones.',
  },
  'Zeitreise: „Wie war’s damals?“': {
    title: 'Time Travel: “What was it like back then?”',
    text: 'Time Travel now starts with a question-and-answer game. After the ticket, the time machine asks three questions, such as “What was your first car?”. Tap an answer from a catalog that fits your year of birth, or write or speak your own. The year is already guessed and can be moved. Then the time machine answers with that year, its No. 1 hit (to listen to), what was all the rage and a word from “Then & now”. Every answer becomes a building block of your life line (childhood, youth, young years, later, with “3 of 9 told”) and a page in your memory book. After the third question you land in the living room, furnished in the year of your last answer. From then on a new question card always waits in the living room (also on the side table to tap), tapping a building block travels to its year, and once a chapter is told you get a letter from that time of your life for the memory book. The question of the day also gets answers to tap and a year where it fits. The life line opens from the handle at the right edge too.',
  },
  'Advents-Erinnerung für beide Kalender': {
    title: 'Advent reminder for both calendars',
    text: 'The 6 PM reminder (December 1 to 24) now also thinks of the door in Time Travel, not just the one in the arcade. If only the Time Travel door is still shut, the message comes from RetroMind and a tap opens the calendar straight away. If both are still shut, it says “Door 1 is waiting twice”. If you opened both, nothing comes. Time Travel counts once you have opened a door there or allowed notifications in RetroMind. You can switch it on and off as before under Notifications (“Advent calendars”).',
  },
  'Zeitreise: Adventskalender oben rechts': {
    title: 'Time Travel: advent calendar at the top right',
    text: 'The advent calendar now belongs to all of RetroMind, not just the arcade. From December 1 to January 6, Time Travel also has a Christmas tree at the top right next to the Gaming joystick, in every design and on every page. While today’s door is still shut it glows and carries a red number with the day. One tap opens the calendar directly, without the detour through Explore.',
  },
  'Benachrichtigungen nur noch einmal pro Handy': {
    title: 'Notifications only once per phone',
    text: 'If you use RetroMind and the Gaming edition on the same phone (as an app and in the browser), the same reminder could arrive up to three times. Now each message arrives only once per device, and the arcade’s reminders (daily challenge, advent calendar) only come from the Gaming edition. This takes effect once you have opened the apps.',
  },
  'Bessere Steuerung in den Gaming-Minispielen': {
    title: 'Better controls in the Gaming mini games',
    text: 'The buttons under the games now feel like a real controller. They react the moment you press them instead of when you let go. Snake, Frog Hop and 2048 have a D-pad instead of four arrows in a row. Hold ◄ or ► in Block Stacker and the piece keeps moving. And keeping your finger on the screen in Cave Copter no longer brings up a “Copy” menu, in the other games neither.',
  },
  '„Was ist neu?“ jetzt auch in der Gaming-Halle': {
    title: '“What’s new?” now in the Gaming arcade too',
    text: 'The Gaming settings now have the same “✨ What’s new?” button under “News” as RetroMind. It shows the same list of all changes with date and area (Gaming or time journey): the eight newest first, older ones on request. A red dot tells you there is something new since you last looked; once read is read, whether you opened the list in the arcade or in RetroMind.',
  },
  'Spotify-Hinweis auch auf dem Willkommensbildschirm': {
    title: 'The Spotify hint now on the welcome screen too',
    text: 'Just like at the door of the Gaming arcade, the time journey now checks right on the welcome screen whether your own Spotify app is ready for full songs on your phone. If not, a green button under “Go back in time” opens it. When you come back it says “Spotify ready: full songs on your journey”, and the journey starts right away with full tracks instead of short previews. If your Spotify sign-in has expired, the button offers to sign in again.',
  },
  'Advents-Erinnerung ohne Umweg': {
    title: 'Advent reminder without a detour',
    text: 'If you allowed notifications in the arcade, the 6 PM reminder for the advent door now comes from December 1, without having to open the calendar or change a setting first.',
  },
  'Hinter jedem Türchen eine Überraschung': {
    title: 'A surprise behind every door',
    text: 'The advent calendar no longer gives coins almost every day, but something different each day. Sometimes coins, shooting stars or snowflakes rain down for 15 seconds to catch. Sometimes an elf has lost a present somewhere in the hall that you have to find. There are Christmas quiz questions and jokers that give you a free continue against the boss. Exclusive presents only come from here: fairy lights, snowfall, Deck the Halls and Jingle Bells as hall music, the gingerbread and Christmas designs, sleigh bell coins, a boss in a Santa hat and Santa’s sleigh that flies across the hall now and then. On the 23rd a personal Christmas card arrives. The 24th starts with a Christmas show with the sleigh in front of the moon and fireworks, then come 150 coins, the Santa hat, golden snow, the trophy and your own year in review.',
  },
  'Adventskalender in der Spielhalle': {
    title: 'An advent calendar in the arcade',
    text: 'From December 1, a Christmas tree sits at the top right under the prize button. It opens an advent calendar with 24 doors and a new present every day. Today’s door glows, later ones stay shut, and missed ones can be caught up until January 6. Most hold coins, plus presents you only get from the calendar: snowfall over the hall on St. Nicholas Day, Jingle Bells as hall music on the 13th and a Christmas design on the 20th. On the 24th you open the big door: 150 coins, a Santa hat on the logo and the trophy “Merry Christmas!”. Open all 24 to become an “Advent Champion”. From December 1 to 24 a reminder comes at 6 PM if the door is still shut (you can switch it off in the calendar and in the settings).',
  },
  'Begrüßung ohne „Player One“': {
    title: 'Greeting without “Player One”',
    text: 'The greeting in the hall first used your initials and then called you “Player One”. Now it says “Welcome back, LIQ! The machines are warmed up. The hall is yours!”',
  },
  'Deine drei Buchstaben direkt am Eingang': {
    title: 'Your three initials right at the entrance',
    text: 'The first time you stand in front of the Gaming arcade without initials, you now set your three letters right at the door, like on the old high score tables. Only then does the door open. The letters stay on this device and, signed in with Google, in your account, so on your other devices too. Known players aren’t asked, they’re greeted: “Welcome back, LIQ!” at the door and “Hi LIQ!” inside the hall.',
  },
  'Spotify-Hinweis schon vor der Tür': {
    title: 'The Spotify hint now comes at the door',
    text: 'On phones, full songs play through your own Spotify app. Until now the “open Spotify” hint only came inside the hall, which then started with short previews. Now the entrance already checks whether the app is ready: if not, a green button opens it. When you come back it says “Spotify ready: full songs inside”, and the hall starts right away with full tracks. If your Spotify sign-in has expired, the button offers to sign in again.',
  },
  'Bild-Anleitungen statt Anleitungsheft': {
    title: 'Picture guides instead of the booklet',
    text: 'The Gaming arcade now explains itself with ten big pictures in the style of an 80s instruction booklet. The first time you enter, an overview of the whole app appears, and the first time you visit an area, its own picture: catalog, search, play, boss, quests & prize counter, stash, trophies, legends and Hall of Fame. Tap a picture to enlarge it, “Details” opens the written guide as before. All pictures are always there via the handle on the right edge under “📖 Guides”. The flip-through booklet is gone in return.',
  },
  'Endgegner des Tages': {
    title: 'Boss of the day',
    text: 'Under “Play”, right below the daily challenge, a boss now waits every day: the Glitch King, Mecha-Kong, the Pixel Witch or Dr. Bit, and on Sundays the Arcade Overlord. You beat him in three rounds, each a Blitz game with a hard goal, and you have three hearts; miss a goal and a heart is gone. The boss laughs, rants, shakes when hit and topples over at the end. Out of hearts, “Continue?” gives them all back for 10 coins. Coins: +5 per round, +50 for the win, +25 without losing a heart, +15 if you’re the first in the hall, all doubled on Sundays (four rounds). Plus a list of today’s boss slayers and four new trophies.',
  },
  'Coins immer im Blick am Preis-Tresen': {
    title: 'Your coins always in view at the prize counter',
    text: 'When you scroll down the prize counter, the top now always shows how many coins you have left and how many prizes you’ve collected. After every purchase the number jumps to the new amount right away.',
  },
  'Knopf zum Preis-Tresen': {
    title: 'A button to the prize counter',
    text: 'At the top right, right under the controller for playing, there is now a golden ticket coin “Prizes”. One tap takes you to the quests and scrolls straight down to the prize counter, where you spend your coins.',
  },
  'Spielanleitung wie aus den 80ern': {
    title: 'An instruction booklet straight from the 80s',
    text: 'The first time you enter the Gaming arcade, an instruction booklet opens like the one that used to come in the game box: yellowed paper, staples, a cover with a chrome logo and striped sun, a table of contents and seven pages to flip through. It explains the whole app: controls, playing yourself, how to earn coins and what to spend them on, collecting and discovering, settings and help. After that it doesn’t come by itself anymore, but you can open it again any time via the handle on the right edge and “📖 Manual”.',
  },
  'Neun neue Preise am Preis-Tresen': {
    title: 'Nine new prizes at the prize counter',
    text: 'So your coins don’t just pile up, there are now 14 prizes instead of 5, worth 840 coins in all. New are four designs (Commodore in C64 blue, Terminal in green on black, Outrun in sunset colors, Famicom in cream and dark red), two new hall tunes (Night Drive and Castle) and three effects: the pixel pointer instead of the mouse pointer, the tube TV look with scanlines and dark corners over the whole hall and, as the big goal, the golden VIP crown for 200 coins. Effects can be switched on and off at the counter. The prizes are now sorted by price, and the top shows how many you’ve collected.',
  },
  'Erklärung für jeden Bereich, und die Tages-Challenge raus aus dem Katalog': {
    title: 'An explanation for every area, and the daily challenge leaves the catalog',
    text: 'The first time you open an area of the gaming hall (catalog, stash, search, trophies, play, quests, legends, Hall of Fame), a short explanation at the top tells you what’s there and how it works. “Got it!” closes it, and it won’t come back by itself. With “ℹ️ How it works” under the logo (ℹ️ next to the title in the Hall of Fame) you can bring it back any time. The quests explanation tells you exactly what you can spend your coins on and how: at the prize counter, on designs, hall music and the party logo. The daily challenge now only sits under “Play”, no longer in the catalog.',
  },
  'Eigene ROM wieder leicht zu finden': {
    title: 'Your own ROM is easy to find again',
    text: 'Since the lists under “Play” start folded, “Your own game file” was hidden inside the folded retro console. Now “💾 Play your own ROM” is its own list again, right under the retro console.',
  },
  'Zocken aufgeräumt: Listen eingeklappt, Tages-Challenge immer sichtbar': {
    title: 'Play tidied up: lists folded, daily challenge always in view',
    text: 'Under “Play”, the daily challenge with its reminder bell now always sits at the top. Below it, all lists start folded: Lightning Challenges, the retro console and quick games (now with 🕹️ instead of ⚡, so only the Lightning Challenges carry the bolt). Each list shows how many games it holds and opens with a tap.',
  },
  'Blitz-Challenges mit Tages-Challenge vorne und Erinnerungs-Glocke': {
    title: 'Lightning Challenges with the daily challenge first and a reminder bell',
    text: 'The list at the top of “Play” is now called “Lightning Challenges”. Its first item is the daily challenge (formerly “Blitz Challenge”), which used to sit on its own below the list; while it’s open, a red exclamation mark flashes in front of it and pulses every few seconds. Next to it is a bell: use it to switch the daily challenge reminder on or off and pick the time (12, 2, 4, 6, 7, 8 or 9 PM). The reminder only comes if the challenge is still open that day, and it applies to all your devices.',
  },
  'Controller oben rechts springt immer zu den Spielen': {
    title: 'The controller top right always takes you to the games',
    text: 'When “Play” was already open (after a reload, for example), tapping the controller only tilted it and nothing else happened. Now it scrolls straight down to the games every time.',
  },
  "RetroMind Gaming eigene App bei den Einladungen": {
    title: "RetroMind Gaming is its own app for invites",
    text: "Marco can now invite guests to RetroMind and RetroMind Gaming separately. Anyone allowed to use all apps still gets into both.",
  },
  'Hall of Fame: später und langsamer': {
    title: 'Hall of Fame: later and slower',
    text: 'The gaming hall’s screensaver now starts after 5 minutes without input instead of one. And the games there changed after 3.5 seconds, often before you had a proper look or could like them; now each game stays for 6 seconds.',
  },
  'Ganze Songs mit Premium, und ein klarer Hinweis, wenn\'s nicht geht': {
    title: 'Full songs with Premium, and a clear note when it can’t work',
    text: 'After a reload in the gaming hall, Spotify Premium sometimes switched to 30-second previews for the whole visit, just because the browser player was still silent before the first tap. Now the hall’s own music bridges the gap, and the first tap brings back full songs. Some browsers (such as the Claude app’s built-in browser) can’t play full Spotify songs at all because they lack the component needed for it (Widevine). There the top of the screen now says “Only previews: this browser can’t play full Spotify songs. Open RetroMind in Chrome, Edge or Firefox.”',
  },
  'Musik läuft sofort, auch nach dem Neuladen': {
    title: 'The music starts right away, even after a reload',
    text: 'Reloading the page in the gaming hall, or coming back to it, takes you straight inside without the door. Until now it then stayed silent until you tapped somewhere, and the music bar sat on pause. Now the hall music starts at once whenever the browser allows sound (almost always on a computer).',
  },
  '„Lightning Games“ mit blinkendem Blitz': {
    title: '“Lightning Games” with a flashing bolt',
    text: 'The list of 30-second games at the top of the Play section is now called “Lightning Games” instead of “Lightning Round”, and the bolt in front of it flashes now and then like a lightning strike.',
  },
  '„Lightning Round“ ganz oben in Zocken': {
    title: 'The Lightning Round leads the Play section',
    text: 'The 30-second games are now called “⚡ Lightning Round” instead of “Blitz games”, sit at the very top of the Play section and are open right away, no need to expand the list first.',
  },
  'Dämonenlachen und rotes Licht hinter der Tür': {
    title: 'A demon laughs behind the door, and the light flickers red',
    text: 'When you push open the door to the gaming hall, a deep demonic voice laughs “Ha ha ha … haaa” from inside, echoing like a cellar, and the light behind the door flickers red like a broken emergency lamp before it burns steadily. The logo in the doorway now glows red too. With sound off it stays silent, and with reduced motion nothing flickers.',
  },
  "Gäste nur für einzelne Apps einladen": {
    title: "Invite guests to single apps only",
    text: "Marco can now choose which of his apps a guest may use, for example only Rumble. If you open an app you're not invited to, you see a short “No access” note instead of the door. Nothing changes for existing guests, they can still use all apps.",
  },
  "Eine Gästeliste für alle Apps von Marco": {
    title: "One guest list for all of Marco's apps",
    text: "If you're invited to RetroMind, you can now also open ToolPulse, Sm@rtCraft 3.0, Rumble, AI Investment Manager, MS Akku and AboCheck. Their door sends you here once to sign in with Google and then straight on. Marco keeps all guests in one place in the admin area.",
  },
  'Gaming-Edition: „Zurück zu RetroMind“ immer über dem Logo': {
    title: 'Gaming edition: “Back to RetroMind” always above the logo',
    text: 'In the hall there is now a yellow “Back to RetroMind” button right above the RetroMind Gaming logo that takes you to the time travel. It is always there, also at the door and in the panel behind the handle, not only when you came over from the time travel. Your sound, Google sign-in and data come along.',
  },
  'Zeitreise: die Stube ist nach der Ankunft erst eingefroren und taut dann auf': {
    title: 'Time travel: the living room is frozen on arrival and then thaws',
    text: 'When the living room appears after the time circuits and the “Welcome back”, an icy blue layer of frost with ice crystals lies over everything for a moment, the colors are pale and nothing moves. Then the ice thaws from the middle outwards with a quiet crackle, a few drops run down, and the living room comes back to life.',
  },
  'Zeitreise: erst die Reise, dann die Zeit-Tafel, dann die Stube': {
    title: 'Time travel: first the journey, then the time circuits, then the living room',
    text: 'After “Go back in time” the time travel animation plays as usual. Straight out of the white light comes the big board with destination and present time, races to your date and locks in, then the year and “Welcome back” follow, and only then does the living room open up. Before, the light briefly opened onto the living room first and the board only slid over it afterwards.',
  },
  'Gaming-Edition: eigener Controller für „Zocken“': {
    title: 'Gaming edition: our own controller for “Play”',
    text: 'At the top right, Marco’s own neon controller now glows instead of the placeholder.',
  },
  'Gaming-Edition: „Selbst zocken“ oben rechts': {
    title: 'Gaming edition: “Play yourself” at the top right',
    text: 'At the very top right of the arcade there is now a small neon controller with a “PLAY” tag that briefly lights up every three seconds. A tap opens the new “Play yourself” page: today’s Blitz Challenge and a “Random game” button on top, then the retro console games (last played first) and every quick game as a tile with your own record. The Blitz games and your own game file fold out at the bottom.',
  },
  'Gaming-Joystick blinkt': {
    title: 'Gaming joystick blinks',
    text: 'The joystick at the top right briefly flickers neon-bright every three seconds so it catches your eye (not with “reduce motion”).',
  },
  'Gaming-Verknüpfung jetzt oben rechts': {
    title: 'Gaming link now at the top right',
    text: 'The way into RetroMind – Gaming is now a small neon joystick with a “GAMING” tag at the very top right, in Retro Warm in the top bar. The big “The arcade next door” card with the signpost in the middle of the start page is gone. The arcade machine in the living room and the “Gaming zone” button in quick access stay.',
  },
  'Begrüßung immer auf Englisch': {
    title: 'Greeting always in English',
    text: 'In the German app too, the English voice now says “Welcome back” when you arrive. The German voice is gone. The “US No. 1 of …” line in the arrival show is gone.',
  },
  'Musik erst nach dem „Welcome back“, Stimme klarer': {
    title: 'Music only after the “Welcome back”, clearer voice',
    text: 'When the time journey starts, the music now only begins once the greeting has been spoken, instead of already on the welcome screen. The voice sounds much clearer and more human, with just a hint of robot; the short time machine swell before it stays.',
  },
  '„Welcome back“ mit Zeitmaschinen-Sound': {
    title: '“Welcome back” with a time machine sound',
    text: 'The greeting when you arrive is now a little spectacle: a synth swell builds up, there is a boom, and a metallic male robot voice says “Welcome back” with a big echo.',
  },
  'Menschliche Stimme sagt „Welcome back“': {
    title: 'A human voice says “Welcome back”',
    text: 'Arriving in the living room, a natural-sounding voice now greets you instead of the robot voice. So you can hear it well, the music gets quieter for that moment (with Spotify Premium) or pauses briefly and then carries on. Switching the decade is still announced by the robot voice.',
  },
  'Vor der Tür läuft dieselbe Musik wie drinnen': {
    title: 'Same music outside the door as inside',
    text: 'In front of the arcade entrance you now always hear, muffled, the very song that keeps playing inside, also without Spotify Premium. During the Christmas season that is a song from “Metal Christmas”, otherwise ’80s metal.',
  },
  'Metal Christmas in der Spielhalle': {
    title: 'Metal Christmas in the arcade',
    text: 'During the Christmas season (November 1 to January 6) the Gaming arcade plays Spotify’s “Metal Christmas” playlist in random order instead of ’80s metal. Afterwards the usual ’80s metal comes back on its own.',
  },
  'Zeitmaschinen-Sog bei neuer Zielzeit': {
    title: 'The time machine pulls you in for a new destination',
    text: 'When you change the destination time, the time machine now pulls you in with sound and light, just like at the start: the page goes dark, a vortex of light rings spins faster and faster, the clock races and hums, then thunder cracks, a white flash fills the screen (with a short buzz on phones), and out of the light the time circuits race to the new date.',
  },
  'Neue Zielzeit = neue Zeitreise': {
    title: 'New destination = new time journey',
    text: 'If you change the destination time on the start page (or the decade in the settings), you now travel there right away: the time machine winds back, the time circuits race to the new date, the robot voice names the year, and then the living room is furnished anew. The music really changes now too: in the Christmas season it used to play Christmas music whatever the date. After a new destination it plays the music of that time.',
  },
  'Ganze Songs mit Premium bleiben ganze Songs': {
    title: 'Full songs with Premium stay full songs',
    text: 'With Spotify Premium the music fell back to short previews after a while. The reason: when Spotify’s sign-in was renewed after about an hour, several parts of the app asked at the same time and the second one was turned down. On top of that, any small error (a moment without network, say) deleted the sign-in on all devices. Now all parts share one renewal, the sign-in survives network trouble, and if it does get lost, the top of the screen says “Only previews: sign in to Spotify again for full songs” instead of quietly playing previews.',
  },
  'Schalter „Musik meiner Kindheit“': {
    title: '“Music of my childhood” switch',
    text: 'Under the destination time and in the settings there is now a “Music of my childhood” switch. When it is on, the music comes from the decade of your childhood (signed in with Spotify, the hits of the years you were 6 to 19), whatever date is set. The living room still follows the date. It is off by default.',
  },
  'Reiseziel-Datum frei wählbar': {
    title: 'Pick the date you travel to',
    text: 'On the welcome screen and under the living room you can now set the date the time machine travels to: just tap the red destination time. Without a choice it is your birthday, without a birthday December 30, 1989. The living room is furnished in that decade’s style, the music comes from that decade, and the arrival show, the year’s video and the robot voice travel to exactly that year. “Back to your birthday” resets the date. Before, the music followed the decade of your childhood; now the date decides everything.',
  },
  'Schnellerer Start in beiden Apps': {
    title: 'Faster start in both apps',
    text: 'Both apps download much less when they open. Time Travel now loads about half as much at the start (around 117 instead of 236 KB), the Gaming hall a good fifth less. “What’s new?”, Grandma’s cookbook, Then & now, the heroes, the advent calendar and every mini game only load when you open them, and appear after a short “Loading…”. With a Google sign-in the app also loads while the sync with your Drive runs, instead of after it. If you had the app open before an update, the next tap gets you the new version once, automatically.',
  },
  'Willkommensbrief in „Nachtschicht“ wieder lesbar': {
    title: 'Welcome-back letter readable in “Night Shift”',
    text: 'The letter “Dear …, how lovely that you’re back” in the living room was nearly invisible in the dark “Night Shift” design: light ink on light paper. Now its paper is dark and the ink light there; in “Classic” and “Retro Warm” it looks as before.',
  },
  'Songdauer in der Musiksteuerung': {
    title: 'Song length in the music controls',
    text: 'The big music controls now show below the song title how long the song has been playing and how long it is in total, with a bar in between. Tap or drag the bar to jump to another spot in the song. It works for everyone now, even without a Spotify login, in Time Travel and in the Gaming edition.',
  },
  'Google-Anmeldung ohne Geburtstag und Geschlecht': {
    title: 'Google sign-in without birthday and gender',
    text: 'Signing in with Google now only asks for your name, email, profile picture and the private backup folder in your Drive. You enter your birthday and gender yourself on the ticket or under “Your details”; they are no longer taken from your Google account. This lets every invited guest sign in without being unlocked at Google first; the guest list alone decides who gets in.',
  },
  'Gaming-Edition: Rekordhalter in der Bestenliste': {
    title: 'Gaming edition: Record holders in the Hall of Fame',
    text: 'In the list of all games, each game now shows the record of all guests with 🏆, followed right away by the initials of whoever holds it, like the top line on an old arcade cabinet. If the record is yours, your initials glow.',
  },
  'Gaming-Edition: Herz auf jeder Spieleseite': {
    title: 'Gaming edition: A heart on every game page',
    text: 'The like heart is now on the page of every game, archive finds included (like Pokémon Emerald), not only on the catalog games.',
  },
  'Gaming-Edition: Spiele auch in der Hall-of-Fame-Show liken': {
    title: 'Gaming edition: Like games in the Hall of Fame show too',
    text: 'The “Hall of Fame” that shows the hall’s games after a minute without input now has a heart under every game, with “Like” and how many guests like it. The same heart is on the page of every catalog game, right by “Collect” and “Beaten it?”. Liking a game keeps it on screen a little longer.',
  },
  'Gaming-Edition: Bereich „Chillen“ heißt jetzt „Zocken“': {
    title: 'Gaming edition: “Chill” is now called “Play”',
    text: 'The section with the retro console, the browser games and the Blitz Challenges is now called “Play” in the menu, in the dock and at the top under “RETROMIND GAMING”, so it’s clear this is where you play yourself. The quest and the trophy now talk about the “Play Zone” too; the trophy is called “Game On” instead of “Chill Mode”.',
  },
  'Gaming-Edition: Spiele in der Bestenliste liken': {
    title: 'Gaming edition: Like games in the Hall of Fame',
    text: 'Every game in the Hall of Fame now has a heart. Tap it to like the game, tap again to take the like back. Next to the heart you see how many guests like the game; everyone counts once per game. The heart is in the list of all games and, bigger, under the name when a game’s table is open.',
  },
  'Gaming-Edition: eigene Liste „Blitz-Challenges“ und drei neue Blitz-Spiele': {
    title: 'Gaming edition: Own “Blitz Challenges” list and three new Blitz games',
    text: 'In the Retro Console there’s now a separate, collapsible “⚡ Blitz Challenges” list under “Browser games” with all Blitz games; the browser games list only shows the regular mini games. Plus three new Blitz games, again 30 seconds with the same round for everyone on a given day: in **Pixel Blitz** a pattern flashes on a 4×4 grid, you tap it from memory, and it grows with every hit. In **Color Blitz** a color word appears in a different color, and you tap the color of the ink, not the word. In **Combo Blitz** you enter button combos like in a fighting game (↑ ↓ ← → A B, keyboard works too). These three can also be the Blitz Challenge of the day and have their own high score tables.',
  },
  'Gaming-Edition: drei Blitz-Spiele': {
    title: 'Gaming edition: Three Blitz games',
    text: 'New in the Chill Zone: three games made for the Blitz Challenge. Each one lasts exactly 30 seconds, and on any given day everyone gets exactly the same round. In **Button Blitz** you tap the arcade button that lights up, as fast as you can. In **Console Sprint** you see a famous game and pick the console it came out on. In **Year Sprint** you tap which of two games came out first. A wrong tap costs a point, so guessing doesn’t pay. From October 22 on, about every other day one of them is the Blitz Challenge; on the other days it’s a mini game with a goal, as before. Every Blitz game has its own high score table.',
  },
  'Gaming-Edition: Blitz-Challenge mit Abend-Erinnerung': {
    title: 'Gaming edition: Blitz Challenge with an evening reminder',
    text: 'The daily challenge is now called “Blitz Challenge”. New: a reminder in the evening (around 6 pm German time, 7 pm in summer) if you haven’t made today’s challenge yet. It’s off by default; switch it on in the settings under “Notifications” with “⚡ Blitz Challenge”. Tapping the message opens the arcade.',
  },
  'Gaming-Edition: Tages-Challenge': {
    title: 'Gaming edition: Daily challenge',
    text: 'Every day the arcade has a short challenge for in between, done in a minute or two, like “Snake: eat 8 apples” or “Color Echo: make it to round 6”. Everyone gets the same task on the same day. The card sits in the catalog right below “Insert Coin”; one tap starts the game. Make it and you get 25 Coins once a day, and the card turns green. The best results of the day stand on their own daily table, under “Quests” and after the game; at midnight a new challenge starts.',
  },
  'Gaming-Edition: Song unten gut lesbar': {
    title: 'Gaming edition: Song easy to read at the bottom',
    text: 'On phones the music bar at the bottom only showed “No S…” of the song. Now the title gets its own line above the buttons in a larger font, and long titles scroll by. The buttons are wider with bigger symbols; the bar still lines up with the “?” at the bottom.',
  },
  'Gaming-Edition: Legenden & Mythen': {
    title: 'Gaming edition: Legends & myths',
    text: 'The arcade has a new “Legends” corner with 23 famous stories from the world of games, like the buried E.T. cartridges, the ghost cabinet Polybius, Mew under the truck, the Konami Code or why Pac-Man was first called Puck-Man. Each card shows the claim first; you guess “True”, “Half true” or “Myth” (or just let it tell you) and then read what really happened, with a link to Wikipedia and, where it fits, to the game. The catalog shows a “Legend of the day”, the ticker throws in legends as riddles, and matching game pages show their legend below “Did you know?”. Uncover 8 legends to earn the “Mythbuster” trophy.',
  },
  'Lieblingsbands gebündelt': {
    title: 'Favorite bands bundled',
    text: 'Your list of favorite bands and musicians in the settings and at the start is now collapsed. Instead of every name stacked up, one line reads like “♪ 12 favorites: Elvis Presley, Johnny Cash, The Beatles …”; tap “Show all” to open the whole list and again to close it. The field for adding names always stays visible.',
  },
  'Gaming-Edition: Fünf neue Spiele für die Highscore-Jagd': {
    title: 'Gaming edition: five new games for chasing high scores',
    text: 'The chill corner has five new arcade classics under “Browser games”, each with its own high score table, a spot in the Hall of Fame and an “Overtaken!” alert when someone passes you. Asteroids: turn, thrust and blast the rocks, which split into smaller, faster ones, with an extra ship every 10,000 points. Frog Hop: cross the busy road and ride logs and turtles over the river into all five homes; every round runs faster, and from round 2 the turtles dive. Cave Copter: hold to climb, let go to sink, the cave keeps getting narrower, and the distance in meters is your score. 2048: slide the tiles, equal numbers merge, every merge scores. Missile Defense: tap the sky to set off counter blasts and protect six cities; cities left standing and unused rockets pay a bonus. From the week of October 26, Asteroids, Frog Hop, Cave Copter and Missile Defense can also be the weekly duel.',
  },
  'Bestenliste: Spiel aus einer Liste wählen': {
    title: 'Hall of Fame: pick a game from a list',
    text: 'The Hall of Fame in the Gaming edition now opens with a list of all games, one below the other, instead of paging game by game with ◀ ▶. A search field at the top filters as you type (English and German names), each game shows your best result on this device, and the game of the weekly duel is marked. Tap a game to open its table, “◀ All games” takes you back to the list.',
  },
  'Benachrichtigungen ein- und ausschalten': {
    title: 'Turn notifications on and off',
    text: 'Both apps now have a “Notifications” section in the settings, with one main switch for everything and one switch each for messages to you in the chat corner, the group chat “Everyone” and the gaming “Overtaken!” high score alert. New: if you like, your phone also tells you about every new message in the group chat; that stays off until you switch it on. Your choice applies to all your devices and both apps. With everything off, the “Overtaken!” note no longer pops up in the arcade either; who passed you is still in the Hall of Fame. “Not on this device” keeps a single device quiet.',
  },
  'Bereichsname unter dem Gaming-Logo': {
    title: 'Section name under the gaming logo',
    text: 'In the gaming edition, the top now shows which section you are in, right under “RETROMIND GAMING”: Catalog, Stash, Search, Trophies, Chill or Quests. When you switch sections in the dock, the line switches too.',
  },
  'Logo in kräftigen Farben mit Metallglanz': {
    title: 'A bright, shiny metal logo',
    text: 'The RetroMind logo on the start page now glows in rich neon colors and is the most colorful thing on the page. The stripes and haze of the old TV screen no longer cover it, it shines like polished chrome, and every few seconds a gleam of light sweeps across it. The small logo during the journey and at the top in Retro Warm is more colorful too. If your device is set to reduce motion, you see the shine without the gleam.',
  },
  'Spielhalle im Schnellzugriff': {
    title: 'Gaming zone in quick access',
    text: 'Behind the handle at the right edge of the time travel, “Quick access” now also has “Gaming zone”. One tap takes you straight into the gaming edition from anywhere, and your data and Google sign-in come along.',
  },
  'Plauderecke: Chat mit den anderen Gästen': {
    title: 'Chat corner: write with the other guests',
    text: 'In both apps, “Chat corner” behind the handle at the right edge opens a chat for all invited guests: everyone together in the “Everyone” room, or just the two of you. The first time, you pick your chat name and agree that your name and messages are stored for 30 days. A red dot on the handle shows new messages, you delete your own messages with ✕, and if you like, messages to you arrive as notifications on your phone. The time travel and the arcade share the same conversations.',
  },
  'Bestenliste und Überholt-Meldung: Konkurrenzkampf in der Spielhalle': {
    title: 'Hall of Fame and rival alerts: battle for the top spot',
    text: 'Each of the 14 browser games now has its own high score table for all guests, including Pixel Memory and Slide Puzzle (fewest moves), Sudoku and Solitaire (fastest time) and the game quiz. Under “The Retro Console”, “Hall of Fame” shows every table arcade-style on a glowing tube screen, with your own entries glowing green. When someone passes you, you see “You’ve been beaten!” on your next visit, with a rematch button. If you like, switch on “Rival alerts” in the settings to get the message on your phone right away, even when the arcade is closed (on iPhone in the installed app).',
  },
  'Lieblingssongs merken': {
    title: 'Save your favorite songs',
    text: 'When a great song comes on, tap the heart ♡ next to the title to save it, in the time travel and in the arcade. If you like, add a comment, like why it’s so good or where you first heard it. In the music controls, “My favorite songs” lists every saved song with its comment and date; from there you can play it again, change the comment or remove it. The list is the same in both apps and on all your devices.',
  },
  'Damals & heute: Begriffe von früher und von heute': {
    title: 'Then & Now: words from back then and from today',
    text: 'Explore has a new category, “Then & Now.” At a glance it shows which words and things we had back then and what they are called today, like rotary phone and smartphone, party line and group chat, or layaway and buy now, pay later. Every pair comes with a short note and two sentences: how you said it then and how you say it now. It is sorted by decade (your own first) and by topic: gadgets, slang, everyday life, money, TV & music and games. A search finds words across all decades, “Cover up today” turns it into a guessing game, and every word can go into your memory book.',
  },
  'Spotify-App wecken statt Ausschnitte': {
    title: 'Waking the Spotify app instead of previews',
    text: 'RetroMind now remembers your phone once it has found the Spotify app there. If the app is closed later, RetroMind asks Spotify to hand the music over to that phone before falling back to previews. If that works, full songs play without you opening the app.',
  },
  'Android: Spotify-App muss nicht mehr offen sein': {
    title: 'Android: the Spotify app no longer has to be open',
    text: 'On Android phones the “Only previews” hint now explains how it works without opening the app: in the Spotify app under Settings → Devices, switch on “Spotify Connect in background”. Then RetroMind finds the app even when it is closed and plays full songs without you leaving RetroMind. A web page can’t start the Spotify app quietly in the background, so on an iPhone you still have to open it for a moment.',
  },
  'Startbildschirm läuft flüssig, die Uhr zeigt die echte Zeit': {
    title: 'The welcome screen runs smoothly, the clock shows the real time',
    text: 'After “Go back in time” the journey stuttered badly, because the swirl and the rings of light needed a lot of graphics memory. They are now drawn sparingly and look the same, and the memory needed at the start has dropped to about a quarter. The lightning and the clock also cost your phone less work. The mantel clock now shows the real time, and a thin red second hand jumps on every second, so you can see at once that it is running.',
  },
  'Retro-Konsole aufgeräumt: zwei Listen zum Aufklappen': {
    title: 'Retro console tidied up: two lists to fold open',
    text: 'In the gaming hall under “Chill”, “The retro console” now shows two lists that start folded: “ROM games” (the free homebrew games and your own module) and “Browser games” (the mini games like Memory, Snake or Pac-Mampf). Next to each name you see how many games are inside. One tap opens a list, another closes it, so the page is shorter and easier to scan.',
  },
  'Die Uhr auf dem Startbildschirm ist wieder frei': {
    title: 'The clock on the welcome screen is in view again',
    text: 'The time circuits and the “Go back in time” button sat on the face of the mantel clock, so you could no longer see its hands moving. Now the clock has its own spot between the time display and the button, on phones and computers alike, and nothing covers it. The lettering and spacing adapt to the screen height so everything fits.',
  },
  'Mit Spotify Premium wieder ganze Songs': {
    title: 'Full songs again with Spotify Premium',
    text: 'If RetroMind couldn’t find your Spotify app on your phone, only previews played without a word, and the hint was buried in the music window. Now the top of the screen says “Only previews: open your Spotify app for full songs”. Tap it to open the app; as soon as you’re back, RetroMind finds it on its own and plays full songs, in the time journey and in the gaming hall. Even without a tap, RetroMind looks again every 15 seconds. If only a permission is missing, the hint takes you to signing in to Spotify again.',
  },
  'Was gerade läuft, unten in der Mitte': {
    title: 'What’s playing, at the bottom in the middle',
    text: 'Between “Back to top” and the “?” of the AI help you now see which song is playing, with back, play/pause and next, at the same height as the two buttons. Tapping the title opens the full music controls. This is in Time Travel (all designs) and in the arcade, once Spotify music is allowed.',
  },
  '„Nach oben“ und „?“ auf einer Höhe': {
    title: '“Back to top” and “?” on one level',
    text: 'The “Back to top” button at the bottom left now sits at exactly the same height and size as the “?” button of the AI help at the bottom right, in Time Travel (all designs) and in the arcade.',
  },
  'Ruhigere Ankunft nach der Zeitreise': {
    title: 'A calmer arrival after the journey',
    text: 'Until now, after the journey the music changed briefly, then broke off, and the video of the year started on its own with its own sound. Now your music simply keeps playing through the arrival, and the year’s No. 1 hit is only named. If no music is playing, the hit sounds as a fanfare as before, but fades out slowly at the end, and the music comes back gently. The year’s video no longer starts by itself: it only plays once you tap “▶ Video from …”.',
  },
  'Fragen zur App? Ein KI-Helfer unten rechts': {
    title: 'Questions about the app? An AI helper at the bottom right',
    text: 'In Time Travel and in the arcade there is now a round “?” button at the very bottom right. It opens a small chat where you can ask anything about RetroMind: what the app can do, where to find something and how it works. It answers in your language, relies only on the description of all features and says honestly when it doesn’t know. Three sample questions help you get started. Like all AI features it runs on Google Gemini and is labeled as AI.',
  },
  'Nichts mehr unter dem Griff, nichts mehr über dem Rand': {
    title: 'Nothing under the handle, nothing past the edge',
    text: 'On phones the handle at the right edge covered text, and in “Today in your youth” long words ran past the edge of the card. Now the page leaves room for the handle on the right (Time Travel and the arcade), long words wrap, and the welcome card stays fully on screen on narrow phones too.',
  },
  'Titelmusik beim Öffnen eines Spiels': {
    title: 'Title music when you open a game',
    text: 'When you open a game page in the Gaming edition, the first 20 seconds of its soundtrack play first, usually the title music. “SKIP ►” jumps straight to the gameplay video; after the title music it waits, paused, at the top until you start it. The music comes through the YouTube player, so only once you have allowed YouTube, and it stays silent while sound is off.',
  },
  'Schatzkiste und klügere Bandvorschläge': {
    title: 'Treasure chest and smarter band ideas',
    text: 'In Time Travel, the ideas for your favorite bands now follow what is already on your list: add Nirvana and you get Pearl Jam and Green Day, like Michael Jackson and you get Prince and Whitney Houston. There is also a “Legends of all time” row for every age, with Elvis, the Beatles, Michael Jackson, Queen, ABBA and more. Every idea now has a small ✕ for “doesn’t fit me / don’t know it”; it disappears and comes back with one tap. New is the treasure chest (when packing your suitcase and in the settings, optional and closed at first): favorite film and game characters (like Solid Snake or Kazuhira Miller), special games (Super Meat Boy), books and comics, special places (the school library with video tapes) and events, smells (cinnamon, your own room), old shops, card games (Yu-Gi-Oh!, Pokémon, Digimon) and lines from old films and games. The ideas are sorted by decade to fit your birth year. Whatever is in the chest goes into the questions on your journey and into the memory book.',
  },
  'Gamer-Fakten im Laufband der Spielhalle': {
    title: 'Gamer facts in the arcade ticker',
    text: 'The fun-fact ticker of the Gaming edition has new stories: how Mew was slipped into Pokémon Red and Green at the last minute, why Mewtwo is number 150, the rumor about the truck by the S.S. Anne, how the Pokémon, Yu-Gi-Oh! and Digimon card games began, and that Super Meat Boy was made by just two people.',
  },
  'Blitze spiegeln sich in der Uhr': {
    title: 'The lightning reflects in the clock',
    text: 'With every flash of lightning on the Time Travel welcome screen, the mantel clock lights up for a moment. A cold sheen falls over the case, the brass rim gleams on the side the bolt comes from (above, left or right), and a bright streak of light runs across the glass. With “reduce motion”, the clock stays still.',
  },
  'Donner zu den Blitzen': {
    title: 'Thunder for the lightning',
    text: 'You can now hear the lightning on the Time Travel welcome screen too. Every bolt cracks, then the thunder rolls on for a few seconds. The bolt that strikes the clock is loud and cracks at once; the two distant ones rumble more quietly and a little later. Like every sound at the start, the thunder only gets louder slowly, and it stays silent when sound is off.',
  },
  'Startbildschirm wie aus einem Zeitreisefilm': {
    title: 'A welcome screen straight out of a time-travel film',
    text: 'The heading and the “Go back...” button of Time Travel are new, in the spirit of “Back to the Future”. Lightning flickers over the mantel clock and lights up the room for a moment, one bolt strikes the clock. “RetroMind” stands slanted in chrome and fire, with a trail of fire beneath it. Time circuits show the destination time (your birthday, if you have been here before) and the present. Starting is now a flux button “Go back in time” with a speedometer: press it and it races to 88 MPH, lightning strikes non-stop, two trails of fire streak across the floor, then the time machine pulls you in. With “reduce motion” on your device nothing flickers. The little white flag after “The ticket to your past” is gone.',
  },
  'Bildschirmfarbe von Blau bis Orange': {
    title: 'Screen color from blue to orange',
    text: 'The settings (handle at the right edge) now have a new “Screen color” slider below the text size. Slide it right and everything turns warmer and more orange, like the night light on a phone; slide it left and it turns cooler and bluer. In the middle the app looks as designed. The slider works in every design of Time Travel and in the arcade (there under “Screen”), and your choice carries over to the other app and to your other devices. “Back to normal” resets the color.',
  },
  'Die ganze Steuerung hinter einem Griff am rechten Rand': {
    title: 'All the controls behind one handle at the right edge',
    text: 'In Time Travel and in the Gaming edition, a small handle with three sliders now sits at the right edge of the screen, halfway down. One tap slides in a panel from the right with everything: in Time Travel the seven stops of the journey, the music, sound on/off, the companion and feedback; in the arcade the sections (Catalog to Quests), the music, sound, the Guru, feedback and “Leave the club”; below that, all the settings. In return, the many buttons over the page are gone: the gear, the speaker, the music in the top left, the accounts in the bottom left, the home and companion buttons, the Retro Warm bottom bar, the journey bar’s floating pill, and in the arcade the buttons at the top and the bar at the bottom. From the panel you can now also reach the arcade from every stop of the journey.',
  },
  'Jeden Tag etwas Neues in der Stube': {
    title: 'Something new in the living room every day',
    text: 'Below the living room there is now a new question of the day every day (“How did you celebrate your birthday as a child?”). Your answer becomes a new page in your memory book, so it keeps on growing. Below it, “Today in your youth” shows what happened on this date when you were between 6 and 20, with the No. 1 hit of that year. Also new is the family book: everyone invited gets the same question every Monday and reads the others’ answers. Before your first answer goes to our server, the app asks for your permission once; you can change or delete it at any time. If you come back after two days or more, a letter in the living room tells you what is new since then.',
  },
  'RetroMind als App aufs Handy': {
    title: 'RetroMind as an app on your phone',
    text: 'Time Travel can now be installed as an app like the Gaming edition, with its own icon. On Android, Chrome often didn’t offer to install at all; that is fixed in both apps. An “Add to home screen” button (start page and settings of Time Travel, settings of the Gaming edition) installs with one tap or shows the two or three steps in the browser menu. Next to it, “Add to my calendar” puts a reminder for every Sunday morning into your own calendar, without RetroMind storing anything for it.',
  },
  'Gaming-Edition: Serie und Wochen-Duell': {
    title: 'Streak and weekly duel',
    text: 'Every day in a row in the arcade pays Coins, from 5 up to 30, and every seventh day 25 extra; one missed day per week is forgiven. Your streak shows in the top bar. Under “Quests” there is also a weekly duel: everyone plays the same mini game, and its own high score table shows the best of the week.',
  },
  'Diskette auch im Gaming-Ticker': {
    title: 'Floppy disks in the gaming ticker too',
    text: 'Every fun fact in the arcade ticker now has a floppy disk behind it. Tap it to put the entry in the Grabbelkiste, tap again to take it out. The box at the start of the ticker counts along and shows everything you collected. It is the same Grabbelkiste as in the time travel: sayings and fun facts end up in one box, in both apps and on all your devices.',
  },
  'Laufbänder zum Zurückholen und Weiterblättern': {
    title: 'Tickers you can rewind and skip',
    text: 'The fun facts in the gaming edition now run at the very bottom, just above the navigation buttons, like the ticker in the time travel. Both tickers move more slowly and you can push them back and forth with your finger; a flick carries them a little further. New arrows ‹ and › next to them take you back to the entry that just went by, or on to the next one. The tickers never run out: new entries keep coming, in the time travel now also a line for every year with its No. 1 hit, in the arcade fun facts and release years for every catalog game (tap to open the game). Once everything has run past, the AI adds fresh entries. Your device remembers the last entries shown, so you can scroll back even after reloading.',
  },
  'Lieblingsbands aus deinem ganzen Leben': {
    title: 'Favorite bands from your whole life',
    text: 'When you pack your suitcase before setting off, and in the settings under “Your details”, there is now “Need ideas?”. A tap on it shows, for every five years from your birth year until today, the bands and musicians that were big back then, with your age at the time. Tap a name to put it on your list, tap again to take it off; you can still type your own names. It all stays optional, and the ideas stay closed until you open them. Your favorite bands now also go into the personal questions while exploring and appear in your memory book.',
  },
  'Hall of Fame zum Blättern, Laufband zum Ziehen': {
    title: 'Browse the Hall of Fame, drag the ticker',
    text: 'In the Gaming edition, the Hall of Fame (it starts after a minute without input) now lets you go to the previous game or on to the next random one with ◀ and ▶ or a swipe. Tapping the game opens its page, tapping next to it takes you back to the hall as before. The ticker with sayings on the Time Travel start page can be dragged back and forth with your finger and keeps running on its own afterwards.',
  },
  'Google-Anmeldung bleibt auf jedem Gerät': {
    title: 'Your Google sign-in stays on every device',
    text: 'Until now Google wanted another tap on “Sign in” after an hour. Now you stay signed in on every device until you sign out, in Time Travel and in the Gaming edition alike. The next time you sign in, Google asks for your consent once, then never again. Signing out only applies to the device you do it on.',
  },
  'Spotify-Anmeldung gilt in beiden Apps': {
    title: 'Your Spotify sign-in counts in both apps',
    text: 'If you are signed in with Spotify in Time Travel or in the Gaming edition, you now are in the other app too, and signing out counts for both. Signed in with Google, your Spotify sign-in also applies on all your devices. Every switch between the apps takes your Google sign-in along; after an hour, though, Google wants another tap on “Sign in”, which then also counts for the other app at the next switch.',
  },
  'Zeitreise und Gaming sind jetzt eine App': {
    title: 'Time Travel and Gaming are now one app',
    text: 'Everything RetroMind remembers is the same in both apps: language, volume, journey, profile, save game, coins, high-score initials and settings. When you follow a link from Time Travel into the arcade or back, the link takes your data along, even without signing in. Signed in with Google, all your devices stay in sync too: every change reaches your Google Drive within a second or two, and each app fetches the latest data when it opens and when you come back to it. If the cloud already holds different data than your device, RetroMind asks once which should count (recommended: the cloud). Sign-ins and privacy choices stay on each device; the privacy policy explains this.',
  },
  'Dein eigenes Kürzel wie am Flipper': {
    title: 'Your own initials, like on a pinball machine',
    text: 'In the settings of both apps you can now enter your own three-character initials, like on the old pinball high score tables, for example LIQ or MAR. Set each character with ▲ and ▼ or simply type it. In the Gaming edition they are already filled in at every high score table, which now has the same arcade-style entry. Your initials stay on your device; with Google sign-in they are also kept in your Google account, so they apply on all your devices and in both apps. If your account holds different initials than your device, RetroMind asks whether to take the ones from your account; if you say no, yours stay and you aren’t asked again for those initials.',
  },
  'Zwei neue Spiele für die Retro-Konsole': {
    title: 'Two new games for the retro console',
    text: 'The Gaming edition’s chill corner now has four free games. New are “µCity” for the Game Boy Color, where you build your own city like in SimCity, and “Thwaite” for the NES, where you defend villages against incoming missiles like in Missile Command. Both are free software whose makers explicitly allow sharing them.',
  },
  'Die Retro-Konsole: alte Spiele direkt im Browser spielen': {
    title: 'The retro console: play old games right in your browser',
    text: 'The Gaming edition’s chill corner now has an emulator that recreates real old consoles. Two free games whose makers allow sharing them start with one tap: “Tobu Tobu Girl” for the Game Boy and the memory game “Concentration Room” for the NES. Under “Your own module” you can also load a game file from your device, for NES, SNES, Game Boy, Game Boy Advance, Mega Drive, Master System, Game Gear, Atari 2600 and PC Engine; on the game pages of these systems the button is called “Play with your own file”. RetroMind provides no commercial games, and your file stays on your device. Play with keyboard, gamepad or touch buttons on your phone; saves stay in your browser. The delete button under “My data” removes them too, and the privacy policy explains this.',
  },
  'Spiele in der Gaming-Edition nach Jahr sortiert': {
    title: 'Games in the Gaming edition sorted by year',
    text: 'In the gaming hall the games are now ordered by release year, oldest first. That goes for the catalog with every filter, for the games from the Wikipedia archive and for your collection (“My stash” and “Had it back then”). Games without a known year come last. When you load more archive games with “Gimme more”, they slot in at the right place. Search still shows the best matches first.',
  },
  'Die Spielhalle nebenan ist nicht mehr zu übersehen': {
    title: 'You can’t miss the arcade next door anymore',
    text: 'A glowing arcade machine now stands in the corner of the living room under a neon “GAMING” sign, with an invader on its screen and blinking coin slots. Tap it and you’re in RetroMind – Gaming. Right under “Start the time travel” a new card “The arcade next door” also shows a photo of the entrance and what waits for you in the Gaming edition; the “To the gaming zone” signpost now stands there instead of at the very bottom of the page. On computers the things in the living room also react to mouse clicks more reliably.',
  },
  'Rote Blinklichter am Gaming-Wegweiser': {
    title: 'Red flashing lights on the gaming signpost',
    text: 'Two red warning lamps like at a level crossing now sit on top of the “To the gaming zone” signpost and flash in turn, so nobody misses that the Gaming edition is right next door. If you chose reduced motion in your system settings, they glow steadily instead.',
  },
  'Echte Spiele-Cover sind zurück': {
    title: 'Real game covers are back',
    text: 'In the Gaming edition the game cards, the game page and the cartridge slot show each game’s real cover again. That’s possible because RetroMind is now only open to family and close friends. If there is no cover, or while it loads, you see the pixel picture as before.',
  },
  'Einmal anmelden, überall drin': {
    title: 'Sign in once, you’re in everywhere',
    text: 'Signing in with Google at the guest door now also counts as your Google sign-in inside Time Travel and the Gaming edition, so you don’t have to sign in again inside. When you switch between the two editions via the signpost or “Back to RetroMind”, your guest access and Google sign-in come along and you don’t meet the door again.',
  },
  'Spotify Premium auf dem Handy: ganze Songs auch in der Gaming-Halle': {
    title: 'Spotify Premium on your phone: full songs in the gaming hall too',
    text: 'Signed in with Spotify Premium, the gaming hall on your phone now plays full songs instead of 30-second previews, just like the time journey. The music plays in your own Spotify app; RetroMind only tells it which song comes next. If RetroMind can’t find the app, open it for a moment and tap “Try again” in the music player. In front of the door you still hear a muffled clip of the song, and inside it plays in full.',
  },
  'RetroMind nur noch für eingeladene Gäste': {
    title: 'RetroMind is now for invited guests only',
    text: 'Time Travel and the Gaming edition are now a private offer. Anyone opening RetroMind first lands on a guest page and signs in once with Google. Only addresses Marco invited in the admin area under “Guests” get in; after that you stay signed in until 30 days after your last visit. The privacy policy and legal notice stay open to everyone, and the privacy policy explains the new cookie.',
  },
  'Mehr Datenschutz: Meine Daten, KI-Hinweise und eigene Figuren': {
    title: 'More privacy: your data, AI labels and figures of our own',
    text: 'The settings of both apps now have “Your data” / “My data”: one button downloads everything RetroMind stored in your browser as a file, another deletes all of it. The Nostalgia Buddy and the Retro Guru now say right away that they are an AI (Google Gemini), and AI videos are labeled “AI-generated”. Under Google’s rules the AI features are for ages 18 and over; in Time Travel they stay off when the date of birth makes you younger than 18. The short hit clip when you arrive in a year now only plays if you allowed music. In the gaming hall two mini-games are now called Brick Bash and Color Echo, a muncher robot of our own and a little bug wander through the hall instead of Pac-Man, and rude initials on the high score board become “XXX”. The privacy policy is up to date (YouTube videos in Time Travel, children and teenagers, downloading and deleting your data).',
  },
  'Wegweiser mit gelbem Leuchtband': {
    title: 'Signpost wrapped in a yellow light strip',
    text: 'A yellow light strip is now wound around the “To the gaming zone” signpost, running in front of the board and behind it. Little lights keep chasing along it and the strip glows softly. The red frame is no longer bright but matte and dusty. If you have turned off motion, the strip glows without moving.',
  },
  'Rot umrandeter Wegweiser': {
    title: 'Signpost with a red frame',
    text: 'The “To the gaming zone” signpost on the time travel start page now has a bold red frame along its torn edge, with a soft red glow behind it that slowly pulses. That way it catches your eye on every background. If you have turned off motion, the glow stays still.',
  },
  'Kartenspiele in der Chill-Ecke: Video-Poker, Blackjack und Solitär': {
    title: 'Card games in the chill corner: video poker, blackjack and solitaire',
    text: 'The gaming hall now has three card games. In video poker (“Jacks or Better” like the poker machines of old) you bet 1 to 5 credits, get five cards, tap the ones you want to hold and draw once; a pair of jacks or better pays, and with the full bet the royal flush pays 4000. In blackjack you play against the dealer: hit, stand or double down, the dealer stands on 17 and a blackjack pays 3 to 2. A session lasts 20 hands (poker) or 10 hands (blackjack) with 100 play credits, and you only ever play for play money; whatever is left at the end goes on the high score table. In solitaire (like on every old Windows PC) you build each suit from ace to king: tap a card, then tap where it goes, or tap it twice and it finds the best place on its own. Undo always works, and once everything is face up, one button sends all the cards home. Your best time counts. The cards are a pixel deck of their own with a back in your design’s color, click softly as they are dealt and work with touch, mouse and keyboard.',
  },
  'Die Zeitreise reagiert auf jede Berührung': {
    title: 'The time travel answers every touch',
    text: 'Every button, card and link now responds at once: a soft wooden “tock” like the key of an old typewriter, a short buzz on your phone, a ring of light spreading from your finger and a little spring-back. When you move to another stop, a page audibly turns, the new stop slides in from the side the journey is heading and a band of light sweeps across the screen. Cards and sections drift into place one after another as you scroll. Windows open with a small “blop”, and when you save a memory a music-box chime sounds and stars and hearts burst where you tapped. Even when you do nothing, the page is alive: dust dances in the light (fireflies in Night Shift), the travel clock’s seconds hand keeps ticking, and after a while without a tap the button to the next stop gently breathes so you know where to go. The sounds are short and quiet, come without delay (they are no longer downloaded each time) and stay silent with the sound off. If you prefer less motion, you only get the sounds and a calm glow.',
  },
  'Keine Musik mehr über dem Jahresvideo': {
    title: 'No more music over the year’s video',
    text: 'At the start, the Spotify music kept playing over the video from your year, so the video was hard to follow. Now the video starts once the arrival show is over, and the music stays quiet while it runs. Hide the video and the music plays on.',
  },
  'Musik hängt nicht mehr bei „Lädt …“': {
    title: 'Music no longer hangs on “Loading …”',
    text: 'When the Spotify player was set up again (for example because your Spotify login arrived after the start, or the Spotify app on your phone wasn’t found), the music in the time travel and in the gaming hall got stuck on “Loading playlist”. Now the new player starts as usual.',
  },
  'Mehr Weihnachtslichter und Weihnachtsklänge': {
    title: 'More Christmas lights and Christmas sounds',
    text: 'During the Christmas season, lots of small colorful lights now twinkle behind the pages, and the fairy lights along the top have almost twice as many bulbs, each blinking at its own pace. Every minute or two a short, quiet jingle sounds, with sleigh bells and the first notes of “Jingle Bells”, and every third time Santa adds a “Ho ho ho”. The first jingle only comes a while after your first tap and swells in gently. With the sound off everything stays quiet. In the settings you can switch off just the jingles (“Christmas jingles and Ho ho ho”), and “Christmas look: Off” turns off everything Christmassy: lights, snow, sounds, Christmas songs, the advent calendar and the Christmas bakery.',
  },
  'Adventskalender mit 24 Türchen': {
    title: 'An advent calendar with 24 doors',
    text: 'From December 1, Explore has an “Advent calendar” tile. Each day one more door opens, all the way to the big door 24. Behind each one something special is waiting: a Christmas song that plays on the radio with one tap (from “Last Christmas” to “White Christmas”), a recipe from Grandma’s Christmas bakery, a little story about Christmas back then or a question for your memory book. Knock too early and you learn how many days the door still needs. Opened doors stay open, and from January 1 to 6 all of them are open. With “Christmas look: on” in the settings you can peek behind all the doors ahead of time.',
  },
  'Weihnachtszeit: Omas Weihnachtsbäckerei und Weihnachtslook': {
    title: 'Christmas time: Grandma’s Christmas bakery and a Christmas look',
    text: 'From November 1 to January 6, Grandma’s Cookbook opens its Christmas bakery as the first ribbon: vanilla crescents, cinnamon stars, spritz cookies, coconut macaroons, baked apples and a kids’ Christmas punch. Before that, the ribbon shows how many days are left. During that time the whole time journey wears a Christmas look too: glowing fairy lights along the top, softly falling snow behind the pages and Christmas red as the accent color, in all three designs. The radio then plays Christmas songs on its own (Spotify’s “Christmas Hits” instead of the decade’s music), and the player says “Christmas songs”. In the settings you can switch the “Christmas look” on early or turn it off.',
  },
  'Omas Kochbuch: Leckereien von damals zum Nachkochen': {
    title: 'Grandma’s Cookbook: treats from back then to cook at home',
    text: 'Explore has a new category, “Grandma’s Cookbook”. It opens a recipe book with ribbons for the decades from the ’60s to the 2010s, your own era first. Every decade has two treats, from Hawaiian toast and chocolate biscuit cake to the cheese hedgehog, spaghetti ice cream, cheesecake crumble, muffins and cake pops. Each recipe comes with Grandma’s little story, ingredients you can tick off while you cook, the steps, Grandma’s tip and “Remember: who made this for you?” for your memory book.',
  },
  'Dein Jahr, deine Erinnerungen, dein Hit und deine Stube': {
    title: 'Your year, your memories, your hit and your living room',
    text: 'Under the huge year of the arrival show it now says what your year stands for, for example “1989 … the year of the fall of the Berlin Wall” (hand-picked for every year from 1945 to 2024); the same line stands under “Welcome to the year …” above every stop. At the lock-in a few seconds of the No. 1 hit of your year ring out as a fanfare (the No. 1 of the US year-end chart, with title and artist shown); the Spotify music pauses meanwhile. Your own memories now fly out with the decade’s things: your photos and the terms you have already collected. And after the landing the living room is furnished in the style of your decade: matching wallpaper, couch, cushions and curtains, plus a radio of the time on the window sill (tube radio, transistor, ghetto blaster, CD boombox, iPod dock, Bluetooth speaker, smart speaker); it moves in with a little animation, also in the room corners of the stations.',
  },
  'Ankunft mit Wow: Zeitanzeige, Blitz und dein Jahr': {
    title: 'An arrival with a wow: time circuits, a flash and your year',
    text: 'Coming out of the time machine into the app, a short show now plays. Time circuits like in the movies show the present in green and the destination in red; the red digits race, rattling, from today back to your birthday. Then they lock in: a bright flash, two shockwaves, a deep boom with a bright chord, and your birth year appears huge and glowing with “Welcome back” and the decade’s title, while things of that time (disco ball, cassette, joystick …) fly out of the middle. At that moment the robot voice says “Welcome back”. After a few seconds the show fades; a tap skips it. With reduced motion turned on in your system settings there is only the voice.',
  },
  'Zum Start nur „Welcome back“': {
    title: 'Only “Welcome back” at the start',
    text: 'Coming into the app through the time machine, the robot voice now only says “Welcome back”. The old dark voice that said “Welcome” after the app woke up is gone. The voice says “Welcome to the year …” only when you switch the decade in the settings; the sentence still stands in large print above every stop.',
  },
  '„Welcome to the year …“: Roboterstimme und Video aus deinem Jahr': {
    title: '“Welcome to the year …”: a robot voice and a video from your year',
    text: 'After every journey with the time machine, a robot voice says “Welcome to the year 1975” after a short beep. The year is your birth year or the decade you picked in the settings. Above every stop it says “Welcome to the year …” in large print, so you know where you are. Below it, after every journey, a year-in-review video from that year starts on its own from YouTube; you can hide it. YouTube only loads once you allow it (also in the settings under “Videos”). While the video plays, the Spotify music pauses. With the sound off, the voice stays quiet.',
  },
  'Musiksteuerung oben links, Feedback ganz unten': {
    title: 'Music controls top left, feedback at the bottom',
    text: 'At the top left of the time journey you now find back, play/pause and next as proper buttons, with the song that is playing in readable print next to them. Tap the title to open the full music controls. The tiny “Now playing” line in the corner is gone. The red Feedback button now sits at the bottom left under the accounts with “Sign out”: in Retro Warm in the accounts panel behind the person button, in the other designs once you scroll all the way down. In Retro Warm the accounts panel now sits above the bottom bar instead of half behind it.',
  },
  'Spotify Premium auf dem Handy: ganze Songs über deine Spotify-App': {
    title: 'Spotify Premium on your phone: full songs through your Spotify app',
    text: 'Signed in to the time journey with Spotify Premium, the music on your phone now plays full songs instead of 30-second previews. It plays in your own Spotify app on the phone; RetroMind only tells it which song comes next, and pause, next and back control it. The music player shows the device it plays on. If RetroMind can’t find the Spotify app, open it for a moment and tap “Try again” in the music player; until then you hear previews as before. If you were signed in already, sign in to Spotify once more (RetroMind needs one more permission). When you leave RetroMind, the music in the Spotify app stops.',
  },
  'Pause hält die Musik an, Hits aus deinen Jahren': {
    title: 'Pause stops the music, hits from your own years',
    text: 'The pause button in the music player now really stops the music. Before, Spotify could report a paused song as finished, and a new one started right away. Signed in with Spotify, the songs now also come from your own years: for every year of the decade in which you were 6 to 19, RetroMind looks for a hits playlist of that year and mixes the songs. The player then shows, for example, “Hits of 1983–1989”. Without a login the decade’s playlist plays as before.',
  },
  'Roter Faden: eine Zeitreise vom Willkommen bis zum Buch': {
    title: 'One thread: a time travel from the welcome to the book',
    text: 'The time journey now feels like one journey instead of separate pages. Pressing “Go back...” lets the time machine pull you in: the words and the clock spiral into the dial, rings of light rush to the centre, everything turns to light, and the light opens like an iris. The clock’s ticks race faster and faster, a hum and a rush of air swell, and the gong strikes as you arrive. You then enter your name and birthday on a ticket to your past, in the same dark clock room, instead of a bright form; “Set the clock” sends the hands racing backwards and opens the room onto the living room. Above every stop, in all designs, the same journey bar shows a little clock whose hand points to where you are (“Stop 4 of 7”, with “Explore › Music” when exploring), every stop to tap and the way back; while reading, a slim bar with arrows stays at the top. Every stop ends with “Next stop: …”, and every stop has one name everywhere (“Time Travel” and “Impressions” became “Your era”, the profile is now “Pack your suitcase”). One design system for spacing, edges, shadows, buttons and headings applies to all three designs. In Classic the tube haze is a little sharper, so text is easier to read.',
  },
  'Neu laden bleibt auf der Seite': {
    title: 'Reloading keeps your page',
    text: 'When you reload the page you land right where you were instead of on the welcome screen. In the time journey the open stage stays; in the gaming hall the hall, tab, filters, search and an open game stay. A new tab or a later visit still begins at the start.',
  },
  'Konten in den Einstellungen, Zahnrad schon im Startmenü': {
    title: 'Accounts in the settings, gear on the welcome screen',
    text: 'The optional Google and Spotify sign-ins now live in the settings under “Accounts (optional)”, where you can also sign out again. The two sign-in boxes on the start page are gone. The settings gear now already sits in the top-right corner of the welcome screen with the ticking clock, in every design.',
  },
  'Google-Anmeldung auf der Startseite, Einstellungen immer oben rechts': {
    title: 'Google sign-in on the start page, settings always top right',
    text: '“Sign in with Google” now sits on the start page right under the start button, in all three designs. Before, Classic and Night Shift only offered it at the very bottom of the page, and Retro Warm behind the account icon. The settings gear in Classic and Night Shift now stays fixed in the top-right corner while you scroll instead of only appearing at the bottom. In every design the settings can already be opened on the name form, for example to switch the language.',
  },
  'Kein Sprung nach oben beim Liedwechsel': {
    title: 'No more jumping to the top when the song changes',
    text: 'When the music moves on to the next song, open windows no longer jump back to the top. In the Zeitreise this happened in the settings and every other window (What’s new, feedback, rummage box, ticker info), in Gaming on the console shelf.',
  },
  'Helden deiner Jugend': {
    title: 'Heroes of your youth',
    text: 'Exploring has a new category, “Heroes of your youth”. The heroes of your decade hang there like posters on a bedroom wall, from Michael Knight and MacGyver to He-Man and Michael Jackson, and every other decade is one tap away. A search box finds any other hero: a name is enough, but so is a short description like “the guy with the talking car”. The search runs by itself as you type, and the AI works out who you mean. Every hero gets a page of their own with a fact sheet (Wikidata), the whole story from Wikipedia in chapters (English or German article) and, where a freely licensed one exists, a photo from Wikimedia Commons with its author and license. “Add my memory” puts the hero into your memory book with a personal question.',
  },
  'Die Stube in jeder Station': {
    title: 'The living room in every station',
    text: 'The living room no longer stops at the start page. Above every station of the journey there is now a corner of it of its own, in every design: an armchair by the coat rack for your profile, the old TV for the impressions, the record player on the sideboard for exploring, the writing desk with its green lamp for the diary, the bookshelf for the memory book, and a cake with a candle under a string of bunting for the wrap-up. The cat comes along everywhere and naps in a corner. In each corner there is something to tap, with a little sound: the TV changes channel, the record player drops the needle, the lamp switches on and off, a book slides out of the shelf, the candle gets blown out, the hat wobbles, and the cat purrs.',
  },
  'Die Stube zum Anfassen, in jedem Design': {
    title: 'A living room you can touch, in every design',
    text: 'The drawn living room now sits at the top of the start page in every design, Classic and Night Shift too (before, only Retro Warm had it). And everything in it can be tapped: the old tube TV with its test pattern in the corner starts the time travel (or continues it), the floor lamp clicks on and off, the wood stove can be lit and left to go out, the cat wakes up when you stroke it, purrs and sends up little hearts, and the window opens the real weather. Once you have started a journey, the picture on the wall takes you to your decades and the stack of books to your memory book. Every touch makes a little sound, and on a phone you feel a short buzz in your hand. While the stove burns, you can hear it crackle and pop softly (only with sound on). The potted plant has moved to the windowsill.',
  },
  'Mehr zu jedem Spruch im Laufband': {
    title: 'More about every saying in the ticker',
    text: 'Tap a saying in the ticker and a card opens with more about it, for example where “Don’t have a cow, man!” comes from or why people waited in line for gas on odd and even days. From there you can put it straight into the Grabbelkiste, and the Grabbelkiste shows the explanation too.',
  },
  'Echtes Wetter im Stubenfenster': {
    title: 'Real weather in the living-room window',
    text: 'Below the drawn living room you can now switch on “Show your real weather in the window”. Then it rains in the window when it rains where you are, it snows (with snow on the windowsill and white hills), lightning flashes in a thunderstorm, fog makes it hazy and clouds drift by. You either use your rough location or type in your town. The place is rounded to about 10 km and stays on your device, and our server gets the weather from the free weather service Open-Meteo. If you don’t switch it on, the window stays as before, and “Turn off” deletes the place again. The privacy policy has been updated.',
  },
  'Laufband mit Sprüchen von damals und Grabbelkiste': {
    title: 'A ticker of sayings from back then, and your Grabbelkiste',
    text: 'At the bottom of the start page a ticker now runs like the news crawl on an old TV, with sayings (“Groovy!”, “Gag me with a spoon!”) and everyday things from back then (“Rewinding the cassette with a pencil”). Your own decade shows up more often. Behind each one sits a floppy disk: tap it to put the saying in your Grabbelkiste (a rummage box), tap again to take it out. The box at the start of the ticker counts along and shows everything you collected when you tap it. The ticker moves slowly, stops while your finger or the mouse is on it, and has its own pause button. In the Retro Warm design it sits right above the bottom bar, in Classic and Night Shift at the end of the start page. If you turned motion off, you swipe through it yourself.',
  },
  'Holzofen in der Stube': {
    title: 'A wood stove in the living room',
    text: 'The drawn living room now has a cast-iron wood stove with a glass door, a kettle and firewood. In the evening and at night a fire flickers inside and bathes the room in warm light; by day only the embers glow. The floor lamp has moved a little closer to the couch to make room.',
  },
  'Gemütliche Stube': {
    title: 'A cozy living room',
    text: 'In the Retro Warm design, the time travel now feels like an evening on a warm couch. At the top of the start page sits a drawn living room: a caramel sofa with a crocheted blanket, a fringed floor lamp that glows softly, a steaming cup of tea and a cat asleep on the rug that twitches its tail now and then. Outside the window it’s the real time of day: the sun in the morning, the sunset in the evening, moon and stars at night, and in the evening the room gets dim and the lamp warmer. RetroMind also greets you by name to suit the hour (“Good evening, Marco. The lamp is on and the couch is warm.”). The background is a delicate wallpaper with warm lamplight from the corner, the cards are made of thick paper, and a wooden rail runs along the top and bottom. The texts are warmer too, like “Come on in, make yourself at home” on the name form. If you have turned off motion, the room stays still. The type stays large and easy to read.',
  },
  'Hallenmusik hört nie mehr auf': {
    title: 'The arcade music never stops',
    text: 'The music in the gaming hall could suddenly go quiet, for example when Spotify hung, an ad blocker slowed Spotify down, the browser didn’t let the next song start, or the phone put the sound to sleep when the screen locked. Now a watchdog keeps an eye on it: if Spotify stays silent for a few seconds, another song comes first, and if that doesn’t work either, the hall’s own music keeps playing right away. Every two minutes (or when you tap Next in the music player) the hall tries Spotify again. If the metal intro hangs, it moves on after a minute at the latest, and the sound wakes up by itself after you unlock your phone. Your own pause, the mute switch and “Music off” still count.',
  },
  'Zurück zur Zeitreise': {
    title: 'Back to the time travel',
    text: 'If you come to the gaming edition through the signpost or the settings of the time travel, you now see a clearly visible “Back to RetroMind” button in the top left, at the door and in the hall. It stays for your whole visit, even after a reload, and takes your sound and Google settings back with you.',
  },
  'Gaming-Edition: Fakten & Geheimnisse zu jedem Spiel': {
    title: 'Facts & secrets for every game',
    text: 'Every game page has a new “Facts & secrets” tab. It has a fact sheet (who developed, designed and scored the game, when it came out on which platform, series, predecessor and sequel, awards, sales, age ratings), the review scores from back then, the whole Wikipedia article in chapters with the stories behind the game (development, music, controversies, versions) at the top. On top come direct links to the matching game databases, such as The Cutting Room Floor, where fans collect cut levels and hidden messages. Everything comes from freely licensed sources (Wikidata and Wikipedia) and is shown with its source and license. The “Screenshots” tab now only shows freely licensed images from Wikimedia Commons, no more protected screenshots or box art.',
  },
  'Ramponierter Wegweiser': {
    title: 'Battle-worn signpost',
    text: 'The signpost to the gaming zone now looks like it has seen a few battles: frayed edges, blade cuts in the wood, a charred arrow tip with glowing embers and scorch marks. The dark outline around the metal letters has chipped off in many places.',
  },
  'Musik-Schalter, sanfterer Einstieg, „Deine Zeit“ und Buch-Fortschritt': {
    title: 'Music switch, a softer start, “Your era” and book progress',
    text: 'The question about music from Spotify is now a switch right on the welcome screen. If you leave it alone, you are asked after the name form instead of in the middle of it. Above the name form the mantel clock floats in, small, so the change from the dark clock room feels less abrupt. Before the journey starts, the start page shows your own decade with things from back then and three postcards to open. And a bar shows how full your memory book is: every answered question is a page, the diary is one more, and ten pages are the first goal.',
  },
  'Wegweiser im God-of-War-Stil': {
    title: 'Signpost in God of War style',
    text: 'The wooden signpost to the gaming zone now says “To the gaming zone” in chiseled, Greek-looking capitals of brushed metal, inspired by the God of War logo. The font is freely licensed (Cinzel) and comes straight from RetroMind, not from someone else’s server.',
  },
  'Feinschliff nach dem Grok-Test': {
    title: 'Polish after the Grok test',
    text: 'On narrow phones the top bar fits on the screen again: the buttons are a little smaller and the feedback button shows only the word there. The decades on the start page sit as six equal buttons in two tidy rows, with “your era” in small print below. Instead of a puzzling red dot, the gear now says “New” when there is something to read under “What’s new”. Orange buttons with white text are a little darker and so easier to read. And when you tap the welcome screen to hear the clock, a bouncing speaker and “the clock is running” appear, even if your phone is on silent.',
  },
  'Gaming-Edition: Eigene Pixelbilder für jedes Spiel': {
    title: 'Our own pixel pictures for every game',
    text: 'Instead of the little pixel monster, every game card now shows a whole pixel picture. The 44 games in the catalog each have a hand-drawn scene of their world, like an airship between floating islands or a country road at sunset. Real covers, famous characters and logos are deliberately left out, because they belong to the game companies. Every other game from the archive and search gets a fitting picture automatically: racing games a road, space games stars and planets, dragon games a castle and so on, a little different for every game. In the hall the card shows only the picture, because the title is already on the label.',
  },
  'Videos passen zum richtigen Spiel': {
    title: 'Videos match the right game',
    text: 'In the Gaming edition’s “Videos” tab (and in Music & TV ads), games with sequels often played clips of the wrong part, for Fallout (1997) for example Fallout 4. The search now includes the release year, and videos about sequels like “Fallout 4” or “Fallout 76” are sorted out. Videos with the game’s name in the title come first.',
  },
  'Eigene Pixel-Kacheln statt Spiele-Cover': {
    title: 'Our own pixel tiles instead of game covers',
    text: 'The game cards in the Gaming edition no longer show cover photos from Wikipedia, because those pictures belong to the game companies. Instead the app draws its own pixel tile for every game: a little pixel monster in the console’s color, with the title and year underneath. Every game always gets the same figure. The tiles appear on the cards, on the game page, on the cartridge when it goes in and in attract mode. The “Name that game” quiz now shows a short description with platform and year (the name blacked out) instead of a close-up of the cover.',
  },
  'Datenschutzerklärung auf dem neuesten Stand': {
    title: 'Privacy policy brought up to date',
    text: 'It now also explains the shared high score table (only the game, three letters and the score are stored) and that with Spotify Premium your browser loads Spotify’s player.',
  },
  'Postanschrift im Impressum': {
    title: 'Postal address in the legal notice',
    text: 'The legal notice of Time Travel and the Gaming edition now lists a postal address (c/o Block Services in Fellbach), as German law requires. Marco’s home address stays private.',
  },
  'Neues Eingangsbild ohne fremde Logos': {
    title: 'A new entrance picture without other brands’ logos',
    text: 'Marco’s new picture now hangs outside the arcade hall. Instead of Nintendo, SEGA and Atari logos and well-known game characters like Pac-Man or Mario, the door and pillars show our own pixel symbols like a spaceship, a planet, a UFO, a joystick and hearts. The glowing ARCADE letters and the blinking door frame work just like before.',
  },
  'Der Retro-Guru antwortet wieder': {
    title: 'The Retro Guru talks again',
    text: 'In the gaming edition, the Guru and the other AI features only said “Lag! Connection lost”, because Google switched off the AI model we used for new keys. The app now always uses Google’s current model and switches to another one on its own if one goes away.',
  },
  'Leiser reinkommen und Lautstärke-Regler': {
    title: 'A quieter entrance and a volume slider',
    text: 'The music was far too loud when you walked into the arcade hall. It now starts at half volume, and the door bang is a bit softer. The music player has a slider for louder and quieter, and in the gaming edition there’s one in the settings too, under “Music volume”. It works for the metal intro, the chiptune tracks and Spotify with Premium on a computer. No website can turn down Spotify’s embedded player (without signing in, and on phones); use your device’s volume buttons there, and the player tells you so.',
  },
  'Modul einlegen, diesmal richtig': {
    title: 'Inserting the cartridge, done right',
    text: 'Opening a game looked off: the cartridge fell past the console and showed up below it. Now the cartridge floats in with its cover, lines up over the slot and gets pushed in: it scrapes going in, lands with a full, deep thunk and snaps into place with a crisp click. The console jolts, the red light comes on, the switch flips, and the TV turns on with a white line that opens into the game page. Tap to skip.',
  },
  'Modul einlegen, Highscore-Tafel, neue Automaten-Spiele und die Urzeit': {
    title: 'Insert the cartridge, a high score table, new arcade games and the stone age',
    text: 'Tap a game card and the cartridge slides into a console slot before the game page “boots”; there you swipe to the next game. Achievements pop up like on a console, as a round trophy bar with a “bloop”. You can drag the coin into the slot by hand, the cabinets blink behind the catalog, and after a minute without input the attract mode runs covers with a blinking INSERT COIN. New in the chill zone: Breakout, Snake, a space invasion and the “Name that game” quiz with coins as the reward. After a good round you put your three initials on the shared high score table. Every day the hall shows “Today X years ago”, a game released on that date. Next to the stash there’s a “Had it back then” shelf for the games and consoles of your childhood, and the ’70s with Pong, Space Invaders and co. are in as the stone age.',
  },
  'Cover auf den Karten, aufgeräumte Halle, Soundtrack und alte Testwertungen': {
    title: 'Box art on the cards, a tidy hall, soundtracks and old magazine scores',
    text: 'Every game card in the gaming hall now shows the game’s box art, and on phones two cards sit side by side. Up top there’s just the search and “Insert Coin”, with a swipeable row of decades and the console picker below, so the games show up right away. Catalog, systems, stash, trophies, chill zone and quests live in the bar at the bottom in every design; music, sound effects and colors are in the settings. One SCORE replaces 1UP and HI-SCORE, and “ONLY HERE” next to the coins is easy to read. Descriptions use a readable font and no longer stop mid-word. On phones you feel a short buzz when you drop a coin, at the door and for achievements. The game page has a new “Music & TV ads” tab with the soundtrack and the old TV spots, and a “Magazines & today” tab: scores from EGM, Power Play and co., where to play it legally today and level passwords, with sources. Plus links to manuals and Kultboy.',
  },
  'Pac-Man läuft unter den Knöpfen durch': {
    title: 'Pac-Man runs underneath the buttons',
    text: 'The little Pac-Man and his ghost wandering through the gaming hall now run behind all buttons, cards and windows instead of over them. In return he’s a bit easier to see on the open background.',
  },
  'Blinkender Leuchtrahmen um die Tür': {
    title: 'Blinking neon frame around the door',
    text: 'The ENTRANCE door outside the gaming hall now has a thick, warm yellow neon frame that blinks and flickers like an arcade sign. You see right away where to go in.',
  },
  'Rein geht es jetzt durch die Tür': {
    title: 'You now go in through the door',
    text: 'There’s no ENTER button outside the gaming hall anymore. Just tap the ENTRANCE door in the picture; its edges glow softly so you know. The “Warning, extreme loud!” sign now stands in the middle below the picture, with the speaker to its right.',
  },
  'Neuer Eingang zur Gaming-Halle mit leuchtendem ARCADE-Schild': {
    title: 'New entrance to the gaming hall with a glowing ARCADE sign',
    text: 'Outside the door there’s now Marco’s new picture: a run-down arcade with a sticker-covered ENTRANCE door in the rain. The ARCADE neon sign lights up letter by letter, one more every second; a second after all six are on, everything goes dark and it starts over. ENTER swings the new door open. On a computer the picture stands at full height in the middle, with a blurred copy filling the sides. The old “Arcade Hallen” with the wobbling bulb has moved to the archive.',
  },
  'Easter-Egg-Meldung bleibt länger stehen': {
    title: 'Easter egg message stays up longer',
    text: 'When you find an Easter egg or a badge in the gaming hall, the message now stays up for 12 seconds instead of barely 4, so you can read it in peace. The “×” in the top right closes it sooner.',
  },
  'Club wieder verlassen': {
    title: 'Leave the club',
    text: 'In the gaming hall there’s now a door button in the top bar next to sound and settings. It takes you back outside the door, where the music comes muffled through the wall again; ENTER takes you back in.',
  },
  'Vor der Gaming-Halle wieder dumpf und bassig, mit dem Song von drinnen': {
    title: 'Muffled and bassy outside the gaming hall again, with the song from inside',
    text: 'If you’re signed in with Spotify Premium, the music in front of the door sounds muffled and bassy again, as if through the wall, but now it’s exactly the song playing inside. Outside you hear a clip of the song, and inside Spotify then plays it in full, on phones too. If there’s no clip for a song, you hear the muffled metal from the hall outside, as before.',
  },
  'Spotify-Musik schon vor der Gaming-Halle, auch am Handy': {
    title: 'Spotify music outside the gaming hall, on phones too',
    text: 'If you’re signed in with Spotify Premium, you now hear the hall music in front of the door on your phone too, and when you walk in the same song simply keeps playing, with no metal intro in between. Until now this only worked in a desktop browser. On phones the music plays at normal volume outside, because Spotify’s player there can’t be turned down.',
  },
  'Versionsnummer in den Einstellungen': {
    title: 'Version number in the settings',
    text: 'At the very bottom of the settings in both apps you can now see which version is running, for example “Version 2.167 (a1b2c3d)”. The number after the dot goes up with every change, and the code in parentheses shows exactly which build is loaded.',
  },
  'RetroMind spricht jetzt Englisch': {
    title: 'RetroMind now speaks English',
    text: 'Both apps, Time Travel and RetroMind – Gaming, have been fully translated into American English, and English is the new default language. If you prefer German, switch to “Deutsch” under “Language” in the settings; your choice is saved in your browser. Everything the AI writes (questions, photo analysis, chat, Retro Guru, game guides) also comes in the language you picked. The game tokens are now called “Coins”. The privacy policy and legal notice are now also available in English.',
  },
  'Anmelden schon am Eingang der Gaming-Halle': {
    title: 'Sign in right at the gaming hall entrance',
    text: 'Below the ENTER button there are now two optional buttons: “Sign in with Google” (saves your progress and coins on all your devices) and “Connect Spotify” (hall music in full length, gently louder with Premium). No more detour through the settings. If you’re already signed in, you just see a small check mark with your name.',
  },
  'Easter Eggs in der Gaming-Halle': {
    title: 'Easter eggs in the gaming hall',
    text: 'Ten secrets are now hidden in the hall, for example old cheats in the search (IDDQD, Rosebud, XYZZY), a Pac-Man to catch, tapping the logo five times, or asking the Guru about the meaning of life. Every egg you find pays out coins once, the same ones you get for quests. Under “Quests” you’ll find a list with hints for everything you’re still missing. The prize counter now has a rainbow-colored “Party Logo”. Your coin balance sits in the header as before. If you’re not signed in with Google, it says “ONLY HERE” and “Quests” shows a clear note: your coins are then only saved on this device. Once you sign in, coins and found eggs go into your Google backup too.',
  },
  'Mehr im Adminbereich': {
    title: 'More in the admin area',
    text: 'The admin area now has three tabs. “Usage” also shows devices (phone, tablet, computer), how often the app is opened as an installed app, and the most popular decades, games and mini-games, for this month and overall. “Feedback” lists all feedback; open items can be turned into a to-do or checked off as done right there. The “Live Check” shows whether both domains really serve the newest version and otherwise links to the redeploy in Vercel. Everything stays anonymous; the privacy policy has been updated.',
  },
  'Versteckter Zugang zum Adminbereich': {
    title: 'Hidden way into the admin area',
    text: 'Quickly tapping the “Settings” heading five times in the settings of Time Travel or Gaming takes you to the admin area. Nothing about it is visible, and only Marco’s Google account can see any numbers there. This also works in the installed app, which has no address bar.',
  },
  'Kein Admin-Link mehr in den Apps': {
    title: 'No more admin link in the apps',
    text: 'The link to the admin area is gone from the settings of Time Travel and Gaming. The area can now only be reached directly at /admin/.',
  },
  'Adminbereich mit Nutzungszahlen': {
    title: 'Admin area with usage numbers',
    text: 'At /admin/ there’s now an area just for Marco. It shows how many people opened Time Travel and Gaming: visitors today, visits over the last 7, 30 or 90 days, and all app launches, as bars and a table. Only Marco’s Google account gets in, and the server checks that. The link sits in the settings of both apps and is only visible to him. Counting is anonymous, without cookies and without storing IP addresses; a new section of the privacy policy explains this.',
  },
  'Metal-Intro auch mit Spotify, Premium schon vor der Tür': {
    title: 'Metal intro with Spotify too, Premium already outside the door',
    text: 'The new metal intro now also plays when you enter the gaming hall if Spotify is the hall music; Spotify takes over afterwards. If you’re signed in to Gaming with Spotify Premium (browser on a computer), you already hear the same Spotify music quietly outside the door, and it gets loud as you walk in. Without Premium, the muffled intro keeps playing outside the door.',
  },
  'Besser klingende Metal-Musik in Gaming': {
    title: 'Better-sounding metal music in Gaming',
    text: 'The metal intro when you walk in and the muffled bass outside the door now sound like a real band: two distorted guitars left and right, a bass, a solo with echo, fuller drums with crashing cymbals, and reverb like in a big hall. The music is no longer generated live on your phone but pre-recorded. That means nothing stutters, and outside the door you hear exactly the same music, just muffled by the wall.',
  },
  'Vor dem Eingang nur noch der Bass aus der Halle': {
    title: 'Only the bass from the hall outside the entrance',
    text: 'Street noise, sirens and the crowd outside the gaming hall are gone, because several sounds at once caused problems. Outside the door you now only hear the bass and drums of the metal music inside, muffled by the wall and slowly getting louder.',
  },
  'Bass aus der Halle schon vor dem Eingang': {
    title: 'Bass from the hall already outside the entrance',
    text: 'Outside the gaming hall you now hear metal playing inside, muffled by the wall: kick drum, snare and the bass line of exactly the riff that gets loud when you walk in. That way you know outside already that it’s going to be loud in there. It sits quietly under the street sounds and slowly gets louder along with them.',
  },
  'Metal-Intro in der Halle am Handy hörbar': {
    title: 'Metal intro in the hall now audible on phones',
    text: 'On phones, all you heard of the metal intro when entering the gaming hall was a faint bass hum. Guitar and kick drum now sit at pitches phone speakers can play: the guitar is punchier, the kick drum snappier and less deep, and it no longer pushes everything else down. The intro still fades in slowly.',
  },
  'Warnschild vergräbt sich bei Ton aus': {
    title: 'Warning sign buries itself when the sound is off',
    text: 'If you turn the sound off on the Time Travel start page or at the Gaming entrance, the “Warning, extreme loud!” sign wobbles briefly and then sinks into the ground. Only the little mound of dirt is left. Turn the sound back on and it pops right back up.',
  },
  'Wegweiser „To the gaming zone“': {
    title: 'Signpost “To the gaming zone”',
    text: 'The Time Travel start page now has a wooden signpost reading “To the gaming zone” in every design. Clicking it takes you to RetroMind – Gaming; your sound and Google settings come along. The signpost replaces the old dark button “New: RetroMind – Gaming”. The link to Gaming in the settings stays as before.',
  },
  'Ton beim Öffnen leise, mit Warnschild': {
    title: 'Quiet sound on opening, with a warning sign',
    text: 'Opening Time Travel or Gaming no longer blasts you with sound right away. The ticking clock and the gong in Time Travel, as well as the street, door and metal intro in Gaming, start quietly and slowly get louder over about 10 seconds. That leaves time to turn the sound off. While the sound is on, a wooden sign is hammered into the ground to the right of the start button (“Go back...” or “ENTER”): “Warning, extreme loud!”. With Spotify Premium on a computer, the music fades in slowly too. The regular Spotify player can’t start more quietly, but it only begins after the start button.',
  },
  'Gaming startet im dunklen Design': {
    title: 'Gaming starts in the dark design',
    text: 'The Gaming edition now opens in the dark arcade design by default instead of the light module design. If you’ve used Gaming before, you get the dark design once automatically. If you then pick another design under “Screen” in the settings (for example module again), it sticks.',
  },
  'Stationen direkt unter dem Logo wählen': {
    title: 'Pick stops right below the logo',
    text: 'In the Classic and Night Shift designs, the journey now shows “Stop x of 7” with the name of the current stop under the small logo. It stays folded up until you tap it. Then you see all stops from Start to Wrap-Up and jump straight to one with a tap, without going back to the start page first. The Retro Warm design already has this in its stepper.',
  },
  'Feedback-Knopf ist jetzt rot und beschriftet': {
    title: 'The feedback button is now red and labeled',
    text: 'Feedback used to be just a small envelope icon that many people missed. Now it’s a red button labeled “Feedback”, in every Time Travel design and in the Gaming edition (there below the sound and gear buttons). In the Classic and Night Shift designs it sits in the top left on phones so it doesn’t cover the logo. So that everything fits in the Retro Warm header on phones, the “RETROMIND” lettering is dropped on narrow screens (the logo stays) and the sound switch only shows its icon.',
  },
  'Gaming: Pac-Mampf in der Chill-Ecke': {
    title: 'Gaming: Pac-Munch in the chill corner',
    text: 'A new mini-game in the style of Pac-Man, with its own maze and its own graphics. Gobble up dots, dodge the four ghosts, and after a power pellet they turn blue and can be eaten. Plus a tunnel at the side, a cherry as a bonus, and every level gets a little faster. On phones you steer by swiping across the maze or with the D-pad below it, on computers with the arrow keys (or WASD); the space bar pauses. A cleared level counts as a completed mini-game for quests and achievements, and your high score is saved.',
  },
  '„Deine Zeit“ passt jetzt zum Geburtsjahr': {
    title: '“Your time” now matches your birth year',
    text: 'The intro used to say things like “In the 2010s you were about elementary school age”, even if you were born in 2010. That sounded contradictory and was also wrong for very young or very old birth years. Now it shows your birth year and roughly when you were in elementary school, e.g. “You were born in 2010, so you were in elementary school from about 2016 to 2020”. If your elementary school years fall in a decade RetroMind doesn’t have yet, the app says so and starts with the closest one.',
  },
  'Spotify-Musik auf Android wieder sofort da': {
    title: 'Spotify music on Android plays right away again',
    text: 'When signed in with Spotify Premium, Android phones stayed silent because Spotify’s browser player doesn’t play there. On phones and tablets the music now plays through the embedded Spotify player, just like without signing in. Search and theme music still work there; the volume slider and the slow fade-in are only available on computers.',
  },
  'Musik kommt auch, wenn Spotifys Browser-Player streikt': {
    title: 'Music plays even when Spotify’s browser player acts up',
    text: 'When signed in with Spotify Premium, sometimes no music played at all. RetroMind now tries to start several times, and if still no song plays, the music continues through the embedded Spotify player like before you signed in. Search and theme music stay usable.',
  },
  'Spotify-Player: Suche, Musik zum Thema und mehr': {
    title: 'Spotify player: search, theme music and more',
    text: 'When you’re signed in to Spotify, the music player in Time Travel and the gaming hall can do a lot more. Search for songs, albums and artists and play them with a tap. A bar shows where you are in the song, and you can jump around in it. With Premium you also get a volume slider, the album cover, and previous/next within albums. “Theme music” (on, can be switched off) plays fitting music on its own: open a music topic in Time Travel like “ABBA fever” or “NDW” and the matching hit plays. Open a game in Gaming and its soundtrack plays, if Spotify has one. When you close it, the regular music continues, and “Back to …” brings it back anytime. Without signing in, the player shows a button to sign in.',
  },
  'Gaming: Pac-Man wandert frei durch die Halle': {
    title: 'Gaming: Pac-Man roams freely through the hall',
    text: 'Instead of just running along the bottom of the screen, the little Pac-Man now keeps picking a random spot anywhere on the screen and slowly heads there, straight or diagonally. Along the way he eats a row of dots, and the ghost follows his trail. He’s even more see-through than before, can’t be tapped, and is off when “Reduce motion” is turned on on your device.',
  },
  'Gaming: Pac-Man jetzt sichtbar': {
    title: 'Gaming: Pac-Man now visible',
    text: 'The little Pac-Man from PR #141 ran behind the cards in the hall, so on phones you couldn’t see him at all. Now he runs semi-transparent across the catalog, but below the bottom bar, the buttons and windows. Taps still go right through him.',
  },
  'Spotify Premium: Musik wird langsam lauter': {
    title: 'Spotify Premium: music fades in slowly',
    text: 'If you sign in with Spotify Premium, you hear the music in Time Travel and the gaming hall through Spotify’s own browser player. It starts quietly and gets louder over about 6 seconds when it starts and resumes, and full songs play instead of short previews. In the Gaming edition there’s a “Sign in with Spotify” button for this under “Hall music” in the settings. Without Premium and on iPhone/iPad everything stays as before.',
  },
  'Gaming: kleiner Pac-Man im Hintergrund': {
    title: 'Gaming: little Pac-Man in the background',
    text: 'In the RetroMind - Gaming hall, a small, faded Pac-Man now slowly runs along the bottom of the screen, eats a row of dots and has a ghost on his heels. He stays behind the catalog and buttons, can’t be tapped, and is off when “Reduce motion” is turned on on your device.',
  },
  'Gaming: Hallenmusik wird langsam lauter': {
    title: 'Gaming: hall music fades in slowly',
    text: 'The self-generated music in RetroMind - Gaming (the metal intro after walking in and the chiptune tracks) now starts quietly and gets louder over about 6 seconds, also when you switch it back on. The Spotify music still starts at normal volume, because Spotify’s embedded player offers no volume control.',
  },
  'Zeitreise: Überschrift nicht mehr über offenen Fenstern': {
    title: 'The headline no longer shows over open windows',
    text: 'The “RetroMind” lettering used to shine through the settings, feedback and other windows. Open windows now sit cleanly on top.',
  },
  'Zeitreise: Knopf zurück zur Startseite': {
    title: 'A button back to the start page',
    text: 'A house icon at the bottom center takes you back to the start from every page of the journey, without losing your progress.',
  },
  'Zeitreise: Feedback geben': {
    title: 'Send feedback',
    text: 'The settings have a “Send feedback” button for praise, criticism, suggestions and wishes. The message reaches Marco by email.',
  },
  'Zeitreise: Nostalgie-Radio entfernt': {
    title: 'Nostalgia radio removed',
    text: 'The self-generated background music in the settings is gone. Picking a decade now only steers the real hits from Spotify.',
  },
  'Zeitreise: Ticken auf dem Willkommensbildschirm, wieder entfernt': {
    title: 'Ticking on the welcome screen, taken out again',
    text: 'A soft ticking of the clock was added, but it did not play reliably and got in the way of the music starting. So it was taken out again (it later came back, improved).',
  },
  'Zeitreise: Anmeldung beim Öffnen': {
    title: 'Sign-in on opening',
    text: 'Before the journey a check asked for a Google sign-in (without Google a small form). Name and date of birth came from the Google profile. Later the sign-in became optional again.',
  },
  'Zeitreise: Willkommensbildschirm mit Kaminuhr': {
    title: 'Welcome screen with a mantel clock',
    text: 'Before the app, “Welcome to RetroMind” appears with the line “The ticket to your past”. Behind it, large and seen at an angle from above, stands an old wooden mantel clock whose hands move slowly. The screen is dark and mysterious, the title is set in an ornate font, glows and floats gently. Pressing “Let’s go!” sets off a shower of sparks, then the screen slowly fades into the app.',
  },
  'Zeitreise: Hinweis zum Spotify-Login': {
    title: 'A note about the Spotify login',
    text: 'Next to the Spotify player a note explains that Spotify has its own sign-in. Without it the player only plays 30-second previews, even if you are signed in with Google.',
  },
  'Zeitreise: Einstellungen und Google-Knopf erst ganz unten': {
    title: 'Settings and Google button at the very bottom',
    text: 'The gear and the Google button sit in the two bottom corners and only appear once you scroll to the end of the page.',
  },
  'Zeitreise: „Weitermachen“ gleich oben': {
    title: '“Continue” right at the top',
    text: 'When you come back, you see “Continue” and “Start over” right under the heading instead of far down the page.',
  },
  'Zeitreise: Google-Anmeldung klappt am Handy beim ersten Tipp': {
    title: 'Google sign-in works on the first tap on phones',
    text: 'Google’s sign-in window now opens right away; before, the phone swallowed the first tap.',
  },
  'Zeitreise: ruhige Melodie zum Start': {
    title: 'A calm melody at the start',
    text: 'Instead of a steady droning tone, a short, calm melody plays in a loop, in a different key for every decade.',
  },
  'Zeitreise: klare Überschrift mit rotem R und M': {
    title: 'A crisp headline with a red R and M',
    text: '“RetroMind” is no longer blurry, and the R and M are red.',
  },
  'Zeitreise: Versionsnummer in den Einstellungen': {
    title: 'Version number in the settings',
    text: 'At the bottom of the settings you can read which version is running, in an easy-to-read size.',
  },
  'Zeitreise: Einstellungen mit Zahnrad': {
    title: 'Settings behind a gear',
    text: 'A gear opens the settings with font size and music (play, decade, volume). The separate music button is gone.',
  },
  'Zeitreise: Musik von Anfang an': {
    title: 'Music from the start',
    text: 'Calm background music starts in a loop when you open the app. If the browser blocks the sound, it says “Tap to start”. The music is made inside the app instead of being loaded from another site that sometimes stayed silent.',
  },
  'Zeitreise: Startknopf direkt unter der Überschrift': {
    title: 'Start button right under the heading',
    text: '“Start time travel” now sits right at the top of the start page.',
  },
  'Zeitreise: Röhrenbildschirm-Look für die ganze App': {
    title: 'A tube-TV look for the whole app',
    text: 'Fine stripes and a light haze like on an old TV lie over the whole app, flickering now and then.',
  },
  'Zeitreise: Radio-Player als kleiner runder Knopf': {
    title: 'The radio player as a small round button',
    text: 'The music player starts as a round button at the bottom right and opens and closes when you tap it.',
  },
  'Zeitreise: Fotos wie alte Abzüge': {
    title: 'Photos like old prints',
    text: 'All pictures look slightly faded and sepia-toned and flicker now and then like on an old screen. The printed book stays clear.',
  },
  'Zeitreise: Start mit Pixel-Effekt und „Welcome“': {
    title: 'A pixel effect and “Welcome” at the start',
    text: 'When the app opens, a black grid dissolves square by square to a deep tone. Then a deep, slow voice says “Welcome”.',
  },
  'Zeitreise: jeder Knopf reagiert': {
    title: 'Every button responds',
    text: 'Small buttons like Close or Later now also give visible and audible feedback when pressed.',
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
