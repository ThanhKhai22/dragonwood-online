// ========== QUẢN LÝ COMBO ==========
window.confirmCombo = function() {
    const select = document.getElementById("combo-select");
    if (select) {
        window.selectedCombo = select.value;
        const comboName = select.options[select.selectedIndex].text;
        console.log(`Đã chọn combo: ${comboName} (${window.selectedCombo})`);
        AudioManager.play('combo-select');
        
        const comboSelection = document.getElementById("combo-selection");
        if (comboSelection) comboSelection.remove();
        
        renderGame(window.currentGame);
    }
};

window.onComboChange = function() {
    const select = document.getElementById("combo-select");
    if (select && select.value) {
        window.selectedCombo = select.value;
        console.log("Đã chọn combo:", window.selectedCombo);
        AudioManager.play('combo-select');
        renderGame(window.currentGame);
    }
};

window.resetCombo = function() {
    window.selectedCombo = null;
    window.availableCombos = null;
    renderGame(window.currentGame);
};