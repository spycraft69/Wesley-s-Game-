// Game Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const fallenElement = document.getElementById('fallen');
const levelElement = document.getElementById('level');
const startScreen = document.getElementById('startScreen');
const levelReadyScreen = document.getElementById('levelReadyScreen');
const readyLevelNumber = document.getElementById('readyLevelNumber');
const pauseScreen = document.getElementById('pauseScreen');
const powerUpIndicator = document.getElementById('powerUpIndicator');
const gameOverDiv = document.getElementById('gameOver');
const gameOverTitle = document.getElementById('gameOverTitle');
const gameOverMessage = document.getElementById('gameOverMessage');
const restartBtn = document.getElementById('restartBtn');
const playMusicBtn = document.getElementById('playMusicBtn');
const stopMusicBtn = document.getElementById('stopMusicBtn');

// Game State
let gameState = 'waiting'; // 'waiting', 'playing', 'won', 'lost', 'leveling', 'paused', 'levelReady'
let gameStarted = false;
let isAdvancingLevel = false; // Prevent multiple level advances
let score = 0;
let fallenNuts = 0;
let currentLevel = 1;
let isPoweredUp = false; // Power-up state
const MAX_LEVEL = 10;
const NUTS_PER_LEVEL = 10;
const MAX_FALLEN_NUTS_PER_LEVEL = 10;

// Nutcracker
const nutcracker = {
    x: canvas.width / 2,
    y: canvas.height - 80,
    width: 80,
    height: 100,
    speed: 5,
    mouthY: 0, // Y position of the mouth (for collision detection)
    mouthOpen: false, // Whether mouth is open
    mouthAnimationFrame: 0 // Frame counter for mouth animation
};

// Floating text effects for "+1" feedback
let floatingTexts = [];

// Snow particles
let snowflakes = [];

// Nuts array
let nuts = [];
let nutSpawnRate = 0.003; // Base spawn rate (will increase with level)
let nutSpeed = 1; // Base falling speed (will increase with level)

// Calculate level-based difficulty
function updateLevelDifficulty() {
    // Speed increases: level 1 = 1, level 10 = 3.5
    nutSpeed = 1 + (currentLevel - 1) * 0.28;
    // Spawn rate increases: level 1 = 0.008, level 10 = 0.018 (increased for faster spawning)
    nutSpawnRate = 0.008 + (currentLevel - 1) * 0.001;
}

// Input handling
const keys = {};

window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    keys[e.code] = true;
    
    // Start game on spacebar
    if ((e.key === ' ' || e.code === 'Space')) {
        if (gameState === 'waiting') {
            e.preventDefault();
            startGame();
        } else if (gameState === 'levelReady') {
            e.preventDefault();
            continueToNextLevel();
        }
    }
    
    // Pause game on P key
    if ((e.key === 'p' || e.key === 'P') && gameState === 'playing') {
        e.preventDefault();
        pauseGame();
    } else if ((e.key === 'p' || e.key === 'P') && gameState === 'paused') {
        e.preventDefault();
        resumeGame();
    }
    
    // Quit game on ESC
    if (e.key === 'Escape' && (gameState === 'playing' || gameState === 'paused')) {
        e.preventDefault();
        quitGame();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
    keys[e.code] = false;
});

// Audio context for music
let audioContext;
let isPlayingMusic = false;
let currentSong = 'jingleBells';
let currentNoteIndex = 0;
let musicTimeout = null;

