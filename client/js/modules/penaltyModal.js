// // ========== PENALTY MODAL ==========
// let penaltyModal = null;
// let isWaitingForPenalty = false;

// function closePenaltyModal() {
//     if (penaltyModal) {
//         penaltyModal.remove();
//         penaltyModal = null;
//     }
//     isWaitingForPenalty = false;
//     window.discardMode = false;
//     window.discardOptions = [];
    
//     if (window.currentGame) {
//         renderGame(window.currentGame);
//     }
// }

// function showPenaltyModal(handCards) {
//     closePenaltyModal();
    
//     isWaitingForPenalty = true;
//     window.discardMode = true;
//     window.discardOptions = handCards;
    
//     const modal = document.createElement("div");
//     modal.id = "penalty-modal";
//     modal.style.position = "fixed";
//     modal.style.top = "0";
//     modal.style.left = "0";
//     modal.style.width = "100%";
//     modal.style.height = "100%";
//     modal.style.background = "rgba(0,0,0,0.85)";
//     modal.style.display = "flex";
//     modal.style.justifyContent = "center";
//     modal.style.alignItems = "center";
//     modal.style.zIndex = "10000";
    
//     const modalContent = document.createElement("div");
//     modalContent.style.background = "#2c2c3e";
//     modalContent.style.padding = "25px";
//     modalContent.style.borderRadius = "15px";
//     modalContent.style.border = "3px solid #e74c3c";
//     modalContent.style.maxWidth = "550px";
//     modalContent.style.width = "90%";
//     modalContent.style.textAlign = "center";
    
//     modalContent.innerHTML = `
//         <h2 style="color: #e74c3c; margin-top: 0;">⚠️ TẤN CÔNG THẤT BẠI! ⚠️</h2>
//         <p>Bạn đã không đủ điểm để thu phục quái vật.</p>
//         <p style="color: #ffd43b;">👉 Hãy chọn <strong>1 lá bài</strong> để bỏ làm penalty:</p>
//         <div id="penalty-cards" style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin: 15px 0; max-height: 300px; overflow-y: auto; padding: 10px;"></div>
//     `;
    
//     modal.appendChild(modalContent);
//     document.body.appendChild(modal);
//     penaltyModal = modal;
    
//     const cardsContainer = modalContent.querySelector("#penalty-cards");
    
//     if (handCards && handCards.length > 0) {
//         handCards.forEach(card => {
//             const cardDiv = document.createElement("div");
//             cardDiv.style.border = `2px solid ${getColor(card.color) || "#fff"}`;
//             cardDiv.style.padding = "15px 12px";
//             cardDiv.style.borderRadius = "8px";
//             cardDiv.style.cursor = "pointer";
//             cardDiv.style.background = "#1a1a2e";
//             cardDiv.style.minWidth = "60px";
//             cardDiv.style.textAlign = "center";
//             cardDiv.style.transition = "0.2s";
            
//             cardDiv.onmouseenter = () => {
//                 cardDiv.style.transform = "scale(1.05)";
//                 cardDiv.style.background = "#3a3a5a";
//             };
//             cardDiv.onmouseleave = () => {
//                 cardDiv.style.transform = "scale(1)";
//                 cardDiv.style.background = "#1a1a2e";
//             };
//             cardDiv.onclick = () => discardPenalty(card.id);
            
//             if (card.type === "lucky") {
//                 cardDiv.innerHTML = `🐞<br><small>Ladybug</small>`;
//                 cardDiv.style.borderColor = "#ffd700";
//             } else {
//                 cardDiv.innerHTML = `<b style="font-size:22px">${card.value}</b><br><small>${card.color || ""}</small>`;
//             }
//             cardsContainer.appendChild(cardDiv);
//         });
//     }
// }

// function discardPenalty(cardId) {
//     if (!isWaitingForPenalty) return;
    
//     const roomId = new URLSearchParams(window.location.search).get('room') || 'room1';
//     socket.emit("discardPenalty", { roomId, cardId });
//     AudioManager.play('discard');
//     closePenaltyModal();
//     window.selected = [];
// }

// ========== MODAL CHỌN BÀI PENALTY ==========
console.log("[MODULE] penaltyModal.js loading...");

let penaltyModal = null;
window.isWaitingForPenalty = false;

function showPenaltyModal(handCards, callback) {
    console.log("[PenaltyModal] Showing penalty modal, cards:", handCards.length);
    
    // Đóng modal cũ nếu có
    if (penaltyModal) penaltyModal.remove();
    
    window.isWaitingForPenalty = true;
    window.discardMode = true;
    
    penaltyModal = document.createElement("div");
    penaltyModal.id = "penalty-modal";
    penaltyModal.style.position = "fixed";
    penaltyModal.style.top = "0";
    penaltyModal.style.left = "0";
    penaltyModal.style.width = "100%";
    penaltyModal.style.height = "100%";
    penaltyModal.style.background = "rgba(0,0,0,0.85)";
    penaltyModal.style.display = "flex";
    penaltyModal.style.justifyContent = "center";
    penaltyModal.style.alignItems = "center";
    penaltyModal.style.zIndex = "10000";
    
    let cardsHtml = "";
    handCards.forEach(card => {
        cardsHtml += `<div class="penalty-card" data-id="${card.id}" style="border:2px solid ${getColor(card.color)}; padding:15px; margin:5px; border-radius:8px; cursor:pointer; background:#1a1a2e; display:inline-block; text-align:center;">
            ${card.type === "lucky" ? "🐞" : `<b style="font-size:20px">${card.value}</b><br><small>${card.color}</small>`}
        </div>`;
    });
    
    penaltyModal.innerHTML = `
        <div style="background:#2c2c3e; padding:25px; border-radius:15px; border:3px solid #e74c3c; text-align:center; max-width:500px;">
            <h2 style="color:#e74c3c;">⚠️ TẤN CÔNG THẤT BẠI! ⚠️</h2>
            <p>Bạn đã không đủ điểm để thu phục quái vật.</p>
            <p>👉 Hãy chọn <strong>1 lá bài</strong> để bỏ làm penalty:</p>
            <div style="display:flex; flex-wrap:wrap; justify-content:center;">${cardsHtml}</div>
        </div>
    `;
    document.body.appendChild(penaltyModal);
    
    document.querySelectorAll('.penalty-card').forEach(el => {
        el.onclick = () => {
            const cardId = el.dataset.id;
            console.log("[PenaltyModal] Selected card for discard:", cardId);
            if (callback) callback(cardId);
            closePenaltyModal();
        };
    });
}

function closePenaltyModal() {
    console.log("[PenaltyModal] Closing");
    if (penaltyModal) {
        penaltyModal.remove();
        penaltyModal = null;
    }
    window.isWaitingForPenalty = false;
    window.discardMode = false;
    window.discardOptions = [];
}

console.log("[MODULE] penaltyModal.js loaded");