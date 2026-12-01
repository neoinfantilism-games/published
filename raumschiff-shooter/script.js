// Läuft das Spiel gerade?
let spielLaeuft = true;

// Raumschiff und Position
const raumschiff = document.getElementById("raumschiff");
const spielfeld = document.getElementById("spielfeld");
let position = 185; // genau in der Mitte: (450 - 80) / 2

// Das Spielfeld ist 450 breit, das Schiff 80 → weiter rechts als 370 geht nicht
const SPIELFELD_BREITE = 450;
const SCHIFF_BREITE = 80;

// Score und Highscore
let score = 0;
let highscore = 0;
// NEU: Highscore bleibt gespeichert, auch wenn man die Seite schließt
try { highscore = parseInt(localStorage.getItem("raumschiff-highscore")) || 0; } catch (e) {}
document.getElementById("highscore").innerText = highscore;
let highscoreVorher = highscore; // um am Ende "NEUER HIGHSCORE!" zu zeigen

// NEU: Pause (z. B. wenn man auf dem Handy kurz eine andere App öffnet)
let pausiert = false;

// Geschwindigkeit
let geschwindigkeit = 1;

// Welche Tasten gerade gedrückt sind
const gedrückt = {};


// ============================================================
// NEU (Handy): Bühne an den Bildschirm anpassen
// ============================================================
// Innen ist das Spielfeld immer 450 x 500 groß. Wir "zoomen" die ganze
// Bühne nur, damit sie genau auf den Bildschirm passt – wie ein Foto,
// das man größer oder kleiner zieht. So bleibt der restliche Code gleich.
const buehne = document.getElementById("buehne");
let skala = 1;

function bildschirmAnpassen() {
    const breitePasst = window.innerWidth / buehne.offsetWidth;
    const hoehePasst = window.innerHeight / buehne.offsetHeight;

    // Die kleinere Zahl nehmen, damit Breite UND Höhe passen.
    // Auf großen Bildschirmen höchstens 1,5-fach, sonst wird es zu riesig.
    skala = Math.min(breitePasst, hoehePasst, 1.5);
    // translateX(-50%) schiebt die Bühne genau in die Mitte, scale() zoomt sie
    buehne.style.transform = "translateX(-50%) scale(" + skala + ")";
}

bildschirmAnpassen();
window.addEventListener("resize", bildschirmAnpassen);


// ============================================================
// NEU: Weltraum-Hintergrund – jedes Spiel ein anderes von 5 Bildern
// ============================================================
// Die Bilder liegen im Ordner "hintergrund" und heißen bild1.jpg bis bild5.jpg.
// Fehlt ein Bild, sieht man einfach den Sternenhimmel aus style.css.
const ANZAHL_BILDER = 5;
let letztesBild = 0;

function hintergrundWechseln() {
    // Zufallszahl von 1 bis 5 – aber nicht zweimal hintereinander dasselbe Bild
    let nummer = letztesBild;
    while (nummer === letztesBild) {
        nummer = Math.floor(Math.random() * ANZAHL_BILDER) + 1;
    }
    letztesBild = nummer;
    spielfeld.style.setProperty("--bild", "url('hintergrund/bild" + nummer + ".jpg')");
}

hintergrundWechseln();

// Alle Bilder schon vorher laden, damit beim Warp kein schwarzes Loch entsteht
for (let i = 1; i <= ANZAHL_BILDER; i++) {
    new Image().src = "hintergrund/bild" + i + ".jpg";
}


// ============================================================
// NEU: Warp-Effekt bei jeder Geschwindigkeitserhöhung
// ============================================================
// So läuft der Warp ab (insgesamt 2 Sekunden):
//   1. Ein Schleier mit Lichtstreifen wird eingeblendet (CSS-Animation "warp")
//   2. In der Mitte, wenn alles abgedeckt ist, tauschen wir das Bild aus
//   3. Der Schleier wird wieder ausgeblendet – wir sind in einer neuen Gegend
let warpStufe = 1;
const warpAnzeige = document.getElementById("warp-anzeige");

