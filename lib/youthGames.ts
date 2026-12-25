// The games of a youth between about 1990 and 2010 (Marco, 2026-12-25: "Was
// hast du früher gern für Games gezockt? … NBA Street oder Burnout, die ganze
// Reihe. Oder auch so Sachen wie Need for Speed"). Picked by hand, a series
// is one entry with its parts. Which ones someone gets to see follows from the
// year of birth (lib/gameYouth.ts); what they answer is kept there too.

import { MORE_GAMES } from './youthGamesMore';

export type Genre = 'race' | 'sport' | 'fight' | 'action' | 'shooter' | 'adventure' | 'jump' | 'strategy' | 'party';
export type Say = string | [en: string, de: string];

export interface YouthGame {
  id: string;
  title: string;
  genre: Genre;
  /** English Wikipedia article whose picture is the cover on the shelf. */
  wiki: string;
  /** Where one played it. */
  on: string;
  /** Every part with its year, the oldest first; a single game has one. */
  parts: [name: Say, year: number][];
  /** The one line that brings it all back. */
  line: [en: string, de: string];
  /** Its own question. */
  ask?: { q: [en: string, de: string]; a: Say[] };
  /** Asked before the others. */
  first?: boolean;
  /** Came out under the label EA Sports BIG (Marco, 2026-12-25: "ein großes Ding in meiner Kindheit"). */
  big?: boolean;
}

const PS2 = 'PS2 · Xbox · GameCube';

