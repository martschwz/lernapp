// Wissensfächer (z. B. Biologie): selbst geschriebene Frage-Antwort-Karten, gruppiert nach den
// "Ich kann …"-Punkten der Checkliste. Karteikasten pro Karte: "wis:<kartenId>".
// WICHTIG: Kartennummern ergeben sich aus der Reihenfolge – neue Karten nur HINTEN anhängen,
// sonst verrutscht der Lernstand.
import { shuffle } from "./srs";

export type FigId = "regenwurm_quer" | "regenwurm_laengs" | "biene" | "wasserkreislauf";
export type WisCard = { id: string; q: string; a: string; wrong?: string[]; fig?: { id: FigId; n: number } };
export type WisGroup = { id: string; can: string; cards: WisCard[] };
/** grades = [von, bis] Klassenstufe, für die das Thema angezeigt wird. */
export type WisTopic = { id: string; subject: string; name: string; grades: [number, number]; groups: WisGroup[] };

/** Abbildungen zum Beschriften: Nummer → Begriff (Nummer = Position + 1). */
export const FIGURES: Record<FigId, { title: string; labels: string[] }> = {
  // Bilder in src/assets/bio (von der Familie geliefert), Nummern wie im Bild
  regenwurm_quer: {
    title: "Querschnitt durch einen Regenwurm",
    labels: ["Haut (mit Schleim)", "Ringmuskulatur", "Längsmuskulatur", "Borsten", "Leibeshöhle (mit Flüssigkeit)", "Rückengefäß", "Darm", "Ausscheidungsorgan (Niere)", "Bauchgefäß", "Bauchmark"],
  },
  regenwurm_laengs: {
    title: "Längsschnitt durch das Vorderende eines Regenwurms",
    labels: ["Mund", "Gehirn", "Schlund", "Speiseröhre", "Herzen (Ringgefäße)", "Samenblasen (Fortpflanzung)", "Kropf", "Muskelmagen", "Darm", "Rückengefäß", "Bauchgefäß", "Bauchmark"],
  },
  biene: {
    title: "Äußerer Körperbau eines Insekts (Honigbiene)",
    labels: ["Fühler", "Facettenauge", "Mundwerkzeuge (Rüssel)", "Kopf", "Brust", "Hinterleib", "Vorderbein", "Mittelbein", "Hinterbein", "Vorderflügel", "Hinterflügel", "Stachel"],
  },
  wasserkreislauf: {
    title: "Der Wasserkreislauf",
    labels: ["Sonne", "Verdunstung", "Wolke", "Niederschlag (Regen)", "Fluss", "Meer"],
  },
};

/** Frage, Antwort, optional drei falsche Antworten für die Auswahl (sonst aus ähnlichen Fragen). */
type Q = [string, string, string[]?];
const group = (topic: string, id: string, can: string, qs: Q[], figs: FigId[] = []): WisGroup => ({
  id, can,
  cards: [
    ...qs.map(([q, a, wrong], i) => ({ id: `${topic}.${id}.${i + 1}`, q, a, ...(wrong ? { wrong } : {}) })),
    ...figs.flatMap((f) => FIGURES[f].labels.map((a, i) => ({ id: `${topic}.${id}.${f}${i + 1}`, q: `Was ist Nummer ${i + 1}?`, a, fig: { id: f, n: i + 1 } }))),
  ],
});

export const WIS_TOPICS: WisTopic[] = [
  {
    id: "wurm", subject: "Biologie", name: "Würmer (Regenwurm)", grades: [5, 13],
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
      ], ["regenwurm_quer", "regenwurm_laengs"]),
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
    id: "insekt", subject: "Biologie", name: "Insekten", grades: [5, 13],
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
      ], ["biene"]),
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

