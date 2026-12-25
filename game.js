// Load Three.js once; if the first CDN is blocked, try a second provider.
// No map, camera or relic objects are stretched by this fallback.
let THREE;
try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
}
catch (primaryError) {
    console.warn('RUSTRATA: jsDelivr failed, trying unpkg.', primaryError);
    try {
        THREE = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
    }
    catch (secondaryError) {
        const error = new Error(document.documentElement.lang === 'en'
            ? 'Three.js could not be loaded. Check your internet connection, CDN access, and browser settings.'
            : 'Three.js の読み込みに失敗しました。インターネット接続・CDNへのアクセス・ブラウザ設定をご確認ください。');
        error.cause = secondaryError;
        throw error;
    }
}
// ==================================================
// DOM Elements
// ==================================================
const mount = document.querySelector('#game');
const overlay = document.querySelector('#overlay');
const startButton = document.querySelector('#start');
// Configuration UI
const configOverlay = document.querySelector('#config-overlay');
const configButton = document.querySelector('#config');
const configClose = document.querySelector('#config-close');
const configBack = document.querySelector('#config-back');
// Touch-only in-game CONFIG shortcut.
const mobileGameConfigButton = document.querySelector('#mobile-game-config');
function syncMobileGameConfigButton() {
    const canOpen = gameStarted && !won && !configOpen;
    document.body.classList.toggle('rustrata-playing', canOpen);
    mobileGameConfigButton.setAttribute('aria-expanded', String(configOpen));
}
// Configuration Sliders
const masterVolumeInput = document.querySelector('#master-volume');
const sfxVolumeInput = document.querySelector('#sfx-volume');
const brightnessInput = document.querySelector('#brightness');
// Configuration Toggles
const torchShadowsInput = document.querySelector('#torch-shadows');
const bloomInput = document.querySelector('#bloom');
const ambientEffectsInput = document.querySelector('#ambient-effects');
const highResolutionInput = document.querySelector('#high-resolution');
// Start in a low-cost rendering mode; HIGH RESOLUTION can be enabled manually.
highResolutionInput.checked = false;
const RUSTRATA_MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
// 通常探索時の描画FPS上限（スマホ : PC）。高くすると滑らかになるが負荷が増える。
const RUSTRATA_MAX_FPS = RUSTRATA_MOBILE ? 20 : 24;
// 待機時FPS。小さいほど省電力。
const RUSTRATA_IDLE_FPS = 4;
// Increase smoothness only when approaching the relic, to limit CPU/GPU impact.
// 遺物に近づいた時の描画FPS上限（スマホ : PC）。
const RUSTRATA_RELIC_NEAR_FPS = RUSTRATA_MOBILE ? 30 : 36;
// 遺物の回転速度（rad/秒）。大きいほど速い。
const RELIC_SPIN_RADIANS_PER_SECOND = 1.1; // was 0.6; constant-speed rotation
// 低負荷モードの基準描画幅（px、スマホ : PC）。
const RUSTRATA_RENDER_WIDTH = RUSTRATA_MOBILE ? 720 : 960;
// 低負荷モードの基準描画高（px、スマホ : PC）。
const RUSTRATA_RENDER_HEIGHT = RUSTRATA_MOBILE ? 480 : 540;
const retroModeInput = document.querySelector('#retro-mode');
// Slider Value Labels
const masterVolumeValue = document.querySelector('#master-volume-value');
const sfxVolumeValue = document.querySelector('#sfx-volume-value');
const brightnessValue = document.querySelector('#brightness-value');
const resolutionStatus = document.querySelector('#resolution-status');
// ==================================================
// Configuration Settings
// ==================================================
// 明るさはCONFIGの50％を従来の150％とする。

// BGM初期音量（0〜1）。

let masterVolume = 0.8;
// 効果音初期音量（0〜1）。
let sfxVolume = 0.8;
// 第1ダンジョンのBGM。取得順は C#3 → D3 → G#3 → C4 → F4。
// 長尺音源を一括デコードせず、認証済みの音声を順番に読み込む。
const KEY_MUSIC_FADE_MS = 5000;
// 二次曲線で序盤を抑える。再生開始から2.5秒で25%、5秒で100%。
function keyFadeGain(elapsedMs) {
    const progress = Math.min(1, Math.max(0, elapsedMs / KEY_MUSIC_FADE_MS));
    return progress * progress;
}
const musicTracks = [
    ['hg_cs3', 0.36], ['hg_d3', 0.60], ['hg_gs3', 0.72],
    ['hg_c4', 0.64], ['hg_f4', 0.70]
].map(([id, level]) => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = true;
    const url = 'asset.php?file=' + id + '&v=68';

    return { id, url, bytes:0, audio, level, attempt: 0, retries: 0, offset: 0, needsInput: false, retryTimer: 0, watchdog: 0, gain: null, active: false, started: null, pending: false };
});
let musicContext = null;
let musicEnding = null;
let musicStopped = false;
let musicFrame = 0;

