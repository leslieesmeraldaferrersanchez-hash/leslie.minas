let filas = 9, columnas = 9, minas = 10;
let tablero = [];
let reveladas = 0, banderas = 0, intentos = 0;
let juegoActivo = false, primerClick = true;
let tiempo = 0, timer = null;

const musicaFondo = document.getElementById('musicaFondo');
const sonidoClick = document.getElementById('sonidoClick');
const sonidoBandera = document.getElementById('sonidoBandera');
const sonidoVictoria = document.getElementById('sonidoVictoria');
let musicaReproduciendo = false;

const urlExplosion = 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_0625c1539c.mp3';

const tableroDiv = document.getElementById('tablero');
const minasDiv = document.getElementById('minas');
const tiempoDiv = document.getElementById('tiempo');
const estadoDiv = document.getElementById('estado');
const modalGameOver = document.getElementById('modalGameOver');
const intentosDiv = document.getElementById('intentos');
const minasTotalesDiv = document.getElementById('minasTotales');
const banderasUsadasDiv = document.getElementById('banderasUsadas');

function cambiarCancion() {
    const url = document.getElementById('selectorCancion').value;
    musicaFondo.src = url;
    musicaFondo.load();
    if (musicaReproduciendo) {
        musicaFondo.play().catch(e => console.log('Autoplay bloqueado'));
    }
}

function togglePlay() {
    if (musicaReproduciendo) {
        musicaFondo.pause();
        document.getElementById('btnPlay').textContent = '▶️';
        musicaReproduciendo = false;
    } else {
        musicaFondo.play().catch(e => console.log('Click para activar audio'));
        document.getElementById('btnPlay').textContent = '⏸️';
        musicaReproduciendo = true;
    }
}

function cambiarVolumen() {
    const vol = document.getElementById('volumen').value / 100;
    musicaFondo.volume = vol;
    sonidoClick.volume = vol;
    sonidoBandera.volume = vol;
    sonidoVictoria.volume = vol;
}

function playSonido(audio) {
    audio.currentTime = 0;
    audio.play().catch(e => {});
}

function playExplosion() {
    const audio = new Audio(urlExplosion);
    audio.volume = document.getElementById('volumen').value / 100;
    audio.play().catch(e => {});
}

function cambiarDificultad() {
    const val = document.getElementById('dificultad').value;
    if(val === 'custom') {
        filas = parseInt(prompt('Filas:', 9)) || 9;
        columnas = parseInt(prompt('Columnas:', 9)) || 9;
        minas = parseInt(prompt('Minas:', 10)) || 10;
        filas = Math.max(5, Math.min(50, filas));
        columnas = Math.max(5, Math.min(50, columnas));
        minas = Math.max(1, Math.min(filas * columnas - 1, minas));
    } else {
        [filas, columnas, minas] = val.split(',').map(Number);
    }
    nuevoJuego();
}

function nuevoJuego() {
    clearInterval(timer);
    timer = null;
    tiempo = 0;
    reveladas = 0;
    banderas = 0;
    intentos = 0;
    primerClick = true;
    juegoActivo = true;
    estadoDiv.textContent = '😀';

    actualizarContadores();
    actualizarStats();
    generarTablero();
    crearCasillas();
    cargarRecords();
}

function generarTablero() {
    tablero = [];
    for(let i = 0; i < filas; i++) {
        tablero[i] = [];
        for(let j = 0; j < columnas; j++) {
            tablero[i][j] = { mina: false, revelada: false, bandera: false, numero: 0 };
        }
    }
}

function colocarMinas(salvoF, salvoC) {
    let minasColocadas = 0;
    while(minasColocadas < minas) {
        let f = Math.floor(Math.random() * filas);
        let c = Math.floor(Math.random() * columnas);

        if((Math.abs(f - salvoF) <= 1 && Math.abs(c - salvoC) <= 1) || tablero[f][c].mina) {
            continue;
        }

        tablero[f][c].mina = true;
        minasColocadas++;
    }
    calcularNumeros();
}

function calcularNumeros() {
    for(let i = 0; i < filas; i++) {
        for(let j = 0; j < columnas; j++) {
            if(tablero[i][j].mina) continue;

            let count = 0;
            for(let di = -1; di <= 1; di++) {
                for(let dj = -1; dj <= 1; dj++) {
                    let ni = i + di, nj = j + dj;
                    if(ni >= 0 && ni < filas && nj >= 0 && nj < columnas) {
                        if(tablero[ni][nj].mina) count++;
                    }
                }
            }
            tablero[i][j].numero = count;
        }
    }
}

function crearCasillas() {
    tableroDiv.style.gridTemplateColumns = `repeat(${columnas}, 1fr)`;
    tableroDiv.innerHTML = '';

    for(let i = 0; i < filas; i++) {
        for(let j = 0; j < columnas; j++) {
            const casilla = document.createElement('div');
            casilla.className = 'casilla';
            casilla.dataset.fila = i;
            casilla.dataset.col = j;

            casilla.onclick = () => clickCasilla(i, j);
            casilla.oncontextmenu = (e) => {
                e.preventDefault();
                ponerBandera(i, j);
            };

            let pressTimer;
            casilla.ontouchstart = () => {
                pressTimer = setTimeout(() => ponerBandera(i, j), 500);
            };
            casilla.ontouchend = () => clearTimeout(pressTimer);

            tableroDiv.appendChild(casilla);
        }
    }
}