// Sachunterricht Klasse 3: kurze, kindgerechte Antworten (werden auch als Auswahl gezeigt)
WIS_TOPICS.push({
  id: "wetter", subject: "Sachunterricht", name: "Wetter", grades: [1, 4],
  groups: [
    group("wetter", "allg", "Allgemeines zum Wetter", [
      ["Was ist Wetter?", "Wie es draußen gerade ist: warm oder kalt, sonnig, windig oder regnerisch.", ["Wie das Klima auf der ganzen Welt in vielen Jahren ist.", "Wie warm das Wasser im Meer gerade ist.", "Wie hoch die Wolken am Himmel fliegen."]],
      ["Welche vier Dinge machen das Wetter?", "Sonne, Luft, Wasser und Wind.", ["Sonne, Mond, Sterne und Wolken.", "Regen, Schnee, Hagel und Nebel.", "Sonne, Erde, Bäume und Berge."]],
      ["Ist das Wetter überall gleich?", "Nein. Es ist an jedem Ort und zu jeder Zeit anders.", ["Ja. Auf der ganzen Welt ist immer das gleiche Wetter.", "Ja, aber nur im Sommer.", "Nein, aber nur in den Bergen ist es anders."]],
      ["Wie heißt das Gerät, mit dem man die Temperatur misst?", "Thermometer.", ["Barometer.", "Windfahne.", "Regenmesser."]],
      ["In welcher Einheit misst man die Temperatur?", "In Grad Celsius (°C).", ["In Metern (m).", "In Kilogramm (kg).", "In Litern (l)."]],
      ["Bei wie viel Grad gefriert Wasser zu Eis?", "Bei 0 °C.", ["Bei 10 °C.", "Bei 100 °C.", "Bei 4 °C."]],
    ]),
    group("wetter", "jahr", "Welche Jahreszeiten gibt es?", [
      ["Welche vier Jahreszeiten gibt es?", "Frühling, Sommer, Herbst und Winter.", ["Januar, April, Juli und Oktober.", "Morgen, Mittag, Abend und Nacht.", "Frühling, Sommer, Ferien und Winter."]],
      ["In welcher Jahreszeit sind die Tage am längsten und am wärmsten?", "Im Sommer.", ["Im Winter.", "Im Herbst.", "Im Frühling."]],
      ["In welcher Jahreszeit sind die Tage am kürzesten und am kältesten?", "Im Winter.", ["Im Sommer.", "Im Herbst.", "Im Frühling."]],
      ["In welcher Jahreszeit fallen die Blätter von den Bäumen?", "Im Herbst.", ["Im Frühling.", "Im Sommer.", "Im Winter."]],
      ["In welcher Jahreszeit fangen die Pflanzen wieder an zu wachsen und zu blühen?", "Im Frühling.", ["Im Herbst.", "Im Winter.", "Im Sommer."]],
      ["Welche Jahreszeit kommt nach dem Winter?", "Der Frühling.", ["Der Sommer.", "Der Herbst.", "Wieder der Winter."]],
    ]),
    group("wetter", "phaen", "Welche Wetterphänomene kennst du?", [
      ["Nenne Wetterphänomene.", "Sonne, Regen, Wind, Temperatur, Wolken, Nebel, Schnee, Hagel, Gewitter.", ["Sonne, Mond, Sterne, Planeten, Kometen.", "Berge, Flüsse, Seen, Wälder, Wiesen.", "Thermometer, Regenmesser, Windfahne, Barometer."]],
      ["Was ist Nebel?", "Eine Wolke ganz unten am Boden.", ["Rauch von einem Feuer.", "Eine Wolke ganz oben am Himmel.", "Schnee, der in der Luft schwebt."]],
      ["Womit misst man, wie viel Regen gefallen ist?", "Mit einem Regenmesser.", ["Mit einem Thermometer.", "Mit einer Windfahne.", "Mit einem Lineal am Fenster."]],
      ["Womit sieht man, woher der Wind kommt?", "Mit einer Windfahne (oder einem Windsack).", ["Mit einem Thermometer.", "Mit einem Regenmesser.", "Mit einem Kompass."]],
      ["Was ist Hagel?", "Kleine Eiskörner, die aus Gewitterwolken fallen.", ["Ganz feiner Regen mit winzigen Tropfen.", "Schneeflocken, die schnell schmelzen.", "Kleine Steine, die der Wind herumweht."]],
    ]),
    group("wetter", "sonne", "Alle Infos zur Sonne", [
      ["Was ist die Sonne?", "Ein riesiger, glühend heißer Stern.", ["Ein riesiger Planet aus Feuer.", "Ein großer, heller Mond.", "Eine riesige Lampe im Weltall."]],
      ["Was schenkt uns die Sonne?", "Licht und Wärme.", ["Regen und Wind.", "Wolken und Schnee.", "Luft und Wasser."]],
      ["Warum brauchen wir die Sonne?", "Ohne Sonne gäbe es kein Leben: Pflanzen, Tiere und Menschen brauchen ihr Licht und ihre Wärme.", ["Nur damit es im Sommer warm ist. Pflanzen brauchen sie nicht.", "Damit es regnet und Wolken entstehen. Licht ist nicht wichtig.", "Eigentlich gar nicht: Pflanzen wachsen auch im Dunkeln gut."]],
      ["In welcher Himmelsrichtung geht die Sonne auf?", "Im Osten.", ["Im Westen.", "Im Norden.", "Im Süden."]],
      ["In welcher Himmelsrichtung geht die Sonne unter?", "Im Westen.", ["Im Osten.", "Im Norden.", "Im Süden."]],
      ["Wo steht die Sonne am Mittag?", "Im Süden.", ["Im Norden.", "Im Osten.", "Im Westen."]],
      ["Warum gibt es Tag und Nacht?", "Die Erde dreht sich einmal am Tag um sich selbst. Die Seite zur Sonne hat Tag.", ["Die Sonne geht abends aus und morgens wieder an.", "Die Erde dreht sich einmal im Jahr um die Sonne.", "Abends schieben sich Wolken vor die Sonne."]],
      ["Wie lange braucht die Erde einmal um die Sonne herum?", "Ein Jahr.", ["Einen Tag.", "Einen Monat.", "Eine Woche."]],
      ["Warum darf man nie direkt in die Sonne schauen?", "Das grelle Licht schadet den Augen.", ["Davon bekommt man Sommersprossen.", "Davon bekommt man Schnupfen.", "Die Sonne könnte sonst ausgehen."]],
      ["Wie schützt du dich im Sommer vor der Sonne?", "Sonnencreme, Sonnenhut, Sonnenbrille, im Schatten bleiben.", ["Dicke Jacke, Mütze und Handschuhe anziehen.", "Viel in der prallen Sonne spielen.", "Gar nicht, Sonne ist immer gesund."]],
    ]),
    group("wetter", "wind", "Was ist Wind und wie entsteht er?", [
      ["Was ist Wind?", "Luft, die sich bewegt.", ["Wasser, das sich bewegt.", "Wolken, die schnell fliegen.", "Luft, die ganz still steht."]],
      ["Wie entsteht Wind?", "Die Sonne erwärmt die Luft. Warme Luft steigt nach oben, kalte Luft strömt nach. So entsteht Wind.", ["Die Bäume bewegen ihre Äste und machen so den Wind.", "Die Wolken pusten den Wind auf die Erde.", "Das Meer macht Wellen, und die Wellen machen den Wind."]],
      ["Steigt warme Luft nach oben oder sinkt sie nach unten?", "Sie steigt nach oben.", ["Sie sinkt nach unten.", "Sie bleibt immer gleich hoch.", "Sie fließt in die Erde."]],
      ["Wie heißt ein sehr starker Wind?", "Sturm (noch stärker: Orkan).", ["Brise (noch stärker: Lüftchen).", "Nebel (noch stärker: Dunst).", "Hagel (noch stärker: Graupel)."]],
      ["Wie heißt ein leichter, angenehmer Wind?", "Brise.", ["Orkan.", "Sturm.", "Gewitter."]],
      ["Der Wind kommt aus dem Westen. Wie heißt er?", "Westwind.", ["Ostwind.", "Nordwind.", "Südwind."]],
    ]),
    group("wetter", "wolke", "Was sind Wolken und wie entstehen sie? Was ist der Wasserkreislauf?", [
      ["Woraus bestehen Wolken?", "Aus ganz vielen winzigen Wassertröpfchen (oder Eiskristallen).", ["Aus Watte und Staub.", "Aus Rauch von Fabriken.", "Aus ganz viel Luft ohne Wasser."]],
      ["Wie entstehen Wolken?", "Die Sonne erwärmt Wasser, es verdunstet. Der Wasserdampf steigt auf, kühlt oben ab und wird zu winzigen Tröpfchen.", ["Der Wind bläst Staub in den Himmel. Der Staub wird zu Wolken.", "Wasser wird kalt und gefriert sofort zu großen Eisblöcken.", "Rauch von Fabriken steigt auf und wird zu Wolken."]],
      ["Was passiert beim Verdunsten?", "Wasser wird zu unsichtbarem Wasserdampf und steigt in die Luft.", ["Wasser wird zu Eis und fällt herunter.", "Wasser versickert im Boden.", "Wasserdampf wird wieder zu flüssigem Wasser."]],
      ["Warum regnet es aus einer Wolke?", "Die Tröpfchen werden größer und schwerer, bis sie herunterfallen.", ["Die Wolke wird vom Wind kaputt gemacht.", "Die Sonne drückt das Wasser aus der Wolke.", "Die Wolke stößt an einen Berg und platzt."]],
      ["Was ist der Wasserkreislauf?", "Wasser verdunstet, wird zu Wolken, fällt als Regen und fließt zurück ins Meer. Dann beginnt alles von vorne.", ["Wasser fließt im Kreis durch einen Fluss.", "Wasser verdunstet und ist danach für immer weg.", "Regen fällt nur ins Meer und bleibt dort."]],
      ["Wohin fließt das Regenwasser?", "In Bäche, Flüsse und ins Meer, oder es versickert im Boden.", ["Es bleibt für immer auf der Straße liegen.", "Es fließt zurück in die Wolken.", "Es verschwindet einfach in der Luft."]],
    ], ["wasserkreislauf"]),
    group("wetter", "nied", "Was ist Niederschlag und welche Arten gibt es?", [
      ["Was ist Niederschlag?", "Wasser, das aus den Wolken auf die Erde fällt.", ["Wasser, das von der Erde in den Himmel steigt.", "Wind, der von oben nach unten weht.", "Ein Schlag bei einem Gewitter."]],
      ["Welche Niederschlagsarten gibt es?", "Regen, Nieselregen, Schnee, Hagel und Graupel.", ["Wind, Sturm, Orkan und Brise.", "Sonne, Wolken, Nebel und Wind.", "Blitz, Donner, Sturm und Regenbogen."]],
      ["Wann fällt Schnee statt Regen?", "Wenn es so kalt ist, dass das Wasser zu Eiskristallen gefriert.", ["Wenn es sehr warm ist.", "Wenn die Sonne scheint.", "Wenn es sehr windig ist."]],
      ["Woraus besteht Schnee?", "Aus vielen kleinen Eiskristallen (Schneeflocken).", ["Aus kleinen weißen Steinchen.", "Aus gefrorener Luft.", "Aus Watte."]],
      ["Was ist Nieselregen?", "Ganz feiner Regen mit winzigen Tropfen.", ["Regen mit dicken, schweren Tropfen.", "Regen, der zu Eis gefroren ist.", "Regen, der nur nachts fällt."]],
    ]),
    group("wetter", "gew", "Was ist ein Gewitter? Was ist gefährlich, was darf man nicht tun?", [
      ["Was ist ein Gewitter?", "Ein Unwetter mit Blitz und Donner, oft mit Starkregen, Hagel und Sturm.", ["Ein leichter, warmer Sommerregen.", "Ein dichter Nebel am Morgen.", "Ein starker Schneefall im Winter."]],
      ["Was ist ein Blitz?", "Ein riesiger elektrischer Funke zwischen Wolke und Erde.", ["Ein Sonnenstrahl, der durch die Wolken kommt.", "Ein Stern, der vom Himmel fällt.", "Ein Lichtstrahl von einem Flugzeug."]],
      ["Was ist der Donner?", "Der laute Knall, den der Blitz macht.", ["Das Geräusch, wenn Wolken zusammenstoßen.", "Das Geräusch von starkem Regen.", "Das Geräusch von Wind in den Bäumen."]],
      ["Was ist an einem Gewitter gefährlich?", "Der Blitz kann einschlagen. Bäume und Äste können umstürzen.", ["Der Donner kann die Ohren kaputt machen.", "Gar nichts, Gewitter sind harmlos.", "Die Wolken können herunterfallen."]],
      ["Darfst du dich bei Gewitter unter einen Baum stellen?", "Nein! Der Blitz schlägt oft in hohe Bäume ein.", ["Ja! Unter einem Baum bleibst du trocken und sicher.", "Ja, aber nur unter einem großen Baum.", "Ja, wenn der Baum ganz allein steht."]],
      ["Darfst du bei Gewitter baden oder schwimmen?", "Nein! Sofort aus dem Wasser gehen.", ["Ja, im Wasser bist du sicher.", "Ja, wenn du schnell schwimmst.", "Ja, aber nur im See, nicht im Meer."]],
      ["Wo bist du bei Gewitter sicher?", "In einem Haus oder in einem Auto.", ["Unter einem hohen Baum.", "Auf einem freien Feld.", "Im Schwimmbad im Freien."]],
      ["Was machst du, wenn du draußen vom Gewitter überrascht wirst?", "In die Hocke gehen, Füße eng zusammen, weg von Bäumen, Wasser und Metall.", ["Unter den höchsten Baum stellen und abwarten.", "Einen Regenschirm aufspannen und hochhalten.", "Schnell auf einen Hügel laufen, damit man dich sieht."]],
      ["Wie merkst du, wie weit das Gewitter weg ist?", "Sekunden zwischen Blitz und Donner zählen. Je kürzer, desto näher ist das Gewitter.", ["Man zählt die Blitze. Je mehr Blitze, desto weiter weg.", "Man schaut, wie dunkel die Wolken sind.", "Man misst die Temperatur mit dem Thermometer."]],
    ]),
    group("wetter", "regenb", "Wie entsteht ein Regenbogen?", [
      ["Wann siehst du einen Regenbogen?", "Wenn die Sonne scheint und es gleichzeitig regnet.", ["Wenn es nachts regnet.", "Wenn es schneit und windig ist.", "Wenn dichter Nebel ist."]],
      ["Wo muss die Sonne sein, damit du den Regenbogen siehst?", "Hinter dir: Die Sonne im Rücken, der Regen vor dir.", ["Vor dir: Du schaust direkt in die Sonne.", "Genau über dir am Mittag.", "Die Sonne muss hinter den Wolken versteckt sein."]],
      ["Wie entsteht ein Regenbogen?", "Das Sonnenlicht scheint durch die Regentropfen und wird in seine Farben zerlegt.", ["Die Wolken sind bunt angemalt.", "Der Wind wirbelt bunten Staub auf.", "Das Licht vom Mond spiegelt sich im Meer."]],
      ["Welche Farben hat der Regenbogen?", "Rot, Orange, Gelb, Grün, Blau und Violett.", ["Schwarz, Weiß, Grau und Braun.", "Rot, Rosa, Weiß und Gold.", "Nur Blau und Grün."]],
      ["Welche Farbe ist beim Regenbogen ganz außen (oben)?", "Rot.", ["Violett.", "Grün.", "Blau."]],
    ]),
    group("wetter", "bericht", "Wetterbericht und Meteorologe", [
      ["Warum wollen wir vorher wissen, wie das Wetter wird?", "Damit wir die richtige Kleidung anziehen und Ausflüge planen können.", ["Damit wir das Wetter ändern können.", "Damit die Sonne länger scheint.", "Das ist gar nicht wichtig."]],
      ["Für wen ist der Wetterbericht besonders wichtig?", "z. B. für Bauern, Piloten, Seeleute und die Feuerwehr.", ["z. B. für Bäcker, Friseure und Verkäufer.", "Für niemanden, nur für Kinder.", "Nur für Leute, die im Haus bleiben."]],
      ["Was ist ein Wetterbericht?", "Eine Vorhersage, wie das Wetter in den nächsten Tagen wird.", ["Ein Bericht, wie das Wetter vor 100 Jahren war.", "Eine Geschichte über das Wetter in einem Märchen.", "Eine Liste mit allen Wolken der Welt."]],
      ["Worüber informiert uns der Wetterbericht?", "Über Temperatur, Sonne und Wolken, Regen oder Schnee, Wind und Unwetter.", ["Über Fußballergebnisse und Nachrichten.", "Über das Fernsehprogramm.", "Über Preise im Supermarkt."]],
      ["Wo findest du den Wetterbericht?", "Im Fernsehen, im Radio, in der Zeitung, im Internet oder in einer App.", ["Nur in Büchern in der Bücherei.", "Nur auf Plakaten an der Straße.", "Nur im Kalender an der Wand."]],
      ["Was ist ein Meteorologe?", "Ein Wetterforscher. Er beobachtet und misst das Wetter und sagt es vorher.", ["Ein Forscher, der Sterne und Planeten beobachtet.", "Ein Arzt für Wetterkrankheiten.", "Ein Forscher, der Steine aus dem Weltall sammelt."]],
      ["Womit sammeln Meteorologen Daten über das Wetter?", "Mit Wetterstationen, Wetterballons und Wettersatelliten.", ["Mit Fernrohren, Mikroskopen und Lupen.", "Mit Kochtöpfen und Waagen.", "Mit Briefen von Kindern."]],
    ]),
  ],
});