// iPhoneでも音量を調整できるように、開始操作の中で音声経路を作る。
function prepareDungeonMusic() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
        musicContext = new Context();
        const limiter = musicContext.createDynamicsCompressor();
        limiter.threshold.value = -4;
        limiter.knee.value = 3;
        limiter.ratio.value = 16;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.18;
        limiter.connect(musicContext.destination);
        for (const track of musicTracks) {
            const gain = musicContext.createGain();
            gain.gain.value = 0;
            gain.connect(limiter);
            // 音源ごとのフェードとCONFIGの音量を独立させる。
            const envelope = musicContext.createGain();
            if (typeof envelope.gain.linearRampToValueAtTime === 'function') {
                envelope.gain.value = 0;
                track.envelope = envelope.gain;
                envelope.connect(gain);
                musicContext.createMediaElementSource(track.audio).connect(envelope);
            } else {
                musicContext.createMediaElementSource(track.audio).connect(gain);
            }
            track.gain = gain.gain;
        }
    } catch (error) {
        console.warn('RUSTRATA: BGM fallback to media volume', error);
    }
}
function resumeMusicContext() {
    if (musicContext && musicContext.state !== 'running' && !musicStopped)
        musicContext.resume().catch(error => console.warn('RUSTRATA: audio resume', error));
}
function syncMasterVolume() {
    // 開始前はCONFIGの値だけ保持。音声経路の確定前に音源自体を無音にしない。
    if (!keyMusicReady || musicStopped) return;
    const now = performance.now();
    const out = musicEnding ? Math.max(0, 1 - (now - musicEnding.start) / musicEnding.ms) : 1;
    let changing = !!musicEnding;
    for (const track of musicTracks) {
        if (track.envelope) {
            track.gain.value = masterVolume * track.level;
            continue;
        }
        // 終了演出に入った時点の音量から全パートを同時に下げる。
        const elapsed = (musicEnding ? musicEnding.start : now) - track.started;
        const amount = track.started === null ? 0 : keyFadeGain(elapsed);
        if (track.started !== null && amount < 1) changing = true;
        const volume = Math.max(0, Math.min(1, masterVolume * track.level * amount * out));
        if (track.gain) track.gain.value = volume;
        else track.audio.volume = volume;
    }
    if (out === 0) return stopDungeonMusic();
    if (changing && !musicFrame) musicFrame = requestAnimationFrame(() => {
        musicFrame = 0;
        syncMasterVolume();
    });
}
// 認証付きの通常GETで1曲ずつ取得。長いPCMには展開せず、圧縮音源のまま保持する。
const musicTitles = ['Hurdy Gurdy C#3', 'Hurdy Gurdy D3', 'Hurdy Gurdy G#3', 'Hurdy Gurdy C4', 'Hurdy Gurdy F4'];
let musicRequest = null;
let musicQueueRunning = false;
async function fetchMusicFile(track, retry) {
    const controller = new AbortController();
    musicRequest = controller;
    let timer;
    const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), 15000);
    };
    reset();
    try {
        track.bytes = 0;
        track.http = null;
        const url = retry ? track.url + '&retry=' + Date.now() : track.url;
        const res = await fetch(url, {credentials:'same-origin', cache:'no-store', signal:controller.signal});
        track.http = res.status;
        track.served = res.headers.get('X-RusTrata-BGM') || '';
        if (res.status === 404 && !track.served)
            track.served = res.headers.get('X-RusTrata-Version') === '68' ? 'asset V68' : 'no V68 header';
        if (res.status !== 200) {
            const origin = res.headers.get('X-RusTrata-Asset');
            const reason = ['missing-file', 'unknown-key', 'unreadable', 'invalid-file'].includes(origin)
                ? ' ' + origin : '';
            throw new Error('HTTP ' + res.status + reason);
        }
        if (!/^audio\/mpeg\b/i.test(res.headers.get('Content-Type') || '')) throw new Error('Not MP3');
        const expected = Number(res.headers.get('Content-Length'));
        let blob;
        if (res.body?.getReader) {
            const reader = res.body.getReader();
            const parts = [];
            while (true) {
                const {value, done} = await reader.read();
                if (done) break;
                reset();
                parts.push(value);
                track.bytes += value.byteLength;
            }
            blob = new Blob(parts, {type:'audio/mpeg'});
        } else blob = await res.blob();
        track.bytes = blob.size;
        if (blob.size < 1024 || (expected && !res.headers.get('Content-Encoding') && expected !== blob.size))
            throw new Error('Incomplete MP3');
        return blob;
    } finally {
        clearTimeout(timer);
        controller.abort();
        musicRequest = null;
    }
}
async function queueMusicFiles() {
    if (musicQueueRunning || musicStopped || musicEnding || MAP_VARIANT !== 1) return;
    musicQueueRunning = true;
    try {
        for (const track of musicTracks) {
            if (musicStopped || musicEnding) break;
            if (track.local || track.direct) continue;
            track.loading = true;
            for (let i=0; i<2 && !musicStopped && !musicEnding; i++) {
                try {
                    const file = await fetchMusicFile(track, i > 0);
                    track.problem = null;
                    if (musicStopped || musicEnding) return;
                    track.local = URL.createObjectURL(file);
                    track.audio.src = track.local;
                    track.audio.preload = 'auto';
                    break;
                } catch (err) {
                    track.problem = err.name === 'AbortError' ? 'Timeout' : err.message;
                    if ([401,403].includes(track.http) || err.message.includes("missing-file") || err.message.includes("unknown-key") || musicStopped || musicEnding) break;
                }
            }
            track.loading = false;
            if (musicStopped || musicEnding) return;
            // 一括取得ができない環境では従来の認証付き再生を残す。
            if (!track.local) {
                track.direct = true;
                track.audio.src = track.url;
            }
            if (track.active) playMusicTrack(track);
        }
    } finally { musicQueueRunning = false; }
}
function cancelRecovery(track) {
    clearTimeout(track.retryTimer);
    clearTimeout(track.watchdog);
    track.retryTimer = track.watchdog = 0;
}
function canRecover(track) {
    return track.active && !musicEnding && !musicStopped;
}
function retryMusic(track, reason) {
    if (!canRecover(track) || track.retryTimer) return;
    clearTimeout(track.watchdog);
    track.watchdog = 0;
    console.warn('RUSTRATA BGM:', track.id, reason, track.audio.error?.code, track.audio.readyState);
    if (track.retries >= 3) {
        track.needsInput = true;
        return;
    }
    const delay = [750, 1800, 4000][track.retries++];
    track.retryTimer = setTimeout(() => {
        track.retryTimer = 0;
        if (canRecover(track)) playMusicTrack(track, true);
    }, delay);
}
// 一時的なバッファ待ちでは曲を巻き戻さず、再生位置が進まない場合だけ復旧する。
function watchMusic(track) {
    if (!canRecover(track) || track.watchdog || track.retryTimer || track.needsInput) return;
    const position = track.audio.currentTime;
    track.watchdog = setTimeout(() => {
        track.watchdog = 0;
        if (!canRecover(track)) return;
        if (track.audio.currentTime === position) retryMusic(track, 'no progress');
        else if (track.audio.readyState < 3) watchMusic(track);
    }, 12000);
}
function playMusicTrack(track, reload = false) {
    if (!track.local && !track.direct) return;
    if (!canRecover(track) || (track.pending && !reload)) return;
    const audio = track.audio;
    const attempt = ++track.attempt;
    track.pending = true;
    track.needsInput = false;
    if (reload || audio.error) {
        cancelRecovery(track);
        const offset = audio.currentTime || track.offset;
        track.offset = offset;
        audio.load();
        if (offset > 0) {
            try { audio.currentTime = offset; } catch (_) { /* シーク非対応時は先頭から再開 */ }
        }
    }
    watchMusic(track);
    audio.play().catch(error => {
        if (attempt !== track.attempt || !canRecover(track)) return;
        track.playError = error.name;
        if (error.name === 'NotAllowedError') {
            cancelRecovery(track);
            track.needsInput = true;
            console.warn('RUSTRATA BGM: waiting for user input', track.id);
        } else retryMusic(track, error.name);
    }).finally(() => {
        if (attempt === track.attempt) track.pending = false;
    });
}
let keyMusicReady = false;
function initKeyMusic() {
    if (keyMusicReady || MAP_VARIANT !== 1) return;
    keyMusicReady = true;
    prepareDungeonMusic();
    resumeMusicContext();
    syncMasterVolume();
    for (const track of musicTracks) {
        const audio = track.audio;
        audio.addEventListener('playing', () => {
            if (!canRecover(track)) return;
            cancelRecovery(track);
            track.needsInput = false;
            track.playError = null;
            if (track.direct) {
                track.problem = null;
                track.http = null;
            }
            if (track.started === null) {
                track.started = performance.now();
                // 実際に再生が始まった曲だけを5秒かけて追加。再開時は重複させない。
                if (track.envelope) {
                    const now = musicContext.currentTime;
                    track.audioStart = now;
                    track.envelope.setValueAtTime(0, now);
                    // 終了時に途中で取り消せるよう、短い区間で滑らかにつなぐ。
                    const steps = 100;
                    for (let i = 1; i <= steps; i++) {
                        const ms = KEY_MUSIC_FADE_MS * i / steps;
                        track.envelope.linearRampToValueAtTime(keyFadeGain(ms), now + ms / 1000);
                    }
                }
                syncMasterVolume();
            }
        });
        audio.addEventListener('timeupdate', () => {
            if (audio.currentTime > track.offset + 1) {
                track.offset = audio.currentTime;
                track.retries = 0;
            }
        });
        audio.addEventListener('error', () => retryMusic(track, 'media error'));
        for (const type of ['waiting', 'stalled']) audio.addEventListener(type, () => watchMusic(track));
    }

}
function addKeyMusic(count) {
    const track = musicTracks[count - 1];
    if (!keyMusicReady || !track || track.active || musicEnding || musicStopped) return;
    track.active = true;
    resumeMusicContext();
    playMusicTrack(track);

}
function recoverKeyMusic(event) {
    if (!keyMusicReady || musicStopped || musicEnding || !gameStarted || won) return;
    resumeMusicContext();
    for (const track of musicTracks) {
        if (!track.active || track.retryTimer || track.pending) continue;
        if (track.needsInput || track.audio.paused || track.audio.error) {
            if (track.retries >= 3) {
                if (event?.repeat) continue;
                track.retries = 0;
                playMusicTrack(track, true);
            } else playMusicTrack(track);
        }
    }
}
function fadeDungeonMusic(ms) {
    if (musicEnding || musicStopped) return;
    musicRequest?.abort();
    musicEnding = { start: performance.now(), ms };
    for (const track of musicTracks) {
        if (!track.envelope || track.started === null) continue;
        const now = musicContext.currentTime;
        const amount = keyFadeGain((now - track.audioStart) * 1000);
        track.envelope.cancelScheduledValues(now);
        track.envelope.setValueAtTime(amount, now);
        track.envelope.linearRampToValueAtTime(0, now + ms / 1000);
    }
    syncMasterVolume();
    setTimeout(stopDungeonMusic, ms);
}
function stopDungeonMusic() {
    if (musicStopped) return;
    musicStopped = true;
    musicRequest?.abort();
    cancelAnimationFrame(musicFrame);
    for (const track of musicTracks) {
        cancelRecovery(track);
        if (track.gain) track.gain.value = 0;
        track.audio.pause();
        if (track.local) URL.revokeObjectURL(track.local);
    }
}
let soundEffectsEnabled = true;
// The sealed wall moves only when all five keys have been collected.
// Unlike footsteps, this one-shot SE has no walking echo or 3x gain.
// The Wall Moves.mp3: 80% quieter than the unscaled SFX level (20% remaining).
// 封印壁が動く音の音量倍率。0.2はSFX音量の20%。
const WALL_MOVES_VOLUME_SCALE = 0.2;
const wallMovesSe = new Audio('asset.php?file=wall');
wallMovesSe.preload = 'auto';
wallMovesSe.addEventListener('error', () => {
    console.warn('RUSTRATA: Wall movement SE could not be loaded. Check ./SE/The Wall Moves.mp3');
});
function playWallMovesSe() {
    if (!soundEffectsEnabled || sfxVolume <= 0)
        return;
    wallMovesSe.volume = Math.max(0, Math.min(1, sfxVolume * WALL_MOVES_VOLUME_SCALE));
    wallMovesSe.pause();
    wallMovesSe.currentTime = 0;
    wallMovesSe.play().catch(error => {
        console.warn('RUSTRATA: Wall movement SE playback failed.', error);
    });
}
// Walking SE: place the MP3 in ./SE/ next to index.html.
// 3D: loop only while the player is actually moving.
// RETRO MODE: play once for each successful grid step.
const walkingSe = new Audio('asset.php?file=walk');
walkingSe.preload = 'metadata';
// Dedicated RETRO footstep player. A shared HTMLAudioElement could retain
// the 3D loop/playback state and suppress grid-step sounds.
const retroWalkingSe = new Audio('asset.php?file=walk');
retroWalkingSe.preload = 'metadata';
retroWalkingSe.loop = false;
retroWalkingSe.addEventListener('ended', stopRetroFootstep);
retroWalkingSe.addEventListener('error', () => console.warn('RUSTRATA: RETRO footstep failed:', retroWalkingSe.error));
walkingSe.loop = false;
walkingSe.addEventListener('error', () => {
    console.warn('RUSTRATA: Walking SE failed:', walkingSe.error, 'Check asset.php?file=walk after login.');
});
// 足音はHTMLAudioで再生し、SOUND EFFECTSの音量で制御する。
let retroFootstepTimer = null;
// RETROの1歩の足音再生上限（ミリ秒）。
const RETRO_FOOTSTEP_MS = 1000;
// Direct HTMLAudio playback avoids muted output when WebAudio is suspended.
// Use independent players for continuous 3D steps and short RETRO steps.
function prepareWalkingAudio() {
    syncWalkingSeVolume();
}
function syncWalkingSeVolume() {
    const volume = Math.max(0, Math.min(1, sfxVolume)) * (soundEffectsEnabled ? 1 : 0);
    walkingSe.volume = volume;
    retroWalkingSe.volume = volume;
}
function stopWalkingSe() {
    walkingSe.pause();
    walkingSe.loop = false;
}
function update3DWalkingSe(isMoving) {
    syncWalkingSeVolume();
    if (!isMoving || !soundEffectsEnabled || sfxVolume <= 0) {
        stopWalkingSe();
        return;
    }
    walkingSe.loop = true;
    if (walkingSe.paused) {
        prepareWalkingAudio();
        walkingSe.play().catch(error => {
            console.warn('RUSTRATA: Walking SE playback failed.', error);
        });
    }
}
// スマホでも操作時に足音の音量設定を同期する。
document.addEventListener('pointerup', recoverKeyMusic, {capture:true});
document.addEventListener('touchend', recoverKeyMusic, {capture:true, passive:true});
window.addEventListener('online', recoverKeyMusic);
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) recoverKeyMusic();
});
function syncRusTrataAudioOnInput(event) {
    recoverKeyMusic(event);
    try {
        prepareWalkingAudio();
    }
    catch (error) {
        console.warn('RUSTRATA audio initialization:', error);
    }
}
document.addEventListener('pointerdown', syncRusTrataAudioOnInput, { capture: true });
document.addEventListener('keydown', syncRusTrataAudioOnInput, { capture: true });
// RETRO MODE: use the existing shared walking audio, with no overlapping voices.
// Do not restart a footstep that is still playing; let it finish naturally.
// 足音はSFX音量に従う。
function stopRetroFootstep() {
    if (retroFootstepTimer !== null) {
        clearTimeout(retroFootstepTimer);
        retroFootstepTimer = null;
    }
    retroWalkingSe.pause();
    try {
        retroWalkingSe.currentTime = 0;
    }
    catch (error) { /* no metadata yet */ }
}
function playRetroFootstep() {
    if (!soundEffectsEnabled || sfxVolume <= 0)
        return;
    // A successful grid movement produces at most one second of sound.
    // Do not overlap or restart a sound while the previous step is playing.
    if (retroFootstepTimer !== null)
        return;
    prepareWalkingAudio();
    retroWalkingSe.loop = false;
    try {
        retroWalkingSe.currentTime = 0;
    }
    catch (error) { /* wait for metadata */ }
    retroFootstepTimer = setTimeout(stopRetroFootstep, RETRO_FOOTSTEP_MS);
    retroWalkingSe.play().catch(error => {
        console.warn('RUSTRATA: RETRO walking SE playback failed.', error);
        stopRetroFootstep();
    });
}
// 影表示の初期値（true=ON、false=OFF）。
let shadowsEnabled = true;
// 発光効果の初期値（true=ON、false=OFF）。
let bloomEnabled = false;
// 環境演出の初期値（true=ON、false=OFF）。
let ambientEffectsEnabled = false;
// RETRO MODEの保存キー。旧キーは参照せず、新規保存はRusTrata名で統一する。
let retroModeEnabled = localStorage.getItem('rustrata-retro-mode') === 'true';
// Dungeon variation must be known before the scene, fog and lamps initialize.
const MAP_VARIANT = document.body.dataset.rustrataMap === '2' ? 2 : 1;
const IS_VIOLET_ALTAR = MAP_VARIANT === 2;
// ==================================================
// Scene
// ==================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(IS_VIOLET_ALTAR ? 0x18081f : 0x09070d);
// 霧：第2引数=霧の開始距離、第3引数=完全に霧に包まれる距離。
scene.fog = new THREE.Fog(IS_VIOLET_ALTAR ? 0x18081f : 0x09070d, 3.5, 16.0);
// ==================================================
// Camera
// ==================================================
// Wall footprint is one 2.3 x 2.3 world-unit grid cell; do not stretch the camera or relic.
// マップ1マスのワールド座標幅。壁・床・移動・衝突判定に連動。
const MAP_CELL = 2.3;
// Both variants share navigation, five-key quest, 3D/RETRO renderers and collision.
// Keep this grid as the source of truth for all world / minimap dimensions.
// MAP 02 / MAP 01の地形。#=壁、.=通路、S=開始、K=封印壁、E=遺物。行の長さを揃えること。
let RUSTRATA_MAP = IS_VIOLET_ALTAR ? [
    "###############",
    "#S#.......#...#",
    "#.#.###.#.#.#.#",
    "#.#.....#...#.#",
    "#.#.#######.#.#",
    "#.........#...#",
    "#####.###.#..##",
    "#.#.....#.#...#",
    "#.#.#####.###.#",
    "#...#.#.....#.#",
    "#..##.#.#####.#",
    "#.....#.#...#.#",
    "#####.#.#.#.#.#",
    "#.....#...#...#",
    "#######K#######",
    "######...######",
    "######.E.######",
    "######...######",
    "###############",
] : [
    "###############",
    "#S....#.......#",
    "###.#.#.#####.#",
    "#...#...#...#.#",
    "#.#####.#.#.#.#",
    "#.....#...#...#",
    "#.###.#####.###",
    "#...#.....#...#",
    "###.#####.###.#",
    "#...#...#.....#",
    "#.###.#.#######",
    "#.....#.....K.#",
    "#.#########.#.#",
    "#...........#.#",
    "#############.#",
    "#.............#",
    "#..E..........#",
    "#.............#",
    "###############",
];
const MAP_ROWS = RUSTRATA_MAP.length;
const MAP_COLS = RUSTRATA_MAP[0].length;
if (!RUSTRATA_MAP.every(row => row.length === MAP_COLS)) {
    throw new Error('RUSTRATA_MAP must be rectangular.');
}
const MAP_GRID_ORIGIN = (MAP_COLS - 1) / 2; // 7 for the 15-column map
const MAP_WORLD_WIDTH = MAP_COLS * MAP_CELL;
const MAP_WORLD_DEPTH = MAP_ROWS * MAP_CELL;
// Preserve all original world coordinates in rows 0-14; extend only southward.
const MAP_WORLD_CENTER_X = -MAP_CELL / 2;
const MAP_WORLD_CENTER_Z = MAP_WORLD_CENTER_X - (MAP_ROWS - MAP_COLS) * MAP_CELL / 2;
// 1.0 = original view; 0.80 = approximately 25% wider horizontal view.
// Adjust toward 0.70 for more width or toward 1.0 for less width.
// 水平視野の倍率。小さくすると横の視野が広がる。
const CAMERA_HORIZONTAL_PROJECTION_SCALE = 1.0;
// カメラ：第1引数=縦視野角（度）、第3・4引数=近端・遠端描画距離。
const camera = new THREE.PerspectiveCamera(82, innerWidth / innerHeight, 0.1, 100);
camera.projectionMatrix.elements[0] *= CAMERA_HORIZONTAL_PROJECTION_SCALE;
camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
// Initial spawn position (mapWorldX/mapWorldZ are declared later).
camera.position.set(5.5 * MAP_CELL, 1.02, 5.5 * MAP_CELL);
// ==================================================
// Renderer
// ==================================================
const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'low-power'
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0; // 描画全体の露出倍率。
mount.appendChild(renderer.domElement);
// ==================================================
// Lighting
// ==================================================
// 半球光：空色・地面色・光量。第3引数を増やすと全体が明るくなる。
const hemisphere = new THREE.HemisphereLight(0x665b70, 0x29232f, 0.72);
scene.add(hemisphere);
// 環境光：色・強度。第2引数を増やすと陰影の暗部が明るくなる。
const ambient = new THREE.AmbientLight(0x71647c, 0.42);
scene.add(ambient);
// プレイヤー光源：色、光量、到達距離、減衰係数。
const playerLamp = new THREE.PointLight(IS_VIOLET_ALTAR ? 0xd98bbf : 0xffb477, 2.6, 12.0, 1.8);
scene.add(playerLamp);
// Reference uses a single warm lamp and torch lights, without a strong fill light.
// ==================================================
// Materials
// ==================================================
// Pixel-stone texture adapted from the reference HTML (mortar, chips and cracks).
const stoneCanvas = document.createElement('canvas');
stoneCanvas.width = 128;
stoneCanvas.height = 128;
const stoneCtx = stoneCanvas.getContext('2d');
stoneCtx.fillStyle = '#171219';
stoneCtx.fillRect(0, 0, 128, 128);
let stoneSeed = 87321;
function stoneRand() { stoneSeed = (stoneSeed * 1664525 + 1013904223) >>> 0; return stoneSeed / 4294967296; }
const stoneRows = [{ y: 2, h: 27, offset: -14 }, { y: 31, h: 29, offset: -38 }, { y: 62, h: 27, offset: -8 }, { y: 91, h: 34, offset: -29 }];
for (const row of stoneRows)
    for (let x = row.offset; x < 128; x += 48) {
        const bx = x + 2, by = row.y, bw = 44 + Math.floor(stoneRand() * 4), bh = row.h - 3, base = 68 + Math.floor(stoneRand() * 27);
        stoneCtx.fillStyle = `rgb(${base + 5},${base - 7},${base - 5})`;
        stoneCtx.fillRect(bx, by, bw, bh);
        stoneCtx.fillStyle = `rgb(${base + 20},${base + 6},${base - 1})`;
        stoneCtx.fillRect(bx + 2, by + 2, bw - 5, 2);
        stoneCtx.fillStyle = 'rgba(7,4,9,0.62)';
        stoneCtx.fillRect(bx + 1, by + bh - 3, bw - 2, 3);
        for (let i = 0; i < 12; i++) {
            stoneCtx.fillStyle = stoneRand() > .5 ? 'rgba(220,157,104,0.15)' : 'rgba(12,6,12,0.24)';
            stoneCtx.fillRect(bx + Math.floor(stoneRand() * (bw - 4)), by + Math.floor(stoneRand() * (bh - 4)), 2 + Math.floor(stoneRand() * 5), 2 + Math.floor(stoneRand() * 3));
        }
        if (stoneRand() > .32) {
            stoneCtx.strokeStyle = 'rgba(16,8,12,0.82)';
            stoneCtx.lineWidth = 1;
            const cx = bx + 8 + Math.floor(stoneRand() * (bw - 16)), cy = by + 5 + Math.floor(stoneRand() * (bh - 10));
            stoneCtx.beginPath();
            stoneCtx.moveTo(cx, cy);
            stoneCtx.lineTo(cx + 3, cy + 5);
            stoneCtx.lineTo(cx - 1, cy + 10);
            stoneCtx.lineTo(cx + 4, cy + 14);
            stoneCtx.stroke();
        }
        if (stoneRand() > .28) {
            stoneCtx.fillStyle = 'rgba(48,34,39,0.55)';
            const mx = bx + Math.floor(stoneRand() * (bw - 12)), my = by + bh - 5;
            stoneCtx.fillRect(mx, my, 5 + Math.floor(stoneRand() * 10), 2 + Math.floor(stoneRand() * 4));
        }
    }