// Zeigt die Warp-Stufe oben an; hüpfen=true lässt die Anzeige kurz hüpfen
function warpAnzeigen(huepfen) {
    document.getElementById("warp-zahl").textContent = warpStufe;
    if (huepfen) {
        warpAnzeige.classList.remove("neu");
        void warpAnzeige.offsetWidth;
        warpAnzeige.classList.add("neu");
    }
}

// NEU: Beim Warp fliegen wir ins Bild hinein:
// erste Sekunde zoomt das alte Bild groß, dann kommt das neue Bild (auch groß)
// und zoomt in der zweiten Sekunde zurück auf normal.
const WARP_ZOOM = 1.35;

// ============================================================
// NEU: Sternenflug – der klassische Demoszene-Effekt (seit dem Amiga)
// ============================================================
// Jeder Stern hat eine Position x, y (von -1 bis 1) und eine Entfernung z (1 = weit weg).
// Bei jedem Bild kommt er näher (z wird kleiner). Auf dem Bildschirm landet er bei
//   Mitte + x / z   →   je näher, desto weiter außen und desto schneller.
// Als Strich gezeichnet sieht das aus wie der Sprung in den Hyperraum.
const warpLeinwand = document.getElementById("warp-sterne");
const pinsel = warpLeinwand.getContext("2d");
const WARP_DAUER = 2000;   // so lange wie die Warp-Animation in style.css
const ANZAHL_STERNE = 220;
const BRENNWEITE = 110;    // wie stark die Sterne nach außen fliegen
let warpSterne = [];

function sternNeu(hinten) {
    return {
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: hinten ? 1 : 0.15 + Math.random() * 0.85
    };
}

function sternenflug() {
    warpSterne = [];
    for (let i = 0; i < ANZAHL_STERNE; i++) warpSterne.push(sternNeu(false));
    const start = performance.now();
    let vorher = start;

    function malen(jetzt) {
        // (Math.max: das allererste Bild kann eine Winzigkeit "vor" dem Start liegen)
        const t = Math.max(0, (jetzt - start) / WARP_DAUER);            // 0 … 1 = Anfang … Ende
        const dt = Math.max(0, Math.min(0.05, (jetzt - vorher) / 1000)); // Sekunden seit dem letzten Bild
        vorher = jetzt;
        pinsel.clearRect(0, 0, 450, 500);
        if (t >= 1) {
            warpLeinwand.style.opacity = 0;
            return;
        }

        // Tempo schwillt an und wieder ab (wie Gas geben und bremsen)
        const welle = Math.sin(Math.PI * t);
        const tempo = Math.pow(welle, 1.5) * 2.4;
        warpLeinwand.style.opacity = Math.min(1, welle * 1.8);

        pinsel.lineCap = "round";
        warpSterne.forEach(function (stern) {
            stern.z = stern.z - tempo * dt;
            if (stern.z <= 0.03) { Object.assign(stern, sternNeu(true)); return; }

            const x = 225 + stern.x / stern.z * BRENNWEITE;
            const y = 250 + stern.y / stern.z * BRENNWEITE;
            if (x < -60 || x > 510 || y < -60 || y > 560) { Object.assign(stern, sternNeu(true)); return; }

            // Der Schweif zeigt, wo der Stern kurz vorher war: je schneller, desto länger
            const zSchweif = Math.min(1, stern.z + 0.02 + tempo * 0.1);
            const sx = 225 + stern.x / zSchweif * BRENNWEITE;
            const sy = 250 + stern.y / zSchweif * BRENNWEITE;

            const hell = Math.min(1, (1 - stern.z) * 1.4);  // nahe Sterne leuchten heller
            pinsel.strokeStyle = "rgba(" + Math.round(170 + 85 * hell) + ", " + Math.round(205 + 50 * hell) + ", 255, " + hell + ")";
            pinsel.lineWidth = 0.6 + hell * 2.6;
            pinsel.beginPath();
            pinsel.moveTo(sx, sy);
            pinsel.lineTo(x, y);
            pinsel.stroke();
        });
        requestAnimationFrame(malen);
    }
    requestAnimationFrame(malen);
}

