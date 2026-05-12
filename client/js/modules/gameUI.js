// ========== MÀU SẮC GIAO DIỆN ==========
function getColor(color) {
    const map = { 
        red: "#ff6b6b", 
        blue: "#4dabf7", 
        green: "#69db7c", 
        yellow: "#ffd43b", 
        purple: "#b197fc",
        gold: "#ffd700",
        orange: "#ffa500"
    };
    return map[color] || "#adb5bd";
}

function getBorderColor(card) {
    if (card.is_dragon) return "#e74c3c";
    if (card.type === "creature") return "#2ecc71";
    if (card.type === "enhancement") return "#9b59b6";
    if (card.type === "event") return "#e67e22";
    return "white";
}

// ========== TOGGLE CARD ==========
window.toggleCard = function(cardId) {
    console.log("=== TOGGLE CARD (window) ===");
    console.log("cardId:", cardId);
    
    if (window.discardMode || window.isWaitingForPenalty) {
        console.log("❌ Toggle bị chặn");
        return;
    }
    
    const index = window.selected.indexOf(cardId);
    console.log("index trong selected:", index);
    
    if (index > -1) {
        console.log("🔊 GỌI AudioManager.play('deselect-card')");
        window.selected.splice(index, 1);
        AudioManager.play('deselect-card');
    } else if (window.selected.length < 6) {
        console.log("🔊 GỌI AudioManager.play('select-card')");
        window.selected.push(cardId);
        AudioManager.play('select-card');
    } else {
        console.log("❌ Đã đủ 6 lá");
        alert("Chỉ được chọn tối đa 6 lá để tấn công!");
    }
    
    console.log("selected sau:", window.selected);
    renderGame(window.currentGame);
};

// Đồng bộ với hàm toggleCard cũ (nếu có)
const toggleCard = window.toggleCard;

// ========== CÁC HÀM KHÁC ==========
function triggerEvent(eventId) {
    console.log("=== TRIGGER EVENT ===");
    console.log("eventId:", eventId);
    AudioManager.play('event-trigger');
    const roomId = new URLSearchParams(window.location.search).get('room') || 'room1';
    socket.emit("triggerEvent", { roomId, eventId });
}

window.useLadybug = function(cardId) {
    console.log("=== USE LADYBUG ===");
    const roomId = new URLSearchParams(window.location.search).get('room') || 'room1';
    AudioManager.play('draw-card');
    socket.emit("useLadybug", { roomId, cardId });
    window.selected = [];
};


// // ========== ATTACK ==========
// window.attack = function(monsterId) {
//     console.log("=== ATTACK CALLED ===");
//     console.log("monsterId:", monsterId);
//     console.log("selected cards:", window.selected);
//     console.log("selectedCombo:", window.selectedCombo);
    
//     if (window.selected.length === 0) {
//         // alert("Hãy chọn bài để tấn công!");
//         return;
//     }
//     if (window.isWaitingForPenalty) {
//         // alert("Đang chờ chọn bài penalty!");
//         return;
//     }
    
//     if (window.availableCombos && window.availableCombos.length > 1 && !window.selectedCombo) {
//         // alert("Vui lòng chọn combo trước khi tấn công!");
//         return;
//     }
    
//     // Phát âm thanh tấn công
//     if (typeof AudioManager !== 'undefined') AudioManager.play('attack');
    
//     // Gửi sự kiện lên server (KHÔNG DELAY)
//     const roomId = "room1";
//     console.log("📨 Emitting attackMonster:", {
//         roomId,
//         cardIds: window.selected,
//         monsterId,
//         selectedCombo: window.selectedCombo || null
//     });
    
//     socket.emit("attackMonster", { 
//         roomId, 
//         cardIds: window.selected, 
//         monsterId,
//         selectedCombo: window.selectedCombo || null
//     });
    
//     // Reset selection
//     window.selected = [];
//     window.selectedCombo = null;
//     window.availableCombos = null;
// };

// ========== ATTACK ==========
window.attack = function(monsterId) {
    console.log("=== ATTACK CALLED ===");
    console.log("monsterId:", monsterId);
    console.log("selected cards:", window.selected);
    console.log("selectedCombo:", window.selectedCombo);
    
    if (window.selected.length === 0) {
        alert("Hãy chọn bài để tấn công!");
        return;
    }
    if (window.isWaitingForPenalty) {
        alert("Đang chờ chọn bài penalty!");
        return;
    }
    
    // Nếu có nhiều combo và chưa chọn combo thì báo lỗi
    if (window.availableCombos && window.availableCombos.length > 1 && !window.selectedCombo) {
        alert("Vui lòng chọn combo trước khi tấn công!");
        return;
    }
    
    // Nếu là tấn công đơn (1 lá) thì selectedCombo = "single"
    // Server sẽ xử lý theo cách riêng hoặc dùng strike mặc định
    const comboToSend = window.selectedCombo === "single" ? "strike" : window.selectedCombo;
    
    if (typeof AudioManager !== 'undefined') AudioManager.play('attack');
    
    const roomId = "room1";
    console.log("📨 Emitting attackMonster:", {
        roomId,
        cardIds: window.selected,
        monsterId,
        selectedCombo: comboToSend
    });
    
    socket.emit("attackMonster", { 
        roomId, 
        cardIds: window.selected, 
        monsterId,
        selectedCombo: comboToSend
    });
    
    window.selected = [];
    window.selectedCombo = null;
    window.availableCombos = null;
};