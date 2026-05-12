// ========== QUẢN LÝ ÂM THANH ==========
const AudioManager = {
    sounds: {},
    backgroundMusic: null,
    isMusicPlaying: false,
    isUserInteracted: false,
    isMuted: false,
    
    // Nhóm âm thanh: music (nhạc nền), card (thẻ bài), combat (chiến đấu), ui (giao diện)
    groups: {
        music: { volume: 0.6 },
        card: { volume: 0.8, elements: ['select-card', 'deselect-card', 'draw-card', 'discard', 'shuffle-deck'] },
        combat: { volume: 0.9, elements: ['attack', 'dice-roll', 'victory', 'defeat', 'event-trigger', 'enhancement'] },
        ui: { volume: 0.7, elements: ['click', 'hover', 'start-game', 'join-game', 'turn-start', 'game-win', 'combo-select'] }
    },
    
    init() {
        // KHỞI TẠO NHẠC NỀN
        this.backgroundMusic = new Audio('/music/bg-music.wav');
        this.backgroundMusic.loop = true;
        this.backgroundMusic.volume = this.groups.music.volume;
        
        // DANH SÁCH ÂM THANH HIỆU ỨNG - CHÚ Ý ĐƯỜNG DẪN ĐÚNG
        const soundList = {
            'click': '/music/click.wav',                    // Âm thanh click chuột
            'draw-card': '/music/draw-card.mp3',             // Âm thanh rút bài
            'select-card': '/music/select-card.ogg',         // Âm thanh CHỌN bài (cần kiểm tra file)
            'deselect-card': '/music/deselect-card.wav',     // Âm thanh BỎ CHỌN bài
            'combo-select': '/music/combo-select.wav',       // Âm thanh CHỌN COMBO
            'attack': '/music/attack.wav',                   // Âm thanh TẤN CÔNG
            'dice-roll': '/music/dice-roll.mp3',             // Âm thanh ĐỔ XÚC XẮC
            'defeat': '/music/defeat.wav',                   // Âm thanh THUA
            'victory': '/music/victory.wav',                 // Âm thanh THẮNG
            'event-trigger': '/music/event-trigger.wav',     // Âm thanh KÍCH HOẠT EVENT
            'enhancement': '/music/event-trigger.wav',       // Âm thanh NHẬN CƯỜNG HÓA (dùng chung)
            'discard': '/music/discard.wav',                 // Âm thanh BỎ BÀI
            'shuffle-deck': '/music/shuffle-deck.mp3',       // Âm thanh XÀO BÀI
            'start-game': '/music/start-game.mp3',           // Âm thanh BẮT ĐẦU GAME
            'turn-start': '/music/turn-star.wav',            // Âm thanh BẮT ĐẦU LƯỢT
            'join-game': '/music/join-game.wav',             // Âm thanh VÀO PHÒNG
            'game-win': '/music/game-win.wav',               // Âm thanh THẮNG CẢ GAME
            'hover': '/music/hover.mp3'                      // Âm thanh DI CHUỘT
        };
        
        for (const [name, path] of Object.entries(soundList)) {
            this.sounds[name] = new Audio(path);
            this.sounds[name].load();
            // Log để kiểm tra file có tồn tại không
        }
        
        this.backgroundMusic.load();
        this.setupSoundControls();
        this.setupUserInteraction();
    },
    
    setupSoundControls() {
        const toVolume = (val) => parseInt(val) / 10;
        
        // Điều chỉnh âm lượng NHẠC NỀN
        const musicVolume = document.getElementById('musicVolume');
        if (musicVolume) {
            musicVolume.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                this.groups.music.volume = toVolume(val);
                document.getElementById('musicVolumeValue').innerText = val;
                if (!this.isMuted && this.isMusicPlaying && this.groups.music.volume > 0) {
                    this.backgroundMusic.volume = this.groups.music.volume;
                }
                if (val === 0 && this.backgroundMusic) {
                    this.backgroundMusic.pause();
                } else if (val > 0 && !this.isMuted && this.isMusicPlaying) {
                    this.backgroundMusic.play().catch(() => {});
                }
            });
        }
        
        // Điều chỉnh âm lượng các nhóm THẺ BÀI, CHIẾN ĐẤU, GIAO DIỆN
        const groups = ['card', 'combat', 'ui'];
        groups.forEach(group => {
            const slider = document.getElementById(`${group}Volume`);
            const valueSpan = document.getElementById(`${group}VolumeValue`);
            if (slider) {
                slider.addEventListener('input', (e) => {
                    const val = parseInt(e.target.value);
                    this.groups[group].volume = toVolume(val);
                    if (valueSpan) valueSpan.innerText = val;
                    this.groups[group].elements.forEach(soundName => {
                        if (this.sounds[soundName]) {
                            this.sounds[soundName].volume = this.groups[group].volume;
                        }
                    });
                });
                // Khởi tạo volume ban đầu
                const initVal = parseInt(slider.value);
                this.groups[group].volume = toVolume(initVal);
                if (valueSpan) valueSpan.innerText = initVal;
                this.groups[group].elements.forEach(soundName => {
                    if (this.sounds[soundName]) {
                        this.sounds[soundName].volume = this.groups[group].volume;
                    }
                });
            }
        });
        
        // NÚT MUTE TOÀN BỘ (icon loa)
        const soundIcon = document.getElementById('soundIcon');
        const soundPopup = document.getElementById('soundPopup');
        
        if (soundIcon) {
            soundIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                this.isMuted = !this.isMuted;
                soundIcon.innerHTML = this.isMuted ? '🔇' : '🔊';
                if (this.isMuted) {
                    if (this.backgroundMusic) this.backgroundMusic.pause();
                } else {
                    if (this.isMusicPlaying && this.groups.music.volume > 0) {
                        this.backgroundMusic.volume = this.groups.music.volume;
                        this.backgroundMusic.play().catch(() => {});
                    }
                }
            });
        }
        
        // HOVER hiển thị popup điều chỉnh âm lượng
        if (soundIcon && soundPopup) {
            let hoverTimeout;
            soundIcon.addEventListener('mouseenter', () => {
                clearTimeout(hoverTimeout);
                soundPopup.classList.add('show');
            });
            soundIcon.addEventListener('mouseleave', () => {
                hoverTimeout = setTimeout(() => {
                    soundPopup.classList.remove('show');
                }, 300);
            });
            soundPopup.addEventListener('mouseenter', () => {
                clearTimeout(hoverTimeout);
                soundPopup.classList.add('show');
            });
            soundPopup.addEventListener('mouseleave', () => {
                soundPopup.classList.remove('show');
            });
        }
    },
    
    setupUserInteraction() {
        const enableAudio = () => {
            if (!this.isUserInteracted) {
                this.isUserInteracted = true;
                const silent = new Audio();
                silent.play().then(() => silent.pause()).catch(() => {});
            }
            document.removeEventListener('click', enableAudio);
            document.removeEventListener('touchstart', enableAudio);
        };
        document.addEventListener('click', enableAudio);
        document.addEventListener('touchstart', enableAudio);
    },
    
    playBackgroundMusic() {
        if (!this.isUserInteracted || this.isMuted) return;
        if (this.backgroundMusic && !this.isMusicPlaying && this.groups.music.volume > 0) {
            this.backgroundMusic.volume = this.groups.music.volume;
            this.backgroundMusic.play().catch(e => console.log("Bg music error:", e));
            this.isMusicPlaying = true;
        }
    },
    
    stopBackgroundMusic() {
        if (this.backgroundMusic) {
            this.backgroundMusic.pause();
            this.backgroundMusic.currentTime = 0;
            this.isMusicPlaying = false;
        }
    },
    
    // Xác định nhóm của âm thanh dựa trên tên
    getGroupForSound(soundName) {
        if (['select-card', 'deselect-card', 'draw-card', 'discard', 'shuffle-deck'].includes(soundName)) return 'card';
        if (['attack', 'dice-roll', 'victory', 'defeat', 'event-trigger', 'enhancement'].includes(soundName)) return 'combat';
        return 'ui';
    },
    
    // HÀM PHÁT ÂM THANH CHÍNH
    play(effectName) {
        if (!this.isUserInteracted || this.isMuted) return;
    
        const group = this.getGroupForSound(effectName);
        const groupVolume = this.groups[group].volume;
        
        if (groupVolume === 0) return;
        
        const sound = this.sounds[effectName];
        if (!sound) return;
        
        const soundClone = sound.cloneNode();
        soundClone.volume = groupVolume;
        soundClone.play().catch(e => console.log(`Lỗi phát ${effectName}:`, e));
        soundClone.onended = () => soundClone.remove();
    },
    
    playHover() {
        if (!this.isUserInteracted || this.isMuted) return;
        if (this.groups.ui.volume === 0) return;
        const hoverSound = this.sounds['hover'];
        if (hoverSound) {
            const clone = hoverSound.cloneNode();
            clone.volume = this.groups.ui.volume;
            clone.play().catch(() => {});
            clone.onended = () => clone.remove();
        }
    }
};

