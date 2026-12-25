import type { Genre, Say, YouthGame } from './youthGames';

// Every other series that mattered back then (Marco, 2026-12-25: "alle Serien
// von Spielen, die in meiner Kindheit relevant waren"). Asked after the ones
// in youthGames.ts. The cover's article is the part with the clearest name.

type Row = [id: string, title: string, genre: Genre, wiki: string, on: string, parts: [Say, number][], en: string, de: string];

const PS2 = 'PS2 · Xbox · GameCube';
const ROWS: Row[] = [
  // Racing
  ['pgr', 'Project Gotham Racing', 'race', 'Project Gotham Racing 2', 'Xbox · Xbox 360', [['Project Gotham Racing', 2001], ['2', 2003], ['3', 2005], ['4', 2007]], 'Not only fast, but with style: kudos for every drift.', 'Nicht nur schnell, sondern mit Stil: Kudos für jeden Drift.'],
  ['juiced', 'Juiced', 'race', 'Juiced 2: Hot Import Nights', 'PS2 · Xbox · PC', [['Juiced', 2005], ['2: Hot Import Nights', 2007]], 'Lose the race, lose the car.', 'Rennen verloren, Auto verloren.'],
  ['ridge-racer', 'Ridge Racer', 'race', 'Ridge Racer Type 4', 'PS1 · PSP', [['Ridge Racer', 1994], ['Revolution', 1995], ['Rage Racer', 1996], ['Type 4', 1998], ['V', 2000]], 'Drifting around every bend, sideways and at full speed.', 'Quer durch jede Kurve, und zwar mit Vollgas.'],
  ['twisted-metal', 'Twisted Metal', 'race', 'Twisted Metal: Black', 'PS1 · PS2', [['Twisted Metal', 1995], ['2', 1996], ['III', 1998], ['4', 1999], ['Black', 2001]], 'An ice cream van with rockets.', 'Ein Eiswagen mit Raketen.'],
  ['vigilante-8', 'Vigilante 8', 'race', 'Vigilante 8', 'PS1 · N64', [['Vigilante 8', 1998], ['2nd Offense', 1999]], '70s cars, machine guns and disco.', '70er-Autos, Maschinengewehre und Disco.'],
  ['re-volt', 'Re-Volt', 'race', 'Re-Volt', 'PC · PS1 · Dreamcast', [['Re-Volt', 1999]], 'Remote-controlled cars through the supermarket.', 'Mit ferngesteuerten Autos durch den Supermarkt.'],
  ['podracer', 'Star Wars Episode I: Racer', 'race', 'Star Wars Episode I: Racer', 'N64 · PC', [['Star Wars Episode I: Racer', 1999]], 'The podrace was the best part of the film anyway.', 'Das Podrennen war eh das Beste am Film.'],
  ['f-zero', 'F-Zero', 'race', 'F-Zero GX', 'SNES · N64 · GameCube', [['F-Zero', 1990], ['X', 1998], ['GX', 2003]], 'Blink once and you are off the track.', 'Einmal blinzeln, und du bist von der Strecke.'],
  ['diddy-kong', 'Diddy Kong Racing', 'race', 'Diddy Kong Racing', 'N64', [['Diddy Kong Racing', 1997]], 'Kart, hovercraft or plane?', 'Kart, Luftkissenboot oder Flugzeug?'],
  ['micro-machines', 'Micro Machines', 'race', 'Micro Machines V3', 'Mega Drive · PS1 · PC', [['Micro Machines', 1991], ['2', 1994], ['V3', 1997], ['V4', 2006]], 'Races across the breakfast table.', 'Rennen quer über den Frühstückstisch.'],
  ['carmageddon', 'Carmageddon', 'race', 'Carmageddon II: Carpocalypse Now', 'PC', [['Carmageddon', 1997], ['II', 1998], ['TDR 2000', 2000]], 'The game the parents were not supposed to see.', 'Das Spiel, das die Eltern nicht sehen durften.'],
  ['v-rally', 'V-Rally', 'race', 'V-Rally 2', 'PS1 · N64 · PS2', [['V-Rally', 1997], ['2', 1999], ['3', 2002]], 'One stone at the edge, and the car rolls over.', 'Ein Stein am Rand, und das Auto überschlägt sich.'],
  ['motocross-madness', 'Motocross Madness', 'race', 'Motocross Madness 2', 'PC', [['Motocross Madness', 1998], ['2', 2000]], 'Ride over the edge of the map, and it shoots you back.', 'Über den Kartenrand fahren, und es schießt dich zurück.'],
  ['crazy-taxi', 'Crazy Taxi', 'race', 'Crazy Taxi', 'Arcade · Dreamcast · PS2', [['Crazy Taxi', 1999], ['2', 2001], ['3', 2002]], 'Hey hey, come on over! Traffic rules are for others.', 'Einsteigen, festhalten! Verkehrsregeln sind für andere.'],
  ['lego-racers', 'LEGO Racers', 'race', 'Lego Racers', 'PC · PS1 · N64', [['LEGO Racers', 1999], ['2', 2001]], 'First build the car, then crash it.', 'Erst das Auto bauen, dann zerlegen.'],
  ['forza', 'Forza Motorsport', 'race', 'Forza Motorsport 2', 'Xbox · Xbox 360', [['Forza Motorsport', 2005], ['2', 2007], ['3', 2009]], 'Hours in the paint shop before the first race.', 'Stunden in der Lackiererei vor dem ersten Rennen.'],
  // Sport
  ['nba-live', 'NBA Live', 'sport', 'NBA Live 2003', 'PC · PS1 · PS2', [['95', 1994], ['98', 1997], ['2000', 1999], ['2003', 2002], ['2004', 2003], ['06', 2005]], 'The big brother of NBA Street, with rules.', 'Der große Bruder von NBA Street, mit Regeln.'],
  ['nhl', 'NHL', 'sport', 'NHL 2004', 'Mega Drive · PC · PS2', [['94', 1993], ['99', 1998], ['2002', 2001], ['2004', 2003], ['09', 2008]], 'Hard checks against the boards, and the horn after every goal.', 'Harte Checks an die Bande, und nach jedem Tor das Horn.'],
  ['dave-mirra', 'Dave Mirra Freestyle BMX', 'sport', 'Dave Mirra Freestyle BMX 2', 'PS1 · PS2 · GameCube', [['Dave Mirra Freestyle BMX', 2000], ['2', 2001]], 'Tony Hawk on two wheels.', 'Tony Hawk auf zwei Rädern.'],
  ['mat-hoffman', 'Mat Hoffman’s Pro BMX', 'sport', 'Mat Hoffman\'s Pro BMX 2', 'PS1 · PS2', [['Pro BMX', 2001], ['2', 2002]], 'Tailwhip, barspin, and please land it.', 'Tailwhip, Barspin, und bitte sauber landen.'],
  ['skate', 'Skate', 'sport', 'Skate 2', 'Xbox 360 · PS3', [['Skate', 2007], ['2', 2009], ['3', 2010]], 'Tricks with the stick instead of buttons.', 'Tricks mit dem Stick statt mit Knöpfen.'],
  ['virtua-tennis', 'Virtua Tennis', 'sport', 'Virtua Tennis 2', 'Dreamcast · PS2', [['Virtua Tennis', 1999], ['2', 2001], ['3', 2006]], 'One more match, best of three.', 'Noch ein Match, zwei Gewinnsätze.'],
  ['fight-night', 'Fight Night', 'sport', 'Fight Night Round 3', 'PS2 · Xbox · Xbox 360', [['2004', 2004], ['Round 2', 2005], ['Round 3', 2006], ['Round 4', 2009]], 'The slow-motion replay of the knockout.', 'Der K.-o.-Schlag in der Zeitlupe.'],
  // Fighting
  ['soulcalibur', 'Soulcalibur', 'fight', 'Soulcalibur II', 'PS1 · Dreamcast · PS2', [['Soul Blade', 1996], ['Soulcalibur', 1998], ['II', 2002], ['III', 2005], ['IV', 2008]], 'Out of the ring counts, too.', 'Aus dem Ring gefallen zählt auch.'],
  ['dead-or-alive', 'Dead or Alive', 'fight', 'Dead or Alive 3', 'PS1 · Dreamcast · Xbox', [['Dead or Alive', 1996], ['2', 1999], ['3', 2001], ['Ultimate', 2004]], 'Through the window and one floor down.', 'Durchs Fenster und ein Stockwerk tiefer.'],
  ['dbz-budokai', 'Dragon Ball Z: Budokai', 'fight', 'Dragon Ball Z: Budokai 3', 'PS2 · GameCube', [['Budokai', 2002], ['2', 2003], ['3', 2004], ['Tenkaichi', 2005], ['Tenkaichi 2', 2006], ['Tenkaichi 3', 2007]], 'Straight home after school for Dragon Ball, then fight it out.', 'Nach der Schule Dragon Ball, und dann selbst ran.'],
  // Action
  ['hitman', 'Hitman', 'action', 'Hitman 2: Silent Assassin', 'PC · PS2 · Xbox', [['Codename 47', 2000], ['2: Silent Assassin', 2002], ['Contracts', 2004], ['Blood Money', 2006]], 'In the waiter’s clothes right through the front door.', 'Im Kellneranzug mitten durch die Vordertür.'],
  ['splinter-cell', 'Splinter Cell', 'action', 'Tom Clancy\'s Splinter Cell: Chaos Theory', PS2, [['Splinter Cell', 2002], ['Pandora Tomorrow', 2004], ['Chaos Theory', 2005], ['Double Agent', 2006]], 'Three green lights in the dark.', 'Drei grüne Lichter im Dunkeln.'],
  ['true-crime', 'True Crime', 'action', 'True Crime: Streets of LA', PS2, [['Streets of LA', 2003], ['New York City', 2005]], 'GTA, but as a cop.', 'GTA, nur eben als Polizist.'],
  ['silent-hill', 'Silent Hill', 'action', 'Silent Hill 2', 'PS1 · PS2', [['Silent Hill', 1999], ['2', 2001], ['3', 2003], ['4: The Room', 2004]], 'Fog, and then the radio crackles.', 'Nebel, und dann rauscht das Radio.'],
  ['onimusha', 'Onimusha', 'action', 'Onimusha: Warlords', 'PS2', [['Warlords', 2001], ['2', 2002], ['3', 2004]], 'Samurai against demons.', 'Samurai gegen Dämonen.'],
  ['jedi-knight', 'Star Wars: Jedi Knight', 'action', 'Star Wars Jedi Knight II: Jedi Outcast', 'PC · Xbox · GameCube', [['Dark Forces', 1995], ['Jedi Knight', 1997], ['II: Jedi Outcast', 2002], ['Jedi Academy', 2003]], 'Finally a lightsaber of your own.', 'Endlich ein eigenes Lichtschwert.'],
  ['battlefront', 'Star Wars: Battlefront', 'action', 'Star Wars: Battlefront II (2005 video game)', 'PS2 · Xbox · PC', [['Battlefront', 2004], ['II', 2005]], 'The battles from the films, and you in the middle.', 'Die Schlachten aus den Filmen, und du mittendrin.'],
  ['dynasty-warriors', 'Dynasty Warriors', 'action', 'Dynasty Warriors 4', 'PS2 · Xbox', [['2', 2000], ['3', 2001], ['4', 2003], ['5', 2005]], 'One against a thousand, and the thousand lost.', 'Einer gegen tausend, und die tausend haben verloren.'],
  ['simpsons', 'The Simpsons', 'action', 'The Simpsons: Hit & Run', PS2, [['Road Rage', 2001], ['Hit & Run', 2003], ['The Simpsons Game', 2007]], 'Through Springfield in the pink car.', 'Im rosa Auto durch Springfield.'],
  ['lotr', 'The Lord of the Rings', 'action', 'The Lord of the Rings: The Third Age', PS2, [[['The Two Towers', 'Die zwei Türme'], 2002], [['The Return of the King', 'Die Rückkehr des Königs'], 2003], [['The Third Age', 'Das dritte Zeitalter'], 2004]], 'From the film scene straight into the game.', 'Aus der Filmszene direkt rein ins Spiel.'],
  ['harry-potter', 'Harry Potter', 'action', 'Harry Potter: Quidditch World Cup', 'PC · PS1 · PS2', [[['Philosopher’s Stone', 'Stein der Weisen'], 2001], [['Chamber of Secrets', 'Kammer des Schreckens'], 2002], [['Quidditch World Cup', 'Quidditch-Weltmeisterschaft'], 2003], [['Prisoner of Azkaban', 'Gefangener von Askaban'], 2004]], 'Flipendo!', 'Flipendo!'],
  ['syphon-filter', 'Syphon Filter', 'action', 'Syphon Filter 2', 'PS1', [['Syphon Filter', 1999], ['2', 2000], ['3', 2001]], 'The taser with endless range.', 'Der Taser mit unendlicher Reichweite.'],
  ['tenchu', 'Tenchu', 'action', 'Tenchu: Stealth Assassins', 'PS1 · PS2', [['Stealth Assassins', 1998], ['2', 2000], [['Wrath of Heaven', 'Die Rückkehr aus der Finsternis'], 2003]], 'Over the rooftops as a ninja.', 'Als Ninja über die Dächer.'],
  ['dino-crisis', 'Dino Crisis', 'action', 'Dino Crisis 2', 'PS1 · PC', [['Dino Crisis', 1999], ['2', 2000]], 'Resident Evil with dinosaurs.', 'Resident Evil mit Dinos.'],
  ['medievil', 'MediEvil', 'action', 'MediEvil 2', 'PS1', [['MediEvil', 1998], ['2', 2000]], 'A skeleton knight who throws his own arm.', 'Ein Skelettritter, der mit dem eigenen Arm wirft.'],
  ['assassins-creed', 'Assassin’s Creed', 'action', 'Assassin\'s Creed II', 'Xbox 360 · PS3 · PC', [['Assassin’s Creed', 2007], ['II', 2009], ['Brotherhood', 2010]], 'From the church tower into the hay cart.', 'Vom Kirchturm in den Heuwagen.'],
  ['gears', 'Gears of War', 'action', 'Gears of War 2', 'Xbox 360', [['Gears of War', 2006], ['2', 2008]], 'Two friends, one screen, one chainsaw.', 'Zwei Freunde, ein Bildschirm, eine Kettensäge.'],
  ['uncharted', 'Uncharted', 'action', 'Uncharted 2: Among Thieves', 'PS3', [['Drake’s Fortune', 2007], ['2: Among Thieves', 2009]], 'Whatever he holds on to breaks off.', 'Woran er sich auch festhält, es bricht ab.'],
  // Shooters
  ['duke-nukem', 'Duke Nukem', 'shooter', 'Duke Nukem 3D', 'PC', [['Duke Nukem', 1991], ['II', 1993], ['3D', 1996]], 'Cool sayings, big boots.', 'Coole Sprüche, dicke Stiefel.'],
  ['wolfenstein', 'Return to Castle Wolfenstein', 'shooter', 'Return to Castle Wolfenstein', 'PC', [['Return to Castle Wolfenstein', 2001], ['Enemy Territory', 2003]], 'Enemy Territory was free, and everyone was on it.', 'Enemy Territory war gratis, und alle waren dabei.'],
  ['rainbow-six', 'Rainbow Six', 'shooter', 'Tom Clancy\'s Rainbow Six 3: Raven Shield', 'PC · PS2 · Xbox', [['Rainbow Six', 1998], ['Rogue Spear', 1999], ['3: Raven Shield', 2003], ['Vegas', 2006]], 'Planned for ten minutes, over in ten seconds.', 'Zehn Minuten geplant, nach zehn Sekunden vorbei.'],
  ['far-cry', 'Far Cry', 'shooter', 'Far Cry 2', 'PC', [['Far Cry', 2004], ['2', 2008]], 'So much jungle that the PC gave up.', 'So viel Dschungel, dass der PC aufgab.'],
  ['crysis', 'Crysis', 'shooter', 'Crysis Warhead', 'PC', [['Crysis', 2007], ['Warhead', 2008]], '“But can it run Crysis?”', '„Aber läuft Crysis drauf?“'],
  ['red-faction', 'Red Faction', 'shooter', 'Red Faction II', 'PS2 · PC', [['Red Faction', 2001], ['II', 2002], ['Guerrilla', 2009]], 'No door? Then blast a hole in the wall.', 'Keine Tür? Dann eben ein Loch in die Wand.'],
  ['perfect-dark', 'Perfect Dark', 'shooter', 'Perfect Dark', 'N64', [['Perfect Dark', 2000], ['Zero', 2005]], 'What came after GoldenEye.', 'Das, was nach GoldenEye kam.'],
  ['serious-sam', 'Serious Sam', 'shooter', 'Serious Sam: The First Encounter', 'PC', [['The First Encounter', 2001], ['The Second Encounter', 2002], ['2', 2005]], 'You hear them scream before you see them.', 'Man hört sie schreien, bevor man sie sieht.'],
  ['killzone', 'Killzone', 'shooter', 'Killzone 2', 'PS2 · PS3', [['Killzone', 2004], ['2', 2009]], 'The red eyes in the dark.', 'Die roten Augen im Dunkeln.'],
  // Adventure and role-playing
  ['elder-scrolls', 'The Elder Scrolls', 'adventure', 'The Elder Scrolls III: Morrowind', 'PC · Xbox', [['Daggerfall', 1996], ['Morrowind', 2002], ['Oblivion', 2006]], 'Forget the main quest, there is a cave over there.', 'Hauptquest egal, da drüben ist eine Höhle.'],
  ['kotor', 'Knights of the Old Republic', 'adventure', 'Star Wars Knights of the Old Republic II: The Sith Lords', 'PC · Xbox', [['Knights of the Old Republic', 2003], ['II', 2004]], 'Light side or dark side?', 'Helle Seite oder dunkle Seite?'],
  ['baldurs-gate', 'Baldur’s Gate', 'adventure', 'Baldur\'s Gate II: Shadows of Amn', 'PC', [['Baldur’s Gate', 1998], ['II', 2000]], 'Five discs in the drive, one after the other.', 'Eine CD nach der anderen ins Laufwerk.'],
  ['golden-sun', 'Golden Sun', 'adventure', 'Golden Sun: The Lost Age', 'Game Boy Advance', [['Golden Sun', 2001], [['The Lost Age', 'Die vergessene Epoche'], 2002]], 'Under the blanket until the battery light turned red.', 'Unter der Decke, bis das Batterielämpchen rot wurde.'],
  ['metroid-prime', 'Metroid Prime', 'adventure', 'Metroid Prime 2: Echoes', 'GameCube · Wii', [['Metroid Prime', 2002], ['2: Echoes', 2004], ['3: Corruption', 2007]], 'Rain on the visor.', 'Regentropfen auf dem Visier.'],
  ['sacred', 'Sacred', 'adventure', 'Sacred 2: Fallen Angel', 'PC', [['Sacred', 2004], ['2: Fallen Angel', 2008]], 'The answer to Diablo, made in Germany.', 'Die Antwort auf Diablo, made in Germany.'],
  ['dungeon-siege', 'Dungeon Siege', 'adventure', 'Dungeon Siege II', 'PC', [['Dungeon Siege', 2002], ['II', 2005]], 'The pack mule carried everything.', 'Der Packesel hat alles geschleppt.'],
  ['guild-wars', 'Guild Wars', 'adventure', 'Guild Wars Nightfall', 'PC', [['Prophecies', 2005], ['Factions', 2006], ['Nightfall', 2006]], 'Online role-playing without a monthly fee.', 'Online-Rollenspiel ohne Monatsgebühr.'],
  ['colossus', 'Ico & Shadow of the Colossus', 'adventure', 'Shadow of the Colossus', 'PS2', [['Ico', 2001], ['Shadow of the Colossus', 2005]], 'Just you, your horse and sixteen giants.', 'Nur du, dein Pferd und sechzehn Riesen.'],
  ['broken-sword', 'Broken Sword', 'adventure', 'Broken Sword: The Shadow of the Templars', 'PC · PS1', [[['The Shadow of the Templars', 'Die Schatten der Templer'], 1996], [['The Smoking Mirror', 'Die Spiegel der Finsternis'], 1997], [['The Sleeping Dragon', 'Der schlafende Drache'], 2003]], 'And then came the goat.', 'Und dann kam die Ziege.'],
  // Jump and run
  ['rayman', 'Rayman', 'jump', 'Rayman 2: The Great Escape', 'PS1 · PC · PS2', [['Rayman', 1995], ['2', 1999], ['3: Hoodlum Havoc', 2003], ['Raving Rabbids', 2006]], 'No arms, no legs, no problem.', 'Keine Arme, keine Beine, kein Problem.'],
  ['banjo', 'Banjo-Kazooie', 'jump', 'Banjo-Tooie', 'N64', [['Banjo-Kazooie', 1998], ['Banjo-Tooie', 2000]], 'Bear with a bird in the backpack.', 'Bär mit Vogel im Rucksack.'],
  ['croc', 'Croc', 'jump', 'Croc: Legend of the Gobbos', 'PS1 · PC', [['Legend of the Gobbos', 1997], ['2', 1999]], 'Little crocodile, big jumps.', 'Kleines Krokodil, große Sprünge.'],
  ['sly', 'Sly', 'jump', 'Sly 2: Band of Thieves', 'PS2', [['Sly Raccoon', 2002], ['2: Band of Thieves', 2004], ['3', 2005]], 'On tiptoe past the guard.', 'Auf Zehenspitzen an der Wache vorbei.'],
  ['jazz', 'Jazz Jackrabbit', 'jump', 'Jazz Jackrabbit 2', 'PC', [['Jazz Jackrabbit', 1994], ['2', 1998]], 'A green rabbit with a blaster.', 'Ein grüner Hase mit Blaster.'],
  ['kirby', 'Kirby', 'jump', 'Kirby Super Star', 'Game Boy · SNES', [['Dream Land', 1992], ['Super Star', 1996], ['64', 2000]], 'Swallow the enemy and become him.', 'Gegner einsaugen und selbst einer werden.'],
  ['mega-man', 'Mega Man', 'jump', 'Mega Man X', 'NES · SNES', [['2', 1988], ['3', 1990], ['X', 1993], ['X4', 1997]], 'Beat the boss, take his weapon.', 'Boss besiegen, Waffe behalten.'],
  ['littlebigplanet', 'LittleBigPlanet', 'jump', 'LittleBigPlanet', 'PS3', [['LittleBigPlanet', 2008]], 'A level of your own out of cardboard and felt.', 'Ein eigenes Level aus Pappe und Filz.'],
  // Strategy
  ['stronghold', 'Stronghold', 'strategy', 'Stronghold: Crusader', 'PC', [['Stronghold', 2001], ['Crusader', 2002], ['2', 2005]], 'More beer, more bread, higher walls.', 'Mehr Bier, mehr Brot, höhere Mauern.'],
  ['simcity', 'SimCity', 'strategy', 'SimCity 2000', 'PC · SNES', [['SimCity', 1989], ['2000', 1993], ['3000', 1999], ['4', 2003]], 'The perfect city, then the UFO button.', 'Erst die perfekte Stadt, dann der UFO-Knopf.'],
  ['civilization', 'Civilization', 'strategy', 'Civilization III', 'PC', [['Civilization', 1991], ['II', 1996], ['III', 2001], ['IV', 2005]], 'Just one more turn.', 'Nur noch eine Runde.'],
  ['theme-hospital', 'Theme Park & Theme Hospital', 'strategy', 'Theme Hospital', 'PC · PS1', [['Theme Park', 1994], ['Theme Hospital', 1997], ['Theme Park World', 1999]], 'Too much salt on the fries, more cola sold.', 'Mehr Salz auf die Pommes, mehr Cola verkauft.'],
  ['dungeon-keeper', 'Dungeon Keeper', 'strategy', 'Dungeon Keeper 2', 'PC', [['Dungeon Keeper', 1997], ['2', 1999]], 'One slap, and the imps work faster.', 'Ein Klaps, und die Imps arbeiten schneller.'],
  ['black-white', 'Black & White', 'strategy', 'Black & White 2', 'PC', [['Black & White', 2001], ['2', 2005]], 'You are God, and your pet is a giant cow.', 'Du bist Gott, und dein Haustier ist eine Riesenkuh.'],
  ['commandos', 'Commandos', 'strategy', 'Commandos: Behind Enemy Lines', 'PC', [['Behind Enemy Lines', 1998], ['2: Men of Courage', 2001], ['3', 2003]], 'Quick save, two steps, quick save.', 'Schnellspeichern, zwei Schritte, schnellspeichern.'],
  ['empire-earth', 'Empire Earth', 'strategy', 'Empire Earth', 'PC', [['Empire Earth', 2001], ['II', 2005]], 'From the club to the robot in one game.', 'Von der Keule bis zum Roboter in einer Partie.'],
  ['total-war', 'Total War', 'strategy', 'Rome: Total War', 'PC', [['Shogun', 2000], ['Medieval', 2002], ['Rome', 2004], ['Medieval II', 2006]], 'Thousands of soldiers, and the general runs away.', 'Tausende Soldaten, und der General haut ab.'],
  ['middle-earth', 'The Battle for Middle-earth', 'strategy', 'The Lord of the Rings: The Battle for Middle-earth', 'PC', [[['The Battle for Middle-earth', 'Die Schlacht um Mittelerde'], 2004], ['II', 2006]], 'Sending the Rohirrim right through the orcs.', 'Die Rohirrim mitten durch die Orks schicken.'],
  ['company-of-heroes', 'Company of Heroes', 'strategy', 'Company of Heroes', 'PC', [['Company of Heroes', 2006], ['Opposing Fronts', 2007]], 'Every wall could fall.', 'Jede Mauer konnte fallen.'],
  ['zoo-tycoon', 'Zoo Tycoon', 'strategy', 'Zoo Tycoon 2', 'PC', [['Zoo Tycoon', 2001], ['2', 2004]], 'What happens if the lion fence is gone?', 'Was passiert, wenn der Löwenzaun weg ist?'],
  ['lemmings', 'Lemmings', 'strategy', 'Lemmings (video game)', 'PC · Amiga', [['Lemmings', 1991], ['2: The Tribes', 1993], ['3D', 1995]], 'Oh no! And everyone explodes.', 'Oh no! Und alle explodieren.'],
  // Party
  ['mario-party', 'Mario Party', 'party', 'Mario Party 2', 'N64 · GameCube', [['Mario Party', 1998], ['2', 1999], ['3', 2000], ['4', 2002], ['5', 2003]], 'Star stolen on the very last turn.', 'Stern geklaut, in der allerletzten Runde.'],
  ['eyetoy', 'EyeToy: Play', 'party', 'EyeToy: Play', 'PS2', [['EyeToy: Play', 2003], ['2', 2004], ['3', 2005]], 'Cleaning windows in front of the TV.', 'Fensterputzen vor dem Fernseher.'],
  ['tetris', 'Tetris', 'party', 'Tetris', 'Game Boy · PC', [['Tetris (Game Boy)', 1989], ['The New Tetris', 1999]], 'Waiting for the long one.', 'Warten auf den langen Stein.'],
  ['snake', 'Snake', 'party', 'Snake (1998 video game)', 'Nokia', [['Snake', 1998], ['Snake II', 2000]], 'On the Nokia, under the school desk.', 'Auf dem Nokia, unter der Schulbank.'],
  ['rock-band', 'Rock Band', 'party', 'Rock Band 2', 'Xbox 360 · PS3', [['Rock Band', 2007], ['2', 2008]], 'Nobody wanted to be the singer.', 'Singen wollte natürlich keiner.'],
];

export const MORE_GAMES: YouthGame[] = ROWS.map(([id, title, genre, wiki, on, parts, en, de]) => ({ id, title, genre, wiki, on, parts, line: [en, de] }));