const MAIN_GAMES: YouthGame[] = [
  // --- Racing ---
  {
    id: 'burnout', title: 'Burnout', genre: 'race', wiki: 'Burnout 3: Takedown', on: 'PS2 · Xbox · PSP', first: true,
    parts: [['Burnout', 2001], ['Point of Impact', 2002], ['Takedown', 2004], ['Legends', 2005], ['Revenge', 2005], ['Dominator', 2007], ['Paradise', 2008]],
    line: ['Oncoming traffic, full boost, and the best part was the crash.', 'Gegenverkehr, voller Boost, und das Schönste war der Crash.'],
    ask: { q: ['What did you play most in Burnout?', 'Was hast du in Burnout am meisten gespielt?'], a: [['Crash junctions', 'Crash-Kreuzungen'], 'Road Rage', ['Normal races', 'Normale Rennen'], 'Burning Lap'] },
  },
  {
    id: 'nba-street', title: 'NBA Street', genre: 'sport', wiki: 'NBA Street Vol. 2', on: PS2, first: true, big: true,
    parts: [['NBA Street', 2001], ['Vol. 2', 2003], ['V3', 2005], ['Homecourt', 2007]],
    line: ['Three on three, no fouls, and a gamebreaker turns the game around.', 'Drei gegen drei, keine Fouls, und ein Gamebreaker dreht das Spiel.'],
    ask: { q: ['What was your thing in NBA Street?', 'Was war dein Ding in NBA Street?'], a: ['Gamebreaker', ['Dunks over everyone', 'Dunks über alle drüber'], ['Tricks with the ball', 'Tricks mit dem Ball'], ['Blocks at the rim', 'Blocks am Korb']] },
  },
  {
    id: 'nfs', title: 'Need for Speed', genre: 'race', wiki: 'Need for Speed: Underground', on: 'PC · PS1 · PS2', first: true,
    parts: [['The Need for Speed', 1994], ['II', 1997], ['III: Hot Pursuit', 1998], [['High Stakes', 'Brennender Asphalt'], 1999], ['Porsche', 2000], ['Hot Pursuit 2', 2002], ['Underground', 2003], ['Underground 2', 2004], ['Underground Rivals', 2005], ['Most Wanted', 2005], ['Carbon', 2006], ['ProStreet', 2007], ['Undercover', 2008], ['Shift', 2009], ['Nitro', 2009], ['World', 2010], ['Hot Pursuit', 2010]],
    line: ['Neon under the car, nitro in the tank and the police in the mirror.', 'Neon unterm Auto, Lachgas im Tank und die Polizei im Rückspiegel.'],
    ask: { q: ['What did you spend the most time on?', 'Womit hast du die meiste Zeit verbracht?'], a: [['Tuning the car', 'Auto tunen'], ['Drag races', 'Drag-Rennen'], ['Fleeing from the police', 'Vor der Polizei flüchten'], 'Drift'] },
  },
  {
    id: 'gran-turismo', title: 'Gran Turismo', genre: 'race', wiki: 'Gran Turismo 3: A-Spec', on: 'PS1 · PS2',
    parts: [['Gran Turismo', 1997], ['2', 1999], ['3 A-spec', 2001], ['4', 2004], ['5', 2010]],
    line: ['First the driving licence, then the used car, then the dream car.', 'Erst der Führerschein, dann der Gebrauchte, dann das Traumauto.'],
    ask: { q: ['How far did you get with the licences?', 'Wie weit bist du bei den Lizenzen gekommen?'], a: [['Gold everywhere', 'Überall Gold'], ['Passed, that will do', 'Bestanden, reicht'], ['Thrown the controller', 'Controller geworfen'], ['Only free races', 'Nur freie Rennen']] },
  },
  {
    id: 'midnight-club', title: 'Midnight Club', genre: 'race', wiki: 'Midnight Club II', on: 'PS2 · Xbox · PC',
    parts: [['Street Racing', 2000], ['II', 2003], ['3: DUB Edition', 2005], ['Los Angeles', 2008]],
    line: ['Straight across the city at night: the shortcut is where you make it.', 'Nachts quer durch die Stadt: Die Abkürzung ist da, wo du sie machst.'],
  },
  {
    id: 'colin-mcrae', title: 'Colin McRae Rally', genre: 'race', wiki: 'Colin McRae Rally 2.0', on: 'PS1 · PS2 · PC',
    parts: [['Colin McRae Rally', 1998], ['2.0', 2000], ['3', 2002], ['04', 2003], ['2005', 2004], ['DiRT', 2007]],
    line: ['Gravel, mud, handbrake, and a co-driver who reads out every bend.', 'Schotter, Matsch, Handbremse, und der Beifahrer sagt jede Kurve an.'],
  },
  {
    id: 'driver', title: 'Driver', genre: 'race', wiki: 'Driver (video game)', on: 'PS1 · PC',
    parts: [['Driver', 1999], ['Driver 2', 2000], ['Driv3r', 2004], ['Parallel Lines', 2006]],
    line: ['The very first job in the underground garage was the hardest of all.', 'Gleich die Prüfung in der Tiefgarage war die schwerste von allen.'],
    ask: { q: ['The test in the garage?', 'Die Prüfung in der Tiefgarage?'], a: [['First try', 'Im ersten Versuch'], ['After an hour', 'Nach einer Stunde'], ['Someone did it for me', 'Hat jemand für mich gemacht'], ['Never made it', 'Nie geschafft']] },
  },
  {
    id: 'mario-kart', title: 'Mario Kart', genre: 'race', wiki: 'Mario Kart 64', on: 'SNES · N64 · GameCube',
    parts: [['Super Mario Kart', 1992], ['64', 1996], ['Super Circuit', 2001], ['Double Dash!!', 2003], ['DS', 2005], ['Wii', 2008]],
    line: ['One blue shell, and the friendship was over for the evening.', 'Ein blauer Panzer, und die Freundschaft war für den Abend vorbei.'],
    ask: { q: ['Who did you drive with?', 'Mit wem bist du gefahren?'], a: ['Mario', 'Yoshi', 'Toad', 'Bowser', 'Donkey Kong', ['Someone else', 'Jemand anderem']] },
  },
  {
    id: 'ctr', title: 'Crash Team Racing', genre: 'race', wiki: 'Crash Team Racing', on: 'PS1',
    parts: [['Crash Team Racing', 1999]],
    line: ['The kart racer for everyone who had a PlayStation instead of an N64.', 'Der Kart-Racer für alle, die statt N64 eine PlayStation hatten.'],
  },
  {
    id: 'flatout', title: 'FlatOut', genre: 'race', wiki: 'FlatOut 2', on: 'PC · PS2 · Xbox',
    parts: [['FlatOut', 2004], ['FlatOut 2', 2006], ['Ultimate Carnage', 2007]],
    line: ['The driver flew through the windscreen, and that was a discipline of its own.', 'Der Fahrer flog durch die Scheibe, und das war sogar eine eigene Disziplin.'],
  },
  {
    id: 'trackmania', title: 'TrackMania', genre: 'race', wiki: 'TrackMania', on: 'PC',
    parts: [['TrackMania', 2003], ['Sunrise', 2005], ['Nations', 2006], ['United', 2006]],
    line: ['Just one more try. The hundredth of a second has to go.', 'Nur noch ein Versuch. Die Hundertstel muss weg.'],
  },
  {
    id: 'tdu', title: 'Test Drive Unlimited', genre: 'race', wiki: 'Test Drive Unlimited', on: 'Xbox 360 · PC · PS2',
    parts: [['Test Drive Unlimited', 2006], ['2', 2011]],
    line: ['A whole island, a sports car and nowhere to be.', 'Eine ganze Insel, ein Sportwagen und kein Termin.'],
  },
  {
    id: 'midtown', title: 'Midtown Madness', genre: 'race', wiki: 'Midtown Madness', on: 'PC',
    parts: [['Midtown Madness', 1999], ['2', 2000], ['3', 2003]],
    line: ['Through Chicago at full speed, preferably on the sidewalk.', 'Mit Vollgas durch Chicago, am liebsten über den Gehweg.'],
  },
  {
    id: 'wipeout', title: 'Wipeout', genre: 'race', wiki: 'Wipeout 2097', on: 'PS1 · PC',
    parts: [['Wipeout', 1995], ['2097', 1996], ['3', 1999], ['Fusion', 2002]],
    line: ['Floating at insane speed, with techno in the ears.', 'Schweben mit Irrsinnstempo, dazu Techno auf den Ohren.'],
  },
  {
    id: 'destruction-derby', title: 'Destruction Derby', genre: 'race', wiki: 'Destruction Derby', on: 'PS1 · PC',
    parts: [['Destruction Derby', 1995], ['2', 1996], ['Raw', 2000]],
    line: ['Whoever still drives at the end has won.', 'Wer am Ende noch fährt, hat gewonnen.'],
  },
  // --- Sport ---
  {
    id: 'tony-hawk', title: 'Tony Hawk’s', genre: 'sport', wiki: 'Tony Hawk\'s Pro Skater 2', on: 'PS1 · PS2 · PC',
    parts: [['Pro Skater', 1999], ['Pro Skater 2', 2000], ['Pro Skater 3', 2001], ['Pro Skater 4', 2002], ['Underground', 2003], ['Underground 2', 2004]],
    line: ['Two minutes, one endless combo, and the soundtrack is still in your head.', 'Zwei Minuten, eine endlose Combo, und der Soundtrack sitzt bis heute.'],
    ask: { q: ['What did you always go for first?', 'Was hast du immer zuerst gemacht?'], a: [['Collect S-K-A-T-E', 'S-K-A-T-E einsammeln'], ['Find the hidden tape', 'Das geheime Tape suchen'], ['High score', 'Highscore'], ['Just skate around', 'Einfach rumskaten']] },
  },
  {
    id: 'ssx', title: 'SSX', genre: 'sport', wiki: 'SSX Tricky', on: PS2, first: true, big: true,
    parts: [['SSX', 2000], ['Tricky', 2001], ['3', 2003], ['On Tour', 2005]],
    line: ['Off the board in mid-air, and still landed it.', 'Mitten im Sprung runter vom Board, und trotzdem gestanden.'],
  },
  {
    id: 'fifa', title: 'FIFA', genre: 'sport', wiki: 'FIFA: Road to World Cup 98', on: 'PC · PS1 · PS2',
    parts: [['International Soccer', 1993], ['98', 1997], ['99', 1998], ['2001', 2000], ['2003', 2002], ['06', 2005], ['09', 2008]],
    line: ['“Song 2” in the intro of FIFA 98, and nobody ever skipped it.', '„Song 2“ im Intro von FIFA 98, und keiner hat es je weggedrückt.'],
    ask: { q: ['FIFA or PES?', 'FIFA oder PES?'], a: ['FIFA', 'PES', ['Both', 'Beides'], ['It depended on the friend', 'Kam auf den Kumpel an']] },
  },
  {
    id: 'fifa-street', title: 'FIFA Street', genre: 'sport', wiki: 'FIFA Street (2005 video game)', on: PS2, first: true, big: true,
    parts: [['FIFA Street', 2005], ['2', 2006], ['3', 2008]],
    line: ['NBA Street with a football: beating them was not enough, it had to look good.', 'NBA Street mit Fußball: Gewinnen reichte nicht, es musste auch gut aussehen.'],
  },
  {
    id: 'nfl-street', title: 'NFL Street', genre: 'sport', wiki: 'NFL Street', on: PS2, first: true, big: true,
    parts: [['NFL Street', 2004], ['2', 2004], ['3', 2006]],
    line: ['Seven against seven, no helmets, and up the wall for the catch.', 'Sieben gegen sieben, ohne Helm, und für den Ball die Wand hoch.'],
  },
  {
    id: 'freekstyle', title: 'Freekstyle', genre: 'race', wiki: 'Freekstyle', on: PS2, big: true,
    parts: [['Freekstyle', 2002]],
    line: ['Motocross with jumps as high as a house, and tricks all the way up.', 'Motocross mit haushohen Sprüngen, und bis ganz oben wird getrickst.'],
  },
  {
    id: 'shox', title: 'Shox', genre: 'race', wiki: 'Shox', on: 'PS2', big: true,
    parts: [['Shox', 2002]],
    line: ['Rally the BIG way: short, loud and always sideways.', 'Rallye auf BIG-Art: kurz, laut und immer quer.'],
  },
  {
    id: 'sled-storm', title: 'Sled Storm', genre: 'race', wiki: 'Sled Storm (2002 video game)', on: 'PS1 · PS2', big: true,
    parts: [['Sled Storm (PS1)', 1999], ['Sled Storm', 2002]],
    line: ['Snowmobiles, shortcuts and tricks in mid-air.', 'Schneemobile, Abkürzungen und Tricks in der Luft.'],
  },
  {
    id: 'pes', title: 'Pro Evolution Soccer', genre: 'sport', wiki: 'Pro Evolution Soccer 5', on: 'PS2 · PC',
    parts: [['PES', 2001], ['2', 2002], ['3', 2003], ['4', 2004], ['5', 2005], ['6', 2006]],
    line: ['Wrong team names, right football.', 'Falsche Vereinsnamen, richtiger Fußball.'],
  },
  {
    id: 'nba-jam', title: 'NBA Jam', genre: 'sport', wiki: 'NBA Jam (1993 video game)', on: 'Arcade · SNES · Mega Drive',
    parts: [['NBA Jam', 1993], ['Tournament Edition', 1994]],
    line: ['“He’s on fire!” Two on two, and the ball was burning.', '„He’s on fire!“ Zwei gegen zwei, und der Ball brannte.'],
  },
  {
    id: 'wii-sports', title: 'Wii Sports', genre: 'sport', wiki: 'Wii Sports', on: 'Wii',
    parts: [['Wii Sports', 2006], ['Resort', 2009]],
    line: ['Bowling in the living room, and even the parents joined in.', 'Bowling im Wohnzimmer, und sogar die Eltern haben mitgemacht.'],
  },
  // --- Fighting ---
  {
    id: 'tekken', title: 'Tekken', genre: 'fight', wiki: 'Tekken 3', on: 'PS1 · PS2',
    parts: [['Tekken', 1994], ['2', 1995], ['3', 1997], ['Tag Tournament', 1999], ['4', 2001], ['5', 2004]],
    line: ['Whoever pressed all the buttons with Eddy still won.', 'Wer mit Eddy einfach alles drückte, hat trotzdem gewonnen.'],
    ask: { q: ['Your fighter?', 'Dein Kämpfer?'], a: ['Eddy', 'Jin', 'King', 'Yoshimitsu', 'Paul', ['Someone else', 'Jemand anderes']] },
  },
  {
    id: 'smackdown', title: 'WWF/WWE SmackDown!', genre: 'fight', wiki: 'WWF SmackDown! 2: Know Your Role', on: 'PS1 · PS2',
    parts: [['SmackDown!', 2000], ['2: Know Your Role', 2000], ['Just Bring It', 2001], ['Shut Your Mouth', 2002], ['Here Comes the Pain', 2003]],
    line: ['Ladder, table, chair, and four people on one couch.', 'Leiter, Tisch, Stuhl, und vier Leute auf einer Couch.'],
  },
  {
    id: 'def-jam', title: 'Def Jam', genre: 'fight', wiki: 'Def Jam: Fight for NY', on: PS2, first: true, big: true,
    parts: [['Vendetta', 2003], ['Fight for NY', 2004]],
    line: ['Rappers in the ring, and the crowd throws you back in.', 'Rapper im Ring, und das Publikum schubst dich wieder rein.'],
  },
  {
    id: 'street-fighter', title: 'Street Fighter II', genre: 'fight', wiki: 'Street Fighter II', on: 'Arcade · SNES · Mega Drive',
    parts: [['Street Fighter II', 1991], ['Turbo', 1992], ['Super', 1993]],
    line: ['Quarter circle forward plus punch: the thumb still knows it.', 'Viertelkreis nach vorn plus Schlag: Der Daumen kann es noch.'],
  },
  {
    id: 'mortal-kombat', title: 'Mortal Kombat', genre: 'fight', wiki: 'Mortal Kombat (1992 video game)', on: 'Arcade · SNES · Mega Drive',
    parts: [['Mortal Kombat', 1992], ['II', 1993], ['3', 1995], ['4', 1997], ['Deadly Alliance', 2002]],
    line: ['The key combinations went around the schoolyard on slips of paper.', 'Die Tastenkombis gingen auf dem Schulhof als Zettel herum.'],
  },
  {
    id: 'smash-bros', title: 'Super Smash Bros.', genre: 'fight', wiki: 'Super Smash Bros. Melee', on: 'N64 · GameCube · Wii',
    parts: [['Super Smash Bros.', 1999], ['Melee', 2001], ['Brawl', 2008]],
    line: ['Pikachu against Link against Mario, and total chaos.', 'Pikachu gegen Link gegen Mario, und totales Chaos.'],
  },
  // --- Action ---
  {
    id: 'gta', title: 'Grand Theft Auto', genre: 'action', wiki: 'Grand Theft Auto: Vice City', on: 'PS2 · PC · Xbox',
    parts: [['GTA', 1997], ['2', 1999], ['III', 2001], ['Vice City', 2002], ['San Andreas', 2004], ['IV', 2008]],
    line: ['Actually there was a mission. Then came a song on the radio.', 'Eigentlich gab es eine Mission. Dann kam ein Lied im Radio.'],
    ask: { q: ['What did you do most?', 'Was hast du am meisten gemacht?'], a: [['The missions', 'Die Missionen'], ['Just drive around', 'Einfach rumfahren'], ['Try out cheats', 'Cheats ausprobieren'], ['Search for stunts and secrets', 'Stunts und Geheimnisse suchen']] },
  },
  {
    id: 'metal-gear', title: 'Metal Gear Solid', genre: 'action', wiki: 'Metal Gear Solid (1998 video game)', on: 'PS1 · PS2',
    parts: [['Metal Gear Solid', 1998], ['2: Sons of Liberty', 2001], ['3: Snake Eater', 2004], ['4', 2008]],
    line: ['Psycho Mantis read your memory card, and nobody believed it.', 'Psycho Mantis las deine Memory Card, und keiner hat’s geglaubt.'],
  },
  {
    id: 'resident-evil', title: 'Resident Evil', genre: 'action', wiki: 'Resident Evil 2', on: 'PS1 · GameCube · PS2',
    parts: [['Resident Evil', 1996], ['2', 1998], ['3: Nemesis', 1999], ['4', 2005]],
    line: ['A door opens slowly, and you do not want to know what is behind it.', 'Eine Tür geht langsam auf, und man will gar nicht wissen, was dahinter ist.'],
  },
  {
    id: 'max-payne', title: 'Max Payne', genre: 'action', wiki: 'Max Payne (video game)', on: 'PC · PS2 · Xbox',
    parts: [['Max Payne', 2001], ['2', 2003]],
    line: ['Everything in slow motion, two years after The Matrix.', 'Alles in Zeitlupe, zwei Jahre nach Matrix.'],
  },
  {
    id: 'mafia', title: 'Mafia', genre: 'action', wiki: 'Mafia (video game)', on: 'PC · PS2 · Xbox',
    parts: [['Mafia', 2002], ['II', 2010]],
    line: ['A great story, and that one car race nobody could win.', 'Eine große Geschichte, und dieses eine Autorennen, das keiner gewinnen konnte.'],
    ask: { q: ['The car race?', 'Das Autorennen?'], a: [['Won it myself', 'Selbst gewonnen'], ['Cursed for days', 'Tagelang geflucht'], ['With a patch or trick', 'Mit Patch oder Trick'], ['That’s where I stopped', 'Da hab ich aufgehört']] },
  },
  {
    id: 'god-of-war', title: 'God of War', genre: 'action', wiki: 'God of War (2005 video game)', on: 'PS2',
    parts: [['God of War', 2005], ['II', 2007], ['III', 2010]],
    line: ['One angry Spartan against all the gods of Olympus.', 'Ein wütender Spartaner gegen den ganzen Olymp.'],
  },
  {
    id: 'devil-may-cry', title: 'Devil May Cry', genre: 'action', wiki: 'Devil May Cry (video game)', on: 'PS2',
    parts: [['Devil May Cry', 2001], ['2', 2003], ['3', 2005], ['4', 2008]],
    line: ['Not just winning: winning with style, graded on screen.', 'Nicht nur gewinnen, sondern mit Stil. Die Note stand oben rechts.'],
  },
  // --- Shooters ---
  {
    id: 'counter-strike', title: 'Counter-Strike', genre: 'shooter', wiki: 'Counter-Strike (video game)', on: 'PC',
    parts: [['Counter-Strike', 2000], ['Condition Zero', 2004], ['Source', 2004]],
    line: ['LAN party: carrying the tower and the tube monitor down to the basement.', 'LAN-Party: Tower und Röhrenmonitor in den Keller schleppen.'],
    ask: { q: ['Your map?', 'Deine Map?'], a: ['de_dust2', 'de_dust', 'cs_office', 'cs_assault', 'de_aztec', ['Fun maps', 'Fun-Maps']] },
  },
  {
    id: 'half-life', title: 'Half-Life', genre: 'shooter', wiki: 'Half-Life (video game)', on: 'PC',
    parts: [['Half-Life', 1998], ['2', 2004]],
    line: ['It begins with a ride to work on a rail car.', 'Es beginnt mit der Bahnfahrt zur Arbeit.'],
  },
  {
    id: 'quake', title: 'Quake', genre: 'shooter', wiki: 'Quake III Arena', on: 'PC',
    parts: [['Quake', 1996], ['II', 1997], ['III Arena', 1999]],
    line: ['Rocket jump, railgun, and everything at top speed.', 'Rocket Jump, Railgun, und alles in Höchstgeschwindigkeit.'],
  },
  {
    id: 'unreal-tournament', title: 'Unreal Tournament', genre: 'shooter', wiki: 'Unreal Tournament', on: 'PC',
    parts: [['Unreal Tournament', 1999], ['2003', 2002], ['2004', 2004]],
    line: ['“Monster kill!” The voice sounded through the whole LAN party.', '„Monster Kill!“ Die Stimme hallte durch die ganze LAN-Party.'],
  },
  {
    id: 'doom', title: 'Doom', genre: 'shooter', wiki: 'Doom (1993 video game)', on: 'PC',
    parts: [['Doom', 1993], ['II', 1994], ['3', 2004]],
    line: ['Passed on from diskette to diskette.', 'Von Diskette zu Diskette weitergegeben.'],
  },
  {
    id: 'medal-of-honor', title: 'Medal of Honor', genre: 'shooter', wiki: 'Medal of Honor: Allied Assault', on: 'PS1 · PS2 · PC',
    parts: [['Medal of Honor', 1999], ['Underground', 2000], ['Allied Assault', 2002], ['Frontline', 2002], ['Rising Sun', 2003]],
    line: ['The landing on the beach felt like a film.', 'Die Landung am Strand fühlte sich an wie ein Film.'],
  },
  {
    id: 'call-of-duty', title: 'Call of Duty', genre: 'shooter', wiki: 'Call of Duty 4: Modern Warfare', on: 'PC · Xbox 360 · PS3',
    parts: [['Call of Duty', 2003], ['2', 2005], ['3', 2006], ['4: Modern Warfare', 2007], ['Modern Warfare 2', 2009]],
    line: ['Just one more round online, then really to bed.', 'Nur noch eine Runde online, dann wirklich ins Bett.'],
  },
  {
    id: 'battlefield', title: 'Battlefield', genre: 'shooter', wiki: 'Battlefield 1942', on: 'PC',
    parts: [['1942', 2002], ['Vietnam', 2004], ['2', 2005], ['Bad Company', 2008]],
    line: ['Everyone wanted the plane, and nobody could fly it.', 'Alle wollten das Flugzeug, und keiner konnte es fliegen.'],
  },
  {
    id: 'halo', title: 'Halo', genre: 'shooter', wiki: 'Halo: Combat Evolved', on: 'Xbox · PC',
    parts: [['Combat Evolved', 2001], ['2', 2004], ['3', 2007], ['Reach', 2010]],
    line: ['The reason to have an Xbox.', 'Der Grund, eine Xbox zu haben.'],
  },
  {
    id: 'goldeneye', title: 'GoldenEye 007', genre: 'shooter', wiki: 'GoldenEye 007 (1997 video game)', on: 'N64',
    parts: [['GoldenEye 007', 1997]],
    line: ['Four on one TV, and everyone looked at the other corner.', 'Zu viert an einem Fernseher, und jeder hat in die andere Ecke geschielt.'],
  },
  {
    id: 'timesplitters', title: 'TimeSplitters', genre: 'shooter', wiki: 'TimeSplitters 2', on: PS2,
    parts: [['TimeSplitters', 2000], ['2', 2002], ['Future Perfect', 2005]],
    line: ['You could even play as the monkey.', 'Man konnte sogar als Affe spielen.'],
  },
  // --- Adventure and role-playing ---
  {
    id: 'tomb-raider', title: 'Tomb Raider', genre: 'adventure', wiki: 'Tomb Raider (1996 video game)', on: 'PS1 · PC',
    parts: [['Tomb Raider', 1996], ['II', 1997], ['III', 1998], ['The Last Revelation', 1999]],
    line: ['And of course the butler was locked in the freezer.', 'Und natürlich wurde der Butler in den Kühlraum gesperrt.'],
  },
  {
    id: 'final-fantasy', title: 'Final Fantasy', genre: 'adventure', wiki: 'Final Fantasy VII', on: 'PS1 · PS2',
    parts: [['VII', 1997], ['VIII', 1999], ['IX', 2000], ['X', 2001], ['XII', 2006]],
    line: ['Several discs, a hundred hours, and one scene nobody forgets.', 'Mehrere CDs, hundert Stunden, und eine Szene, die keiner vergisst.'],
  },
  {
    id: 'kingdom-hearts', title: 'Kingdom Hearts', genre: 'adventure', wiki: 'Kingdom Hearts (video game)', on: 'PS2',
    parts: [['Kingdom Hearts', 2002], ['II', 2005]],
    line: ['With Donald and Goofy against the darkness.', 'Mit Donald und Goofy gegen die Dunkelheit.'],
  },
  {
    id: 'zelda', title: 'The Legend of Zelda', genre: 'adventure', wiki: 'The Legend of Zelda: Ocarina of Time', on: 'SNES · N64 · GameCube',
    parts: [['A Link to the Past', 1991], ['Ocarina of Time', 1998], ['Majora’s Mask', 2000], ['The Wind Waker', 2002], ['Twilight Princess', 2006]],
    line: ['Hey! Listen!', 'Hey! Listen!'],
  },
  {
    id: 'pokemon', title: 'Pokémon', genre: 'adventure', wiki: 'Pokémon Red, Blue, and Yellow', on: 'Game Boy',
    parts: [[['Red / Blue', 'Rot / Blau'], 1996], [['Gold / Silver', 'Gold / Silber'], 1999], [['Ruby / Sapphire', 'Rubin / Saphir'], 2002], [['Diamond / Pearl', 'Diamant / Perl'], 2006]],
    line: ['The link cable in the schoolyard was worth its weight in gold.', 'Das Linkkabel auf dem Schulhof war Gold wert.'],
    ask: { q: ['Your first one?', 'Dein Starter?'], a: [['Charmander', 'Glumanda'], ['Squirtle', 'Schiggy'], ['Bulbasaur', 'Bisasam'], 'Pikachu', ['One of the later ones', 'Einer der späteren']] },
  },
  {
    id: 'gothic', title: 'Gothic', genre: 'adventure', wiki: 'Gothic (video game)', on: 'PC',
    parts: [['Gothic', 2001], ['II', 2002], ['3', 2006]],
    line: ['At the start every scavenger was stronger than you.', 'Am Anfang war jeder Scavenger stärker als du.'],
  },
  {
    id: 'diablo', title: 'Diablo', genre: 'adventure', wiki: 'Diablo II', on: 'PC',
    parts: [['Diablo', 1997], ['II', 2000], ['Lord of Destruction', 2001]],
    line: ['Click, click, click, and maybe the next one drops something unique.', 'Klick, klick, klick, und vielleicht lässt der Nächste was Einzigartiges fallen.'],
  },
  {
    id: 'wow', title: 'World of Warcraft', genre: 'adventure', wiki: 'World of Warcraft', on: 'PC',
    parts: [['World of Warcraft', 2004], ['The Burning Crusade', 2007], ['Wrath of the Lich King', 2008]],
    line: ['“I can’t right now, I have a raid.”', '„Ich kann grad nicht, ich hab Raid.“'],
    ask: { q: ['Which side?', 'Welche Seite?'], a: [['Alliance', 'Allianz'], 'Horde', ['Both', 'Beide']] },
  },
  {
    id: 'monkey-island', title: 'Monkey Island', genre: 'adventure', wiki: 'The Secret of Monkey Island', on: 'PC · Amiga',
    parts: [['The Secret of Monkey Island', 1990], ['2: LeChuck’s Revenge', 1991], ['The Curse of Monkey Island', 1997], ['Escape from Monkey Island', 2000]],
    line: ['Look behind you, a three-headed monkey!', 'Hinter dir, ein dreiköpfiger Affe!'],
  },
  // --- Jump and run ---
  {
    id: 'crash', title: 'Crash Bandicoot', genre: 'jump', wiki: 'Crash Bandicoot (video game)', on: 'PS1',
    parts: [['Crash Bandicoot', 1996], ['2', 1997], ['3', 1998]],
    line: ['Running towards the screen with the boulder right behind.', 'Auf den Bildschirm zurennen, und die Steinkugel direkt dahinter.'],
  },
  {
    id: 'spyro', title: 'Spyro', genre: 'jump', wiki: 'Spyro the Dragon', on: 'PS1',
    parts: [['Spyro the Dragon', 1998], ['2', 1999], ['Year of the Dragon', 2000]],
    line: ['Gliding over purple meadows until the last gem was found.', 'Über lila Wiesen gleiten, bis auch der letzte Edelstein gefunden war.'],
  },
  {
    id: 'mario', title: 'Super Mario', genre: 'jump', wiki: 'Super Mario 64', on: 'SNES · N64 · GameCube',
    parts: [['World', 1990], ['64', 1996], ['Sunshine', 2002], ['Galaxy', 2007]],
    line: ['First into 3D, then through the painting.', 'Erst rein in 3D, dann rein ins Gemälde.'],
  },
  {
    id: 'donkey-kong', title: 'Donkey Kong Country', genre: 'jump', wiki: 'Donkey Kong Country', on: 'SNES',
    parts: [['Country', 1994], ['2', 1995], ['3', 1996], ['64', 1999]],
    line: ['The mine carts. Just the mine carts.', 'Die Loren. Einfach nur die Loren.'],
  },
  {
    id: 'sonic', title: 'Sonic', genre: 'jump', wiki: 'Sonic the Hedgehog (1991 video game)', on: 'Mega Drive · Dreamcast',
    parts: [['Sonic the Hedgehog', 1991], ['2', 1992], ['3', 1994], ['Adventure', 1998]],
    line: ['One touch, and all the rings were gone.', 'Einmal berührt, und alle Ringe waren weg.'],
  },
  {
    id: 'jak-daxter', title: 'Jak and Daxter', genre: 'jump', wiki: 'Jak and Daxter: The Precursor Legacy', on: 'PS2',
    parts: [['The Precursor Legacy', 2001], ['Jak II', 2003], ['Jak 3', 2004]],
    line: ['A whole world without a single loading screen.', 'Eine ganze Welt ohne einen einzigen Ladebildschirm.'],
  },
  {
    id: 'ratchet', title: 'Ratchet & Clank', genre: 'jump', wiki: 'Ratchet & Clank (2002 video game)', on: 'PS2',
    parts: [['Ratchet & Clank', 2002], ['2', 2003], ['3', 2004]],
    line: ['Bolts, bolts, bolts, and the craziest weapons in the galaxy.', 'Schrauben, Schrauben, Schrauben, und die verrücktesten Waffen der Galaxis.'],
  },
  {
    id: 'prince-of-persia', title: 'Prince of Persia', genre: 'jump', wiki: 'Prince of Persia: The Sands of Time', on: PS2,
    parts: [['The Sands of Time', 2003], ['Warrior Within', 2004], ['The Two Thrones', 2005]],
    line: ['Missed the jump? Just turn back time.', 'Sprung verpatzt? Einfach die Zeit zurückdrehen.'],
  },
  // --- Strategy ---
  {
    id: 'cnc', title: 'Command & Conquer', genre: 'strategy', wiki: 'Command & Conquer: Red Alert 2', on: 'PC',
    parts: [['Command & Conquer', 1995], [['Red Alert', 'Alarmstufe Rot'], 1996], ['Tiberian Sun', 1999], [['Red Alert 2', 'Alarmstufe Rot 2'], 2000], [['Generals', 'Generäle'], 2003]],
    line: ['“Construction complete.” And then thirty tanks at once.', 'Erst in Ruhe die Basis bauen, dann mit dreißig Panzern auf einmal los.'],
    ask: { q: ['GDI or Nod?', 'GDI oder Nod?'], a: ['GDI', 'Nod', ['Allies', 'Alliierte'], ['Soviets', 'Sowjets']] },
  },
  {
    id: 'age-of-empires', title: 'Age of Empires', genre: 'strategy', wiki: 'Age of Empires II', on: 'PC',
    parts: [['Age of Empires', 1997], ['II', 1999], ['III', 2005]],
    line: ['Wololo.', 'Wololo.'],
  },
  {
    id: 'settlers', title: 'Die Siedler', genre: 'strategy', wiki: 'The Settlers II', on: 'PC · Amiga',
    parts: [['Die Siedler', 1993], ['II', 1996], ['III', 1998], ['IV', 2001]],
    line: ['Watching the little ones carry things around was half the game.', 'Den Kleinen beim Schleppen zuzuschauen war das halbe Spiel.'],
  },
  {
    id: 'anno', title: 'Anno', genre: 'strategy', wiki: 'Anno 1602', on: 'PC',
    parts: [['1602', 1998], ['1503', 2002], ['1701', 2006], ['1404', 2009]],
    line: ['Just quickly get the spices going, and it was three in the morning.', 'Nur noch schnell Gewürze anbauen, und dann war es drei Uhr nachts.'],
  },
  {
    id: 'warcraft', title: 'Warcraft III', genre: 'strategy', wiki: 'Warcraft III: Reign of Chaos', on: 'PC',
    parts: [['Reign of Chaos', 2002], ['The Frozen Throne', 2003]],
    line: ['Mostly the fun maps: tower defense and DotA.', 'Am Ende doch nur Fun-Maps: Tower Defense und DotA.'],
  },
  {
    id: 'starcraft', title: 'StarCraft', genre: 'strategy', wiki: 'StarCraft (video game)', on: 'PC',
    parts: [['StarCraft', 1998], ['Brood War', 1998], ['II', 2010]],
    line: ['Zergling rush, and it was over after four minutes.', 'Zergling-Rush, und nach vier Minuten war es vorbei.'],
  },
  {
    id: 'sims', title: 'The Sims', genre: 'strategy', wiki: 'The Sims (video game)', on: 'PC',
    parts: [['The Sims', 2000], ['2', 2004], ['3', 2009]],
    line: ['Into the pool, ladder away. Everybody did it.', 'Rein in den Pool, Leiter weg. Das hat jeder gemacht.'],
  },
  {
    id: 'rct', title: 'RollerCoaster Tycoon', genre: 'strategy', wiki: 'RollerCoaster Tycoon (video game)', on: 'PC',
    parts: [['RollerCoaster Tycoon', 1999], ['2', 2002], ['3', 2004]],
    line: ['Free entry, but the toilet costs extra.', 'Eintritt frei, aber die Toilette kostet extra.'],
  },
  {
    id: 'worms', title: 'Worms', genre: 'strategy', wiki: 'Worms Armageddon', on: 'PC · PS1',
    parts: [['Worms', 1995], ['2', 1997], ['Armageddon', 1999], ['World Party', 2001]],
    line: ['Holy hand grenade, wind from the left, hits your own worm.', 'Heilige Handgranate, Wind von links, eigener Wurm getroffen.'],
    ask: { q: ['Your weapon?', 'Deine Waffe?'], a: [['Holy hand grenade', 'Heilige Handgranate'], ['Banana bomb', 'Bananenbombe'], ['Exploding sheep', 'Explosives Schaf'], ['Ninja rope', 'Ninja-Seil'], 'Bazooka'] },
  },
  // --- Party ---
  {
    id: 'moorhuhn', title: 'Moorhuhn', genre: 'party', wiki: 'Crazy Chicken', on: 'PC',
    parts: [['Moorhuhnjagd', 1999], ['2', 2000], ['3', 2001]],
    line: ['Ninety seconds in the office, and the boss had the high score.', 'Neunzig Sekunden im Büro, und der Chef hatte den Highscore.'],
  },
  {
    id: 'singstar', title: 'SingStar', genre: 'party', wiki: 'SingStar', on: 'PS2',
    parts: [['SingStar', 2004], ['Rocks!', 2006]],
    line: ['Two microphones, and the neighbours knew every song.', 'Zwei Mikrofone, und die Nachbarn kannten jedes Lied.'],
  },
  {
    id: 'buzz', title: 'Buzz!', genre: 'party', wiki: 'Buzz!: The Music Quiz', on: 'PS2',
    parts: [['The Music Quiz', 2005], ['The Big Quiz', 2006]],
    line: ['Big red buzzer, wrong answer, everyone laughs.', 'Dicker roter Buzzer, falsche Antwort, alle lachen.'],
  },
  {
    id: 'guitar-hero', title: 'Guitar Hero', genre: 'party', wiki: 'Guitar Hero (video game)', on: 'PS2 · Xbox 360',
    parts: [['Guitar Hero', 2005], ['II', 2006], ['III: Legends of Rock', 2007], ['World Tour', 2008]],
    line: ['Five coloured buttons, and you were a rock star.', 'Fünf bunte Knöpfe, und du warst ein Rockstar.'],
  },
  {
    id: 'bomberman', title: 'Bomberman', genre: 'party', wiki: 'Super Bomberman', on: 'SNES · PC · N64',
    parts: [['Super Bomberman', 1993], ['Atomic Bomberman', 1997], ['64', 1997]],
    line: ['Boxed yourself in with your own bomb. Again.', 'Mit der eigenen Bombe eingesperrt. Schon wieder.'],
  },
];

/** The best known ones first, then every other series of the time. */
export const YOUTH_GAMES: YouthGame[] = [...MAIN_GAMES, ...MORE_GAMES];
export const isMore = (g: YouthGame) => MORE_GAMES.includes(g);
