// Wissensfächer (z. B. Biologie): selbst geschriebene Frage-Antwort-Karten, gruppiert nach den
// "Ich kann …"-Punkten der Checkliste. Karteikasten pro Karte: "wis:<kartenId>".
// WICHTIG: Kartennummern ergeben sich aus der Reihenfolge – neue Karten nur HINTEN anhängen,
// sonst verrutscht der Lernstand.
import { shuffle } from "./srs";

export type FigId = "wurm_quer" | "wurm_laengs" | "insekt";
export type WisCard = { id: string; q: string; a: string; fig?: { id: FigId; n: number } };
export type WisGroup = { id: string; can: string; cards: WisCard[] };
export type WisTopic = { id: string; subject: string; name: string; groups: WisGroup[] };

/** Abbildungen zum Beschriften: Nummer → Begriff (Nummer = Position + 1). */
export const FIGURES: Record<FigId, { title: string; labels: string[] }> = {
  wurm_quer: {
    title: "Querschnitt durch einen Regenwurm",
    labels: ["Haut (mit Schleim)", "Ringmuskulatur", "Längsmuskulatur", "Leibeshöhle (mit Flüssigkeit)", "Darm", "Rückengefäß", "Bauchgefäß", "Bauchmark", "Borste"],
  },
  wurm_laengs: {
    title: "Längsschnitt durch das Vorderende eines Regenwurms",
    labels: ["Mund", "Gehirn", "Schlund", "Herzen (Ringgefäße)", "Kropf", "Muskelmagen", "Darm", "Rückengefäß", "Bauchgefäß", "Bauchmark", "Scheidewand (Querwand)"],
  },
  insekt: {
    title: "Äußerer Körperbau eines Insekts",
    labels: ["Fühler", "Facettenauge", "Kopf", "Brust", "Hinterleib", "Vorderflügel", "Hinterflügel", "Bein", "Mundwerkzeuge"],
  },
};

type Q = [string, string];
const group = (topic: string, id: string, can: string, qs: Q[], figs: FigId[] = []): WisGroup => ({
  id, can,
  cards: [
    ...qs.map(([q, a], i) => ({ id: `${topic}.${id}.${i + 1}`, q, a })),
    ...figs.flatMap((f) => FIGURES[f].labels.map((a, i) => ({ id: `${topic}.${id}.${f}${i + 1}`, q: `Was ist Nummer ${i + 1}?`, a, fig: { id: f, n: i + 1 } }))),
  ],
});

