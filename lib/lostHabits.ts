import { useSyncExternalStore } from 'react';
import { tr } from './i18n';
import { dayKey, weekKey } from './dailyQuestion';

// "Lost Habit of the Day" (Marco, 2026-12-19): things everybody used to do
// all the time, that we hardly need any more or do quite differently now, but
// that are still worth doing. One habit a day, the same for every guest, with
// "back then", "why it's still good" and a small challenge. Whoever did it
// ticks it off; the week's count goes onto a shared table (api/highscores.js,
// game "habit", week = its Monday), so friends see who is keeping the old
// ways alive.
//
// What you ticked lives under one key (`retromind.habits`), which lib/sync.ts
// keeps in step across your devices like everything else.

export interface LostHabit {
  emoji: string;
  /** An old hobby (OLD_HOBBIES), not a habit. */
  hobby?: boolean;
  title: [string, string];
  then: [string, string];
  why: [string, string];
  try: [string, string];
}

export const HABIT_GAME = 'habit';
const KEY = 'retromind.habits';
const KEEP_DAYS = 120;
/** Habit no. 1 was this day. */
const START = '2026-12-19';

export const HABITS: LostHabit[] = [
  {
    emoji: '☎️',
    title: ['Knowing phone numbers by heart', 'Telefonnummern auswendig können'],
    then: ['You knew the numbers of all your friends and dialed them without looking.', 'Man kannte die Nummern aller Freunde und wählte sie ohne nachzuschauen.'],
    why: ['If your phone dies or gets lost, you can still reach the people who matter. And it keeps your memory fit.', 'Ist das Handy leer oder weg, erreichst du trotzdem die wichtigsten Menschen. Und es hält das Gedächtnis fit.'],
    try: ['Learn three important numbers by heart today.', 'Lern heute drei wichtige Nummern auswendig.'],
  },
  {
    emoji: '✉️',
    title: ['Writing a letter by hand', 'Einen Brief mit der Hand schreiben'],
    then: ['Letters, postcards, notes: news came on paper, in someone’s handwriting.', 'Briefe, Postkarten, Zettel: Neuigkeiten kamen auf Papier, in der Handschrift von jemandem.'],
    why: ['A handwritten letter gets kept for years. A message gets scrolled away.', 'Einen handgeschriebenen Brief hebt man jahrelang auf. Eine Nachricht wird weggescrollt.'],
    try: ['Write a short letter or postcard to someone and send it.', 'Schreib jemandem einen kurzen Brief oder eine Postkarte und schick sie ab.'],
  },
  {
    emoji: '🗺️',
    title: ['Finding the way with a map', 'Den Weg mit der Karte finden'],
    then: ['The road atlas lay in the car, and the passenger was the navigator.', 'Der Autoatlas lag im Auto, und der Beifahrer war das Navi.'],
    why: ['You get a picture of where you really are, and your sense of direction gets better.', 'Du bekommst ein Bild davon, wo du wirklich bist, und dein Orientierungssinn wird besser.'],
    try: ['Go somewhere new without the navigation app, just with a map or by asking.', 'Fahr oder geh irgendwo neu hin, ohne Navi-App, nur mit Karte oder durchfragen.'],
  },
  {
    emoji: '📞',
    title: ['Calling instead of texting', 'Anrufen statt schreiben'],
    then: ['If you wanted to know how someone was doing, you called. Sometimes for an hour.', 'Wollte man wissen, wie es jemandem geht, rief man an. Manchmal eine Stunde lang.'],
    why: ['A voice says more than ten messages, and misunderstandings clear up in seconds.', 'Eine Stimme sagt mehr als zehn Nachrichten, und Missverständnisse sind in Sekunden geklärt.'],
    try: ['Call someone today you would normally only text.', 'Ruf heute jemanden an, dem du sonst nur schreiben würdest.'],
  },
  {
    emoji: '🖼️',
    title: ['Printed photos', 'Fotos auf Papier'],
    then: ['You had the film developed and stuck the best photos into an album.', 'Man brachte den Film zum Entwickeln und klebte die besten Bilder ins Album.'],
    why: ['Photos on paper get looked at. Thousands on the phone almost never do.', 'Fotos auf Papier werden angeschaut. Tausende auf dem Handy fast nie.'],
    try: ['Pick your ten favorite photos of the year and order prints.', 'Such deine zehn Lieblingsfotos des Jahres aus und lass sie drucken.'],
  },
  {
    emoji: '💿',
    title: ['Listening to a whole album', 'Ein ganzes Album durchhören'],
    then: ['You put on a record or a CD and listened from the first to the last song.', 'Man legte eine Platte oder CD ein und hörte vom ersten bis zum letzten Lied.'],
    why: ['An album tells a story. Skipping after 20 seconds never gets you there.', 'Ein Album erzählt eine Geschichte. Wer nach 20 Sekunden weiterspringt, kommt da nie an.'],
    try: ['Listen to one album from start to finish, without skipping.', 'Hör ein Album von Anfang bis Ende, ohne zu skippen.'],
  },
  {
    emoji: '📼',
    title: ['Making a mixtape for someone', 'Jemandem ein Mixtape machen'],
    then: ['Hours at the tape deck, waiting for the song on the radio, with a hand-drawn cover.', 'Stundenlang am Kassettendeck, aufs Lied im Radio warten, mit selbstgemaltem Cover.'],
    why: ['A personal song selection says “I thought of you” like hardly anything else.', 'Eine persönliche Liedauswahl sagt „Ich hab an dich gedacht“ wie kaum etwas anderes.'],
    try: ['Put together ten songs for a friend and send them with a few words.', 'Stell zehn Songs für einen Freund zusammen und schick sie mit ein paar Worten.'],
  },
  {
    emoji: '🎲',
    title: ['Board game night', 'Spieleabend'],
    then: ['Monopoly, Uno, Mensch ärgere dich nicht: the whole family at one table.', 'Monopoly, Uno, Mensch ärgere dich nicht: die ganze Familie an einem Tisch.'],
    why: ['You laugh, argue and win together, face to face.', 'Man lacht, streitet und gewinnt zusammen, von Angesicht zu Angesicht.'],
    try: ['Play a board or card game with someone this week.', 'Spiel diese Woche ein Brett- oder Kartenspiel mit jemandem.'],
  },
  {
    emoji: '🧵',
    title: ['Repairing instead of replacing', 'Reparieren statt wegwerfen'],
    then: ['Socks were darned, buttons sewn back on, the radio was taken to the repair shop.', 'Socken wurden gestopft, Knöpfe angenäht, das Radio kam in die Werkstatt.'],
    why: ['It saves money, saves waste, and you are proud of it afterwards.', 'Es spart Geld und Müll, und hinterher ist man stolz drauf.'],
    try: ['Fix one small thing that has been broken for a while.', 'Repariere eine Kleinigkeit, die schon länger kaputt ist.'],
  },
  {
    emoji: '🧮',
    title: ['Doing sums in your head', 'Kopfrechnen'],
    then: ['At the market, the bill and the change were all worked out in your head.', 'Auf dem Markt, bei der Rechnung, beim Wechselgeld: alles im Kopf gerechnet.'],
    why: ['It keeps your mind quick and you notice at once when a number is off.', 'Es hält den Kopf wach, und man merkt sofort, wenn eine Zahl nicht stimmt.'],
    try: ['Add up your shopping in your head before you get to the till.', 'Rechne deinen Einkauf im Kopf zusammen, bevor du an der Kasse bist.'],
  },
  {
    emoji: '📚',
    title: ['Going to the library', 'In die Bücherei gehen'],
    then: ['Library card, the smell of books, and a stack to carry home.', 'Leseausweis, der Geruch nach Büchern und ein Stapel zum Heimtragen.'],
    why: ['Free, quiet, and you find books no algorithm would have shown you.', 'Kostenlos, ruhig, und man findet Bücher, die einem kein Algorithmus gezeigt hätte.'],
    try: ['Borrow a book from the library, or pull an old one off your own shelf.', 'Leih dir ein Buch in der Bücherei, oder hol ein altes aus deinem eigenen Regal.'],
  },
  {
    emoji: '📔',
    title: ['Keeping a diary', 'Tagebuch schreiben'],
    then: ['A little book with a lock, under the pillow, full of secrets.', 'Ein kleines Buch mit Schloss, unterm Kopfkissen, voller Geheimnisse.'],
    why: ['Writing sorts your thoughts. And in twenty years you will love reading it.', 'Schreiben sortiert die Gedanken. Und in zwanzig Jahren liest du es mit Freude.'],
    try: ['Write down by hand what happened today, five sentences are enough.', 'Schreib mit der Hand auf, was heute passiert ist, fünf Sätze reichen.'],
  },
  {
    emoji: '🚪',
    title: ['Just dropping by', 'Einfach vorbeischauen'],
    then: ['You rang the doorbell unannounced, and someone put the kettle on.', 'Man klingelte unangemeldet, und jemand setzte Kaffee auf.'],
    why: ['Spontaneous visits make the best evenings, and they show you care.', 'Spontane Besuche machen die schönsten Abende, und sie zeigen, dass man sich kümmert.'],
    try: ['Drop in on a neighbor, friend or relative this week.', 'Schau diese Woche bei Nachbarn, Freunden oder Verwandten vorbei.'],
  },
  {
    emoji: '👵',
    title: ['Cooking grandma’s recipe', 'Omas Rezept kochen'],
    then: ['Recipes were on index cards or in a stained cookbook, not in a video.', 'Rezepte standen auf Karteikarten oder in einem fleckigen Kochbuch, nicht im Video.'],
    why: ['Food brings back memories like nothing else, and the recipe stays in the family.', 'Essen holt Erinnerungen zurück wie nichts sonst, und das Rezept bleibt in der Familie.'],
    try: ['Cook a dish from your childhood. Ask someone for the recipe if needed.', 'Koch ein Gericht aus deiner Kindheit. Frag notfalls jemanden nach dem Rezept.'],
  },
  {
    emoji: '🍓',
    title: ['Making jam and preserves', 'Marmelade einkochen'],
    then: ['In summer the kitchen smelled of fruit, and the cellar filled with jars.', 'Im Sommer roch die Küche nach Obst, und im Keller füllten sich die Gläser.'],
    why: ['Tastes better, you know what is in it, and a jar makes a lovely gift.', 'Schmeckt besser, du weißt, was drin ist, und ein Glas ist ein schönes Geschenk.'],
    try: ['Make something yourself you would normally buy: jam, soup, bread.', 'Mach etwas selbst, das du sonst kaufst: Marmelade, Suppe, Brot.'],
  },
  {
    emoji: '💶',
    title: ['Paying cash and keeping a budget book', 'Bar zahlen und Haushaltsbuch führen'],
    then: ['Money was counted, envelopes for rent and holidays, every expense written down.', 'Geld wurde gezählt, Umschläge für Miete und Urlaub, jede Ausgabe notiert.'],
    why: ['Cash in your hand makes you feel what you spend. You save without trying.', 'Bargeld in der Hand lässt dich spüren, was du ausgibst. Man spart ganz nebenbei.'],
    try: ['Pay only in cash for a day and write down every expense.', 'Zahl einen Tag nur bar und schreib jede Ausgabe auf.'],
  },
  {
    emoji: '😶',
    title: ['Being bored', 'Langeweile aushalten'],
    then: ['At the bus stop, in the waiting room: you looked around and let your thoughts wander.', 'An der Bushaltestelle, im Wartezimmer: man schaute sich um und ließ die Gedanken schweifen.'],
    why: ['Boredom is where ideas come from. The brain needs empty minutes.', 'Aus Langeweile entstehen Ideen. Das Gehirn braucht leere Minuten.'],
    try: ['Wait somewhere for ten minutes today without touching your phone.', 'Warte heute irgendwo zehn Minuten, ohne das Handy anzufassen.'],
  },
  {
    emoji: '⏰',
    title: ['A real alarm clock', 'Ein echter Wecker'],
    then: ['A ticking alarm clock on the night table, and the phone stayed in the hall.', 'Ein tickender Wecker auf dem Nachttisch, und das Telefon blieb im Flur.'],
    why: ['No scrolling before sleep, no messages first thing in the morning. You sleep better.', 'Kein Scrollen vorm Einschlafen, keine Nachrichten gleich am Morgen. Man schläft besser.'],
    try: ['Leave your phone outside the bedroom tonight.', 'Lass dein Handy heute Nacht außerhalb des Schlafzimmers.'],
  },
  {
    emoji: '🎂',
    title: ['Birthday cards by post', 'Geburtstagskarten per Post'],
    then: ['You remembered birthdays with a calendar on the wall and sent a card in time.', 'Geburtstage merkte man sich mit dem Wandkalender und schickte rechtzeitig eine Karte.'],
    why: ['A card in the letterbox is a real surprise. It stands on the shelf for weeks.', 'Eine Karte im Briefkasten ist eine echte Überraschung. Sie steht wochenlang im Regal.'],
    try: ['Send the next birthday card by post instead of a message.', 'Schick die nächste Geburtstagskarte per Post statt als Nachricht.'],
  },
  {
    emoji: '🚶',
    title: ['Going for a walk', 'Spazieren gehen'],
    then: ['The Sunday walk was a fixed date, with no goal and no step counter.', 'Der Sonntagsspaziergang war ein fester Termin, ohne Ziel und ohne Schrittzähler.'],
    why: ['Fresh air, good talks, clear head. Free and always possible.', 'Frische Luft, gute Gespräche, freier Kopf. Kostenlos und immer möglich.'],
    try: ['Go for a walk without a destination, ideally with someone.', 'Geh spazieren, ohne Ziel, am besten mit jemandem.'],
  },
  {
    emoji: '🕗',
    title: ['Meeting without texting', 'Verabreden ohne Nachschreiben'],
    then: ['“Saturday, 3 pm, at the fountain.” And everyone was there. No “running 5 min late”.', '„Samstag, 15 Uhr, am Brunnen.“ Und alle waren da. Kein „bin 5 Min später“.'],
    why: ['It makes you reliable, and the meeting itself feels like a small event again.', 'Es macht verlässlich, und das Treffen fühlt sich wieder wie ein kleines Ereignis an.'],
    try: ['Arrange a meeting and stick to it, with no messages in between.', 'Verabrede dich und halte dich dran, ohne Nachrichten zwischendurch.'],
  },
  {
    emoji: '📜',
    title: ['Learning a poem by heart', 'Ein Gedicht auswendig lernen'],
    then: ['At school you had to recite poems, and many still know them today.', 'In der Schule musste man Gedichte aufsagen, und viele können sie heute noch.'],
    why: ['It trains the memory, and you always carry something beautiful with you.', 'Es trainiert das Gedächtnis, und man hat immer etwas Schönes dabei.'],
    try: ['Learn a short poem or song verse by heart.', 'Lern ein kurzes Gedicht oder eine Liedstrophe auswendig.'],
  },
  {
    emoji: '📖',
    title: ['Looking through photo albums together', 'Gemeinsam Fotoalben anschauen'],
    then: ['On visits the albums came out, and every photo had a story.', 'Bei Besuchen kamen die Alben auf den Tisch, und jedes Foto hatte eine Geschichte.'],
    why: ['Old photos make people talk, and you hear stories you never knew.', 'Alte Fotos bringen Menschen zum Erzählen, und du hörst Geschichten, die du nie kanntest.'],
    try: ['Look through an old photo album with someone and ask about one picture.', 'Schau mit jemandem ein altes Fotoalbum an und frag nach einem Bild.'],
  },
  {
    emoji: '📻',
    title: ['Listening to the radio', 'Radio hören'],
    then: ['The radio decided what you heard, and you waited for your favorite song with your finger on REC.', 'Das Radio entschied, was lief, und man wartete mit dem Finger auf REC auf sein Lieblingslied.'],
    why: ['Surprises instead of the same playlist. You discover songs you would never search for.', 'Überraschungen statt immer derselben Playlist. Du entdeckst Lieder, die du nie suchen würdest.'],
    try: ['Listen to a radio station for an hour instead of your playlist.', 'Hör eine Stunde einen Radiosender statt deiner Playlist.'],
  },
  {
    emoji: '🎞️',
    title: ['Taking photos like with 36 shots', 'Fotografieren wie mit 36 Bildern'],
    then: ['A film had 24 or 36 pictures. Every shot was thought about.', 'Ein Film hatte 24 oder 36 Bilder. Jedes Foto war überlegt.'],
    why: ['Fewer, better photos, and you live the moment instead of filming it.', 'Weniger, bessere Fotos, und du erlebst den Moment, statt ihn zu filmen.'],
    try: ['Take only five photos today, and make each one count.', 'Mach heute nur fünf Fotos, und jedes soll zählen.'],
  },
  {
    emoji: '🗣️',
    title: ['Asking strangers for the way', 'Fremde nach dem Weg fragen'],
    then: ['Lost? You asked someone, and often got a tip or a chat for free.', 'Verlaufen? Man fragte jemanden und bekam oft noch einen Tipp oder ein Gespräch dazu.'],
    why: ['Small talks with strangers make a day friendlier, for both sides.', 'Kleine Gespräche mit Fremden machen den Tag freundlicher, für beide Seiten.'],
    try: ['Ask someone for a tip today: the way, a café, a good book.', 'Frag heute jemanden nach einem Tipp: dem Weg, einem Café, einem guten Buch.'],
  },
  {
    emoji: '👴',
    title: ['Asking the old folks for stories', 'Die Älteren erzählen lassen'],
    then: ['On long evenings grandpa told stories of the war, the farm, the first car.', 'An langen Abenden erzählte Opa vom Krieg, vom Hof, vom ersten Auto.'],
    why: ['These stories are gone once nobody asks. And they are part of you.', 'Diese Geschichten sind weg, wenn keiner fragt. Und sie sind ein Teil von dir.'],
    try: ['Ask an older relative about their youth, and write one thing down here in RetroMind.', 'Frag einen älteren Verwandten nach seiner Jugend und schreib eine Sache hier in RetroMind auf.'],
  },
  {
    emoji: '🍽️',
    title: ['Dinner together, no screens', 'Gemeinsam essen, ohne Bildschirm'],
    then: ['Dinner was at six, everyone at the table, and the TV stayed off.', 'Abendessen war um sechs, alle am Tisch, und der Fernseher blieb aus.'],
    why: ['The table is where families and friends really talk to each other.', 'Am Tisch reden Familien und Freunde wirklich miteinander.'],
    try: ['Eat one meal with others today, all phones away.', 'Iss heute eine Mahlzeit mit anderen, alle Handys weg.'],
  },
  {
    emoji: '☎️',
    title: ['The Sunday call home', 'Der Sonntagsanruf daheim'],
    then: ['Sunday evening, when calls were cheap, you called your parents.', 'Sonntagabend, wenn es billig war, rief man bei den Eltern an.'],
    why: ['A fixed call keeps you close, even when life is busy.', 'Ein fester Anruf hält die Nähe, auch wenn das Leben voll ist.'],
    try: ['Call your parents, grandparents or an old friend, just to talk.', 'Ruf deine Eltern, Großeltern oder einen alten Freund an, einfach so.'],
  },
  {
    emoji: '🎸',
    title: ['Making music together', 'Zusammen Musik machen'],
    then: ['Guitar at the campfire, recorder at Christmas, singing in the car.', 'Gitarre am Lagerfeuer, Blockflöte an Weihnachten, Singen im Auto.'],
    why: ['Singing together makes you happy, even if it sounds terrible.', 'Gemeinsam singen macht glücklich, auch wenn es schief klingt.'],
    try: ['Sing or play a song with someone, out loud.', 'Sing oder spiel ein Lied mit jemandem, laut.'],
  },
  {
    emoji: '🔨',
    title: ['Tinkering and building', 'Basteln und werkeln'],
    then: ['Model planes, birdhouses, a go-kart from old pram wheels.', 'Modellflugzeuge, Vogelhäuschen, eine Seifenkiste aus alten Kinderwagenrädern.'],
    why: ['Making something with your hands is calming and you can hold the result.', 'Mit den Händen etwas schaffen beruhigt, und das Ergebnis kann man anfassen.'],
    try: ['Build, paint or craft something small, alone or with kids.', 'Bau, mal oder bastle etwas Kleines, allein oder mit Kindern.'],
  },
  {
    emoji: '📰',
    title: ['Reading a newspaper on paper', 'Zeitung auf Papier lesen'],
    then: ['The paper on the breakfast table, everyone took their section.', 'Die Zeitung auf dem Frühstückstisch, jeder nahm sich seinen Teil.'],
    why: ['It ends. No endless feed, and you read things you would never click on.', 'Sie hat ein Ende. Kein endloser Feed, und du liest Dinge, die du nie anklicken würdest.'],
    try: ['Read a paper newspaper or magazine, cover to cover.', 'Lies eine Zeitung oder Zeitschrift auf Papier, von vorn bis hinten.'],
  },
  {
    emoji: '🍞',
    title: ['Baking bread', 'Brot backen'],
    then: ['Saturday the house smelled of fresh bread or cake.', 'Samstags roch das Haus nach frischem Brot oder Kuchen.'],
    why: ['Few things are as satisfying, and the smell alone is worth it.', 'Wenig ist so befriedigend, und allein der Duft lohnt sich.'],
    try: ['Bake something today: bread, rolls or a simple cake.', 'Back heute etwas: Brot, Brötchen oder einen einfachen Kuchen.'],
  },
  {
    emoji: '🚲',
    title: ['Running errands by bike', 'Besorgungen mit dem Rad'],
    then: ['Bike with a basket, to the baker, to the post office, to friends.', 'Fahrrad mit Korb, zum Bäcker, zur Post, zu Freunden.'],
    why: ['Exercise you hardly notice, and you see your neighborhood again.', 'Bewegung, die man kaum merkt, und man sieht sein Viertel wieder.'],
    try: ['Do one errand by bike or on foot instead of by car.', 'Erledige eine Besorgung mit dem Rad oder zu Fuß statt mit dem Auto.'],
  },
  {
    emoji: '📝',
    title: ['A shopping list on paper', 'Einkaufszettel auf Papier'],
    then: ['The note on the fridge, everyone added what was missing.', 'Der Zettel am Kühlschrank, jeder schrieb dazu, was fehlte.'],
    why: ['Writing it down makes you remember it, and you buy less you don’t need.', 'Aufschreiben hilft beim Merken, und man kauft weniger, was man nicht braucht.'],
    try: ['Write your next shopping list by hand and stick to it.', 'Schreib deinen nächsten Einkaufszettel mit der Hand und halt dich dran.'],
  },
  {
    emoji: '⌚',
    title: ['Wearing a watch', 'Eine Armbanduhr tragen'],
    then: ['A glance at the wrist, not at the phone with its twenty notifications.', 'Ein Blick aufs Handgelenk, nicht aufs Handy mit zwanzig Benachrichtigungen.'],
    why: ['You check the time without getting pulled into the phone.', 'Du siehst die Uhrzeit, ohne ins Handy gezogen zu werden.'],
    try: ['Wear a watch today and see how often you leave the phone in your pocket.', 'Trag heute eine Uhr und schau, wie oft das Handy in der Tasche bleibt.'],
  },
  {
    emoji: '👞',
    title: ['Polishing shoes', 'Schuhe putzen'],
    then: ['Saturday evening: newspaper on the floor, shoe polish, brush, cloth.', 'Samstagabend: Zeitung auf den Boden, Schuhcreme, Bürste, Lappen.'],
    why: ['Good shoes last for years, and it is a strangely relaxing ritual.', 'Gute Schuhe halten jahrelang, und es ist ein seltsam entspannendes Ritual.'],
    try: ['Clean and polish one pair of shoes.', 'Putz und polier ein Paar Schuhe.'],
  },
  {
    emoji: '🌳',
    title: ['Playing outside', 'Draußen spielen'],
    then: ['“Be home when the streetlights come on.” Till then: outside, all day.', '„Sei zu Hause, wenn die Laternen angehen.“ Bis dahin: draußen, den ganzen Tag.'],
    why: ['Fresh air, moving around, real adventures. For kids and grown-ups.', 'Frische Luft, Bewegung, echte Abenteuer. Für Kinder und Erwachsene.'],
    try: ['Spend an hour outside today: park, forest, garden, playground.', 'Verbring heute eine Stunde draußen: Park, Wald, Garten, Spielplatz.'],
  },
  {
    emoji: '✍️',
    title: ['Writing with a pen', 'Mit dem Stift schreiben'],
    then: ['Notes, lists, homework: everything was written by hand.', 'Notizen, Listen, Hausaufgaben: alles wurde mit der Hand geschrieben.'],
    why: ['What you write by hand sticks better in your head than what you type.', 'Was man mit der Hand schreibt, bleibt besser im Kopf als Getipptes.'],
    try: ['Take your notes by hand today, in a notebook.', 'Mach deine Notizen heute mit der Hand, in einem Heft.'],
  },
  {
    emoji: '📺',
    title: ['Watching a show together at a set time', 'Gemeinsam fernsehen zur festen Zeit'],
    then: ['Saturday-night TV show: the whole family on the sofa, with crisps.', 'Samstagabendshow: die ganze Familie auf dem Sofa, mit Chips.'],
    why: ['Watching together, at the same time, makes it an event you share.', 'Zusammen schauen, zur selben Zeit, macht es zu einem gemeinsamen Erlebnis.'],
    try: ['Plan a movie night with others, everyone on the sofa, phones away.', 'Plan einen Filmabend mit anderen, alle auf dem Sofa, Handys weg.'],
  },
];