// Christmas songs library
const christmasSongs = {
    jingleBells: {
        name: 'Jingle Bells',
        notes: [
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 261.63, duration: 0.3 }, // C
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 329.63, duration: 0.9 }, // E (long)
            { freq: 0, duration: 0.3 }, // Rest
            { freq: 349.23, duration: 0.2 }, // F
            { freq: 349.23, duration: 0.2 }, // F
            { freq: 349.23, duration: 0.2 }, // F
            { freq: 349.23, duration: 0.4 }, // F (long)
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 392.00, duration: 0.6 }, // G (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    },
    silentNight: {
        name: 'Silent Night',
        notes: [
            { freq: 261.63, duration: 0.4 }, // C
            { freq: 293.66, duration: 0.4 }, // D
            { freq: 329.63, duration: 0.6 }, // E
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 261.63, duration: 0.4 }, // C
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 293.66, duration: 0.4 }, // D
            { freq: 293.66, duration: 0.4 }, // D
            { freq: 329.63, duration: 0.6 }, // E
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 293.66, duration: 0.6 }, // D (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 392.00, duration: 0.6 }, // G
            { freq: 392.00, duration: 0.4 }, // G
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 261.63, duration: 0.4 }, // C
            { freq: 293.66, duration: 0.4 }, // D
            { freq: 329.63, duration: 0.6 }, // E
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    },
    deckTheHalls: {
        name: 'Deck the Halls',
        notes: [
            { freq: 261.63, duration: 0.3 }, // C
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.6 }, // D (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    },
    weWishYou: {
        name: 'We Wish You a Merry Christmas',
        notes: [
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 392.00, duration: 0.2 }, // G
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 392.00, duration: 0.2 }, // G
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 392.00, duration: 0.2 }, // G
            { freq: 493.88, duration: 0.3 }, // B
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.6 }, // D (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    },
    joyToTheWorld: {
        name: 'Joy to the World',
        notes: [
            { freq: 523.25, duration: 0.3 }, // C (high)
            { freq: 493.88, duration: 0.3 }, // B
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.6 }, // G (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.6 }, // E (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.6 }, // D (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 293.66, duration: 0.3 }, // D
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    },
    oChristmasTree: {
        name: 'O Christmas Tree',
        notes: [
            { freq: 261.63, duration: 0.4 }, // C
            { freq: 293.66, duration: 0.4 }, // D
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 261.63, duration: 0.4 }, // C
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 329.63, duration: 0.4 }, // E
            { freq: 349.23, duration: 0.4 }, // F
            { freq: 392.00, duration: 0.6 }, // G (long)
            { freq: 0, duration: 0.2 }, // Rest
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 440.00, duration: 0.3 }, // A
            { freq: 392.00, duration: 0.3 }, // G
            { freq: 349.23, duration: 0.3 }, // F
            { freq: 329.63, duration: 0.3 }, // E
            { freq: 261.63, duration: 0.6 }, // C (long)
            { freq: 0, duration: 0.3 } // Rest
        ]
    }
};

// Play a note
function playNote(frequency, duration, startTime) {
    if (!audioContext || frequency === 0) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    // Envelope for smoother sound
    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    oscillator.start(now);
    oscillator.stop(now + duration);
}

// Play current song continuously
function playCurrentSong() {
    try {
        if (!isPlayingMusic || gameState !== 'playing') return;
        
        const song = christmasSongs[currentSong];
        if (!song || !song.notes || song.notes.length === 0) return;
        
        if (currentNoteIndex >= song.notes.length) {
            currentNoteIndex = 0;
        }
        
        const note = song.notes[currentNoteIndex];
        if (!note) {
            currentNoteIndex = 0;
            return;
        }
        
        if (note.freq > 0 && audioContext) {
            playNote(note.freq, note.duration, audioContext.currentTime);
        }
        
        currentNoteIndex = (currentNoteIndex + 1) % song.notes.length;
        
        // Schedule next note
        const delay = Math.max(50, (note.duration * 1000) + 50); // Ensure minimum delay
        
        if (musicTimeout) clearTimeout(musicTimeout);
        musicTimeout = setTimeout(() => {
            if (isPlayingMusic && gameState === 'playing') {
                playCurrentSong();
            }
        }, delay);
    } catch (error) {
        console.error('Error playing music:', error);
        isPlayingMusic = false;
    }
}