function warpStarten() {
    warpStufe = warpStufe + 1;
    spielfeld.style.setProperty("--zoom", WARP_ZOOM);
    sternenflug();
    spielfeld.dataset.warp = "WARP " + warpStufe; // dieser Text erscheint kurz in der Mitte
    warpAnzeigen(true);

    // Klasse kurz weg- und wieder dazunehmen, damit die Animation neu startet
    spielfeld.classList.remove("warp");
    void spielfeld.offsetWidth;
    spielfeld.classList.add("warp");

    setTimeout(function () {
        hintergrundWechseln();                          // Bild tauschen, wenn alles abgedeckt ist
        spielfeld.style.setProperty("--zoom", 1);       // neues Bild zoomt von groß auf normal
    }, 1000);
    setTimeout(function () {
        spielfeld.classList.remove("warp");
    }, 2000);
}


// ============================================================
// NEU: Töne
// ============================================================
// Die Töne liegen als WAV im Ordner "toene" (selbst gebaut, Retro-Stil wie sfxr).
// Wer einen Ton austauschen will: auf https://sfxr.me neu machen, gleichen Namen geben,
// alte Datei ersetzen. Fehlt eine Datei, bleibt es an der Stelle einfach still.
const TON_NAMEN = ["laser", "explosion", "herz", "bombe", "warp"];

// Weg 1 (Handy, vor allem iPhone): Web Audio.
// Das Handy erlaubt Töne erst, nachdem man einmal getippt hat. Beim ersten Tippen
// "schalten" wir den Ton frei – danach dürfen ALLE Töne spielen, auch die Explosion,
// die ja nicht direkt durch einen Finger ausgelöst wird.
const AudioKlasse = window.AudioContext || window.webkitAudioContext;
let audio = null;      // das "Mischpult"
const PUFFER = {};     // die fertig geladenen Töne

// Weg 2 (Ersatz): einfache Audio-Elemente. Die braucht man, wenn man das Spiel
// direkt vom Rechner öffnet (Doppelklick auf index.html) – da darf Weg 1 die Dateien nicht laden.
const TOENE = {};
TON_NAMEN.forEach(function (name) {
    const ton = new Audio("toene/" + name + ".wav");
    ton.fehlt = false;
    ton.addEventListener("error", function () { ton.fehlt = true; });
    TOENE[name] = ton;
});

function toeneLaden() {
    TON_NAMEN.forEach(function (name) {
        fetch("toene/" + name + ".wav")
            .then(function (antwort) {
                if (!antwort.ok) throw new Error("fehlt");
                return antwort.arrayBuffer();
            })
            .then(function (daten) {
                return new Promise(function (fertig, fehler) {
                    audio.decodeAudioData(daten, fertig, fehler);
                });
            })
            .then(function (puffer) { PUFFER[name] = puffer; })
            .catch(function () {}); // geht nicht? Dann nimmt tonSpielen Weg 2
    });
}

function tonFreischalten() {
    if (!AudioKlasse) return;
    if (!audio) {
        // iPhone: auch spielen, wenn der Stumm-Schalter an ist (Lautstärke regelt man am Handy)
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
        audio = new AudioKlasse();
        toeneLaden();
    }
    if (audio.state !== "running") audio.resume();
    // Trick fürs iPhone: im Moment der Berührung einen winzigen stummen Ton abspielen
    const stille = audio.createBufferSource();
    stille.buffer = audio.createBuffer(1, 1, 22050);
    stille.connect(audio.destination);
    stille.start(0);
}
["pointerdown", "touchend", "keydown"].forEach(function (art) {
    document.addEventListener(art, tonFreischalten, true);
});

let tonAn = true;
try { tonAn = localStorage.getItem("raumschiff-ton") !== "aus"; } catch (e) {}

function tonSpielen(name) {
    if (!tonAn) return;

    // Weg 1: Web Audio (wenn freigeschaltet und geladen)
    if (audio && audio.state === "running" && PUFFER[name]) {
        const quelle = audio.createBufferSource();
        const lautstaerke = audio.createGain();
        quelle.buffer = PUFFER[name];
        lautstaerke.gain.value = 0.5;
        quelle.connect(lautstaerke);
        lautstaerke.connect(audio.destination);
        quelle.start(0);
        return;
    }

    // Weg 2: Audio-Element kopieren, damit sich schnelle Laser-Töne überlappen dürfen
    const ton = TOENE[name];
    if (!ton || ton.fehlt) return;
    const kopie = ton.cloneNode();
    kopie.volume = 0.5;
    kopie.play().catch(function () {}); // blockiert? Dann eben still
}