const stoneTexture = new THREE.CanvasTexture(stoneCanvas);
stoneTexture.colorSpace = THREE.SRGBColorSpace;
stoneTexture.magFilter = THREE.NearestFilter;
stoneTexture.minFilter = THREE.NearestFilter;
stoneTexture.wrapS = THREE.RepeatWrapping;
stoneTexture.wrapT = THREE.RepeatWrapping;
const stone = new THREE.MeshStandardMaterial({ map: stoneTexture,
    color: IS_VIOLET_ALTAR ? 0xc267ac : 0xb5a2a0,
    emissive: IS_VIOLET_ALTAR ? 0x260b22 : 0x120807, roughness: 0.9, flatShading: true });
const floorMat = new THREE.MeshStandardMaterial({
    color: IS_VIOLET_ALTAR ? 0x492344 : 0x514b59,
    emissive: IS_VIOLET_ALTAR ? 0x1b081d : 0x100d14,
    roughness: 1
});
const trim = new THREE.MeshStandardMaterial({
    color: IS_VIOLET_ALTAR ? 0x75375f : 0x625967,
    emissive: IS_VIOLET_ALTAR ? 0x2b0d29 : 0x100d14,
    roughness: 0.9
});
const colliders = [];
// ==================================================
// Create Block
// ==================================================
function block(x, y, z, sx, sy, sz, mat = stone) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    // 高さのある壁や柱だけを衝突判定の対象にする
    if (sy >= 1) {
        colliders.push(m);
    }
    return m;
}
// ==================================================
// Dungeon Floor and Ceiling
// ==================================================
// Floor / ceiling now cover all 19 rows, including the extended exit chamber.
block(MAP_WORLD_CENTER_X, -0.2, MAP_WORLD_CENTER_Z,
    MAP_WORLD_WIDTH + 0.8, 0.4, MAP_WORLD_DEPTH + 0.8, floorMat);
block(MAP_WORLD_CENTER_X, 4, MAP_WORLD_CENTER_Z,
    MAP_WORLD_WIDTH + 0.8, 0.5, MAP_WORLD_DEPTH + 0.8, stone);
// ==================================================
// Outer Boundary Walls
// ==================================================
// The boundary is rectangular: 15 columns wide, 19 rows deep.
const outerEdgeX = MAP_WORLD_WIDTH / 2 + 0.2;
const outerEdgeZ = MAP_WORLD_DEPTH / 2 + 0.2;
block(MAP_WORLD_CENTER_X - outerEdgeX, 1.8, MAP_WORLD_CENTER_Z, 0.4, 3.6, MAP_WORLD_DEPTH + 0.8, trim);
block(MAP_WORLD_CENTER_X + outerEdgeX, 1.8, MAP_WORLD_CENTER_Z, 0.4, 3.6, MAP_WORLD_DEPTH + 0.8, trim);
block(MAP_WORLD_CENTER_X, 1.8, MAP_WORLD_CENTER_Z - outerEdgeZ, MAP_WORLD_WIDTH + 0.8, 3.6, 0.4, trim);
block(MAP_WORLD_CENTER_X, 1.8, MAP_WORLD_CENTER_Z + outerEdgeZ, MAP_WORLD_WIDTH + 0.8, 3.6, 0.4, trim);

// Derive the relic position from the one E cell. Future map edits need no extra constants.
const EXIT_CELLS = [];
for (let gz = 0; gz < MAP_ROWS; gz++) {
    for (let gx = 0; gx < MAP_COLS; gx++) {
        if (RUSTRATA_MAP[gz][gx] === 'E') EXIT_CELLS.push({gx, gz});
    }
}
if (EXIT_CELLS.length !== 1) throw new Error('RUSTRATA_MAP must have exactly one E cell.');
const EXIT_CELL = EXIT_CELLS[0];
// 封印壁の座標（gx,gz：0始まり、MAP 02 / MAP 01）。
const GATE_CELL = IS_VIOLET_ALTAR ? { gx: 7, gz: 14 } : { gx: 12, gz: 11 };
let sealedGate = null;
// All five key locations are fixed (grid coordinates, zero-based).
// 鍵の配置（MAP 02 / MAP 01）。地形と重ならない通路に設定する。
const KEY_CELLS = IS_VIOLET_ALTAR ? [
    { gx: 3, gz: 1 },
    { gx: 13, gz: 1 },
    { gx: 9, gz: 7 },
    { gx: 3, gz: 11 },
    { gx: 11, gz: 13 }
] : [
    { gx: 3, gz: 1 },
    { gx: 13, gz: 1 },
    { gx: 8, gz: 7 },
    { gx: 6, gz: 9 },
    { gx: 6, gz: 13 }
];
for (const { gx, gz } of KEY_CELLS) {
    if (RUSTRATA_MAP[gz]?.[gx] !== '.') {
        throw new Error(`Invalid key placement at X=${gx}, Y=${gz}`);
    }
}
let collectedKeyCount = 0, gateUnlocked = false;
// Five-key quest HUD. The countdown starts only after the key at (3,1).
// 最初の鍵取得後の制限時間（ミリ秒）。変更時はABOUTとHUDの説明も更新する。
const KEY_QUEST_DURATION_MS = 10 * 60 * 1000;
let keyQuestDeadline = null;
let keyQuestRemainingMs = KEY_QUEST_DURATION_MS;
// 'won' becomes the terminal lock for either victory or a timed-out expedition.
// 'endingState' distinguishes which cinematic is being shown.
let endingState = null;
const keyQuestStyle = document.createElement('style');
keyQuestStyle.textContent = `
#rustrata-key-quest-hud { position:relative; top:auto; bottom:auto; left:auto; margin-top:12px; width:max-content; z-index:35;
  display:none; align-items:center; gap:14px; padding:9px 12px;
  background:rgba(13,9,22,.88); border:2px solid #806071;
  box-shadow:3px 3px 0 #030205; color:#f3db9b;
  font-family:monospace; font-weight:bold; font-size:17px;
  letter-spacing:1px; pointer-events:none; }
.stats { display:none !important; }
#rustrata-key-quest-hud .rustrata-key-icon { color:#f6c55c; font-size:22px; }
#rustrata-key-quest-hud .rustrata-key-timer { font-variant-numeric:tabular-nums; color:#e8dfd0; }
#rustrata-key-quest-hud .rustrata-key-timer.warning { color:#ff7777; }
@media (max-width:900px) and (pointer:coarse) {
  #rustrata-key-quest-hud { position:relative; top:auto; bottom:auto; left:auto; margin-top:10px; padding:7px 9px;
    gap:10px; font-size:14px; }
  #rustrata-key-quest-hud .rustrata-key-icon { font-size:19px; }
}`;
document.head.appendChild(keyQuestStyle);
const keyQuestHud = document.createElement('div');
keyQuestHud.id = 'rustrata-key-quest-hud';
keyQuestHud.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Keys collected and time remaining' : '取得した鍵の数と残り時間');
keyQuestHud.innerHTML = '<span class="rustrata-key-count"><span class="rustrata-key-icon">🗝</span> ×<span id="rustrata-key-count-value">0</span><span style="opacity:.65">/5</span></span><span class="rustrata-key-timer" id="rustrata-key-timer">10:00</span>';
// Place the quest HUD directly below CHAPTER I on desktop and mobile.
const chapterHeading = document.querySelector('.chapter');
if (chapterHeading)
    chapterHeading.insertAdjacentElement('afterend', keyQuestHud);
else
    document.body.appendChild(keyQuestHud);