function clickCasilla(f, c) {
    if(!juegoActivo || tablero[f][c].revelada || tablero[f][c].bandera) return;

    intentos++;
    actualizarStats();
    playSonido(sonidoClick);

    if(primerClick) {
        primerClick = false;
        colocarMinas(f, c);
        iniciarTimer();
        if (!musicaReproduciendo) togglePlay();
    }

    if(tablero[f][c].mina) {
        gameOver(false);
        return;
    }

    revelarCasilla(f, c);
    verificarVictoria();
}

function revelarCasilla(f, c) {
    if(f < 0 || f >= filas || c < 0 || c >= columnas) return;
    if(tablero[f][c].revelada || tablero[f][c].bandera) return;

    tablero[f][c].revelada = true;
    reveladas++;

    const casilla = document.querySelector(`[data-fila="${f}"][data-col="${c}"]`);
    casilla.classList.add('revelada');

    if(tablero[f][c].numero > 0) {
        casilla.textContent = tablero[f][c].numero;
        casilla.classList.add(`c${tablero[f][c].numero}`);
    } else {
        for(let di = -1; di <= 1; di++) {
            for(let dj = -1; dj <= 1; dj++) {
                revelarCasilla(f + di, c + dj);
            }
        }
    }
}

function ponerBandera(f, c) {
    if(!juegoActivo || tablero[f][c].revelada) return;

    playSonido(sonidoBandera);
    const casilla = document.querySelector(`[data-fila="${f}"][data-col="${c}"]`);

    if(tablero[f][c].bandera) {
        tablero[f][c].bandera = false;
        casilla.textContent = '';
        casilla.classList.remove('bandera');
        banderas--;
    } else if(banderas < minas) {
        tablero[f][c].bandera = true;
        casilla.textContent = '🚩';
        casilla.classList.add('bandera');
        banderas++;
    }

    actualizarContadores();
    actualizarStats();
}

function gameOver(gano) {
    juegoActivo = false;
    clearInterval(timer);

    if(gano) {
        estadoDiv.textContent = '😎';
        playSonido(sonidoVictoria);
        guardarRecord();
        setTimeout(() => alert(`¡Ganaste! 🎉 Tiempo: ${tiempo}s | Intentos: ${intentos}`), 100);
    } else {
        estadoDiv.textContent = '😵';
        musicaFondo.pause();
        revelarTodasLasMinas();
        setTimeout(() => mostrarModalGameOver(), 1000);
    }
}

function mostrarModalGameOver() {
    document.getElementById('statsFinales').innerHTML = `
        Tiempo: ${tiempo} segundos<br>
        Intentos: ${intentos}<br>
        Casillas reveladas: ${reveladas}/${filas * columnas - minas}<br>
        Minas: ${minas}
    `;
    modalGameOver.classList.add('mostrar');
}

function cerrarModal() {
    modalGameOver.classList.remove('mostrar');
}

function revelarTodasLasMinas() {
    let delay = 0;

    for(let i = 0; i < filas; i++) {
        for(let j = 0; j < columnas; j++) {
            if(tablero[i][j].mina) {
                setTimeout(() => {
                    const casilla = document.querySelector(`[data-fila="${i}"][data-col="${j}"]`);
                    if(casilla &&!casilla.classList.contains('mina')) {
                        casilla.textContent = '💣';
                        casilla.classList.add('mina');
                        playExplosion();
                    }
                }, delay);
                delay += 100;
            }
        }
    }
}

function verificarVictoria() {
    if(reveladas === filas * columnas - minas) {
        gameOver(true);
    }
}

function iniciarTimer() {
    timer = setInterval(() => {
        tiempo++;
        tiempoDiv.textContent = tiempo.toString().padStart(3, '0');
    }, 1000);
}

function actualizarContadores() {
    minasDiv.textContent = (minas - banderas).toString().padStart(3, '0');
    tiempoDiv.textContent = tiempo.toString().padStart(3, '0');
}

function actualizarStats() {
    intentosDiv.textContent = intentos;
    minasTotalesDiv.textContent = minas;
    banderasUsadasDiv.textContent = banderas;
}

function guardarRecord() {
    const key = `${filas}x${columnas}`;
    const records = JSON.parse(localStorage.getItem('buscaminas_records')) || {};

    if(!records[key] || tiempo < records[key].tiempo) {
        records[key] = { tiempo: tiempo, intentos: intentos };
        localStorage.setItem('buscaminas_records', JSON.stringify(records));
        cargarRecords();
    }
}

function cargarRecords() {
    const records = JSON.parse(localStorage.getItem('buscaminas_records')) || {};
    const key = `${filas}x${columnas}`;
    const recordDiv = document.getElementById('records');

    if(records[key]) {
        recordDiv.innerHTML = `🏆 Record ${key}: ${records[key].tiempo}s con ${records[key].intentos} intentos`;
    } else {
        recordDiv.innerHTML = `🏆 Sin record aún en ${key}`;
    }
}

// Inicializar
cambiarCancion();
cambiarVolumen();
nuevoJuego();