// The hobbies of back then (Marco, 2026-12-30: "coole Hobbys von früher in die
// RetroMind App aufnehmen, ohne sie sinnlos aufzuladen"): no area of their own,
// every third day this card brings one of them instead of a habit.
export const OLD_HOBBIES: LostHabit[] = [
  {
    emoji: '🛹', hobby: true,
    title: ['Skateboard, BMX and inline skates', 'Skateboard, BMX und Inliner'],
    then: ['The curb was the ramp, and whoever landed a trick was king of the street for a day.', 'Der Bordstein war die Rampe, und wer einen Trick stand, war für einen Tag König der Straße.'],
    why: ['Balance, fresh air and that wobbly-knee feeling: no app gives you that.', 'Gleichgewicht, frische Luft und weiche Knie: Das gibt dir keine App.'],
    try: ['Get the board, the bike or the skates out and do one lap. Helmet on!', 'Hol Board, Rad oder Inliner raus und dreh eine Runde. Mit Helm!'],
  },
  {
    emoji: '🃏', hobby: true,
    title: ['Swapping stickers and trading cards', 'Sticker und Karten tauschen'],
    then: ['“Got it, got it, need it!” Half the schoolyard was a stock exchange.', '„Hab ich, hab ich, brauch ich!“ Der halbe Pausenhof war eine Börse.'],
    why: ['Swapping gets people talking, and an old album tells more than a photo folder.', 'Beim Tauschen kommt man ins Reden, und ein altes Album erzählt mehr als ein Fotoordner.'],
    try: ['Dig out your old album or cards and show someone your best piece.', 'Such dein altes Album oder deine Karten raus und zeig jemandem dein bestes Stück.'],
  },
  {
    emoji: '✈️', hobby: true,
    title: ['Building model kits', 'Modelle bauen'],
    then: ['Glue on your fingers, tiny decals in a saucer of water, and planes hanging from the ceiling.', 'Kleber an den Fingern, winzige Abziehbilder im Wasserschälchen und Flugzeuge unter der Zimmerdecke.'],
    why: ['An hour with small parts clears the head, and in the end something stands on the shelf.', 'Eine Stunde mit Kleinteilen macht den Kopf frei, und am Ende steht etwas im Regal.'],
    try: ['Start a small kit, or dust off an old model and give it a good place.', 'Fang einen kleinen Bausatz an, oder entstaube ein altes Modell und gib ihm einen Ehrenplatz.'],
  },
  {
    emoji: '🖥️', hobby: true,
    title: ['LAN party', 'LAN-Party'],
    then: ['You lugged tower and tube monitor to a friend’s basement. Two hours of cables, then playing until sunrise.', 'Man schleppte Tower und Röhrenmonitor in den Keller eines Freundes. Zwei Stunden Kabel, dann zocken bis zum Morgengrauen.'],
    why: ['Cheering in the same room beats any headset.', 'Zusammen im selben Raum jubeln schlägt jedes Headset.'],
    try: ['Invite one friend to play side by side, no matter on what.', 'Lade einen Freund zum Zocken nebeneinander ein, egal woran.'],
  },
  {
    emoji: '🪁', hobby: true,
    title: ['Flying a kite', 'Drachen steigen lassen'],
    then: ['An autumn field, a homemade kite and a knotted tail made of paper bows.', 'Ein Stoppelfeld im Herbst, ein selbst gebauter Drachen und ein Schwanz aus Papierschleifen.'],
    why: ['You look up for half an hour instead of down at a screen.', 'Man schaut eine halbe Stunde nach oben statt nach unten aufs Display.'],
    try: ['Wait for a windy day and go out with a kite, well away from power lines.', 'Warte auf einen windigen Tag und geh mit einem Drachen raus, weit weg von Stromleitungen.'],
  },
  {
    emoji: '🏎️', hobby: true,
    title: ['Slot cars and RC cars', 'Carrera-Bahn und ferngesteuerte Autos'],
    then: ['The track ran under the bed and through the hall, and in the second bend everybody flew off.', 'Die Bahn ging unterm Bett durch bis in den Flur, und in der zweiten Kurve flogen alle raus.'],
    why: ['Racing with your own hands and someone next to you is still the best kind.', 'Rennen mit den eigenen Händen und jemandem daneben sind immer noch die besten.'],
    try: ['Set up a track or charge up an old RC car, and race someone for the washing-up.', 'Bau eine Bahn auf oder lad ein altes RC-Auto, und fahrt um den Abwasch.'],
  },
  {
    emoji: '✏️', hobby: true,
    title: ['Drawing comics and logos', 'Comics und Schriftzüge zeichnen'],
    then: ['Band logos on the pencil case, graffiti letters in the maths book.', 'Bandlogos auf dem Mäppchen, Graffiti-Buchstaben im Matheheft.'],
    why: ['Drawing slows you down, and it does not have to be good.', 'Zeichnen bremst einen aus, und gut werden muss es nicht.'],
    try: ['Draw the logo of your favorite band from memory.', 'Zeichne das Logo deiner Lieblingsband aus dem Kopf.'],
  },
  {
    emoji: '🪀', hobby: true,
    title: ['Yo-yo and marbles', 'Jo-Jo und Murmeln'],
    then: ['One pocket full of marbles, in the other a yo-yo, and break was always too short.', 'Eine Hosentasche voll Murmeln, in der anderen ein Jo-Jo, und die Pause war immer zu kurz.'],
    why: ['Five minutes of skill instead of five minutes of scrolling.', 'Fünf Minuten Geschick statt fünf Minuten Scrollen.'],
    try: ['Practice one trick until it works three times in a row.', 'Übe einen Trick, bis er dreimal hintereinander klappt.'],
  },
  {
    emoji: '🏀', hobby: true,
    title: ['Shooting hoops and kicking a ball', 'Körbe werfen und bolzen'],
    then: ['Two jackets were the goal, and whoever owned the ball decided when it was over.', 'Zwei Jacken waren das Tor, und wem der Ball gehörte, der bestimmte, wann Schluss ist.'],
    why: ['No course, no membership: a ball and someone to play with is enough.', 'Kein Kurs, kein Vertrag: Ein Ball und jemand zum Mitspielen reichen.'],
    try: ['Take a ball to the nearest court or meadow for twenty minutes.', 'Nimm einen Ball und geh zwanzig Minuten auf den nächsten Platz oder die nächste Wiese.'],
  },
  {
    emoji: '🌳', hobby: true,
    title: ['Building dens and tree houses', 'Buden und Baumhäuser bauen'],
    then: ['Pallets, a hammer from dad’s cellar and a password nobody else knew.', 'Paletten, der Hammer aus Papas Keller und ein Passwort, das sonst keiner kannte.'],
    why: ['Building a hideout together makes a small adventure out of an ordinary day.', 'Zusammen ein Versteck bauen macht aus einem normalen Tag ein kleines Abenteuer.'],
    try: ['Build a den: in the woods, in the garden or with blankets in the living room.', 'Bau eine Bude: im Wald, im Garten oder mit Decken im Wohnzimmer.'],
  },
];
const HOBBY_START = '2026-12-31';
const HOBBY_EVERY = 3;