const keyCountValue = document.getElementById('rustrata-key-count-value');
const keyTimerValue = document.getElementById('rustrata-key-timer');
function updateKeyQuestHud() {
    keyQuestHud.style.display = gameStarted && !won ? 'flex' : 'none';
    keyCountValue.textContent = String(collectedKeyCount);
    if (keyQuestDeadline !== null) {
        keyQuestRemainingMs = Math.max(0, keyQuestDeadline - performance.now());
    }
    const totalSeconds = Math.ceil(keyQuestRemainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    keyTimerValue.textContent = `${String(minutes).padStart(2, '0')}:${seconds}`;
    keyTimerValue.classList.toggle('warning', keyQuestDeadline !== null && totalSeconds <= 60);
    if (gameStarted && !won && keyQuestDeadline !== null && keyQuestRemainingMs <= 0) {
        beginGameOver();
    }
}
const mapWorldX = gx => (MAP_GRID_ORIGIN - gx) * MAP_CELL;
const mapWorldZ = gz => (MAP_GRID_ORIGIN - gz) * MAP_CELL;
// Each '#' in the reference map becomes a real 3D wall and a collider.
for (let gz = 0; gz < RUSTRATA_MAP.length; gz++) {
    for (let gx = 0; gx < RUSTRATA_MAP[gz].length; gx++) {
        if (RUSTRATA_MAP[gz][gx] === '#' || RUSTRATA_MAP[gz][gx] === 'K') {
            const wall = block(mapWorldX(gx) - MAP_CELL / 2, 1.15, mapWorldZ(gz) - MAP_CELL / 2, MAP_CELL, 2.3, MAP_CELL, stone);
            if (RUSTRATA_MAP[gz][gx] === 'K')
                sealedGate = wall;
        }
    }
}
// ==================================================
// Reference-sketch floor and ceiling: cracked, uneven stone slabs.
// Kept separate from walls/colliders so movement and minimap stay intact.
// ==================================================
function rustrataSlabTexture(ceiling = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    let seed = ceiling ? 79331 : 41537;
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    ctx.fillStyle = ceiling ? '#17131a' : '#171219';
    ctx.fillRect(0, 0, 128, 128);
    // Four large, irregular slabs per tile, with dark recessed mortar.
    for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
            const x = col * 64 + 3, y = row * 64 + 3;
            const v = Math.floor(rand() * 22);
            const r = (ceiling ? 57 : 67) + v;
            const g = (ceiling ? 45 : 49) + v;
            const b = (ceiling ? 49 : 50) + v;
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(x, y, 58, 58);
            // Edge bevels and dark mortar: old, broken stone.
            ctx.fillStyle = 'rgba(192,139,100,0.16)';
            ctx.fillRect(x + 2, y + 2, 54, 3);
            ctx.fillStyle = 'rgba(5,3,8,0.65)';
            ctx.fillRect(x + 1, y + 54, 57, 4);
            ctx.fillRect(x + 54, y + 4, 4, 54);
            // Chunky pixel grain; nearest-neighbor texture filtering.
            for (let i = 0; i < 55; i++) {
                const px = x + 3 + Math.floor(rand() * 49);
                const py = y + 4 + Math.floor(rand() * 47);
                ctx.fillStyle = rand() > 0.48
                    ? 'rgba(223,166,107,0.12)' : 'rgba(8,5,12,0.22)';
                ctx.fillRect(px, py, 2 + Math.floor(rand() * 6), 2 + Math.floor(rand() * 4));
            }
            // Jagged cracks crossing a stone's surface.
            for (let k = 0; k < 2; k++) {
                if (rand() < 0.25)
                    continue;
                let px = x + 9 + rand() * 39, py = y + 7 + rand() * 16;
                ctx.beginPath();
                ctx.moveTo(Math.floor(px), Math.floor(py));
                for (let s = 0; s < 5; s++) {
                    px += (rand() - .5) * 13;
                    py += 5 + rand() * 6;
                    ctx.lineTo(Math.floor(px), Math.floor(py));
                }
                ctx.strokeStyle = 'rgba(12,7,13,0.72)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            // Worn, irregular torchlight-catching flecks.
            if (!ceiling) {
                for (let i = 0; i < 9; i++) {
                    ctx.fillStyle = 'rgba(220,155,86,0.18)';
                    ctx.fillRect(x + Math.floor(rand() * 53), y + Math.floor(rand() * 51), 2 + Math.floor(rand() * 5), 1 + Math.floor(rand() * 2));
                }
            }
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    return texture;
}
const rustrataFloorSlabs = new THREE.MeshStandardMaterial({
    map: rustrataSlabTexture(false), color: IS_VIOLET_ALTAR ? 0xbf629e : 0xb5a2a0,
    roughness: 0.48, metalness: 0.04, emissive: 0x120807,
    flatShading: true
});
const rustrataCeilingSlabs = new THREE.MeshStandardMaterial({
    map: rustrataSlabTexture(true), color: IS_VIOLET_ALTAR ? 0x8b467c : 0x92858a,
    roughness: 0.95, emissive: 0x090507, flatShading: true
});
const rustrataFloorGeo = new THREE.BoxGeometry(MAP_CELL - 0.01, 0.055, MAP_CELL - 0.01);
const rustrataCeilingGeo = new THREE.BoxGeometry(MAP_CELL - 0.01, 0.085, MAP_CELL - 0.01);
for (let gz = 0; gz < RUSTRATA_MAP.length; gz++) {
    for (let gx = 0; gx < RUSTRATA_MAP[gz].length; gx++) {
        if (RUSTRATA_MAP[gz][gx] === '#' || RUSTRATA_MAP[gz][gx] === 'K')
            continue;
        const wx = mapWorldX(gx) - MAP_CELL / 2;
        const wz = mapWorldZ(gz) - MAP_CELL / 2;
        const floorTile = new THREE.Mesh(rustrataFloorGeo, rustrataFloorSlabs);
        floorTile.position.set(wx, 0.002, wz);
        floorTile.receiveShadow = true;
        scene.add(floorTile);
        const ceilingTile = new THREE.Mesh(rustrataCeilingGeo, rustrataCeilingSlabs);
        ceilingTile.position.set(wx, 2.355, wz);
        ceilingTile.receiveShadow = true;
        scene.add(ceilingTile);
    }
}
// Floor's subtle specular response picks up existing animated torch lights.
// No new lights, collisions, or map cells are introduced.
// ==================================================
// Decorative Stone Details
// ==================================================
for (let z = -3; z > -19; z -= 4) {
    block(-2.8, 3.75, z, 1.2, 0.25, 1.2, trim);
    block(2.8, 3.75, z, 1.2, 0.25, 1.2, trim);
}
// Rubble generation is disabled so the reference-map corridors stay clear.
// ==================================================
// Torches
// ==================================================
function torch(gx, gz, wallSide = null) {
    // Place a wall-mounted 3D torch at the side of the selected walkable tile.
    // This map uses world X = 7 - grid X and world Z = 7 - grid Z.
    const cx = mapWorldX(gx) - MAP_CELL / 2;
    const cz = mapWorldZ(gz) - MAP_CELL / 2;
    const candidates = [
        { side: 'north', dx: 0, dz: -1, wx: 0, wz: 1 },
        { side: 'east', dx: 1, dz: 0, wx: -1, wz: 0 },
        { side: 'south', dx: 0, dz: 1, wx: 0, wz: -1 },
        { side: 'west', dx: -1, dz: 0, wx: 1, wz: 0 }
    ];
    const isWall = n => RUSTRATA_MAP[gz + n.dz]?.[gx + n.dx] === '#';
    // Existing torches keep their original automatic selection. New torches
    // can request a specific wall face so they do not move to a nearby wall.
    const wall = wallSide
        ? candidates.find(n => n.side === wallSide && isWall(n))
        : candidates.find(isWall) || candidates[0];
    if (!wall) {
        throw new Error(`No ${wallSide} wall next to torch tile (${gx}, ${gz}).`);
    }
    // World-space direction from the wall toward the corridor.
    const nx = -wall.wx;
    const nz = -wall.wz;
    const wallSurfaceOffset = MAP_CELL / 2 - 0.01;
    const wx = cx + wall.wx * wallSurfaceOffset;
    const wz = cz + wall.wz * wallSurfaceOffset;
    const y = 1.65; // 松明の取り付け高さ（ワールド座標）。
    // Local +Z points away from the wall.
    const group = new THREE.Group();
    // Compact wall torch: 30% of the original model, anchored at the same wall height.
    const torchScale = 0.30; // 松明モデルの大きさ倍率。
    group.position.set(wx, y * (1 - torchScale) - 0.30, wz);
    group.rotation.y = Math.atan2(nx, nz);
    group.scale.setScalar(torchScale);
    const iron = new THREE.MeshStandardMaterial({
        color: 0x3b3336, metalness: 0.68, roughness: 0.65,
        emissive: 0x090607
    });
    const blackIron = new THREE.MeshStandardMaterial({
        color: 0x211c21, metalness: 0.7, roughness: 0.75
    });
    const wood = new THREE.MeshStandardMaterial({
        color: 0x513323, roughness: 0.95
    });
    const add = (geometry, material, x, yy, z) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, yy, z);
        group.add(mesh);
        return mesh;
    };
    // Iron mounting plate, rivets and projecting support arm.
    add(new THREE.BoxGeometry(0.25, 0.39, 0.065), blackIron, 0, y, 0.025);
    for (const yy of [y - 0.13, y + 0.13]) {
        const rivet = add(new THREE.SphereGeometry(0.022, 6, 4), iron, 0, yy, 0.067);
        rivet.scale.z = 0.5;
    }
    const arm = add(new THREE.CylinderGeometry(0.034, 0.044, 0.47, 7), iron, 0, y - 0.02, 0.25);
    arm.rotation.x = Math.PI / 2;
    // A diagonally slanted brace, supporting the wooden torch shaft.
    const brace = add(new THREE.CylinderGeometry(0.024, 0.03, 0.37, 6), blackIron, 0, y - 0.13, 0.19);
    brace.rotation.x = -0.75;
    add(new THREE.CylinderGeometry(0.053, 0.072, 0.52, 7), wood, 0, y + 0.24, 0.41);
    // Metal rim and cup at the top.
    add(new THREE.CylinderGeometry(0.135, 0.082, 0.14, 8), iron, 0, y + 0.53, 0.41);
    add(new THREE.TorusGeometry(0.12, 0.022, 5, 8), blackIron, 0, y + 0.605, 0.41).rotation.x = Math.PI / 2;
    // Volumetric low-poly flame: independent tongues, inner glow and embers.
    // All meshes belong to the scaled torch group; mounting position is unchanged.
    const flameRoot = new THREE.Group();
    flameRoot.position.set(0, y + 0.68, 0.41);
    group.add(flameRoot);
    const flameColors = [0xff4b16, 0xff9b2a, 0xffe36a, 0xfff3b0];
    const flameMaterials = flameColors.map((color, i) => new THREE.MeshBasicMaterial({
        color, transparent:true, opacity:[0.86,0.94,0.96,0.98][i], depthWrite:false, side:THREE.DoubleSide
    }));
    const tongues = [];
    const flameSpec = [
        [0, 0, 0, 0.145, 0.49, 0],
        [-0.065, 0.025, 0.01, 0.094, 0.36, 1],
        [0.070, 0.055, -0.03, 0.090, 0.39, 1],
        [0.015, 0.05, 0.06, 0.078, 0.35, 2],
        [-0.015, 0.018, -0.055, 0.060, 0.28, 3],
        [0.035, 0.17, 0.01, 0.052, 0.30, 2]
    ];
    flameSpec.forEach(([x, h, z, radius, height, mat], i) => {
        // A tapered, multi-ring mesh whose vertices ripple from base to tip.
        // Rings are shared around the circumference so the flame is genuinely 3D.
        const sides = 7;
        const rings = 10;
        const vertices = [];
        const indices = [];
        for (let r = 0; r <= rings; r++) {
            const u = r / rings;
            const width = radius * Math.pow(1 - u, 0.78) * (0.90 + 0.10 * Math.sin(u * 9 + i));
            for (let s = 0; s < sides; s++) {
                const a = s * Math.PI * 2 / sides;
                vertices.push(Math.cos(a) * width, u * height, Math.sin(a) * width);
            }
        }
        for (let r = 0; r < rings; r++) {
            for (let s = 0; s < sides; s++) {
                const a = r * sides + s;
                const b = r * sides + (s + 1) % sides;
                indices.push(a, b, a + sides, b, b + sides, a + sides);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, flameMaterials[mat]);
        mesh.position.set(x, h, z);
        mesh.rotation.y = i * 1.17;
        flameRoot.add(mesh);
        tongues.push({ mesh, x, z, h, height, phase: i * 1.37, baseVertices: new Float32Array(vertices), rings, sides });
    });
    const embers = [];
    const emberMaterial = new THREE.MeshBasicMaterial({ color: 0xffa342, transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < 7; i++) {
        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.018 + (i % 3) * 0.005, 0), emberMaterial.clone());
        ember.visible = false;
        flameRoot.add(ember);
        embers.push({ mesh: ember, phase: i / 7, seed: i * 2.399 });
    }
    scene.add(group);
    // Warm light stays close to the wall torch, retaining the dark mood.
    // 松明は両マップ共通の暖色。光量はマップごとの設定を維持。
    const light = new THREE.PointLight(0xff8a42, IS_VIOLET_ALTAR ? 3.1 : 2.6, 6.5, 2);
    light.position.set(wx + nx * (0.45 * torchScale), y + 0.83 * torchScale - 0.30, wz + nz * (0.45 * torchScale));
    light.castShadow = false;
    scene.add(light);
    return { flameRoot, tongues, embers, group, light, base: light.intensity };
}
// Torches are placed on corridor junctions and bends as well as along the route.
// Coordinates are MAP grid cells; each location is a walkable tile.
// 松明の配置座標（MAP 02 / MAP 01、0始まり）。
const TORCH_CELLS = IS_VIOLET_ALTAR ? [
    [1, 1], [3, 1], [7, 1], [11, 1], [13, 3], [1, 5],
    [5, 5], [11, 5], [7, 7], [13, 7], [3, 9], [9, 9],
    [3, 11], [9, 11], [5, 13], [7, 13], [11, 13]
] : [
    [3, 1], [7, 3], [5, 7], [11, 9], [2, 13], // Existing route markers
    [1, 5], [11, 5], [13, 9], // Upper/middle junctions
    [1, 11], [11, 11], [13, 11], // Lower junctions near the key/exit route
    [5, 1], [3, 3], [5, 5], [7, 5], // Corridor bends
    [3, 9], [5, 11], [9, 11], [9, 13], // Lower corridor bends
    [7, 1], [13, 5], [10, 3] // Wall (7,0) south; (13,6) north; (10,2) south
];
const torches = TORCH_CELLS.map(([gx, gz]) => torch(gx, gz));

// Wall-mounted torches. The requested wall coordinates use 1-based
// MAP coordinates (X=1..15, Y=1..19), unlike JS grid indices (0-based).
// Each flame is placed on the specified FACE of the wall, not inside it.
// The two adjusted placements are documented below because:
// - X15,Y7 west: the adjacent west tile is another wall (not visible).
// - X9,Y6 south: that cell is a corridor, not a wall.
// MAP 01の追加松明（x,yは1始まり、faceは壁面方向）。
const EXTRA_WALL_TORCHES = [
    { x: 2,  y: 15, face: 'south' },
    { x: 4,  y: 15, face: 'south' },
    { x: 2,  y: 19, face: 'north' },
    { x: 4,  y: 19, face: 'north' },
    { x: 15, y: 15, face: 'west' },
    // X=15, Y=5 west torch removed at the user's request.
    { x: 15, y: 8,  face: 'west' },  // requested X15,Y7: nearest visible west face
    { x: 9,  y: 7,  face: 'south' }, // requested X9,Y6: next wall to the south

    // Great hall — four on the south face of the Y=15 wall:
    { x: 6,  y: 15, face: 'south' },
    { x: 8,  y: 15, face: 'south' },
    { x: 10, y: 15, face: 'south' },
    { x: 12, y: 15, face: 'south' },
    // Great hall — four on the north face of the Y=19 wall:
    { x: 6,  y: 19, face: 'north' },
    { x: 8,  y: 19, face: 'north' },
    { x: 10, y: 19, face: 'north' },
    { x: 12, y: 19, face: 'north' }
];

