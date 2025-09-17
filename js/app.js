// VARIABLES GLOBALES
// ========================
let currentPokemon = null; // Guarda el Pokémon que está actualmente cargado en pantalla, inicia como null
let isLoading = false; // Bandera para saber si se está cargando un Pokémon, evita cargas simultáneas
let score = parseInt(localStorage.getItem('pk_score')) || 0; // Obtiene el puntaje guardado en localStorage, si no existe se inicia en 0
let history = JSON.parse(localStorage.getItem('pk_history')) || []; // Obtiene el historial de intentos desde localStorage, si no existe se inicia como array vacío

// ELEMENTOS DEL DOM
// ========================
const scoreEl = document.getElementById('score'); // Elemento donde se muestra el puntaje
const genSelector = document.getElementById('generationSelector'); // Selector de generación de Pokémon
const btnNuevo = document.getElementById('btnNuevo'); // Botón para cargar un nuevo Pokémon
const btnPista = document.getElementById('btnPista'); // Botón para mostrar pista del Pokémon actual
const btnHistorial = document.getElementById('btnHistorial'); // Botón para mostrar historial de intentos
const confirmBtn = document.getElementById('confirmarRespuesta'); // Botón para confirmar la respuesta del usuario
const guessInput = document.getElementById('guessInput'); // Input donde el usuario escribe su intento
const feedback = document.getElementById('feedback'); // Elemento donde se muestra si la respuesta es correcta o incorrecta
const pokemonSprite = document.getElementById('pokemonSprite'); // Imagen del Pokémon actual
const modalPista = document.getElementById('modalPista'); // Modal donde se muestran las pistas
const hintContent = document.getElementById('hintContent'); // Contenedor del contenido de la pista
const modalHistorial = document.getElementById('modalHistorial'); // Modal donde se muestra el historial
const historyContainer = document.getElementById('historyContainer'); // Contenedor donde se renderiza el historial
const cerrarModales = document.querySelectorAll('.cerrar-modal'); // Todos los botones que cierran modales

// RANGOS POR GENERACIÓN
// ========================
const generationRanges = {
    1: [1, 151], // IDs de la generación 1
    2: [152, 251], // IDs de la generación 2
    3: [252, 386], // IDs de la generación 3
    4: [387, 493], // IDs de la generación 4
    5: [494, 649], // IDs de la generación 5
    6: [650, 721], // IDs de la generación 6
    7: [722, 809], // IDs de la generación 7
    8: [810, 898], // IDs de la generación 8
    9: [899, 1010], // IDs de la generación 9
};

// FUNCIONES UTILES
// ========================

// Guardar puntaje en localStorage y actualizar en pantalla
function saveScore() {
    localStorage.setItem('pk_score', score); // Guarda el puntaje actual en localStorage
    scoreEl.textContent = score; // Actualiza el puntaje en pantalla
}

// Guardar historial en localStorage
function saveHistory() {
    localStorage.setItem('pk_history', JSON.stringify(history)); // Guarda historial en formato JSON
}

// Habilitar / deshabilitar botones durante la carga
function toggleButtons(disabled) {
    [btnNuevo, btnPista, btnHistorial, confirmBtn].forEach(btn => btn.disabled = disabled);
    // Recibe true o false y habilita/deshabilita los botones para evitar interacción mientras se carga un Pokémon
}

