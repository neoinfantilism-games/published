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


// ============================================================
// Raumschiff bewegen und schießen (für Tastatur UND Finger)
// ============================================================

// Schiff an eine Stelle setzen – aber nie aus dem Spielfeld heraus
function schiffSetzen(neuePosition) {
    position = Math.max(0, Math.min(SPIELFELD_BREITE - SCHIFF_BREITE, neuePosition));
    raumschiff.style.left = position + "px";
}

// Einen Laser abfeuern (vorher stand das direkt bei der Leertaste,
// jetzt ist es eine Funktion, damit auch der Finger schießen kann)
function laserSchiessen() {
    if (!spielLaeuft) return;

    const laser = document.createElement("div");
    laser.classList.add("laser");
    laser.style.left = (position + 39) + "px";
    laser.style.bottom = "100px";
    spielfeld.appendChild(laser);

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
    if (!spielLaeuft) return;

    gedrückt[taste.key] = true;

    // Leertaste = Laser
    if (taste.key === " ") {
        taste.preventDefault(); // Seite soll nicht nach unten springen
        laserSchiessen();
    }
});

document.addEventListener("keyup", function (taste) {
    gedrückt[taste.key] = false;
});

// Raumschiff bewegt sich sanft
setInterval(function () {
    if (!spielLaeuft) return;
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
    if (!spielLaeuft || e.pointerId !== lenkFinger) return;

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

        asteroidY = asteroidY + geschwindigkeit;
        asteroid.style.top = asteroidY + "px";

        if (asteroidY > 500) {
            clearInterval(fallen);

            if (asteroid.parentNode) {
                asteroid.remove();
                spielLaeuft = false;
                lenkFinger = null;
                document.getElementById("gameover").style.display = "block";
                document.getElementById("finalscore").innerText = "Score: " + score;
            }
        }
    }, 20);
}

// Alle 2 Sekunden ein neuer Asteroid
setInterval(asteroidErstellen, 2000);

// Alle 10 Sekunden schneller
setInterval(function () {
    if (!spielLaeuft) return;
    geschwindigkeit = geschwindigkeit + 0.5;
}, 10000);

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

            // Explosion erstellen
            const explosion = document.createElement("div");
            explosion.classList.add("explosion");
            explosion.innerText = "💥";
            explosion.style.left = x;
            explosion.style.top = y;
            spielfeld.appendChild(explosion);

            setTimeout(function () {
                explosion.remove();
            }, 400);

            score = score + 100;
            document.getElementById("score").innerText = score;

            if (score > highscore) {
                highscore = score;
                document.getElementById("highscore").innerText = highscore;
            }
        }
    });
}

// Neustart
function neustart() {
    hintergrundWechseln(); // neues Spiel, neues Bild
    spielLaeuft = true;
    score = 0;
    geschwindigkeit = 1;
    lenkFinger = null;
    document.getElementById("score").innerText = 0;
    document.getElementById("gameover").style.display = "none";
    document.querySelectorAll(".asteroid").forEach(a => a.remove());
    document.querySelectorAll(".laser").forEach(l => l.remove());
}