function torchOnWall({x, y, face}) {
    const wallX = x - 1;
    const wallY = y - 1;
    if (RUSTRATA_MAP[wallY]?.[wallX] !== '#') {
        throw new Error(`Torch mount (${x}, ${y}) is not a wall.`);
    }
    const offsets = {
        north: { dx: 0, dz: -1, side: 'south' },
        south: { dx: 0, dz: 1,  side: 'north' },
        west:  { dx: -1, dz: 0, side: 'east' },
        east:  { dx: 1,  dz: 0, side: 'west' }
    };
    const offset = offsets[face];
    if (!offset) throw new Error(`Unsupported torch wall face: ${face}`);
    const gx = wallX + offset.dx;
    const gz = wallY + offset.dz;
    const neighbor = RUSTRATA_MAP[gz]?.[gx];
    if (!neighbor || neighbor === '#' || neighbor === 'K') {
        throw new Error(`Torch (${x}, ${y}) ${face} face has no visible corridor.`);
    }
    // The original torch geometry/light model is reused without extra shadows.
    return torch(gx, gz, offset.side);
}
const additionalTorches = IS_VIOLET_ALTAR ? [
    // Torches around the 3×3 ancient-relic chamber, all wall-mounted.
    torch(6, 15, 'north'), torch(8, 15, 'north'),
    torch(6, 16, 'west'),  torch(8, 16, 'east'),
    torch(6, 17, 'south'), torch(7, 17, 'south'), torch(8, 17, 'south'),
    torch(6, 15, 'west')
] : EXTRA_WALL_TORCHES.map(torchOnWall);
torches.push(...additionalTorches);
// ==================================================
// Relic Pedestal
// ==================================================
block(mapWorldX(EXIT_CELL.gx) - MAP_CELL / 2, 0.25, mapWorldZ(EXIT_CELL.gz) - MAP_CELL / 2, 0.9, 0.5, 0.9, trim);
// ==================================================
// Relic
// ==================================================
const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({
    color: 0xb28b4b,
    metalness: 0.75,
    roughness: 0.25,
    emissive: 0x4a2609
}));
relic.position.set(mapWorldX(EXIT_CELL.gx) - MAP_CELL / 2, 1.2, mapWorldZ(EXIT_CELL.gz) - MAP_CELL / 2);
scene.add(relic);
// ==================================================
// Relic Light
// ==================================================
// 遺物の光源：MAP02/01の色、光量、到達距離。
const relicLight = new THREE.PointLight(IS_VIOLET_ALTAR ? 0xf09ad9 : 0xd59b45, 2, 5);
relicLight.position.set(mapWorldX(EXIT_CELL.gx) - MAP_CELL / 2, 1.4, mapWorldZ(EXIT_CELL.gz) - MAP_CELL / 2);
scene.add(relicLight);
// Five floating keys: two fixed positions and three randomized reachable cells.
const keyGold = new THREE.MeshStandardMaterial({ color: 0xf4c967, metalness: 0.75, roughness: 0.25, emissive: 0x6a3c0a });
const dungeonKeys = KEY_CELLS.map((cell, index) => {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.038, 6, 10), keyGold);
    ring.position.y = 0.19;
    group.add(ring);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.29, 0.075), keyGold);
    shaft.position.y = -0.025;
    group.add(shaft);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.075), keyGold);
    tooth.position.set(0.055, -0.15, 0);
    group.add(tooth);
    group.position.set(mapWorldX(cell.gx) - MAP_CELL / 2, 0.78, mapWorldZ(cell.gz) - MAP_CELL / 2);
    scene.add(group);
    const light = new THREE.PointLight(0xffc45c, 0.8, 2.4);
    light.position.copy(group.position);
    scene.add(light);
    return { cell, index, group, light, collected: false };
});
// 松明の光だけを壁と封印扉で遮る。影設定に依存せず両描画モードで使用。
const torchWalls = new THREE.DataTexture(new Uint8Array(MAP_COLS * MAP_ROWS * 4),
    MAP_COLS, MAP_ROWS, THREE.RGBAFormat);
torchWalls.minFilter = torchWalls.magFilter = THREE.NearestFilter;
torchWalls.generateMipmaps = false;
function refreshTorchWalls() {
    for (let z = 0; z < MAP_ROWS; z++) {
        for (let x = 0; x < MAP_COLS; x++) {
            const tile = RUSTRATA_MAP[z][x];
            torchWalls.image.data[4 * (z * MAP_COLS + x)] = tile === '#' || tile === 'K' ? 255 : 0;
        }
    }
    torchWalls.needsUpdate = true;
}
refreshTorchWalls();

// 光源から描画点まで、通過するマスを境界順に検査。壁の手前の面は照らす。
const torchVisibilityGLSL = `
uniform sampler2D rtWallGrid;
bool rtOccluded(vec3 lampView, vec3 pixelView) {
    vec2 src = vec2(${MAP_GRID_ORIGIN.toFixed(1)}) -
        (cameraPosition + lampView * mat3(viewMatrix)).xz / ${MAP_CELL.toFixed(4)};
    vec2 ray = ((lampView - pixelView) * mat3(viewMatrix)).xz / ${MAP_CELL.toFixed(4)};
    vec2 cell = floor(src);
    vec2 dest = floor(src + ray * 0.9999);
    if (all(equal(cell, dest))) return false;
    vec2 inc = sign(ray);
    vec2 stride = 1.0 / max(abs(ray), vec2(0.000001));
    vec2 edge = (0.5 + inc * (cell + 0.5 - src)) * stride;
    for (int hop = 0; hop < 6; ++hop) {
        if (edge.x < edge.y) {
            cell.x += inc.x;
            edge.x += stride.x;
        } else {
            cell.y += inc.y;
            edge.y += stride.y;
        }
        if (texture2D(rtWallGrid, (cell + 0.5) / vec2(${MAP_COLS.toFixed(1)}, ${MAP_ROWS.toFixed(1)})).r > 0.5) return true;
        if (all(equal(cell, dest))) return false;
    }
    return true;
}
`;
// Three.js r160 の点光源処理で松明（到達距離6.5）だけを選別。鍵や遺物は従来のまま。
function clipTorchLight(shader) {
    const lighting = THREE.ShaderChunk.lights_fragment_begin.replace(
        /getPointLightInfo\s*\([^;]+\);/,
        `$&
        if (directLight.visible && pointLight.distance == 6.5) {
            if (rtOccluded(pointLight.position, -vViewPosition)) {
                directLight.color = vec3(0.0);
                directLight.visible = false;
            }
        }`);
    shader.uniforms.rtWallGrid = { value: torchWalls };
    shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', torchVisibilityGLSL + '\nvoid main() {')
        .replace('#include <lights_fragment_begin>', lighting);
}
scene.traverse(obj => {
    if (obj.material?.isMeshStandardMaterial) obj.material.onBeforeCompile = clipTorchLight;
});

function unlockGateWithKey() {
    if (gateUnlocked || collectedKeyCount !== 5)
        return;
    gateUnlocked = true;
    if (sealedGate) {
        scene.remove(sealedGate);
        const i = colliders.indexOf(sealedGate);
        if (i !== -1)
            colliders.splice(i, 1);
        sealedGate.geometry.dispose();
        sealedGate = null;
    }
    RUSTRATA_MAP[GATE_CELL.gz] = RUSTRATA_MAP[GATE_CELL.gz].substring(0, GATE_CELL.gx) + '.' + RUSTRATA_MAP[GATE_CELL.gz].substring(GATE_CELL.gx + 1);
    refreshTorchWalls();
    const wx = mapWorldX(GATE_CELL.gx) - MAP_CELL / 2, wz = mapWorldZ(GATE_CELL.gz) - MAP_CELL / 2;
    const floor = new THREE.Mesh(rustrataFloorGeo, rustrataFloorSlabs);
    floor.position.set(wx, 0.002, wz);
    floor.receiveShadow = true;
    scene.add(floor);
    const ceiling = new THREE.Mesh(rustrataCeilingGeo, rustrataCeilingSlabs);
    ceiling.position.set(wx, 2.355, wz);
    ceiling.receiveShadow = true;
    scene.add(ceiling);
    // Countdown keeps running after all five keys have been collected.
    drawRetroMap();
    showGateOpeningMessage('gateOpened');
    playWallMovesSe();
    updateKeyQuestHud();
}
function checkDungeonKeyPickup() {
    if (!gameStarted || won || gateUnlocked)
        return;
    for (const key of dungeonKeys) {
        if (key.collected)
            continue;
        const dx = camera.position.x - key.group.position.x, dz = camera.position.z - key.group.position.z;
        if (dx * dx + dz * dz >= 0.36)
            continue;
        key.collected = true;
        collectedKeyCount++;
        // 取得フレームの描画を先に済ませ、再生開始は別タスクに分ける。
        if (MAP_VARIANT === 1) {
            const count = collectedKeyCount;
            setTimeout(() => {
                if (gameStarted && !won) addKeyMusic(count);
            }, 0);
        }
        if (key.cell.gx === 3 && key.cell.gz === 1 && keyQuestDeadline === null)
            keyQuestDeadline = performance.now() + KEY_QUEST_DURATION_MS;
        updateKeyQuestHud();
        scene.remove(key.group);
        // 点光源数を固定し、取得ごとのシェーダー再コンパイルを防ぐ。
        key.light.intensity = 0;
        drawRetroMap();
        if (key.cell.gx === 3 && key.cell.gz === 1) {
            showGateOpeningMessage('questStart');
        }
        if (collectedKeyCount === 5)
            unlockGateWithKey();
    }
}
// ==================================================
// Player Controls
// ==================================================
const keys = {};
let locked = false;
let yaw = 0;
let pitch = 0;
let won = false;
let gameStarted = false;
let configOpen = false;
// RETRO MODE: grid movement and minimap (keeps the existing RUSTRATA world).
let retroGridDir = 0; // 0 north(+Z), 1 west(-X), 2 south(-Z), 3 east(+X)
let retroShowMap = true;
const RETRO_STEP = MAP_CELL;
const retroMapCanvas = document.createElement('canvas');
retroMapCanvas.width = 160;
retroMapCanvas.height = 200;
retroMapCanvas.id = 'rustrata-retro-map';
retroMapCanvas.style.cssText = 'position:fixed;right:14px;top:14px;width:160px;height:200px;z-index:30;display:none;image-rendering:pixelated;border:3px solid #806071;background:#100b18;box-shadow:4px 4px 0 #030205;';
document.body.appendChild(retroMapCanvas);
const retroMapCtx = retroMapCanvas.getContext('2d');
// Place the RETRO map below the OBJECTIVE block on both PC and mobile.
// Measuring the rendered text avoids overlap when switching Japanese/English.
function positionMobileRetroMap() {
    const objective = document.querySelector('.objective');
    if (!objective) return;
    const rect = objective.getBoundingClientRect();
    const mapTop = Math.max(10, Math.round(rect.bottom + 14));
    const mapRight = Math.max(12, Math.round(window.innerWidth - rect.right));
    const mobile = window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
    if (mobile) {
        retroMapCanvas.style.setProperty('--rustrata-mobile-map-top', `${mapTop}px`);
        retroMapCanvas.style.setProperty('--rustrata-mobile-map-right', `${mapRight}px`);
        retroMapCanvas.style.removeProperty('--rustrata-desktop-map-top');
        retroMapCanvas.style.removeProperty('--rustrata-desktop-map-right');
    } else {
        retroMapCanvas.style.setProperty('--rustrata-desktop-map-top', `${mapTop}px`);
        retroMapCanvas.style.setProperty('--rustrata-desktop-map-right', `${mapRight}px`);
        retroMapCanvas.style.removeProperty('--rustrata-mobile-map-top');
        retroMapCanvas.style.removeProperty('--rustrata-mobile-map-right');
    }
}
window.addEventListener('resize', positionMobileRetroMap);
window.addEventListener('orientationchange', positionMobileRetroMap);
positionMobileRetroMap();
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

// ==================================================
// Overlay Management
// ==================================================
function updateOverlay() {
    locked =
        document.pointerLockElement === renderer.domElement;
    syncMobileGameConfigButton();
    // Do not reveal the title/ending overlay during the light/dark transition.
    if (endingState === 'victory' || endingState === 'game-over') {
        overlay.style.opacity = '0';
        overlay.style.pointerEvents = 'none';
        return;
    }
    // ゲーム開始前のみタイトル画面を表示
    if (!gameStarted || won) {
        overlay.style.opacity = '1';
        overlay.style.pointerEvents = 'auto';
    }
    else {
        overlay.style.opacity = '0';
        overlay.style.pointerEvents = 'none';
    }
}
// ==================================================
// Pointer Lock
// ==================================================
document.addEventListener('pointerlockchange', updateOverlay);
document.addEventListener('pointerlockerror', () => {
    console.error('マウスロックに失敗しました。');
});
// ==================================================
// Keyboard Input
// ==================================================
document.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (retroModeEnabled && !e.repeat) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code))
            e.preventDefault();
        if (gameStarted && !configOpen && !won) {
            if (e.code === 'KeyW' || e.code === 'ArrowUp')
                retroMove(1);
            else if (e.code === 'KeyS' || e.code === 'ArrowDown')
                retroMove(-1);
            else if (e.code === 'KeyA' || e.code === 'ArrowLeft')
                retroTurn(1);
            else if (e.code === 'KeyD' || e.code === 'ArrowRight')
                retroTurn(-1);
        }
        if (e.code === 'KeyM') {
            retroShowMap = !retroShowMap;
            retroMapCanvas.style.display = gameStarted && !won && retroModeEnabled && retroShowMap ? 'block' : 'none';
            drawRetroMap();
        }
    }
    if ([
        'Space',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight'
    ].includes(e.code)) {
        e.preventDefault();
    }
    // Cキーで設定画面を開く
    if (e.code === 'KeyC' &&
        !configOpen &&
        gameStarted &&
        !won) {
        openConfig();
    }
    // ESCで設定画面を閉じる
    if (e.code === 'Escape' &&
        configOpen) {
        closeConfigPanel();
    }
});
document.addEventListener('keyup', e => {
    keys[e.code] = false;
});
// MOBILE BUTTON INPUT: support existing buttons or create a fallback D-pad.
let mobileControls = document.getElementById('mobile-controls');
if (!mobileControls) {
    mobileControls = document.createElement('div');
    mobileControls.id = 'mobile-controls';
    mobileControls.innerHTML = `<div class="move-pad">
        <button type="button" class="move-key up" data-key="ArrowUp" aria-label="Forward">▲</button>
        <button type="button" class="move-key left" data-key="ArrowLeft" aria-label="Left">◀</button>
        <button type="button" class="move-key down" data-key="ArrowDown" aria-label="Back">▼</button>
        <button type="button" class="move-key right" data-key="ArrowRight" aria-label="Right">▶</button>
    </div>`;
    document.body.appendChild(mobileControls);
}
const mobileButtons = mobileControls.querySelectorAll('.move-key');
const mobileKeyAliases = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
mobileButtons.forEach(button => {
    const raw = button.dataset.key || '';
    const key = mobileKeyAliases[raw] || raw;
    function release(event) {
        if (event && event.cancelable)
            event.preventDefault();
        keys[key] = false;
        button.classList.remove('pressed');
    }
    button.addEventListener('pointerdown', event => {
        if (event.cancelable)
            event.preventDefault();
        if (!gameStarted || configOpen || won)
            return;
        button.classList.add('pressed');
        if (retroModeEnabled) {
            // Retro grid controls are one action per tap, not held keys.
            if (key === 'ArrowUp')
                retroMove(1);
            else if (key === 'ArrowDown')
                retroMove(-1);
            else if (key === 'ArrowLeft')
                retroTurn(1);
            else if (key === 'ArrowRight')
                retroTurn(-1);
        }
        else {
            keys[key] = true;
        }
        if (button.setPointerCapture) {
            try {
                button.setPointerCapture(event.pointerId);
            }
            catch (_) { }
        }
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', () => release());
});
// ==================================================
// Mouse Look
// ==================================================
document.addEventListener('mousemove', e => {
    if (!locked)
        return;
    // マウス視点感度（0.0022 rad/px）。縦横の係数を同じにして感度を調整。
    yaw -= e.movementX * 0.0022;
    pitch -= e.movementY * 0.0022;
    pitch = Math.max(-1.35, Math.min(1.35, pitch));
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
});
// MOBILE LOOK CONTROL
let lookTouchId = null;
let lastTouchX = 0;
let lastTouchY = 0;
// タッチ視点操作の感度。大きいほど少ないスワイプで大きく回る。
const lookSensitivity = 0.005;
renderer.domElement.addEventListener('touchstart', (event) => {
    if (!gameStarted || configOpen || won)
        return;
    // 移動ボタンを押したときは視点操作しない
    if (event.target.closest('#mobile-controls'))
        return;
    const touch = event.changedTouches[0];
    lookTouchId = touch.identifier;
    lastTouchX = touch.clientX;
    lastTouchY = touch.clientY;
}, { passive: true });
renderer.domElement.addEventListener('touchmove', (event) => {
    if (lookTouchId === null)
        return;
    if (!gameStarted || configOpen || won)
        return;
    const touch = Array.from(event.changedTouches)
        .find(t => t.identifier === lookTouchId);
    if (!touch)
        return;
    const dx = touch.clientX - lastTouchX;
    const dy = touch.clientY - lastTouchY;
    lastTouchX = touch.clientX;
    lastTouchY = touch.clientY;
    yaw -= dx * lookSensitivity;
    pitch -= dy * lookSensitivity;
    pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch));
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
}, { passive: true });
function endLookTouch(event) {
    if (Array.from(event.changedTouches)
        .some(t => t.identifier === lookTouchId)) {
        lookTouchId = null;
    }
}
renderer.domElement.addEventListener('touchend', endLookTouch);
renderer.domElement.addEventListener('touchcancel', endLookTouch);
// ==================================================
// Start Button
// ==================================================
startButton.addEventListener('click', () => {
    syncRusTrataAudioOnInput();
    // VICTORY後は再スタート
    if (won) {
        location.reload();
        return;
    }
    camera.position.set(mapWorldX(1) - MAP_CELL / 2, 1.02, mapWorldZ(1) - MAP_CELL / 2);
    retroGridDir = 3; // 東（+X）
    yaw = Math.PI / 2;
    pitch = 0;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    drawRetroMap();
    gameStarted = true;
    syncMobileGameConfigButton();
    updateKeyQuestHud();
    applyRetroMode(); // Reveal the map only after starting, never over the title.
    initKeyMusic();
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    if (window.matchMedia('(pointer: fine)').matches) {
        renderer.domElement.requestPointerLock();
    }
});
// ==================================================
// Mouse Click to Lock
// ==================================================
renderer.domElement.addEventListener('click', () => {
    if (gameStarted &&
        !won &&
        !configOpen &&
        !locked) {
        if (window.matchMedia('(pointer: fine)').matches)
            renderer.domElement.requestPointerLock();
    }
});
// ==================================================
// Toast Notification
// ==================================================
function toast(msg) {
    const t = document.querySelector('#toast');
    t.textContent = msg;
    t.style.opacity = 1;
    setTimeout(() => {
        t.style.opacity = 0;
    }, 2600);
}
// ==================================================
// Cinematic bilingual gate-opening announcement
// ==================================================
let gateAnnouncementTimer = null;
function showGateOpeningMessage(kind = 'gateOpened') {
    let layer = document.getElementById('rustrata-gate-announcement');
    if (!layer) {
        layer = document.createElement('div');
        layer.id = 'rustrata-gate-announcement';
        layer.setAttribute('role', 'status');
        layer.setAttribute('aria-live', 'polite');
        layer.innerHTML = `
            <div class="rustrata-gate-announcement-content">
                <div class="rustrata-gate-announcement-line"></div>
                <h2></h2>
                <p></p>
                <div class="rustrata-gate-announcement-line"></div>
            </div>`;
        document.body.appendChild(layer);
    }
    layer.dataset.messageKind = kind;
    layer.querySelector('h2').textContent = gameText(kind + 'Title');
    layer.querySelector('p').textContent = gameText(kind + 'Message');
    if (gateAnnouncementTimer)
        clearTimeout(gateAnnouncementTimer);
    layer.classList.add('visible');
    gateAnnouncementTimer = setTimeout(() => {
        layer.classList.remove('visible');
        gateAnnouncementTimer = null;
    }, 3600);
}
// ==================================================
// Timed failure and relic victory cinematics (low-load CSS/DOM overlays).
// ==================================================
// Slow, gentle transitions. Deliberately avoid abrupt flashes or hard edges.
// ゲームオーバー時に暗転する時間（ミリ秒）。
const RUSTRATA_GAME_OVER_FADE_MS = 5000;
// 勝利時に遺物が白く発光するまでの時間（ミリ秒）。
const RUSTRATA_VICTORY_GLOW_MS = 1400;        // 0–1.4 s: white flame-like relic core
// 勝利時の光線演出の長さ（ミリ秒）。
const RUSTRATA_VICTORY_RAYS_MS = 3400;        // 1.4–4.8 s: soft rays leak outward
// 勝利時の白い光が広がり始めるまでの待ち時間（ミリ秒）。
const RUSTRATA_VICTORY_FLOOD_DELAY_MS = 3250; // 3.25 s: hazy white bloom starts
// 勝利時の白い光が画面を満たす時間（ミリ秒）。
const RUSTRATA_VICTORY_FLASH_MS = 5000;       // 3.25–8.25 s: bloom fills the entire screen