const toUtc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** The habit's number: 1 on the first day. */
export function habitNumber(day = dayKey()): number {
  return Math.max(1, Math.round((toUtc(day) - toUtc(START)) / 86_400_000) + 1);
}

/** Today's habit, the same for everyone. Every habit comes once before any comes back. */
export function habitOfDay(day = dayKey()): LostHabit {
  const since = Math.round((toUtc(day) - toUtc(HOBBY_START)) / 86_400_000);
  if (since >= 0 && since % HOBBY_EVERY === 0) return OLD_HOBBIES[(since / HOBBY_EVERY) % OLD_HOBBIES.length];
  // The habits carry on where they were, the hobby days left out.
  const turn = habitNumber(day) - 1 - (since >= 0 ? Math.floor(since / HOBBY_EVERY) + 1 : 0);
  let step = 7;
  while (gcd(step, HABITS.length) !== 1) step++;
  return HABITS[mod(turn * step, HABITS.length)];
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

export const say = (pair: [string, string]) => tr(pair[0], pair[1]);

// ---- the store: the days on which you did the day's habit ----

interface Store {
  done: string[];
  /** The week count last put on the shared table, per week (Monday). */
  posted?: Record<string, number>;
}

const listeners = new Set<() => void>();
let current: Store = read();

function read(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && Array.isArray(raw.done)) return { done: raw.done.filter((d: unknown) => typeof d === 'string'), posted: raw.posted && typeof raw.posted === 'object' ? raw.posted : {} };
  } catch {
    /* fresh start */
  }
  return { done: [], posted: {} };
}