const tonKnopf = document.getElementById("ton-knopf");
function tonUmschalten() {
    tonAn = !tonAn;
    tonKnopf.textContent = tonAn ? "🔊" : "🔇";
    try { localStorage.setItem("raumschiff-ton", tonAn ? "an" : "aus"); } catch (e) {}
}
tonKnopf.textContent = tonAn ? "🔊" : "🔇";
tonKnopf.addEventListener("click", tonUmschalten);


// ============================================================
// NEU: Herzen (Leben)
// ============================================================
// Henrys Regel: Man startet bei Warp 1 mit nur 1 Herz.
// Jeder zweite Warp (also jede Minute) schenkt ein Herz dazu – höchstens 3.
// (Vorher gab es 5 Herzen und alle 10 Sekunden ein neues. Das war zu leicht,
// weil man sich fast jeden Fehler sofort wieder zurückholen konnte.)
const HERZ_ALLE_WARPS = 2;
// Jeder Asteroid, der unten durchrutscht, kostet ein Herz. Bei 0 Herzen: Game Over.
const START_LEBEN = 1;
const MAX_LEBEN = 3;
let leben = START_LEBEN;
let verdient = START_LEBEN; // wie viele Herzen man in diesem Spiel schon bekommen hat
const herzen = document.querySelectorAll(".herz");

function lebenDazu() {
    if (leben >= MAX_LEBEN) return;
    leben = leben + 1;
    verdient = Math.max(verdient, leben);
    herzenZeigen();
    // Das neue Herz hüpft kurz, damit man es bemerkt
    const neuesHerz = herzen[leben - 1];
    neuesHerz.classList.remove("neu");
    void neuesHerz.offsetWidth;
    neuesHerz.classList.add("neu");
}

function herzenZeigen() {
    herzen.forEach(function (herz, nummer) {
        // Drei Zustände: voll (rot), verloren (grau), noch nicht verdient (fast unsichtbar)
        herz.classList.toggle("leer", nummer >= leben && nummer < verdient);
        herz.classList.toggle("unverdient", nummer >= verdient);
    });
}

function lebenVerlieren() {
    leben = leben - 1;
    herzenZeigen();
    tonSpielen("herz");

    // Rand blitzt kurz rot
    spielfeld.classList.remove("treffer");
    void spielfeld.offsetWidth;
    spielfeld.classList.add("treffer");

    if (leben <= 0) {
        gameOver();
    }
}

function gameOver() {
    spielLaeuft = false;
    lenkFinger = null;
    uhrenStoppen();

    // Highscore speichern
    const neuerRekord = score > highscoreVorher;
    if (neuerRekord) {
        try { localStorage.setItem("raumschiff-highscore", highscore); } catch (e) {}
    }

    document.getElementById("gameover").style.display = "block";
    document.getElementById("finalscore").innerHTML =
        "Score: " + score + "<br>WARP " + warpStufe + " erreicht" +
        (neuerRekord ? "<br><span class='rekord'>NEUER HIGHSCORE!</span>" : "");
}


// ============================================================
// NEU: Die Bombe
// ============================================================
// Der rote Ring lädt sich ganz langsam von selbst auf – wie in Zeitlupe.
// Schießen hilft dabei nicht. Nach 45 Sekunden ist er voll und pulsiert.
// Dann zündet Antippen des Rings (oder Pfeil nach oben) die Bombe:
// ALLE Asteroiden auf dem Bildschirm explodieren auf einmal.
// Tipp von Leo Level: Wer wartet, bis viele Asteroiden da sind, bekommt mehr Punkte.
const BOMBE_LADEZEIT = 45000; // Millisekunden = 45 Sekunden (vorher 15, dann 35)
let ladung = 0;               // wie viele Millisekunden schon geladen sind
let ladeUhr = null;