function finishExpeditionState(kind) {
    // Both endings halt movement, footsteps, CONFIG and pointer capture.
    if (won) return false;
    won = true;
    gameStarted = false;
    endingState = kind;
    syncMobileGameConfigButton();
    stopWalkingSe();
    stopRetroFootstep();
    wallMovesSe.pause();
    configOpen = false;
    configOverlay.classList.remove('active');
    retroMapCanvas.style.display = 'none';
    if (document.pointerLockElement) document.exitPointerLock();
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    for (const code of Object.keys(keys)) keys[code] = false;
    return true;
}

function showEndingScreen(kind) {
    stopDungeonMusic();
    endingState = 'finished';
    // Keep a FULLY OPAQUE ending backdrop, so the dungeon and relic cannot
    // show through when the result text appears. GAME OVER remains dark.
    const isOver = kind === 'gameOver';
    if (!isOver) {
        document.body.classList.add('rustrata-victory-complete');
        overlay.classList.add('rustrata-victory-white');
    }
    const title = gameText(isOver ? 'gameOverTitle' : 'victoryTitle');
    const message = gameText(isOver ? 'gameOverMessage' : 'victoryMessage');
    const back = gameText(isOver ? 'gameOverBack' : 'victoryBack');
    overlay.innerHTML = `
        <div class="victory-content rustrata-ending-panel ${isOver ? 'rustrata-game-over-panel' : 'rustrata-victory-panel'}">
            <div class="rustrata-ending-ornament" aria-hidden="true">${isOver ? '◇' : '✦'}</div>
            <h1></h1>
            <p></p>
            <button type="button" class="config" id="return-title"></button>
        </div>`;
    overlay.querySelector('h1').textContent = title;
    overlay.querySelector('p').textContent = message;
    overlay.querySelector('#return-title').textContent = back;
    // スマホのタイトル用重なり順を解除し、暗転・白転より手前に表示。
    overlay.classList.add('rustrata-ending-visible');
    overlay.scrollTop = 0;
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'auto';
    overlay.querySelector('#return-title').addEventListener('click', () => location.reload());
}

function beginGameOver() {
    if (!finishExpeditionState('game-over')) return;
    keyQuestRemainingMs = 0;
    keyTimerValue.textContent = '00:00';
    const curtain = document.createElement('div');
    curtain.id = 'rustrata-darkness-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.style.setProperty('--rustrata-shadow-duration', `${RUSTRATA_GAME_OVER_FADE_MS}ms`);
    // Reach all viewport corners, including tall phones and ultrawide screens.
    curtain.style.setProperty('--rustrata-shadow-start', `${Math.ceil(Math.hypot(innerWidth, innerHeight) * 1.35)}px`);
    document.body.appendChild(curtain);
    requestAnimationFrame(() => {
        curtain.classList.add('rustrata-darkness-closing');
        fadeDungeonMusic(RUSTRATA_GAME_OVER_FADE_MS);
        setTimeout(() => {
            curtain.classList.add('rustrata-darkness-complete');
            showEndingScreen('gameOver');
        }, RUSTRATA_GAME_OVER_FADE_MS);
    });
}