export const WIS_TOPICS: WisTopic[] = [
  {
    id: "wurm", subject: "Biologie", name: "Würmer (Regenwurm)",
    groups: [
      group("wurm", "bau", "den inneren und äußeren Körperbau beschreiben", [
        ["Woraus besteht der Körper des Regenwurms von außen gesehen?", "Aus vielen gleichen Ringen, den Segmenten (über 100)."],
        ["Wie heißt die verdickte, hellere Stelle im vorderen Teil des Regenwurms?", "Gürtel (Clitellum). Er ist wichtig für die Fortpflanzung."],
        ["Woran erkennst du beim Regenwurm vorne und hinten?", "Der Gürtel liegt näher am Vorderende. Vorne ist der Mund, hinten der After."],
        ["Wie viele Borsten hat jedes Segment?", "8 Borsten (4 Borstenpaare), an der Bauchseite und an den Seiten."],
        ["Wie atmet der Regenwurm?", "Durch die Haut (Hautatmung)."],
        ["Warum muss die Haut des Regenwurms immer feucht sein?", "Nur durch feuchte Haut kann er Sauerstoff aufnehmen. Schleim hält sie feucht."],
        ["Was für ein Blutgefäßsystem hat der Regenwurm?", "Ein geschlossenes: Das Blut fließt immer in Adern (Blutgefäßen)."],
        ["Wie heißen die zwei großen Längsadern des Regenwurms?", "Rückengefäß (oben) und Bauchgefäß (unten)."],
        ["Was sind die „Herzen“ des Regenwurms?", "5 Paar pumpende Ringgefäße vorne, die Rückengefäß und Bauchgefäß verbinden."],
        ["Was für ein Nervensystem hat der Regenwurm?", "Ein Strickleiternervensystem: Bauchmark mit einem Nervenknoten in jedem Segment, vorne ein kleines Gehirn."],
        ["Wo liegt das Bauchmark des Regenwurms?", "Auf der Bauchseite, unter dem Darm."],
        ["Nenne die Teile des Verdauungskanals von vorne nach hinten.", "Mund – Schlund – Speiseröhre – Kropf – Muskelmagen – Darm – After."],
        ["Hat der Regenwurm Augen?", "Nein. Er hat aber Lichtsinneszellen in der Haut, vor allem vorne und hinten."],
        ["Was trennt die Segmente im Inneren voneinander?", "Scheidewände (Querwände). Dazwischen liegt die Leibeshöhle mit Flüssigkeit."],
        ["Ist der Regenwurm Männchen oder Weibchen?", "Beides: Er ist ein Zwitter. Zur Paarung braucht er trotzdem einen Partner."],
      ]),
      group("wurm", "bew", "erklären, wie sie sich fortbewegen", [
        ["Wie heißt die Hülle aus Haut und Muskeln beim Regenwurm?", "Hautmuskelschlauch."],
        ["Welche zwei Muskelschichten hat der Regenwurm?", "Außen Ringmuskeln, innen Längsmuskeln."],
        ["Was passiert, wenn sich die Ringmuskeln zusammenziehen?", "Die Segmente werden lang und dünn. Der Wurm streckt sich nach vorne."],
        ["Was passiert, wenn sich die Längsmuskeln zusammenziehen?", "Die Segmente werden kurz und dick. Das hintere Ende wird nachgezogen."],
        ["Wozu braucht der Regenwurm seine Borsten beim Kriechen?", "Sie verankern ihn im Boden, damit er nicht zurückrutscht."],
        ["Der Regenwurm hat keine Knochen. Was gibt ihm trotzdem Halt?", "Die Flüssigkeit in der Leibeshöhle (Hydroskelett). Sie lässt sich nicht zusammendrücken."],
        ["Ring- und Längsmuskeln sind Gegenspieler. Was heißt das?", "Sie arbeiten abwechselnd: Zieht sich der eine zusammen, wird der andere gedehnt."],
        ["Warum kommt ein Regenwurm auf einer Glasplatte kaum voran?", "Die Borsten finden auf dem glatten Glas keinen Halt."],
        ["Wie läuft die Bewegung über den Körper des Regenwurms?", "Wellenförmig von vorne nach hinten: dünne und dicke Abschnitte wechseln sich ab."],
      ]),
      group("wurm", "bild", "Abbildungen vom Längs- und Querschnitt beschriften", [
        ["Was liegt im Querschnitt oben über dem Darm?", "Das Rückengefäß."],
        ["Was liegt im Querschnitt ganz unten unter dem Darm?", "Das Bauchmark (darüber das Bauchgefäß)."],
        ["Welche Schicht liegt beim Hautmuskelschlauch direkt unter der Haut?", "Die Ringmuskulatur (danach kommt die Längsmuskulatur)."],
        ["Was liegt im Längsschnitt direkt vor dem Darm?", "Der Muskelmagen (davor der Kropf)."],
      ], ["wurm_quer", "wurm_laengs"]),
      group("wurm", "ern", "beschreiben, wie sich Regenwürmer ernähren", [
        ["Wovon ernährt sich der Regenwurm?", "Von abgestorbenen Pflanzenteilen (z. B. Laub) und von Erde mit winzigen Lebewesen darin."],
        ["Wie kommt der Regenwurm an Blätter?", "Er zieht sie nachts in seine Wohnröhre und lässt sie dort vermodern."],
        ["Hat der Regenwurm Zähne?", "Nein. Er nimmt die Nahrung mit dem muskulösen Schlund auf."],
        ["Wozu dient der Muskelmagen?", "Er zerreibt die Nahrung mit Hilfe von kleinen Sandkörnchen."],
        ["Wozu dient der Kropf?", "Dort wird die Nahrung gespeichert und eingeweicht."],
        ["Was sind die kleinen Kothäufchen des Regenwurms?", "Wurmhumus: sehr fruchtbare Erde."],
        ["Warum ist der Regenwurm nützlich für den Boden?", "Er lockert und durchlüftet den Boden, mischt ihn und macht Humus. Wasser versickert besser."],
      ]),
    ],
  },
  {
    id: "insekt", subject: "Biologie", name: "Insekten",
    groups: [
      group("insekt", "merk", "Merkmale der Insekten aufzählen", [
        ["Aus welchen drei Abschnitten besteht der Körper eines Insekts?", "Kopf, Brust und Hinterleib."],
        ["Wie viele Beine haben Insekten und wo sitzen sie?", "6 Beine (3 Paar), alle an der Brust."],
        ["Wie viele Flügel haben die meisten Insekten und wo sitzen sie?", "2 Flügelpaare, an der Brust."],
        ["Woraus besteht der Panzer (das Außenskelett) der Insekten?", "Aus Chitin."],
        ["Warum müssen sich Insekten häuten?", "Der harte Chitinpanzer wächst nicht mit."],
        ["Wie viele Fühler haben Insekten und wozu dienen sie?", "1 Paar Fühler am Kopf, zum Tasten und Riechen."],
        ["Woher kommt der Name „Kerbtiere“?", "Von den Einkerbungen zwischen den Körperabschnitten."],
        ["Ist eine Spinne ein Insekt? Begründe.", "Nein: Sie hat 8 Beine, nur 2 Körperabschnitte und keine Fühler."],
        ["Zu welcher großen Tiergruppe gehören die Insekten?", "Zu den Gliederfüßern (wirbellose Tiere mit gegliederten Beinen)."],
      ]),
      group("insekt", "bau", "den äußeren Körperbau der Insekten beschriften", [
        ["Wie ist ein Facettenauge aufgebaut?", "Aus vielen kleinen Einzelaugen. Zusammen ergeben sie ein Mosaikbild."],
        ["Aus welchen Teilen besteht ein Insektenbein?", "Hüfte, Schenkelring, Schenkel, Schiene und Fuß (mit Krallen)."],
        ["Welche Mundwerkzeuge hat ein Käfer?", "Beißend-kauende Mundwerkzeuge."],
        ["Welche Mundwerkzeuge hat ein Schmetterling?", "Einen Saugrüssel (saugend)."],
        ["Welche Mundwerkzeuge hat eine Stechmücke?", "Stechend-saugende Mundwerkzeuge."],
        ["Welche Mundwerkzeuge hat eine Stubenfliege?", "Leckend-saugende Mundwerkzeuge (Tupfrüssel)."],
      ], ["insekt"]),
      group("insekt", "org", "Besonderheiten von Blut-, Atmungs- und Nervensystem der Insekten beschreiben", [
        ["Wie atmen Insekten?", "Durch Tracheen: fein verzweigte Luftröhren, die den Sauerstoff direkt zu den Organen bringen."],
        ["Wo strömt bei Insekten die Luft in den Körper?", "Durch Atemlöcher (Stigmen) an den Seiten von Brust und Hinterleib."],
        ["Was für ein Blutgefäßsystem haben Insekten?", "Ein offenes: Das Blut fließt frei in der Leibeshöhle und umspült die Organe."],
        ["Wo liegt das Herz eines Insekts und wie sieht es aus?", "Auf der Rückenseite im Hinterleib. Es ist ein Röhrenherz und pumpt das Blut nach vorne."],
        ["Warum muss das Blut der Insekten kaum Sauerstoff transportieren?", "Den Sauerstoff bringen die Tracheen. Das Blut transportiert vor allem Nährstoffe."],
        ["Was für ein Nervensystem haben Insekten?", "Ein Strickleiternervensystem auf der Bauchseite, mit Gehirn im Kopf."],
        ["Wo liegen bei Insekten Herz und Bauchmark – und wie ist es beim Menschen?", "Insekt: Herz am Rücken, Nervenstrang am Bauch. Beim Menschen ist es umgekehrt."],
        ["Regenwurm und Insekt: Wer hat ein offenes, wer ein geschlossenes Blutgefäßsystem?", "Regenwurm: geschlossen. Insekt: offen."],
      ]),
      group("insekt", "mehl", "die Entwicklung von Mehlkäfern beschreiben", [
        ["Nenne die Entwicklungsstadien des Mehlkäfers in der richtigen Reihenfolge.", "Ei – Larve – Puppe – Käfer."],
        ["Wie heißt die Larve des Mehlkäfers?", "Mehlwurm."],
        ["Was macht die Larve des Mehlkäfers?", "Sie frisst viel, wächst und häutet sich mehrmals."],
        ["Was passiert im Puppenstadium?", "Die Puppe frisst nicht und bewegt sich kaum. Innen wird der Körper zum Käfer umgebaut."],
        ["Wie heißt eine Entwicklung mit Puppenstadium?", "Vollständige Verwandlung (Metamorphose)."],
        ["Was ist eine unvollständige Verwandlung? Nenne ein Beispiel.", "Entwicklung ohne Puppe: Die Larve sieht dem fertigen Tier schon ähnlich, z. B. bei der Heuschrecke."],
        ["Nenne Insekten mit vollständiger Verwandlung.", "z. B. Käfer, Schmetterling, Biene, Fliege."],
        ["Wo leben Mehlkäfer?", "In Mehl, Getreide und anderen Vorräten (Vorratsschädling)."],
        ["Wie heißt das fertig entwickelte Insekt?", "Imago (das erwachsene Tier)."],
      ]),
    ],
  },
];