const kraftKasten = document.getElementById("kraft");

function kraftZeigen() {
    kraftKasten.style.setProperty("--fuell", (ladung / BOMBE_LADEZEIT * 100) + "%");
    kraftKasten.classList.toggle("voll", ladung >= BOMBE_LADEZEIT);
}

// Wird alle 0,1 Sekunden aufgerufen und füllt den Ring ein kleines Stück
function bombeLaden() {
    if (!spielLaeuft || pausiert || ladung >= BOMBE_LADEZEIT) return;
    ladung = Math.min(BOMBE_LADEZEIT, ladung + 100);
    kraftZeigen();
}

function bombeZuenden() {
    if (!spielLaeuft || pausiert || ladung < BOMBE_LADEZEIT) return;
    ladung = 0;
    kraftZeigen();
    tonSpielen("bombe");

    // Greller Blitz und das Spielfeld wackelt
    spielfeld.classList.remove("bombe");
    void spielfeld.offsetWidth;
    spielfeld.classList.add("bombe");

    // Jeder Asteroid auf dem Bildschirm explodiert und bringt Punkte
    document.querySelectorAll(".asteroid").forEach(function (asteroid) {
        explosionZeigen(asteroid.style.left, asteroid.style.top);
        asteroid.remove();
        punkteDazu();
    });
}

// Antippen des Rings (Finger oder Maus). Der Ring liegt UNTER dem Spielfeld,
// darum kommt er dem Schießen nicht in die Quere.
kraftKasten.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    bombeZuenden();
});

herzenZeigen();
kraftZeigen();


// ============================================================
// Raumschiff bewegen und schießen (für Tastatur UND Finger)
// ============================================================

// Schiff an eine Stelle setzen – aber nie aus dem Spielfeld heraus
function schiffSetzen(neuePosition) {
    const altePosition = position;
    position = Math.max(0, Math.min(SPIELFELD_BREITE - SCHIFF_BREITE, neuePosition));
    raumschiff.style.left = position + "px";
    tiefeZeigen();
    schiffKippen(position - altePosition);
}

// ============================================================
// NEU: Tiefe – Hintergrund bewegt sich gegen die Flugrichtung (Parallaxe)
// ============================================================
// mitte = -1 (ganz links) … 0 (Mitte) … +1 (ganz rechts)
const BILD_WEG = 10;    // so viele Pixel rutscht das NASA-Bild höchstens
const STERNE_WEG = 20;  // die Sterne sind "näher" und rutschen doppelt so weit
function tiefeZeigen() {
    const mitte = (position - 185) / 185;
    spielfeld.style.setProperty("--bild-x", (-mitte * BILD_WEG) + "px");
    spielfeld.style.setProperty("--sterne-x", (-mitte * STERNE_WEG) + "px");
}

// ============================================================
// NEU: Schiff kippt in die Kurve
// ============================================================
// Je schneller das Schiff zur Seite fliegt, desto stärker kippt es (höchstens 25 Grad).
// Hört die Bewegung auf, richtet es sich nach kurzer Zeit wieder gerade.
const schiffBild = document.getElementById("raumschiff-bild");
let geradeUhr = null;
function schiffKippen(strecke) {
    if (strecke === 0) return;
    const kipp = Math.max(-25, Math.min(25, strecke * 4));
    schiffBild.style.setProperty("--kipp", kipp + "deg");
    schiffBild.style.setProperty("--neigung", (kipp / 5) + "deg");
    clearTimeout(geradeUhr);
    geradeUhr = setTimeout(function () {
        schiffBild.style.setProperty("--kipp", "0deg");
        schiffBild.style.setProperty("--neigung", "0deg");
    }, 120);
}