function winGame() {
    if (!finishExpeditionState('victory')) return;

    // Make the 3D relic and its own lamp white, without changing camera,
    // dungeon geometry, torch light, or any other game object.
    relic.material.color.setHex(0xffffff);
    relic.material.emissive.setHex(0xf7fbff);
    relic.material.emissiveIntensity = 3.1;
    relicLight.color.setHex(0xf0f8ff);
    relicLight.intensity = 7;
    relic.scale.setScalar(1.08);

    // Position every glow/ray/flood layer on the relic's SCREEN-SPACE CORE.
    camera.updateMatrixWorld();
    const projected = relic.position.clone().project(camera);
    const visible = [projected.x, projected.y, projected.z].every(Number.isFinite) &&
        projected.z >= -1 && projected.z <= 1 &&
        Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1;
    const x = visible ? `${(projected.x + 1) * 50}%` : '50%';
    const y = visible ? `${(1 - projected.y) * 50}%` : '50%';

    // White, torch-like flickering core and delicate radial leaks. DOM/CSS only:
    // no new WebGL light sources, postprocessing or large textures.
    const radiance = document.createElement('div');
    radiance.id = 'rustrata-relic-radiance';
    radiance.setAttribute('aria-hidden', 'true');
    radiance.style.setProperty('--rustrata-flash-x', x);
    radiance.style.setProperty('--rustrata-flash-y', y);
    radiance.style.setProperty('--rustrata-victory-rays-ms', `${RUSTRATA_VICTORY_RAYS_MS}ms`);
    radiance.innerHTML = '<span class="rustrata-relic-core"><span class="rustrata-relic-core-halo"></span></span><span class="rustrata-relic-rays"></span>';
    document.body.appendChild(radiance);
    requestAnimationFrame(() => radiance.classList.add('rustrata-relic-core-awake'));

    // White bloom has a *feathered*, translucent edge; not a hard white disk.
    // Its final frame is replaced by a solid white backdrop behind VICTORY.
    const flood = document.createElement('div');
    flood.id = 'rustrata-relic-flash';
    flood.setAttribute('aria-hidden', 'true');
    flood.style.setProperty('--rustrata-flash-x', x);
    flood.style.setProperty('--rustrata-flash-y', y);
    flood.style.setProperty('--rustrata-victory-flash-ms', `${RUSTRATA_VICTORY_FLASH_MS}ms`);
    // 42% of this radius reaches the viewport corners near the end of the fade.
    flood.style.setProperty('--rustrata-flood-max', `${Math.ceil(Math.hypot(innerWidth, innerHeight) * 2.55)}px`);
    document.body.appendChild(flood);

    setTimeout(() => radiance.classList.add('rustrata-relic-radiance-expand'), RUSTRATA_VICTORY_GLOW_MS);
    setTimeout(() => {
        flood.classList.add('rustrata-relic-flash-expand');
        fadeDungeonMusic(RUSTRATA_VICTORY_FLASH_MS);
        setTimeout(() => {
            flood.classList.add('rustrata-relic-flash-complete');
            showEndingScreen('victory');
            radiance.remove();
        }, RUSTRATA_VICTORY_FLASH_MS);
    }, RUSTRATA_VICTORY_FLOOD_DELAY_MS);
}
// ==================================================
// Configuration UI
// ==================================================
function openConfig() {
    if (won || configOpen)
        return;
    configOpen = true;
    syncMobileGameConfigButton();
    configOverlay.classList.add('active');
    // 設定画面を開いたらマウスロックを解除
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
}
// ==================================================
// Close Configuration
// ==================================================
function closeConfigPanel() {
    if (!configOpen)
        return;
    configOpen = false;
    syncMobileGameConfigButton();
    configOverlay.classList.remove('active');
    // ゲーム中ならマウス操作を再開
    if (gameStarted && !won && window.matchMedia('(pointer: fine)').matches) {
        renderer.domElement.requestPointerLock();
    }
}
// ==================================================
// Configuration Buttons
// ==================================================
configButton.addEventListener('click', openConfig);
mobileGameConfigButton.addEventListener('click', openConfig);
configClose.addEventListener('click', closeConfigPanel);
configBack.addEventListener('click', closeConfigPanel);
// CONFIG language is shared with the PHP portal through the session.
// All gameplay labels and announcements are translated; physics and progression are unchanged.
// 設定文言は game.php の $cfgTranslations を編集する（初期表示・言語切替で共通）。
const CONFIG_STRINGS = JSON.parse(document.querySelector('#rustrata-config-translations').textContent);
const configLanguageSelect = document.querySelector('#config-language');
let currentConfigLanguage = document.documentElement.lang === 'en' ? 'en' : 'ja';
const configText = key => CONFIG_STRINGS[currentConfigLanguage]?.[key] ?? key;
// PHP game.php is the single source for title, HUD and event text in both languages.
// The embedded JSON is safely escaped server-side and requires no extra API call.
const GAME_STRINGS = JSON.parse(document.querySelector('#rustrata-game-translations').textContent);
const gameText = key => GAME_STRINGS[currentConfigLanguage]?.[key] ?? key;
const mobileControlAria = {
    ArrowUp: 'mobileForward',
    ArrowDown: 'mobileBackward',
    ArrowLeft: 'mobileTurnLeft',
    ArrowRight: 'mobileTurnRight'
};
function applyGameLanguage() {
    document.title = gameText('browserTitle');
    document.querySelectorAll('[data-game-i18n]').forEach(el => {
        el.textContent = gameText(el.dataset.gameI18n);
    });
    document.querySelectorAll('[data-game-aria]').forEach(el => {
        el.setAttribute('aria-label', gameText(el.dataset.gameAria));
    });
    keyQuestHud.setAttribute('aria-label', gameText('keyHud'));
    mobileButtons.forEach(button => {
        const key = button.dataset.key;
        const translationKey = mobileControlAria[key];
        if (translationKey) button.setAttribute('aria-label', gameText(translationKey));
    });
    const announcement = document.getElementById('rustrata-gate-announcement');
    if (announcement?.dataset.messageKind) {
        const kind = announcement.dataset.messageKind;
        announcement.querySelector('h2').textContent = gameText(kind + 'Title');
        announcement.querySelector('p').textContent = gameText(kind + 'Message');
    }
    positionMobileRetroMap();
    if (retroModeEnabled) drawRetroMap();
}