function write(next: Store) {
  const done = [...new Set(next.done)].sort().slice(-KEEP_DAYS);
  const weeks = Object.keys(next.posted ?? {}).sort().slice(-8);
  const posted: Record<string, number> = {};
  weeks.forEach((w) => (posted[w] = next.posted![w]));
  current = { done, posted };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still applies for this visit */
  }
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  const reread = () => {
    const fresh = read();
    if (JSON.stringify(fresh) !== JSON.stringify(current)) {
      current = fresh;
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener('focus', reread);
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) reread();
  });
}

export function useHabits(): Store {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => current
  );
}

export const isDone = (day = dayKey()) => current.done.includes(day);

export function toggleDone(day = dayKey()) {
  write({ ...current, done: isDone(day) ? current.done.filter((d) => d !== day) : [...current.done, day] });
}

/** How many of this week's habits you did (Monday to Sunday). */
export function weekCount(day = dayKey()): number {
  const week = weekKey(new Date(toUtc(day) + 12 * 3_600_000));
  return current.done.filter((d) => weekKey(new Date(toUtc(d) + 12 * 3_600_000)) === week).length;
}

export const postedFor = (week: string) => current.posted?.[week] ?? 0;

export function markPosted(week: string, count: number) {
  write({ ...current, posted: { ...(current.posted ?? {}), [week]: count } });
}

export const everDone = () => current.done.length > 0;