// Einen Laser abfeuern (vorher stand das direkt bei der Leertaste,
// jetzt ist es eine Funktion, damit auch der Finger schießen kann)
function laserSchiessen() {
    if (!spielLaeuft || pausiert) return;

    const laser = document.createElement("div");
    laser.classList.add("laser");
    laser.style.left = (position + 39) + "px";
    laser.style.bottom = "100px";
    spielfeld.appendChild(laser);
    tonSpielen("laser");

    // Luna Look: Schiff blitzt kurz auf, damit man merkt: Schuss ist raus
    raumschiff.classList.add("feuer");
    setTimeout(function () {
        raumschiff.classList.remove("feuer");
    }, 80);

    let laserPosition = 70;
    const intervall = setInterval(function () {
        laserPosition = laserPosition + 30;
        laser.style.bottom = laserPosition + "px";
        kollisionPruefen(laser);

        if (laserPosition > 500 || !laser.parentNode) {
            laser.remove();
            clearInterval(intervall);
        }
    }, 20);
}


// ============================================================
// Tastatur (wie bisher)
// ============================================================
document.addEventListener("keydown", function (taste) {
    // NEU: Nach Game Over startet Enter oder Leertaste ein neues Spiel
    if (!spielLaeuft) {
        if (taste.key === "Enter" || taste.key === " ") {
            taste.preventDefault();
            neustart();
        }
        return;
    }
    // NEU: In der Pause geht es mit irgendeiner Taste weiter
    if (pausiert) {
        weiterspielen();
        return;
    }

    gedrückt[taste.key] = true;

    // Leertaste = Laser
    if (taste.key === " ") {
        taste.preventDefault(); // Seite soll nicht nach unten springen
        laserSchiessen();
    }

    // NEU: Pfeil nach oben = Bombe, M = Ton an/aus
    if (taste.key === "ArrowUp") {
        taste.preventDefault();
        bombeZuenden();
    }
    if (taste.key === "m" || taste.key === "M") {
        tonUmschalten();
    }
});

document.addEventListener("keyup", function (taste) {
    gedrückt[taste.key] = false;
});

// Raumschiff bewegt sich sanft
setInterval(function () {
    if (!spielLaeuft || pausiert) return;
    if (gedrückt["ArrowRight"]) {
        schiffSetzen(position + 5);
    }
    if (gedrückt["ArrowLeft"]) {
        schiffSetzen(position - 5);
    }
}, 20);


// ============================================================
// NEU (Handy): Finger-Steuerung
// ============================================================
// Henrys Regel (Tor 2):
//   - Finger aufsetzen  = sofort ein Schuss
//   - Finger drauflassen und ziehen = Schiff fliegt mit
// "Relativ" heißt: Das Schiff springt NICHT unter den Finger, sondern
// bewegt sich nur so weit, wie der Finger rutscht – wie beim Touchpad.
// Dann verdeckt der Daumen das Schiff nicht.
// (Pointer-Events funktionieren für Finger UND Maus.)

let lenkFinger = null; // Welcher Finger lenkt gerade? (null = keiner)
let letztesX = 0;      // Wo war dieser Finger zuletzt?
let startX = 0;        // Wo hat dieser Finger angefangen?

// Ab wie vielen Pixeln zählt es als "gezogen" und nicht nur als "getippt"?
const ZIEH_GRENZE = 12;

spielfeld.addEventListener("pointerdown", function (e) {
    if (!spielLaeuft) return; // bei Game Over darf der NOCHMAL-Knopf ganz normal klicken
    e.preventDefault();

    // NEU: In der Pause heißt Tippen "weiterspielen" (kein Schuss)
    if (pausiert) {
        weiterspielen();
        return;
    }

    // Jedes Aufsetzen ist ein Schuss
    laserSchiessen();

    // Der erste Finger wird zum Lenk-Finger
    if (lenkFinger === null) {
        lenkFinger = e.pointerId;
        letztesX = e.clientX;
        startX = e.clientX;
        spielfeld.setPointerCapture(e.pointerId); // Finger bleibt "unser", auch wenn er aus dem Feld rutscht
    }
});

spielfeld.addEventListener("pointermove", function (e) {
    if (!spielLaeuft || pausiert || e.pointerId !== lenkFinger) return;

    // Wie weit ist der Finger gerutscht? Durch die Skala teilen,
    // weil das Spielfeld auf dem Handy kleiner oder größer gezoomt ist.
    const strecke = (e.clientX - letztesX) / skala;
    letztesX = e.clientX;
    schiffSetzen(position + strecke);
});