// Change song
function changeSong(songKey) {
    if (!christmasSongs[songKey]) return;
    
    currentSong = songKey;
    currentNoteIndex = 0;
    
    // Update UI
    const nowPlaying = document.getElementById('nowPlaying');
    nowPlaying.textContent = `Now Playing: ${christmasSongs[songKey].name}`;
    
    // Update dropdown selector
    const songSelect = document.getElementById('songSelect');
    if (songSelect) {
        songSelect.value = songKey;
    }
    
    // Restart music if it's playing
    if (isPlayingMusic && gameState === 'playing') {
        if (musicTimeout) clearTimeout(musicTimeout);
        playCurrentSong();
    }
}

// Randomly select a new Christmas song
function selectRandomSong() {
    const songKeys = Object.keys(christmasSongs);
    const randomIndex = Math.floor(Math.random() * songKeys.length);
    const randomSongKey = songKeys[randomIndex];
    changeSong(randomSongKey);
}

// Start the game
function startGame() {
    gameState = 'playing';
    gameStarted = true;
    startScreen.style.display = 'none';
    
    // Initialize audio context and start music
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    isPlayingMusic = true;
    currentNoteIndex = 0;
    
    // Initialize snow
    initSnow();
    
    // Select a random song for the first level
    selectRandomSong();
    playCurrentSong();
    
    // Spawn initial nuts immediately when game starts
    spawnInitialNuts();
}

// Draw Nutcracker
function drawNutcracker() {
    ctx.save();
    
    // Add glow effect when powered up
    if (isPoweredUp) {
        // Create a pulsing glow effect
        const glowIntensity = 15 + Math.sin(Date.now() / 200) * 5; // Pulsing effect
        ctx.shadowBlur = glowIntensity;
        ctx.shadowColor = '#00FFFF'; // Cyan glow
    }
    
    // Body (rectangle)
    ctx.fillStyle = '#8B4513'; // Brown
    ctx.fillRect(nutcracker.x - nutcracker.width/2, nutcracker.y, nutcracker.width, nutcracker.height - 20);
    
    // Head (circle)
    ctx.fillStyle = '#D2691E'; // Chocolate
    ctx.beginPath();
    ctx.arc(nutcracker.x, nutcracker.y, 30, 0, Math.PI * 2);
    ctx.fill();
    
    // Hat
    ctx.fillStyle = '#000080'; // Navy blue
    ctx.fillRect(nutcracker.x - 25, nutcracker.y - 50, 50, 20);
    ctx.fillRect(nutcracker.x - 15, nutcracker.y - 60, 30, 10);
    
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(nutcracker.x - 10, nutcracker.y - 5, 3, 0, Math.PI * 2);
    ctx.arc(nutcracker.x + 10, nutcracker.y - 5, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Mouth (the cracking part - animated)
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    if (nutcracker.mouthOpen) {
        // Open mouth - draw as an arc or wider opening
        ctx.beginPath();
        ctx.arc(nutcracker.x, nutcracker.y + 15, 12, 0, Math.PI);
        ctx.stroke();
    } else {
        // Closed mouth - horizontal line
        ctx.moveTo(nutcracker.x - 15, nutcracker.y + 15);
        ctx.lineTo(nutcracker.x + 15, nutcracker.y + 15);
        ctx.stroke();
    }
    
    ctx.restore(); // Restore shadow settings
    
    // Store mouth Y position for collision
    nutcracker.mouthY = nutcracker.y + 15;
    
    // Update mouth animation
    if (nutcracker.mouthOpen) {
        nutcracker.mouthAnimationFrame++;
        if (nutcracker.mouthAnimationFrame > 15) { // Open for 15 frames
            nutcracker.mouthOpen = false;
            nutcracker.mouthAnimationFrame = 0;
        }
    }
}

// Draw Nut
function drawNut(nut) {
    let mainColor, highlightColor, lineColor;
    
    // Set colors based on nut type
    if (nut.type === 'blue') {
        mainColor = '#4169E1'; // Royal blue
        highlightColor = '#6495ED'; // Lighter blue
        lineColor = '#1E90FF';
    } else if (nut.type === 'red') {
        mainColor = '#DC143C'; // Crimson red
        highlightColor = '#FF6347'; // Tomato red
        lineColor = '#B22222';
    } else {
        // Brown (default)
        mainColor = '#8B4513';
        highlightColor = '#A0522D';
        lineColor = '#654321';
    }
    
    // Main nut body (oval)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.ellipse(nut.x, nut.y, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Nut highlight
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.ellipse(nut.x - 3, nut.y - 2, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Crack line (subtle)
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(nut.x - 8, nut.y);
    ctx.lineTo(nut.x + 8, nut.y);
    ctx.stroke();
}

// Spawn a new nut
function spawnNut() {
    if (Math.random() < nutSpawnRate) {
        const rand = Math.random();
        let nutType = 'brown'; // Default: brown nut (gives points)
        
        // 70% brown, 15% blue (power-up), 15% red (dangerous)
        if (rand < 0.7) {
            nutType = 'brown';
        } else if (rand < 0.85) {
            nutType = 'blue';
        } else {
            nutType = 'red';
        }
        
        nuts.push({
            x: Math.random() * (canvas.width - 30) + 15,
            y: -20,
            radius: 12,
            type: nutType
        });
    }
}

// Initialize snowflakes
function initSnow() {
    snowflakes = [];
    const snowCount = 50; // Number of snowflakes
    for (let i = 0; i < snowCount; i++) {
        snowflakes.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius: Math.random() * 3 + 1, // Size between 1-4
            speed: Math.random() * 1 + 0.5, // Speed between 0.5-1.5
            sway: Math.random() * 0.5 + 0.2, // Horizontal sway
            swayOffset: Math.random() * Math.PI * 2 // Random starting position for sway
        });
    }
}

