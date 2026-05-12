// ========== HIỂN THỊ LUẬT CHƠI ==========
let rulesModal = null;

function showRules() {
    if (rulesModal) {
        rulesModal.remove();
        rulesModal = null;
    }
    
    const modal = document.createElement("div");
    modal.id = "rules-modal";
    modal.style.position = "fixed";
    modal.style.top = "0";
    modal.style.left = "0";
    modal.style.width = "100%";
    modal.style.height = "100%";
    modal.style.background = "rgba(0,0,0,0.5)";
    modal.style.backdropFilter = "blur(5px)";
    modal.style.display = "flex";
    modal.style.justifyContent = "center";
    modal.style.alignItems = "center";
    modal.style.zIndex = "20000";
    
    const modalContent = document.createElement("div");
    modalContent.style.background = "#1e1e2f";
    modalContent.style.borderRadius = "20px";
    modalContent.style.border = "3px solid #ffd43b";
    modalContent.style.maxWidth = "600px";
    modalContent.style.width = "90%";
    modalContent.style.maxHeight = "80vh";
    modalContent.style.overflowY = "auto";
    modalContent.style.padding = "20px";
    modalContent.style.color = "#f1f1f1";
    modalContent.style.boxShadow = "0 0 50px rgba(0,0,0,0.5)";
    
    modalContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 2px solid #ffd43b; padding-bottom: 10px;">
            <div style="flex: 1;"></div>
            <h2 style="color: #ffd43b; margin: 0; text-align: center; flex: 3; white-space: nowrap; font-size: 20px;">🐉 LUẬT CHƠI DRAGONWOOD 🐉</h2>
            <div style="flex: 1; display: flex; justify-content: flex-end;">
                <button onclick="closeRules()" style="background: #e74c3c; border: none; border-radius: 50%; width: 35px; height: 35px; font-size: 20px; font-weight: bold; cursor: pointer; color: white; display: flex; align-items: center; justify-content: center; line-height: 1;">✕</button>
            </div>
        </div>
        
        <div style="font-size: 13px; line-height: 1.5;">
            <h3 style="color: #4dabf7;">1. THIẾT LẬP (SETUP)</h3>
            <p>• Bộ bài Adventurer (64 lá): Mỗi người được chia <strong>5 lá</strong>. Số còn lại để thành xấp bài rút.</p>
            <p>• Bộ bài Dragonwood (42 lá): Tách 2 lá Rồng ra. Xáo phần còn lại, loại bỏ bớt lá tùy số người chơi (2 ng: bỏ 12, 3 ng: bỏ 10, 4 ng: bỏ 8). Sau đó chèn 2 lá Rồng vào <strong>nửa dưới</strong> của xấp bài.</p>
            <p>• Landscape: Lật <strong>5 lá</strong> đầu tiên từ bộ bài Dragonwood ra giữa bàn. Nếu lật phải lá Sự kiện, nó sẽ xuất hiện và chờ kích hoạt.</p>
            
            <h3 style="color: #4dabf7;">2. CÁCH CHƠI</h3>
            <p>Mỗi lượt, bạn được chọn <strong>MỘT</strong> trong các hành động sau:</p>
            <ul>
                <li><strong>📖 Rút bài (Reload):</strong> Rút 1 lá từ bộ bài Adventurer. Giới hạn tối đa <strong>9 lá</strong> trên tay.</li>
                <li><strong>⚔️ Tấn công (Capture):</strong> Chọn 1 quái vật hoặc cường hóa trên bàn và dùng combo bài để tung xúc xắc.</li>
                <li><strong>⚡ Kích hoạt sự kiện:</strong> Nếu có lá Sự kiện trên bàn, bạn phải kích hoạt nó trước khi làm hành động khác.</li>
            </ul>
            
            <h3 style="color: #4dabf7;">3. COMBO TẤN CÔNG</h3>
            <p>Có 3 kiểu combo, mỗi kiểu yêu cầu các lá bài khác nhau:</p>
            <ul>
                <li><strong>⚔️ STRIKE (Đánh trực diện):</strong> Các lá bài có số <strong>liên tiếp</strong> (ví dụ: 3,4,5).</li>
                <li><strong>👞 STOMP (Giẫm đạp):</strong> Các lá bài có <strong>cùng số</strong> (ví dụ: 7,7,7).</li>
                <li><strong>😱 SCREAM (Tiếng thét):</strong> Các lá bài có <strong>cùng màu</strong> (ví dụ: 4 lá màu xanh).</li>
            </ul>
            <p>💡 <strong>Lưu ý:</strong> Nếu bộ bài của bạn có thể tạo nhiều combo cùng lúc, bạn được <strong>chọn combo</strong> mình muốn dùng!</p>
            
            <h3 style="color: #4dabf7;">4. XÚC XẮC ĐẶC BIỆT</h3>
            <p>Xúc xắc trong Dragonwood có <strong>6 mặt đặc biệt</strong>: 1 mặt số 1, 2 mặt số 2, 2 mặt số 3, 1 mặt số 4.</p>
            <p>• Số xúc xắc được tung = <strong>số lá bài bạn dùng</strong> để tấn công (tối đa 6).</p>
            <p>• Tổng điểm = Tổng xúc xắc + <strong>Bonus từ Enhancement</strong> (nếu có).</p>
            <p>• <strong>Thắng</strong> nếu Tổng điểm ≥ Chỉ số yêu cầu của mục tiêu → Nhận thẻ đó.</p>
            <p>• <strong>Thua</strong> nếu Tổng điểm &lt; Chỉ số yêu cầu → <strong>Bỏ 1 lá bài</strong> bất kỳ trên tay làm penalty.</p>
            
            <h3 style="color: #4dabf7;">5. CÁC LOẠI THẺ</h3>
            <ul>
                <li><span style="color: #2ecc71;">🟢 Quái vật (Creature):</span> Khi hạ gục sẽ nhận được Điểm chiến thắng (VP).</li>
                <li><span style="color: #9b59b6;">🟣 Cường hóa (Enhancement):</span> Khi thu phục sẽ đặt trước mặt và được sử dụng <strong>vĩnh viễn</strong> (cộng điểm vào các cú tung xúc xắc sau).</li>
                <li><span style="color: #e67e22;">🟠 Sự kiện (Event):</span> Khi xuất hiện ở Landscape, nó có tác dụng ngay lập tức lên tất cả người chơi, sau đó bị loại khỏi game.</li>
                <li><span style="color: #ffd700;">🟡 Lucky Ladybug:</span> Khi rút trúng, bỏ nó đi và rút ngay <strong>2 lá</strong> khác.</li>
            </ul>
            
            <h3 style="color: #4dabf7;">6. HIỆU ỨNG ENHANCEMENT (Cường hóa)</h3>
            <ul>
                <li><strong>Friendly Bunny:</strong> Được tung thêm 1 xúc xắc (dùng 1 lần).</li>
                <li><strong>Charmed Potion:</strong> Thay thế cho bất kỳ lá Adventurer nào để tạo combo (dùng 1 lần).</li>
                <li><strong>Lightning Bolt:</strong> Cộng thêm 4 điểm vào lượt tấn công (dùng 1 lần).</li>
                <li><strong>Lucky Mushroom:</strong> Được tung lại 1 xúc xắc (vĩnh viễn).</li>
                <li><strong>Magical Unicorn:</strong> +1 điểm vào tất cả các lượt tấn công (vĩnh viễn).</li>
                <li><strong>Silver Sword:</strong> +2 điểm khi tấn công bằng STRIKE (vĩnh viễn).</li>
                <li><strong>Bucket of Spinach:</strong> +2 điểm khi tấn công bằng STOMP (vĩnh viễn).</li>
                <li><strong>Ghost Disguise:</strong> +2 điểm khi tấn công bằng SCREAM (vĩnh viễn).</li>
                <li><strong>Cloak of Darkness:</strong> +2 điểm vào tất cả các lượt tấn công (vĩnh viễn).</li>
            </ul>
            
            <h3 style="color: #4dabf7;">7. HIỆU ỨNG EVENT (Sự kiện)</h3>
            <ul>
                <li><strong>Quicksand:</strong> Xóa tất cả Cường hóa đang có trên bàn (Landscape).</li>
                <li><strong>Sunny Day:</strong> Tất cả người chơi rút 2 lá bài.</li>
                <li><strong>Thunderstorm:</strong> Tất cả người chơi bỏ 1 lá bài ngẫu nhiên.</li>
                <li><strong>Wind Storm:</strong> Tất cả người chơi chuyền 1 lá bài sang phải.</li>
            </ul>
            
            <h3 style="color: #4dabf7;">8. KẾT THÚC GAME & TÍNH ĐIỂM</h3>
            <p>Game kết thúc khi xảy ra một trong hai trường hợp:</p>
            <ul>
                <li>✅ Cả <strong>2 con Rồng</strong> đã bị tiêu diệt.</li>
                <li>✅ Bộ bài Adventurer đã hết bài rút <strong>2 lần</strong> (xào lại 1 lần).</li>
            </ul>
            <p><strong>Cách tính điểm:</strong></p>
            <ul>
                <li>🏆 Tổng điểm VP trên các thẻ Quái vật đã hạ được.</li>
                <li>🎁 <strong>Bonus 3 điểm</strong> cho người hạ được <strong>nhiều Quái vật nhất</strong> (số lượng thẻ).</li>
                <li>🥇 Người cao điểm nhất thắng. Nếu hòa, ai hạ nhiều quái vật nhất thắng.</li>
            </ul>
            
            <h3 style="color: #4dabf7;">9. LƯU Ý QUAN TRỌNG</h3>
            <ul>
                <li>⚠️ Bạn chỉ được thực hiện <strong>1 hành động</strong> mỗi lượt (Rút bài HOẶC Tấn công).</li>
                <li>⚠️ Khi có Sự kiện trên bàn, bạn <strong>bắt buộc phải kích hoạt</strong> nó trước khi làm hành động khác.</li>
                <li>⚠️ Khi thua, bạn <strong>chỉ bỏ 1 lá bài</strong> bất kỳ (không phải bỏ toàn bộ bài đã dùng).</li>
                <li>⚠️ Enhancement có thể <strong>cộng dồn</strong> với nhau.</li>
            </ul>
            
            <div style="text-align: center; margin-top: 20px; padding-top: 10px; border-top: 1px solid #444;">
                <button onclick="closeRules()" style="background: #3a3a5a; padding: 10px 30px; border: none; border-radius: 8px; cursor: pointer; color: white; font-size: 16px;">Đóng</button>
            </div>
        </div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    rulesModal = modal;
}

function closeRules() {
    if (rulesModal) {
        rulesModal.remove();
        rulesModal = null;
    }
}

window.showRules = showRules;
window.closeRules = closeRules;