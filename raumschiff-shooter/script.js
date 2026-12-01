 // Läuft das Spiel gerade?
let spielLaeuft = true;

// Raumschiff und Position
const raumschiff = document.getElementById("raumschiff");
let position = 230;

// Score und Highscore
let score = 0;
let highscore = 0;

// Geschwindigkeit
let geschwindigkeit = 1;

// Welche Tasten gerade gedrückt sind
const gedrückt = {};

// Ein einziger keydown Listener für alles
document.addEventListener("keydown", function (taste) {
    if (!spielLaeuft) return;

    gedrückt[taste.key] = true;

    // Leertaste = Laser
    if (taste.key === " ") {
        const laser = document.createElement("div");
        laser.classList.add("laser");
        laser.style.left = (position + 39) + "px";
        laser.style.bottom = "100px";
        document.getElementById("spielfeld").appendChild(laser);

        let laserPosition = 70;
        const intervall = setInterval(function () {
            laserPosition = laserPosition + 30;
            laser.style.bottom = laserPosition + "px";
            kollisionPruefen(laser);

            if (laserPosition > 500) {
                laser.remove();
                clearInterval(intervall);
            }
        }, 20);
    }
});

document.addEventListener("keyup", function (taste) {
    gedrückt[taste.key] = false;
});

// Raumschiff bewegt sich sanft
setInterval(function () {
    if (!spielLaeuft) return;
    if (gedrückt["ArrowRight"]) {
        position = position + 5;
    }
    if (gedrückt["ArrowLeft"]) {
        position = position - 5;
    }
    raumschiff.style.left = position + "px";
}, 20);

// Asteroid erstellen
function asteroidErstellen() {
    if (!spielLaeuft) return;

    const asteroid = document.createElement("div");
    asteroid.classList.add("asteroid");
    asteroid.innerText = "☄️";

    const zufallsPosition = Math.random() * 450;
    asteroid.style.left = zufallsPosition + "px";
    asteroid.style.top = "0px";

    document.getElementById("spielfeld").appendChild(asteroid);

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
            document.getElementById("spielfeld").appendChild(explosion);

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
    spielLaeuft = true;
    score = 0;
    geschwindigkeit = 1;
    document.getElementById("score").innerText = 0;
    document.getElementById("gameover").style.display = "none";
    document.querySelectorAll(".asteroid").forEach(a => a.remove());
    document.querySelectorAll(".laser").forEach(l => l.remove());
}