// FETCH POKÉMON
// ========================
async function fetchPokemon(id) {
    try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`); // Llama a la API de Pokémon por ID
        if (!res.ok) throw new Error('Error al traer Pokémon'); // Si la respuesta no es correcta, lanza error
        const data = await res.json(); // Convierte la respuesta en JSON
        if (!data.sprites.front_default) throw new Error('Sin sprite, reintentar'); // Si el Pokémon no tiene imagen frontal, lanza error
        return data; // Retorna los datos del Pokémon
    } catch (err) {
        console.error(err); // Muestra el error en consola
        return null; // Retorna null si hubo error
    }
}

// CARGAR POKÉMON ALEATORIO
// ========================
async function loadRandomPokemon() {
    if (isLoading) return; // Si ya se está cargando un Pokémon, no hace nada
    isLoading = true; // Marca que se está cargando
    toggleButtons(true); // Deshabilita los botones mientras carga

    const gen = parseInt(genSelector.value); // Obtiene la generación seleccionada
    const [minId, maxId] = generationRanges[gen]; // Obtiene rango de IDs de esa generación
    let pokemon = null;

    while (!pokemon) {
        const randomId = Math.floor(Math.random() * (maxId - minId + 1)) + minId; // Genera ID aleatorio dentro del rango
        pokemon = await fetchPokemon(randomId); // Intenta obtener el Pokémon; si falla, repite
    }

    currentPokemon = pokemon; // Guarda el Pokémon actual
    renderPokemon(); // Muestra el Pokémon en pantalla
    isLoading = false; // Termina la carga
    toggleButtons(false); // Habilita los botones nuevamente
}

// RENDERIZADO
// ========================
function renderPokemon() {
    pokemonSprite.src = currentPokemon.sprites.front_default; // Muestra la imagen del Pokémon
    pokemonSprite.alt = currentPokemon.name; // Texto alternativo con el nombre del Pokémon
    guessInput.value = ''; // Limpia el input del usuario
    feedback.textContent = ''; // Limpia mensajes de feedback
    guessInput.focus(); // Coloca el cursor en el input
}

// CONFIRMAR RESPUESTA
// ========================
confirmBtn.addEventListener('click', () => {
    const input = guessInput.value.trim().toLowerCase(); // Toma la respuesta, limpia espacios y pasa a minúsculas
    if (!input) return alert("Escribe un nombre primero."); // Si está vacío, muestra alerta y sale
    const correct = input === currentPokemon.name.toLowerCase(); // Verifica si la respuesta es correcta
    const gen = parseInt(genSelector.value); // Guarda la generación actual

    if (correct) score += 1; // Si acierta, suma 1 al puntaje
    else score = Math.max(0, score - 1); // Si falla, resta 1 pero no baja de 0
    saveScore(); // Guarda el puntaje actualizado

    // Guardar intento en historial
    history.unshift({
        fecha: new Date().toLocaleString(), // Fecha y hora del intento
        generacion: gen, // Generación del Pokémon
        nombre_real: currentPokemon.name, // Nombre real del Pokémon
        acierto: correct, // Si acertó o no
        intento: input // La respuesta del usuario
    });
    if (history.length > 50) history.pop(); // Mantiene máximo 50 registros
    saveHistory(); // Guarda historial en localStorage

    feedback.textContent = correct ? "¡Correcto!" : `Incorrecto, era ${currentPokemon.name}`; // Muestra feedback
});

// PISTAS
// ========================
btnPista.addEventListener('click', () => {
    if (!currentPokemon) return; // Si no hay Pokémon cargado, no hace nada
    hintContent.innerHTML = `
        Primera letra: ${currentPokemon.name[0].toUpperCase()}<br>
        Tipo(s): ${currentPokemon.types.map(t => t.type.name).join(', ')}<br>
        Altura: ${(currentPokemon.height / 10).toFixed(1)} m<br>
        Peso: ${(currentPokemon.weight / 10).toFixed(1)} kg
    `; // Muestra pistas del Pokémon
    modalPista.style.display = 'block'; // Abre modal de pista
});

// HISTORIAL
// ========================
btnHistorial.addEventListener('click', () => {
    historyContainer.innerHTML = history.map(item => `
        <div class="history-item">
            <span>[${item.fecha}] Gen ${item.generacion}</span>
            <span>${item.intento} → ${item.acierto ? '✅' : '❌'} (real: ${item.nombre_real})</span>
        </div>
    `).join(''); // Renderiza historial en contenedor
    modalHistorial.style.display = 'block'; // Abre modal de historial
});

// CERRAR MODALES
// ========================
cerrarModales.forEach(btn => {
    btn.addEventListener('click', e => {
        e.target.closest('.modal').style.display = 'none'; // Cierra el modal correspondiente al botón presionado
    });
});

// NUEVO POKÉMON
// ========================
btnNuevo.addEventListener('click', loadRandomPokemon); // Al hacer clic, carga un nuevo Pokémon aleatorio

// INICIALIZACIÓN AL CARGAR
// ========================
document.addEventListener('DOMContentLoaded', () => {
    scoreEl.textContent = score; // Muestra el puntaje guardado al inicio
    loadRandomPokemon(); // Carga el primer Pokémon aleatorio al abrir la página
});