// Update snowflakes
function updateSnow() {
    snowflakes.forEach(snowflake => {
        // Move down
        snowflake.y += snowflake.speed;
        
        // Horizontal sway (side to side motion)
        snowflake.x += Math.sin(snowflake.swayOffset) * snowflake.sway;
        snowflake.swayOffset += 0.02;
        
        // Reset if off screen
        if (snowflake.y > canvas.height) {
            snowflake.y = -10;
            snowflake.x = Math.random() * canvas.width;
        }
        
        // Reset if off screen horizontally
        if (snowflake.x < 0) {
            snowflake.x = canvas.width;
        } else if (snowflake.x > canvas.width) {
            snowflake.x = 0;
        }
    });
}

// Draw snowflakes
function drawSnow() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    snowflakes.forEach(snowflake => {
        ctx.beginPath();
        ctx.arc(snowflake.x, snowflake.y, snowflake.radius, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Update game objects
function update() {
    // Always update snow (even when paused/not playing)
    updateSnow();
    
    if (gameState !== 'playing' || !gameStarted || isAdvancingLevel) return;
    
    // Move nutcracker
    if (keys['ArrowLeft'] || keys['a'] || keys['A'] || keys['KeyA']) {
        nutcracker.x = Math.max(nutcracker.width/2, nutcracker.x - nutcracker.speed);
    }
    if (keys['ArrowRight'] || keys['d'] || keys['D'] || keys['KeyD']) {
        nutcracker.x = Math.min(canvas.width - nutcracker.width/2, nutcracker.x + nutcracker.speed);
    }
    
    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const text = floatingTexts[i];
        if (text.text) {
            // Level up text - stays in center, fades out
            text.life--;
            text.alpha = text.life / 120;
        } else {
            // "+1" text - moves up
            text.y -= 2;
            text.life--;
            text.alpha = text.life / 60;
        }
        if (text.life <= 0) {
            floatingTexts.splice(i, 1);
        }
    }
    
    // Spawn nuts
    spawnNut();
    
    // Update nuts
    for (let i = nuts.length - 1; i >= 0; i--) {
        const nut = nuts[i];
        nut.y += nutSpeed;
        
        // Check collision with nutcracker head (any part of the head)
        // Head is a circle with radius 30, centered at nutcracker.x, nutcracker.y
        const headRadius = 30;
        const nutRadius = nut.radius;
        const dx = nut.x - nutcracker.x;
        const dy = nut.y - nutcracker.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Check if nut touches any part of the head (circle collision)
        if (distance < headRadius + nutRadius) {
            // Handle different nut types
            if (nut.type === 'red') {
                // Red nut - game over unless powered up
                if (!isPoweredUp) {
                    gameState = 'lost';
                    showGameOver('Game Over! 😢', `You touched a red nut! Level ${currentLevel} failed.`);
                    nuts.splice(i, 1);
                    break;
                } else {
                    // Powered up - can catch red nut safely and get a point
                    isPoweredUp = false;
                    powerUpIndicator.style.display = 'none';
                    
                    // Give a point for catching red nut while powered up
                    score++;
                    scoreElement.textContent = `Cracked Nuts: ${score} / ${NUTS_PER_LEVEL}`;
                    
                    // Animate mouth opening
                    nutcracker.mouthOpen = true;
                    nutcracker.mouthAnimationFrame = 0;
                    
                    // Create floating "+1" text
                    floatingTexts.push({
                        x: nut.x,
                        y: nut.y,
                        life: 60,
                        alpha: 1.0
                    });
                    
                    nuts.splice(i, 1);
                    
                    // Check level completion
                    if (score >= NUTS_PER_LEVEL && !isAdvancingLevel) {
                        if (currentLevel >= MAX_LEVEL) {
                            // Completed all levels - win!
                            gameState = 'won';
                            showGameOver('You Win! 🎉', `Congratulations! You completed all ${MAX_LEVEL} levels!`);
                        } else {
                            // Show level ready screen
                            isAdvancingLevel = true;
                            showLevelReadyScreen();
                        }
                    }
                    continue;
                }
            } else if (nut.type === 'blue') {
                // Blue nut - gives power-up, no points
                isPoweredUp = true;
                powerUpIndicator.style.display = 'block';
                
                // Animate mouth opening
                nutcracker.mouthOpen = true;
                nutcracker.mouthAnimationFrame = 0;
                
                // Create floating "POWER UP!" text
                floatingTexts.push({
                    x: nut.x,
                    y: nut.y,
                    life: 60,
                    alpha: 1.0,
                    text: 'POWER UP!'
                });
                
                nuts.splice(i, 1);
                continue;
            } else {
                // Brown nut - gives points
                score++;
                scoreElement.textContent = `Cracked Nuts: ${score} / ${NUTS_PER_LEVEL}`;
                
                // Animate mouth opening
                nutcracker.mouthOpen = true;
                nutcracker.mouthAnimationFrame = 0;
                
                // Create floating "+1" text
                floatingTexts.push({
                    x: nut.x,
                    y: nut.y,
                    life: 60, // frames to display
                    alpha: 1.0
                });
                
                nuts.splice(i, 1);
                
                // Check level completion
                if (score >= NUTS_PER_LEVEL && !isAdvancingLevel) {
                    if (currentLevel >= MAX_LEVEL) {
                        // Completed all levels - win!
                        gameState = 'won';
                        showGameOver('You Win! 🎉', `Congratulations! You completed all ${MAX_LEVEL} levels!`);
                    } else {
                        // Show level ready screen
                        isAdvancingLevel = true;
                        showLevelReadyScreen();
                    }
                }
                continue;
            }
        }
        
        // Check if nut fell off screen
        if (nut.y > canvas.height + 20) {
            // Blue nuts don't count as missed
            if (nut.type !== 'blue') {
                // Nut fell off screen (missed)
                fallenNuts++;
                fallenElement.textContent = `Missed Nuts: ${fallenNuts} / ${MAX_FALLEN_NUTS_PER_LEVEL}`;
                
                // Check lose condition - 10 nuts have fallen off this level
                if (fallenNuts >= MAX_FALLEN_NUTS_PER_LEVEL) {
                    gameState = 'lost';
                    showGameOver('Game Over! 😢', `Level ${currentLevel} failed! ${fallenNuts} nuts fell off the screen.`);
                    nuts.splice(i, 1);
                    break;
                }
            }
            // Remove the nut (whether it counted or not)
            nuts.splice(i, 1);
        }
    }
}

// Draw everything
function draw() {
    // Clear canvas with sky color
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw clouds
    drawClouds();
    
    // Draw snow (always visible)
    drawSnow();
    
    // Only draw game elements if game has started
    if (gameStarted) {
        // Draw nuts
        nuts.forEach(drawNut);
        
        // Draw floating texts
        floatingTexts.forEach(text => {
            ctx.save();
            ctx.globalAlpha = text.alpha;
            if (text.text) {
                // Different text types
                if (text.text.includes('Level')) {
                    ctx.fillStyle = '#FFD700'; // Gold for level up
                    ctx.font = 'bold 48px Arial';
                } else if (text.text === 'POWER UP!') {
                    ctx.fillStyle = '#00FFFF'; // Cyan for power up
                    ctx.font = 'bold 28px Arial';
                } else if (text.text === 'SAFE!') {
                    ctx.fillStyle = '#4CAF50'; // Green for safe
                    ctx.font = 'bold 28px Arial';
                } else {
                    ctx.fillStyle = '#FFD700'; // Gold default
                    ctx.font = 'bold 48px Arial';
                }
                ctx.textAlign = 'center';
                ctx.fillText(text.text, text.x, text.y);
            } else {
                // "+1" text
                ctx.fillStyle = '#4CAF50'; // Green
                ctx.font = 'bold 24px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('+1', text.x, text.y);
            }
            ctx.restore();
        });
        
        // Draw nutcracker
        drawNutcracker();
    }
}

// Draw decorative clouds
function drawClouds() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    // Cloud 1
    drawCloud(150, 80, 40);
    drawCloud(400, 120, 50);
    drawCloud(650, 100, 45);
}

function drawCloud(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.arc(x + size * 0.6, y, size * 0.8, 0, Math.PI * 2);
    ctx.arc(x + size * 1.2, y, size * 0.7, 0, Math.PI * 2);
    ctx.arc(x + size * 0.6, y - size * 0.5, size * 0.6, 0, Math.PI * 2);
    ctx.fill();
}

// Show level ready screen
function showLevelReadyScreen() {
    gameState = 'levelReady';
    isPoweredUp = false; // Reset power-up between levels
    powerUpIndicator.style.display = 'none';
    readyLevelNumber.textContent = currentLevel + 1;
    levelReadyScreen.style.display = 'block';
}

// Continue to next level after ready screen
function continueToNextLevel() {
    levelReadyScreen.style.display = 'none';
    gameState = 'playing';
    isAdvancingLevel = false;
    
    try {
        if (currentLevel >= MAX_LEVEL) return; // Safety check
        
        currentLevel++;
        score = 0;
        fallenNuts = 0;
        nuts = [];
        floatingTexts = [];
        updateLevelDifficulty();
        levelElement.textContent = `Level: ${currentLevel} / ${MAX_LEVEL}`;
        scoreElement.textContent = `Cracked Nuts: 0 / ${NUTS_PER_LEVEL}`;
        fallenElement.textContent = `Missed Nuts: 0 / ${MAX_FALLEN_NUTS_PER_LEVEL}`;
        
        // Select a new random song for this level
        selectRandomSong();
        
        // Spawn initial nuts immediately when level starts
        spawnInitialNuts();
    } catch (error) {
        console.error('Error advancing level:', error);
        isAdvancingLevel = false;
    }
}

// Spawn initial nuts when level starts
function spawnInitialNuts() {
    // Spawn 2-3 nuts immediately
    const initialCount = 2 + Math.floor(Math.random() * 2); // 2 or 3 nuts
    for (let i = 0; i < initialCount; i++) {
        const rand = Math.random();
        let nutType = 'brown';
        
        // 70% brown, 15% blue, 15% red
        if (rand < 0.7) {
            nutType = 'brown';
        } else if (rand < 0.85) {
            nutType = 'blue';
        } else {
            nutType = 'red';
        }
        
        nuts.push({
            x: Math.random() * (canvas.width - 30) + 15,
            y: -20 - (i * 40), // Stagger them vertically
            radius: 12,
            type: nutType
        });
    }
}

// Pause game
function pauseGame() {
    gameState = 'paused';
    pauseScreen.style.display = 'block';
}

// Resume game
function resumeGame() {
    gameState = 'playing';
    pauseScreen.style.display = 'none';
}

// Quit game
function quitGame() {
    gameState = 'lost';
    isPlayingMusic = false;
    if (musicTimeout) clearTimeout(musicTimeout);
    pauseScreen.style.display = 'none';
    showGameOver('Game Quit', 'You quit the game. Thanks for playing!');
}

// Show game over screen
function showGameOver(title, message) {
    gameOverTitle.textContent = title;
    gameOverMessage.textContent = message;
    gameOverDiv.style.display = 'block';
    isPlayingMusic = false; // Stop music when game ends
}

// Restart game
function restartGame() {
    gameState = 'playing';
    gameStarted = true;
    isAdvancingLevel = false;
    isPoweredUp = false;
    powerUpIndicator.style.display = 'none';
    currentLevel = 1;
    score = 0;
    fallenNuts = 0;
    nuts = [];
    floatingTexts = [];
    nutcracker.x = canvas.width / 2;
    nutcracker.mouthOpen = false;
    nutcracker.mouthAnimationFrame = 0;
    updateLevelDifficulty();
    levelElement.textContent = `Level: ${currentLevel} / ${MAX_LEVEL}`;
    scoreElement.textContent = `Cracked Nuts: 0 / ${NUTS_PER_LEVEL}`;
    fallenElement.textContent = `Missed Nuts: 0 / ${MAX_FALLEN_NUTS_PER_LEVEL}`;
    gameOverDiv.style.display = 'none';
    startScreen.style.display = 'none';
    levelReadyScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    
    // Resume music if it stopped
    if (!isPlayingMusic && audioContext) {
        isPlayingMusic = true;
        currentNoteIndex = 0;
        playCurrentSong();
    }
}

// Music control functions
function stopMusic() {
    isPlayingMusic = false;
    if (musicTimeout) {
        clearTimeout(musicTimeout);
        musicTimeout = null;
    }
}

function startMusic() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    if (gameState === 'playing' && gameStarted) {
        isPlayingMusic = true;
        currentNoteIndex = 0;
        playCurrentSong();
    }
}

restartBtn.addEventListener('click', restartGame);

// Song selector event listener
const songSelect = document.getElementById('songSelect');
songSelect.addEventListener('change', (e) => {
    changeSong(e.target.value);
});

// Music control buttons
playMusicBtn.addEventListener('click', startMusic);
stopMusicBtn.addEventListener('click', stopMusic);

// Initialize game
updateLevelDifficulty();
levelElement.textContent = `Level: ${currentLevel} / ${MAX_LEVEL}`;
scoreElement.textContent = `Cracked Nuts: 0 / ${NUTS_PER_LEVEL}`;
fallenElement.textContent = `Missed Nuts: 0 / ${MAX_FALLEN_NUTS_PER_LEVEL}`;
initSnow(); // Initialize snow effect

// Game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start the game
gameLoop();