export const WIS_SUBJECTS = [...new Set(WIS_TOPICS.map((t) => t.subject))];
export const wisKey = (cardId: string) => `wis:${cardId}`;
export const wisTopicById = (id: string) => WIS_TOPICS.find((t) => t.id === id);
export const wisCards = (topicIds: string[]): WisCard[] => WIS_TOPICS.filter((t) => topicIds.includes(t.id)).flatMap((t) => t.groups.flatMap((g) => g.cards));
const ALL = new Map(WIS_TOPICS.flatMap((t) => t.groups.flatMap((g) => g.cards.map((c) => [c.id, { card: c, group: g, topic: t }] as const))));
export const wisCardById = (id: string) => ALL.get(id);

/** Auswahl-Antworten: richtige plus drei andere – bei Abbildungen aus derselben Abbildung, sonst aus demselben Thema. */
export function wisOptions(card: WisCard): string[] {
  const info = ALL.get(card.id);
  const pool = card.fig
    ? FIGURES[card.fig.id].labels
    : (info ? info.topic.groups.flatMap((g) => g.cards).filter((c) => !c.fig).map((c) => c.a) : []);
  const others = shuffle([...new Set(pool.filter((a) => a !== card.a))]).slice(0, 3);
  return shuffle([card.a, ...others]);
}