// Finger geht weg: Wurde vorher gezogen, gibt es noch einen Schuss.
// So trifft man, wenn man das Schiff unter einen Asteroiden gezogen hat.
// (Nur getippt? Dann gab es den Schuss schon beim Aufsetzen – kein zweiter.)
function fingerWeg(e) {
    if (e.pointerId !== lenkFinger) return;
    lenkFinger = null;

    if (Math.abs(e.clientX - startX) > ZIEH_GRENZE) {
        laserSchiessen();
    }
}
spielfeld.addEventListener("pointerup", fingerWeg);

// pointercancel = der Browser hat den Finger "weggenommen" (z. B. Anruf) → kein Schuss
spielfeld.addEventListener("pointercancel", function (e) {
    if (e.pointerId === lenkFinger) lenkFinger = null;
});

// Kein Menü bei langem Drücken auf dem Spielfeld
spielfeld.addEventListener("contextmenu", function (e) {
    e.preventDefault();
});


// ============================================================
// Asteroiden (wie bisher)
// ============================================================
function asteroidErstellen() {
    if (!spielLaeuft) return;

    const asteroid = document.createElement("div");
    asteroid.classList.add("asteroid");
    asteroid.innerText = "☄️";

    // Zufällige Stelle, aber so, dass der Asteroid ganz ins Feld passt
    const zufallsPosition = Math.random() * (SPIELFELD_BREITE - 45);
    asteroid.style.left = zufallsPosition + "px";
    asteroid.style.top = "0px";

    spielfeld.appendChild(asteroid);

    let asteroidY = 0;
    const fallen = setInterval(function () {
        if (!spielLaeuft) {
            clearInterval(fallen);
            return;
        }
        if (pausiert) return; // in der Pause bleibt der Asteroid stehen

        asteroidY = asteroidY + geschwindigkeit;
        asteroid.style.top = asteroidY + "px";

        if (asteroidY > 500) {
            clearInterval(fallen);

            if (asteroid.parentNode) {
                asteroid.remove();
                lebenVerlieren(); // NEU: durchgerutscht → ein Herz weniger (bei 0 Herzen: Game Over)
            }
        }
    }, 20);
}

// ============================================================
// NEU: Spieluhren – wann kommt der nächste Asteroid, wann der nächste Warp?
// ============================================================
// Vorher liefen diese Uhren einfach immer weiter, auch nach Game Over.
// Dadurch kam nach NOCHMAL der erste Warp manchmal schon nach 1 Sekunde.
// Jetzt starten wir sie bei jedem neuen Spiel frisch.
let asteroidUhr = null;
let warpUhr = null;

// Je höher der Warp, desto öfter kommen Asteroiden:
// Warp 1: alle 2 Sekunden, jeder Warp ABSTAND_SCHRITT schneller, nie schneller als alle 0,8 Sekunden
const WARP_ZEIT = 30000;        // alle 30 Sekunden ein Warp (vorher 10, dann 20)
const TEMPO_SCHRITT = 0.5;      // so viel schneller fallen die Asteroiden pro Warp (Warp 1 = 1, Warp 2 = 1.5 …)
const ABSTAND_SCHRITT = 150;    // so viel öfter kommen Asteroiden pro Warp (Millisekunden)
function asteroidAbstand() {
    return Math.max(800, 2000 - (warpStufe - 1) * ABSTAND_SCHRITT);
}

function naechsterAsteroid() {
    asteroidUhr = setTimeout(function () {
        asteroidErstellen();
        naechsterAsteroid();
    }, asteroidAbstand());
}

// Alle 30 Sekunden: etwas schneller, Warp – und bei jedem zweiten Warp ein Herz dazu
function warpSchritt() {
    if (!spielLaeuft || pausiert) return;
    geschwindigkeit = geschwindigkeit + TEMPO_SCHRITT;
    warpStarten(); // NEU: schneller = Warp in eine neue Gegend
    tonSpielen("warp");
    if (warpStufe % HERZ_ALLE_WARPS === 0) lebenDazu();
}

function uhrenStarten() {
    uhrenStoppen();
    naechsterAsteroid();
    warpUhr = setInterval(warpSchritt, WARP_ZEIT);
    ladeUhr = setInterval(bombeLaden, 100); // NEU: Bomben-Ring lädt sich langsam auf
}

