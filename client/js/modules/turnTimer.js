// ========== TIMER CHO MỖI LƯỢT ==========
console.log("[MODULE] turnTimer.js loading...");

let turnTimer = null;

function startTurnTimer(callback) {
    if (turnTimer) clearTimeout(turnTimer);
    console.log("[Timer] Starting turn timer (60s)");
    turnTimer = setTimeout(() => {
        console.log("[Timer] Timeout! Auto end turn");
        if (callback) callback();
    }, 60000);
}

function stopTurnTimer() {
    if (turnTimer) {
        clearTimeout(turnTimer);
        turnTimer = null;
        console.log("[Timer] Stopped turn timer");
    }
}

console.log("[MODULE] turnTimer.js loaded");