function applyConfigLanguage(nextLanguage) {
    currentConfigLanguage = nextLanguage === 'en' ? 'en' : 'ja';
    document.documentElement.lang = currentConfigLanguage;
    configLanguageSelect.value = currentConfigLanguage;
    applyGameLanguage();
    document.querySelectorAll('[data-config-i18n]').forEach(el => {
        el.textContent = configText(el.dataset.configI18n);
    });
    document.querySelectorAll('[data-config-aria]').forEach(el => {
        el.setAttribute('aria-label', configText(el.dataset.configAria));
    });
    if (typeof renderer !== 'undefined') {
        updateConfigResolutionStatus();
    }
}
configLanguageSelect.addEventListener('change', async () => {
    const oldLanguage = currentConfigLanguage;
    const nextLanguage = configLanguageSelect.value;
    applyConfigLanguage(nextLanguage);
    try {
        const token = document.querySelector('meta[name="rustrata-language-token"]')?.content ?? '';
        const body = new URLSearchParams({language: nextLanguage, token});
        const response = await fetch('language.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body,
            credentials: 'same-origin'
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
    } catch (error) {
        console.warn('RUSTRATA: Could not save CONFIG language', error);
        applyConfigLanguage(oldLanguage);
        window.alert(configText('langSaveFail'));
    }
});
function updateConfigResolutionStatus() {
    resolutionStatus.textContent = `${configText('pixelRatio')}: ${renderer.getPixelRatio().toFixed(2)}x`;
}
applyConfigLanguage(currentConfigLanguage);

// Reload game.php to show the in-game title without destroying the login session.
document.querySelector('#back-to-title').addEventListener('click', () => {
    if (!window.confirm(configText('confirmTitle')))
        return;
    stopWalkingSe();
    stopRetroFootstep();
    stopDungeonMusic();
    wallMovesSe.pause();
    window.location.reload();
});
// User-initiated SE diagnostic (allowed by mobile autoplay policies).
document.querySelector('#test-walk-se').addEventListener('click', async () => {
    const status = document.querySelector('#se-test-status');
    status.textContent = configText('seLoading');
    try {
        const response = await fetch('asset.php?file=walk', { cache: 'no-store' });
        if (!response.ok)
            throw new Error(configText('seLoadFail') + ' (HTTP ' + response.status + ')');
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('audio/'))
            throw new Error(configText('seTypeFail') + ': ' + contentType);
        // A separate player ensures test playback is independent of 3D/RETRO movement state.
        const testAudio = new Audio('asset.php?file=walk');
        testAudio.volume = 0.8;
        await testAudio.play();
        status.textContent = configText('seSuccess');
        setTimeout(() => { testAudio.pause(); testAudio.currentTime = 0; }, 1000);
    }
    catch (error) {
        status.textContent = configText('seFailedPrefix') + error.message + configText('seFailedSuffix');
        console.warn('RUSTRATA SE diagnostic:', error);
    }
});
// ==================================================
// Master Volume
// ==================================================
masterVolumeInput.addEventListener('input', () => {
    masterVolume = Number(masterVolumeInput.value) / 100;
    syncMasterVolume();
    masterVolumeValue.textContent =
        masterVolumeInput.value + '%';
});
// ==================================================
// Sound Effects Volume
// ==================================================
sfxVolumeInput.addEventListener('input', () => {
    sfxVolume = Number(sfxVolumeInput.value) / 100;
    syncWalkingSeVolume();
    sfxVolumeValue.textContent =
        sfxVolumeInput.value + '%';
});
// ==================================================
// Brightness
// ==================================================
function applyBrightness() {
    const brightnessMultiplier =
        Number(brightnessInput.value) * 3 / 100;
    brightnessValue.textContent =
        brightnessInput.value + '%';
    // 画面全体の明るさ
    renderer.toneMappingExposure =
        1.0 * brightnessMultiplier;
    // ダンジョン全体の環境光
    hemisphere.intensity =
        0.48 * brightnessMultiplier;
    ambient.intensity =
        0.18 * brightnessMultiplier;
}
brightnessInput.addEventListener('input', applyBrightness);
applyBrightness();
// ==================================================
// Torch Shadows
// ==================================================
function applyShadowSettings() {
    shadowsEnabled = torchShadowsInput.checked;
    // レンダラー全体の影描画
    renderer.shadowMap.enabled = shadowsEnabled;
    // 松明の遮光は壁マップで行い、個別のシャドウマップは作らない
    torches.forEach((torch) => {
        torch.light.castShadow = false;
    });
}
torchShadowsInput.checked = false;
torchShadowsInput.addEventListener('change', applyShadowSettings);
// 初期設定も反映
applyShadowSettings();
// ==================================================
// High Resolution
// ==================================================
function applyResolutionSettings() {
    // Limit total physical pixels, independent of monitor DPI.
    const physicalScale = Math.min(RUSTRATA_RENDER_WIDTH / Math.max(1, innerWidth), RUSTRATA_RENDER_HEIGHT / Math.max(1, innerHeight));
    const actualPixelRatio = retroModeEnabled ? 1 : Math.min(window.devicePixelRatio || 1, highResolutionInput.checked ? 1.0 : 0.75, physicalScale);
    renderer.setPixelRatio(actualPixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.imageRendering = retroModeEnabled ? 'pixelated' : 'auto';
    if (retroModeEnabled) {
        // Keep the canvas full-screen but render internally at a low resolution.
        // NES-like chunky pixels: cap the internal resolution while keeping
        // the original aspect ratio and scaling the result with nearest-neighbor.
        const scale = Math.max(4, window.innerWidth / 320);
        const w = Math.max(160, Math.floor(window.innerWidth / scale));
        const h = Math.max(90, Math.floor(window.innerHeight / scale));
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
    }
    else {
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // Expand the horizontal field of view without changing the map geometry.
    // A smaller projection X scale makes corridors appear wider on screen.
    camera.projectionMatrix.elements[0] *= CAMERA_HORIZONTAL_PROJECTION_SCALE;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    updateConfigResolutionStatus();
    renderer.render(scene, camera);
}
highResolutionInput.addEventListener('change', applyResolutionSettings);
applyResolutionSettings();
// ==================================================
// Bloom
// ==================================================
bloomInput.addEventListener('change', () => {
    bloomEnabled = bloomInput.checked;
});
// ==================================================
// Ambient Effects
// ==================================================
ambientEffectsInput.addEventListener('change', () => {
    ambientEffectsEnabled = ambientEffectsInput.checked;
});
// ==================================================
// Retro Mode
// ==================================================
function applyRetroMode() {
    document.body.classList.toggle('retro-mode', retroModeEnabled);
    // レトロモードではリアルな影を無効化
    renderer.shadowMap.enabled = retroModeEnabled ? false : shadowsEnabled;
    retroMapCanvas.style.display = gameStarted && !won && retroModeEnabled && retroShowMap ? 'block' : 'none';
    if (retroModeEnabled)
        drawRetroMap();
    retroModeInput.checked = retroModeEnabled;
    localStorage.setItem('rustrata-retro-mode', String(retroModeEnabled));
    applyResolutionSettings();
}
retroModeInput.addEventListener('change', () => {
    retroModeEnabled = retroModeInput.checked;
    stopWalkingSe();
    stopRetroFootstep();
    applyRetroMode();
});
// 保存済み設定を初期表示に反映
applyRetroMode();
// ==================================================
// Wall Collision
// ==================================================
function canMoveTo(x, z) {
    const radius = 0.3;
    // プレイヤーの体の高さ（カメラは目の高さ）
    const playerBottom = 0;
    const playerTop = 1.8;
    for (const wall of colliders) {
        const box = new THREE.Box3().setFromObject(wall);
        // 高さ方向に重ならない物体は無視
        if (playerTop <= box.min.y ||
            playerBottom >= box.max.y) {
            continue;
        }
        // プレイヤーの半径を考慮して衝突を判定
        const hitX = x + radius > box.min.x &&
            x - radius < box.max.x;
        const hitZ = z + radius > box.min.z &&
            z - radius < box.max.z;
        if (hitX && hitZ) {
            return false;
        }
    }
    return true;
}
// ==================================================
// RETRO MODE grid controls + map
// ==================================================
function retroTurn(amount) {
    // ミニマップの方向順：北(+Z) → 西(-X) → 南(-Z) → 東(+X)
    retroGridDir = (retroGridDir + amount + 4) % 4;
    const yawAngles = [Math.PI, -Math.PI / 2, 0, Math.PI / 2];
    yaw = yawAngles[retroGridDir];
    pitch = 0;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    drawRetroMap();
}
function retroMove(step) {
    // mapWorldZ(gz) = (MAP_GRID_ORIGIN - gz) * MAP_CELL のため、北はワールド +Z
    // 北 → 西 → 南 → 東 の順でカメラ・移動・ミニマップを統一
    const dirs = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }];
    const d = dirs[retroGridDir];
    const nx = camera.position.x + d.x * RETRO_STEP * step;
    const nz = camera.position.z + d.z * RETRO_STEP * step;
    if (canMoveTo(nx, nz)) {
        camera.position.x = nx;
        camera.position.z = nz;
        playRetroFootstep();
    }
    drawRetroMap();
}
function drawRetroMap() {
    if (!retroMapCtx)
        return;
    const ctx = retroMapCtx, w = retroMapCanvas.width, h = retroMapCanvas.height;
    ctx.fillStyle = IS_VIOLET_ALTAR ? '#1b0820' : '#100b18';
    ctx.fillRect(0, 0, w, h);
    const cell = 9, ox = 12, oy = 12;
    for (let z = 0; z < RUSTRATA_MAP.length; z++) {
        for (let x = 0; x < RUSTRATA_MAP[z].length; x++) {
            const t = RUSTRATA_MAP[z][x];
            ctx.fillStyle = IS_VIOLET_ALTAR ? ((t === '#' || t === 'K') ? '#874067' : '#29152d')
                                              : ((t === '#' || t === 'K') ? '#594653' : '#17121d');
            ctx.fillRect(ox + x * cell, oy + z * cell, cell - 1, cell - 1);
            if (dungeonKeys.some(key => !key.collected && key.cell.gx === x && key.cell.gz === z)) {
                ctx.fillStyle = '#f2d36b';
                ctx.fillRect(ox + x * cell + 2, oy + z * cell + 2, 5, 5);
            }
            if (t === 'E') {
                ctx.fillStyle = IS_VIOLET_ALTAR ? '#ffa2dc' : '#55d6c2';
                ctx.fillRect(ox + x * cell + 2, oy + z * cell + 2, 5, 5);
            }
        }
    }
    const gx = Math.max(0, Math.min(MAP_COLS - 1, Math.round(MAP_GRID_ORIGIN - 0.5 - camera.position.x / MAP_CELL)));
    const gz = Math.max(0, Math.min(MAP_ROWS - 1, Math.round(MAP_GRID_ORIGIN - 0.5 - camera.position.z / MAP_CELL)));
    const px = ox + gx * cell + cell / 2, py = oy + gz * cell + cell / 2;
    ctx.fillStyle = '#ff6b72';
    ctx.fillRect(px - 3, py - 3, 6, 6);
    const d = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }][retroGridDir];
    ctx.strokeStyle = '#f4d76b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + d.x * 7, py + d.y * 7);
    ctx.stroke();
    ctx.fillStyle = '#d9b9a0';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(gameText('mapLabel'), 7, h - 7);
}
// ==================================================
// Game Update and Rendering
// ==================================================
// Reduce rendering workload on phones and avoid needless 60+ FPS updates.
let lastFrameAt = 0;
let flameNormalFrame = 0;
let lastTorchUpdateAt = 0;
let lastAnimationTime = 0;
function animate(now = 0) {
    // Stop the animation loop after an ending becomes visible. A reload starts
    // a fresh game and a fresh loop; no ongoing 3D rendering is required here.
    if (endingState === 'finished') return;
    requestAnimationFrame(animate);
    if (document.hidden)
        return;
    // Use a modestly higher refresh rate around the relic, only while playing.
    const relicNearby = gameStarted && !configOpen && !won &&
        camera.position.distanceToSquared(relic.position) < (MAP_CELL * 3.5) ** 2;
    const activeFPS = relicNearby ? RUSTRATA_RELIC_NEAR_FPS : RUSTRATA_MAX_FPS;
    const targetInterval = 1000 / ((gameStarted && !configOpen && !won) || endingState === 'victory'
        ? (endingState === 'victory' ? RUSTRATA_RELIC_NEAR_FPS : activeFPS)
        : RUSTRATA_IDLE_FPS);
    if (now - lastFrameAt < targetInterval)
        return;
    lastFrameAt = now;
    flameNormalFrame++;
    playerLamp.position.set(camera.position.x, camera.position.y, camera.position.z);
    // 前フレームからの経過時間（秒）
    const delta = Math.min(lastAnimationTime ? (now - lastAnimationTime) / 1000 : 0.025, 0.05);
    lastAnimationTime = now;
    // ゲーム開始後、設定画面が閉じている間だけ移動
    const previousWalkX = camera.position.x;
    const previousWalkZ = camera.position.z;
    if (gameStarted && !configOpen && !won && !retroModeEnabled) {
        // 3Dモードの移動速度（ワールド単位/秒）。基準は1マス/秒。
        const moveSpeed = MAP_CELL; // Preserve roughly one grid cell per second in widened corridors
        const move = new THREE.Vector3();
        // 前後移動
        if (keys['KeyW'] || keys['ArrowUp']) {
            move.z -= 1;
        }
        if (keys['KeyS'] || keys['ArrowDown']) {
            move.z += 1;
        }
        // Aキーで左を向き、Dキーで右を向く
        const turnSpeed = 2.0; // 旋回速度（ラジアン/秒）
        if (keys['KeyA'] || keys['ArrowLeft']) {
            yaw += turnSpeed * delta;
        }
        if (keys['KeyD'] || keys['ArrowRight']) {
            yaw -= turnSpeed * delta;
        }
        // カメラの向きを更新
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        // 斜め移動が速くなりすぎないようにする
        if (move.lengthSq() > 0) {
            move.normalize();
            // カメラが実際に向いている方向を取得
            const forward = new THREE.Vector3();
            camera.getWorldDirection(forward);
            // 上下方向の視点角度を除き、水平移動にする
            forward.y = 0;
            forward.normalize();
            // カメラの右方向を計算
            const right = new THREE.Vector3(-forward.z, 0, forward.x);
            // 入力に応じて移動方向を決定
            const moveX = right.x * move.x - forward.x * move.z;
            const moveZ = right.z * move.x - forward.z * move.z;
            const stepX = moveX * moveSpeed * delta;
            const stepZ = moveZ * moveSpeed * delta;
            // X方向を先に判定
            const nextX = camera.position.x + stepX;
            if (canMoveTo(nextX, camera.position.z)) {
                camera.position.x = nextX;
            }
            // Z方向を判定
            const nextZ = camera.position.z + stepZ;
            if (canMoveTo(camera.position.x, nextZ)) {
                camera.position.z = nextZ;
            }
        }
    }
    // Never pause RETRO footsteps from the 3D-mode audio updater.
    // Previously this ran with isMoving=false on EVERY RETRO frame, cutting off
    // the sound immediately after playRetroFootstep() started it.
    if (!retroModeEnabled) {
        update3DWalkingSe(gameStarted && !configOpen && !won &&
            (Math.abs(camera.position.x - previousWalkX) > 0.00001 ||
                Math.abs(camera.position.z - previousWalkZ) > 0.00001));
    }
    checkDungeonKeyPickup();
    updateKeyQuestHud();
    {
        const t = performance.now() * 0.001;
        for (const key of dungeonKeys) {
            if (key.collected)
                continue;
            key.group.rotation.y = t * 1.2 + key.index * 0.4;
            key.group.position.y = 0.78 + Math.sin(t * 2.5 + key.index) * 0.065;
        }
    }
    // 松明の揺らぎ
    if (ambientEffectsEnabled && now - lastTorchUpdateAt >= 250) {
        lastTorchUpdateAt = now;
        const time = now * 0.001;
        torches.forEach((torch, i) => {
            const t = time + i * 2.31;
            const flicker = Math.sin(t * 6.3) * 0.48 + Math.sin(t * 10.7 + 1.2) * 0.30 + Math.sin(t * 17.1) * 0.22;
            torch.light.intensity = torch.base * (0.90 + 0.13 * flicker);
            torch.tongues.forEach(({ mesh, x, z, h, height, phase, baseVertices, rings, sides }, j) => {
                const position = mesh.geometry.attributes.position;
                const waveTime = t * (3.8 + j * 0.17) + phase;
                for (let r = 0; r <= rings; r++) {
                    const u = r / rings;
                    // The root stays attached to the cup. Ripples grow towards the tip.
                    const influence = u * u * (3 - 2 * u);
                    const waveX = (Math.sin(waveTime - u * 6.4) * 0.092
                        + Math.sin(waveTime * 1.71 - u * 11.3 + 1.4) * 0.031) * influence;
                    const waveZ = (Math.cos(waveTime * 0.84 - u * 7.1) * 0.075
                        + Math.sin(waveTime * 1.37 - u * 9.5) * 0.027) * influence;
                    const twist = influence * (0.28 * Math.sin(waveTime * 0.9 - u * 5.0));
                    const c = Math.cos(twist), s = Math.sin(twist);
                    const stretch = 1 + 0.09 * Math.sin(waveTime * 1.4 + u * 4.0);
                    for (let k = 0; k < sides; k++) {
                        const idx = (r * sides + k) * 3;
                        const bx = baseVertices[idx], bz = baseVertices[idx + 2];
                        position.array[idx] = bx * c - bz * s + waveX;
                        position.array[idx + 1] = baseVertices[idx + 1] * stretch;
                        position.array[idx + 2] = bx * s + bz * c + waveZ;
                    }
                }
                position.needsUpdate = true;
                // Rebuilding every flame's normals each frame is CPU-heavy.
                // Normals remain fixed; rebuilding them per torch was CPU-intensive.
            });
            torch.embers.forEach(({ mesh, phase, seed }) => {
                const progress = (time * (0.65 + (seed % 3) * 0.1) + phase) % 1;
                mesh.visible = progress > 0.15 && progress < 0.9;
                mesh.position.set(Math.sin(seed * 3.1 + progress * 5.5) * (0.06 + progress * 0.18), 0.19 + progress * 0.70, Math.cos(seed * 2.7 + progress * 4.7) * (0.05 + progress * 0.16));
                mesh.scale.setScalar((1 - progress) * 0.9 + 0.15);
                mesh.material.opacity = Math.max(0, 0.9 * (1 - progress));
            });
        });
    }
    // Constant angular velocity independent of torch effects and frame duration.
    // Rotating only inside the torch's 250ms update caused visible stutter.
    if (endingState !== 'finished') {
        relic.rotation.y = now * 0.001 * RELIC_SPIN_RADIANS_PER_SECOND;
        if (endingState === 'victory') {
            // Delicate white pulse: avoid the aggressive yellow flash.
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
            const flutter = 0.5 + 0.5 * Math.sin(now * 0.013 + 1.3);
            relic.scale.setScalar(1.08 + 0.055 * pulse);
            relic.material.emissiveIntensity = 2.7 + 0.8 * pulse + 0.22 * flutter;
            relicLight.intensity = 6.5 + 1.9 * pulse + 0.3 * flutter;
        }
    }
    // 古代の遺物との接触判定
    if (gameStarted && !won) {
        const distance = camera.position.distanceTo(relic.position);
        if (distance < 1.0) {
            winGame();
        }
    }
    // RETRO MODE only: place the render camera one map square behind the player.
    // Example: player at (X=5,Y=1), facing east -> view from (X=4,Y=1).
    // Only the rendered viewpoint changes. Player position, collisions,
    // key pickup and the minimap continue to use the real player position.
    const playerPosition = camera.position.clone();
    if (gameStarted && retroModeEnabled) {
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() > 0.000001) {
            forward.normalize();
            const targetX = playerPosition.x - forward.x * MAP_CELL;
            const targetZ = playerPosition.z - forward.z * MAP_CELL;
            const targetGridX = Math.round(MAP_GRID_ORIGIN - 0.5 - targetX / MAP_CELL);
            const targetGridY = Math.round(MAP_GRID_ORIGIN - 0.5 - targetZ / MAP_CELL);
            // Check the actual destination map square, not the player's
            // 0.3-unit collision radius, which shortened the old offset.
            const targetRow = RUSTRATA_MAP[targetGridY];
            const targetCell = targetRow && targetRow[targetGridX];
            if (targetCell && targetCell !== '#' && targetCell !== 'K') {
                camera.position.set(targetX, playerPosition.y, targetZ);
            }
            else {
                // Keep the camera out of a wall when the rear square is solid.
                const back = forward.clone().negate();
                const step = 0.025;
                for (let distance = step; distance < MAP_CELL; distance += step) {
                    const x = playerPosition.x + back.x * distance;
                    const z = playerPosition.z + back.z * distance;
                    if (!canMoveTo(x, z))
                        break;
                    camera.position.set(x, playerPosition.y, z);
                }
            }
        }
    }
    renderer.render(scene, camera);
    camera.position.copy(playerPosition);
}
window.addEventListener('resize', () => {
    applyResolutionSettings();
    drawRetroMap();
});
animate();
// Reached only when the module completed its setup and buttons are bound.
window.__rustrataGameInitialized = true;
window.dispatchEvent(new Event('rustrata:ready'));

// CONFIGで音源の取得と再生を個別に確認。認証情報は表示しない。
const musicStatus = document.getElementById('music-status');
if (MAP_VARIANT === 1 && musicStatus) {
    const panel = musicStatus.parentElement;
    panel.hidden = false;
    const retry = document.getElementById('music-retry');
    const renderStatus = () => {
        const en = currentConfigLanguage === 'en';
        retry.textContent = en ? 'Resume BGM' : 'BGMの再生を再試行';
        const lines = musicTracks.map((t,i) => {
            const a = t.audio;
            const state = t.loading ? (en?'Loading':'取得中') :
                a.error ? 'MediaError ' + a.error.code :
                t.needsInput ? (en?'Tap to resume':'操作待ち') :
                t.active ? (a.paused || a.readyState < 3 ? (en?'Buffering':'再生待ち') : (en?'Playing':'再生中')) :
                t.local ? (en?'Ready':'取得済み') : t.direct ? (en?'Streaming':'直接配信') : (en?'Queued':'待機');
            return musicTitles[i]+(t.served?' ['+t.served+']':'')+'  '+state+'  '+(t.bytes/1e6).toFixed(1)+' MB  '+a.currentTime.toFixed(1)+'s'+
                (t.problem?' / '+t.problem:t.http?' / HTTP '+t.http:'')+(t.playError?' / '+t.playError:'');
        });
        musicStatus.textContent = ['V68 · '+(musicContext?.state || 'HTML Audio')+' · '+Math.round(masterVolume*100)+'%',...lines].join('\n');
    };
    retry.addEventListener('click', () => {
        if (musicStopped || musicEnding) return;
        resumeMusicContext();
        for (const t of musicTracks) {
            if (!t.active || t.loading || (!t.audio.paused && !t.audio.error && t.audio.readyState >= 3 && !t.needsInput)) continue;
            t.retries = 0;
            cancelRecovery(t);
            playMusicTrack(t, true);
        }
        renderStatus();
    });
    setInterval(() => { if (configOpen) renderStatus(); }, 500);
    renderStatus();
}
if (MAP_VARIANT === 1) queueMusicFiles().catch(e=>console.warn('RUSTRATA BGM', e));
