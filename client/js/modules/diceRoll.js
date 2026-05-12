// // ========== DICE ROLL ANIMATION ==========
// let diceModal = null;
// let diceTimeout = null;

// function showDiceRoll(dice, diceTotal, bonus, total, required, combo, monsterName, playerName) {
//     if (diceModal) {
//         try {
//             diceModal.remove();
//         } catch(e) {}
//         diceModal = null;
//     }
//     if (diceTimeout) {
//         clearTimeout(diceTimeout);
//         diceTimeout = null;
//     }
    
//     if (!dice || !Array.isArray(dice) || dice.length === 0) return;
    
//     const modal = document.createElement("div");
//     modal.className = "dice-container";
//     modal.id = "dice-roll-modal";
    
//     let diceHTML = '<div style="margin-bottom: 20px; font-size: 20px; font-weight: bold; color: #ffd43b;">🎲 ' + playerName + ' đang tung xúc xắc... 🎲</div>';
//     diceHTML += '<div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 15px;">';
    
//     for (let i = 0; i < dice.length; i++) {
//         const value = dice[i];
//         diceHTML += `
//             <div style="width: 80px; height: 80px; background: white; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 48px; font-weight: bold; color: #333; box-shadow: 0 8px 20px rgba(0,0,0,0.3); animation: rollDice 0.4s ease-in-out;">
//                 ${value}
//             </div>
//         `;
//     }
    
//     diceHTML += '</div>';
//     diceHTML += `<div class="dice-total">🎲 Tổng xúc xắc: <span style="font-size: 28px; color: #f1c40f;">${diceTotal}</span> + Bonus(<span style="color: #9b59b6;">${bonus}</span>) = <span style="font-size: 28px; color: #f1c40f;">${total}</span> / Cần ${required}</div>`;
//     diceHTML += `<div style="margin-top: 12px; font-size: 16px; color: #aaa;">⚔️ Combo: ${combo} | 🎯 Mục tiêu: ${monsterName}</div>`;
//     diceHTML += `<button onclick="closeDiceModal()" style="margin-top: 20px; padding: 8px 20px; background: #e74c3c; border: none; border-radius: 8px; color: white; cursor: pointer;">Đóng</button>`;
    
//     modal.innerHTML = diceHTML;
//     document.body.appendChild(modal);
//     diceModal = modal;
    
//     diceTimeout = setTimeout(() => {
//         closeDiceModal();
//     }, 5000);
// }

// window.closeDiceModal = function() {
//     if (diceModal) {
//         diceModal.remove();
//         diceModal = null;
//     }
//     if (diceTimeout) {
//         clearTimeout(diceTimeout);
//         diceTimeout = null;
//     }
// };

// ========== HIỆU ỨNG XÚC XẮC ==========
console.log("[MODULE] diceRoll.js loading...");

let diceModal = null;

function showDiceRoll(dice, diceTotal, bonus, total, required, combo, monsterName, playerName) {
    console.log("[DiceRoll] Showing dice roll");
    if (diceModal) diceModal.remove();
    
    // Xác định kết quả tạm thời (sẽ cập nhật sau)
    const isWin = total >= required;
    const resultText = isWin ? "✅ THẮNG!" : "❌ THUA!";
    const resultColor = isWin ? "#2ecc71" : "#e74c3c";
    
    diceModal = document.createElement("div");
    diceModal.style.position = "fixed";
    diceModal.style.top = "50%";
    diceModal.style.left = "50%";
    diceModal.style.transform = "translate(-50%, -50%)";
    diceModal.style.background = "rgba(0,0,0,0.95)";
    diceModal.style.padding = "30px";
    diceModal.style.borderRadius = "24px";
    diceModal.style.border = "3px solid #ffd43b";
    diceModal.style.zIndex = "10000";
    diceModal.style.textAlign = "center";
    diceModal.style.minWidth = "350px";
    
    diceModal.innerHTML = `
        <h3 style="color:#ffd43b; margin:0 0 15px 0;">🎲 ${playerName} TUNG XÚC XẮC 🎲</h3>
        <div style="display:flex; gap:15px; justify-content:center; flex-wrap:wrap; margin:15px 0;">
            ${dice.map(v => `<div style="width:70px;height:70px;background:white;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:bold;color:#333;box-shadow:0 4px 10px rgba(0,0,0,0.3);">${v}</div>`).join('')}
        </div>
        <div style="font-size:18px; margin:10px 0;">
            Tổng: <strong>${diceTotal}</strong> + Bonus(<span style="color:#9b59b6">${bonus}</span>) = 
            <strong style="color:#ffd43b; font-size:24px;">${total}</strong> / Cần ${required}
        </div>
        <div style="font-size:16px; margin-top:15px; padding-top:10px; border-top:1px solid #444;">
            <span style="color:${resultColor}; font-weight:bold; font-size:18px;">${resultText}</span>
            <div style="font-size:14px; color:#aaa; margin-top:5px;">⚔️ Combo: ${combo} | 🎯 ${monsterName}</div>
        </div>
        <button onclick="this.parentElement.remove()" style="margin-top:15px; padding:8px 20px; background:#e74c3c; border:none; border-radius:8px; color:white; cursor:pointer;">Đóng</button>
    `;
    document.body.appendChild(diceModal);
    
    // Tự động đóng sau 4 giây
    setTimeout(() => { if (diceModal) diceModal.remove(); }, 4000);
}

console.log("[MODULE] diceRoll.js loaded");