/** Themen, die für eine Klassenstufe passen (0 = Erwachsene: keine). */
export const wisTopicsFor = (grade: number) => WIS_TOPICS.filter((t) => grade >= t.grades[0] && grade <= t.grades[1]);
export const wisSubjectsFor = (grade: number) => [...new Set(wisTopicsFor(grade).map((t) => t.subject))];
export const WIS_SUBJECTS = [...new Set(WIS_TOPICS.map((t) => t.subject))];
export const wisKey = (cardId: string) => `wis:${cardId}`;
export const wisTopicById = (id: string) => WIS_TOPICS.find((t) => t.id === id);
export const wisCards = (topicIds: string[]): WisCard[] => WIS_TOPICS.filter((t) => topicIds.includes(t.id)).flatMap((t) => t.groups.flatMap((g) => g.cards));
const ALL = new Map(WIS_TOPICS.flatMap((t) => t.groups.flatMap((g) => g.cards.map((c) => [c.id, { card: c, group: g, topic: t }] as const))));
export const wisCardById = (id: string) => ALL.get(id);

/** Auswahl-Antworten: richtige plus drei falsche. Reihenfolge der Quellen:
 *  eigene falsche Antworten der Karte → Begriffe derselben Abbildung → Antworten derselben
 *  „Ich kann …“-Gruppe → übrige Antworten des Themas mit ähnlicher Länge (damit man nicht raten kann). */
export function wisOptions(card: WisCard): string[] {
  if (card.wrong?.length) return shuffle([card.a, ...shuffle(card.wrong).slice(0, 3)]);
  const info = ALL.get(card.id);
  if (card.fig) return shuffle([card.a, ...shuffle(FIGURES[card.fig.id].labels.filter((a) => a !== card.a)).slice(0, 3)]);
  const answers = (cs: WisCard[]) => [...new Set(cs.filter((c) => !c.fig && c.a !== card.a).map((c) => c.a))];
  const same = shuffle(answers(info?.group.cards ?? []));
  const rest = answers(info ? info.topic.groups.flatMap((g) => g.cards) : []).filter((a) => !same.includes(a))
    .sort((x, y) => Math.abs(x.length - card.a.length) - Math.abs(y.length - card.a.length)).slice(0, 6);
  return shuffle([card.a, ...[...same.slice(0, 2), ...shuffle(rest)].slice(0, 3)]);
}