function uhrenStoppen() {
    clearTimeout(asteroidUhr);
    clearInterval(warpUhr);
    clearInterval(ladeUhr);
}


// ============================================================
// NEU: Pause, wenn man die App wechselt
// ============================================================
// Sonst würden im Hintergrund Asteroiden durchrutschen und Herzen kosten.
function pausieren() {
    if (!spielLaeuft || pausiert) return;
    pausiert = true;
    uhrenStoppen();
    lenkFinger = null;
    document.getElementById("pause").style.display = "block";
}

function weiterspielen() {
    if (!pausiert) return;
    pausiert = false;
    document.getElementById("pause").style.display = "none";
    uhrenStarten(); // Achtung: der Warp-Zähler beginnt dabei wieder bei 30 Sekunden
}

document.addEventListener("visibilitychange", function () {
    if (document.hidden) pausieren();
});

// Handy quer gedreht? Dann erscheint der Dreh-Hinweis (style.css) – und das Spiel pausiert
const querFormat = window.matchMedia("(orientation: landscape) and (pointer: coarse) and (max-height: 500px)");
querFormat.addEventListener("change", function () {
    if (querFormat.matches) pausieren();
});

// Kollision prüfen
function kollisionPruefen(laser) {
    const asteroiden = document.querySelectorAll(".asteroid");

    asteroiden.forEach(function (asteroid) {
        if (!laser.parentNode) return; // Laser hat schon getroffen

        const laserRect = laser.getBoundingClientRect();
        const asteroidRect = asteroid.getBoundingClientRect();

        if (
            laserRect.left < asteroidRect.right &&
            laserRect.right > asteroidRect.left &&
            laserRect.top < asteroidRect.bottom &&
            laserRect.bottom > asteroidRect.top
        ) {
            // TREFFER! 💥
            const x = asteroid.style.left;
            const y = asteroid.style.top;

            asteroid.remove();
            laser.remove();

            explosionZeigen(x, y);
            tonSpielen("explosion");
            punkteDazu();
        }
    });
}

// Punkte für einen zerstörten Asteroiden (beim Laser UND bei der Bombe)
function punkteDazu() {
    score = score + 100 * warpStufe; // je höher der Warp, desto mehr Punkte pro Treffer
    document.getElementById("score").innerText = score;

    if (score > highscore) {
        highscore = score;
        document.getElementById("highscore").innerText = highscore;
    }
}

// Explosion an einer Stelle zeigen (vorher stand das direkt beim Treffer,
// jetzt brauchen wir es auch für die Bombe)
function explosionZeigen(x, y) {
    const explosion = document.createElement("div");
    explosion.classList.add("explosion");
    explosion.innerText = "💥";
    explosion.style.left = x;
    explosion.style.top = y;
    spielfeld.appendChild(explosion);

    setTimeout(function () {
        explosion.remove();
    }, 400);
}

// Neustart
function neustart() {
    hintergrundWechseln(); // neues Spiel, neues Bild
    spielfeld.style.setProperty("--zoom", 1);
    warpStufe = 1;
    warpAnzeigen(false);
    spielfeld.classList.remove("warp");
    spielLaeuft = true;
    score = 0;
    geschwindigkeit = 1;
    lenkFinger = null;
    leben = START_LEBEN; // NEU: wieder mit 1 Herz anfangen
    verdient = START_LEBEN;
    pausiert = false;
    document.getElementById("pause").style.display = "none";
    highscoreVorher = highscore;
    ladung = 0;          // NEU: Bomben-Ring wieder leer
    kraftZeigen();
    spielfeld.classList.remove("bombe");
    herzenZeigen();
    spielfeld.classList.remove("treffer");
    document.getElementById("score").innerText = 0;
    document.getElementById("gameover").style.display = "none";
    document.querySelectorAll(".asteroid").forEach(a => a.remove());
    document.querySelectorAll(".laser").forEach(l => l.remove());
    uhrenStarten(); // NEU: Uhren frisch starten
}

// Los geht's!
uhrenStarten();
