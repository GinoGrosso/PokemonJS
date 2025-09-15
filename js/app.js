// ========================
// VARIABLES GLOBALES
// ========================
let currentPokemon = null;
let isLoading = false;
let score = parseInt(localStorage.getItem('pk_score')) || 0;
let history = JSON.parse(localStorage.getItem('pk_history')) || [];

// ========================
// ELEMENTOS DEL DOM
// ========================
const scoreEl = document.getElementById('score');
const genSelector = document.getElementById('generationSelector');
const btnNuevo = document.getElementById('btnNuevo');
const btnPista = document.getElementById('btnPista');
const btnHistorial = document.getElementById('btnHistorial');
const confirmBtn = document.getElementById('confirmarRespuesta');
const guessInput = document.getElementById('guessInput');
const feedback = document.getElementById('feedback');
const pokemonSprite = document.getElementById('pokemonSprite');
const modalPista = document.getElementById('modalPista');
const hintContent = document.getElementById('hintContent');
const modalHistorial = document.getElementById('modalHistorial');
const historyContainer = document.getElementById('historyContainer');
const cerrarModales = document.querySelectorAll('.cerrar-modal');

// ========================
// RANGOS POR GENERACIÓN
// ========================
const generationRanges = {
    1: [1, 151],
    2: [152, 251],
    3: [252, 386],
    4: [387, 493],
    5: [494, 649],
    6: [650, 721],
    7: [722, 809],
    8: [810, 898],
    9: [899, 1010],
};

// ========================
// FUNCIONES UTILES
// ========================

// Guardar estado en localStorage
function saveScore() {
    localStorage.setItem('pk_score', score);
    scoreEl.textContent = score;
}

function saveHistory() {
    localStorage.setItem('pk_history', JSON.stringify(history));
}

// Habilitar / deshabilitar botones durante carga
function toggleButtons(disabled) {
    [btnNuevo, btnPista, btnHistorial, confirmBtn].forEach(btn => btn.disabled = disabled);
}

// ========================
// FETCH POKÉMON
// ========================
async function fetchPokemon(id) {
    try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        if (!res.ok) throw new Error('Error al traer Pokémon');
        const data = await res.json();
        if (!data.sprites.front_default) throw new Error('Sin sprite, reintentar');
        return data;
    } catch (err) {
        console.error(err);
        return null;
    }
}

// ========================
// CARGAR POKÉMON ALEATORIO
// ========================
async function loadRandomPokemon() {
    if (isLoading) return;
    isLoading = true;
    toggleButtons(true);

    const gen = parseInt(genSelector.value);
    const [minId, maxId] = generationRanges[gen];
    let pokemon = null;

    while (!pokemon) {
        const randomId = Math.floor(Math.random() * (maxId - minId + 1)) + minId;
        pokemon = await fetchPokemon(randomId);
    }

    currentPokemon = pokemon;
    renderPokemon();
    isLoading = false;
    toggleButtons(false);
}

// ========================
// RENDERIZADO
// ========================
function renderPokemon() {
    pokemonSprite.src = currentPokemon.sprites.front_default;
    pokemonSprite.alt = currentPokemon.name;
    guessInput.value = '';
    feedback.textContent = '';
    guessInput.focus();
}

// ========================
// CONFIRMAR RESPUESTA
// ========================
confirmBtn.addEventListener('click', () => {
    const input = guessInput.value.trim().toLowerCase();
    if (!input) return alert("Escribe un nombre primero.");
    const correct = input === currentPokemon.name.toLowerCase();
    const gen = parseInt(genSelector.value);

    // Actualizar puntaje
    if (correct) score += 1;
    else score = Math.max(0, score - 1);
    saveScore();

    // Guardar historial
    history.unshift({
        fecha: new Date().toLocaleString(),
        generacion: gen,
        nombre_real: currentPokemon.name,
        acierto: correct,
        intento: input
    });
    if (history.length > 50) history.pop();
    saveHistory();

    // Feedback
    feedback.textContent = correct ? "¡Correcto!" : `Incorrecto, era ${currentPokemon.name}`;
});

// ========================
// PISTAS
// ========================
btnPista.addEventListener('click', () => {
    if (!currentPokemon) return;
    hintContent.innerHTML = `
        Primera letra: ${currentPokemon.name[0].toUpperCase()}<br>
        Tipo(s): ${currentPokemon.types.map(t => t.type.name).join(', ')}<br>
        Altura: ${(currentPokemon.height / 10).toFixed(1)} m<br>
        Peso: ${(currentPokemon.weight / 10).toFixed(1)} kg
    `;
    modalPista.style.display = 'block';
});

// ========================
// HISTORIAL
// ========================
btnHistorial.addEventListener('click', () => {
    historyContainer.innerHTML = history.map(item => `
        <div class="history-item">
            <span>[${item.fecha}] Gen ${item.generacion}</span>
            <span>${item.intento} → ${item.acierto ? '✅' : '❌'} (real: ${item.nombre_real})</span>
        </div>
    `).join('');
    modalHistorial.style.display = 'block';
});

// ========================
// CERRAR MODALES
// ========================
cerrarModales.forEach(btn => {
    btn.addEventListener('click', e => {
        e.target.closest('.modal').style.display = 'none';
    });
});

// ========================
// NUEVO POKÉMON
// ========================
btnNuevo.addEventListener('click', loadRandomPokemon);

// ========================
// INICIALIZACIÓN AL CARGAR
// ========================
document.addEventListener('DOMContentLoaded', () => {
    scoreEl.textContent = score;
    loadRandomPokemon();
});