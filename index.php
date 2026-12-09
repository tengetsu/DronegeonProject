<?php
require __DIR__ . '/session.php';
// The portal is the login entry point. Like the previous version, visiting
// index.php clears the game authorization but retains the language preference.
unset($_SESSION['rustrata_authenticated']);

$requestedLanguage = $_GET['lang'] ?? null;
if ($requestedLanguage === 'ja' || $requestedLanguage === 'en') {
    $_SESSION['rustrata_portal_lang'] = $requestedLanguage;
}
$lang = ($_SESSION['rustrata_portal_lang'] ?? 'ja') === 'en' ? 'en' : 'ja';

$translations = [
    'ja' => [
        // 検索結果等に使われるページ概要。
        'page_description' => 'RusTrata // Dungeon Drone Crawler。沈んだ聖域を探索するダークファンタジー・ダンジョンクローラー。',
        'brand_top' => 'RusTrata トップ',
        'nav_label' => 'ページ内ナビゲーション',
        'change_language' => '表示言語を切り替える',
        'menu_open' => 'ナビゲーションメニューを開く',
        'menu_close' => 'ナビゲーションメニューを閉じる',
        'menu_label' => 'メニュー',
        'fullscreen_on' => '全画面',
        'fullscreen_off' => '戻す',
        'fullscreen_error' => 'このブラウザでは全画面表示を開始できません。通常表示でご利用ください。',
        'language_japanese' => '日本語に切り替える',
        'language_english' => '英語に切り替える',
        // HEROのキャッチコピー（1行目・2行目）。
        'hero_line1' => '光の届かぬ聖域へ',
        'hero_line2' => '五つの鍵を探し、封印された道を切り拓け',
        'hero_gift_note_prefix' => 'このゲームはHirotsugu Takuboのライブに足を運んでくれた方への特典として、',
        'hero_gift_note_keyword' => 'ダンジョン',
        'hero_gift_note_suffix' => 'への鍵をお渡ししたものです。',
        // 01 ABOUT：見出し、本文、強調箇所。text2_timer / text2_highlight は強調表示される。
        'about_heading1' => '闇の底に',
        'about_heading2' => '忘れられた聖域がある',
        'about_text1_before' => '世界のどこかに「帰らずの片道回廊」 と呼ばれ、古代の遺物が眠るとされる地下迷宮群がある。それらは一度踏み入れたら、生きて引き返すことが許されないと恐れられている。迷宮の入口に現れたのは老練の冒険者オルリック。プレイヤーはオルリックとなって、',
        'about_text1_highlight' => 'ランダムで選択される4つの迷宮',
        'about_text1_after' => 'に挑み、古代の遺物を手にして迷宮の出口を探し出す、一人称視点のダンジョン探索ゲーム。',
        'about_text2_before' => '入口近くの鍵を手にすると',
        'about_text2_timer' => '10分間のカウントダウン',
        'about_text2_after_timer' => 'が始まる。迷宮に隠された',
        'about_text2_highlight' => '5つの鍵',
        'about_text2_after' => 'を集め、閉ざされた壁の先へ進め。',
        // 02 SOUND：見出しと音楽紹介。
        'sound_heading1' => '音が描く',
        'sound_heading2' => 'もうひとつの迷宮',
        'sound_text1' => 'RusTrataのBGMは、Hirotsugu Takuboがデザインしたドローンミュージックを採用しています。',
        'sound_text2' => '強いメロディで探索者を導くのではなく、明暗のある持続音と緩やかな変化が、石壁の冷たさ、灯火の揺らぎ、深い闇に包まれる感覚を引き立てます。',
        'sound_text3' => '4つの迷宮それぞれのBGMと足音に耳を澄ませながら、音の響きとともに進む探索をお楽しみください。',
        'sound_definition_title' => 'DRONE MUSIC とは',
        'sound_definition' => 'メロディやリズムを極限までそぎ落とし、持続音そのものを主役に据えて、微細な音のゆらぎや倍音、音響の質感に意識を集中させる実験的な音楽表現。1960年代にラ・モンテ・ヤングらが確立し、その後アンビエントや現代音楽、ロック、メタルの文脈などにも広がりました。',
        // 06 CREDITS：見出しと制作スタッフ紹介。改行は表示幅に応じて折り返す。
        'credits_heading' => '創造主たち',
        'credits_director_bio' => 'サウンドデザイナーとして、プリミティブなドローンミュージックを電子とアコースティックの両面から追及する。ゲームミュージック制作の経験から3Dダンジョンとドローンという全く新しい融合を発案し、今作の開発に至る。その他の活動として、AIバンドZulu Butterflyでのアヴァンギャルド・ミュージックの探求。そして、Spotifyで20万回以上再生されているダンジョンシンセ・プロジェクトSylvan Echoesなど多岐にわたっている。',
        'credits_game_designer_bio' => 'ゲーム・Web・UI/UXのデザインを通じて、RusTrataの世界観と探索体験を形にする。ダンジョンの表現や操作画面、ポータルサイトまで一貫して設計し、遊びやすさとダークファンタジーの没入感の両立を追求する。',
        'credits_special_thanks' => 'Liveにお越しの皆様',
        // 03 VIEWS：見出し、導入文、各画像の説明・代替テキスト。
        'views_heading1' => '迷宮の',
        'views_heading2' => '風景',
        'views_intro1' => '石壁、灯火、静寂。',
        'views_intro2' => 'ふたつの視点から、深淵を探索する。',
        'views_3d_alt' => '開発中のRusTrataの3D MODEゲーム画面。鍵と石造りの通路が映る',
        'views_retro_alt' => '開発中のRusTrataのRETRO MODEゲーム画面。ドット絵風の通路とミニマップが映る',
        'views_torch_alt' => '開発中のRusTrataのゲーム画面内の松明',
        'views_3d_caption' => '自らの足で、闇を進む。',
        'views_retro_caption' => '一歩ずつ、迷宮を刻む。',
        'views_torch_caption' => '灯火だけが、道標。',
        'views_screenshot' => '開発中のゲーム画面',
        // 04 CONTROLS：見出しと導入文。
        'controls_heading1' => '探索の',
        'controls_heading2' => '手引き',
        'controls_intro1' => 'はじめての探索者諸君へ。',
        'controls_intro2' => 'ゲームの操作を、ここで確認。',
        // 01 ABOUT：3枚のカード（探索モード・鍵・封印解除）。
        'about_mode_title' => '二つの探索モード',
        'about_mode_before' => 'は滑らかに移動する自由探索。',
        'about_mode_after' => 'はマス目単位で移動・旋回する、クラシックなダンジョン探索です。',
        'about_key_title' => '五つの鍵を集める',
        'about_key_before' => '迷宮のどこかに眠る鍵を探してください。入口近くの鍵を拾うと',
        'about_key_highlight' => '10分間の制限時間',
        'about_key_after' => 'が始まります。',
        'about_unlock_title' => '封印された道を開く',
        'about_unlock_highlight' => '5つすべての鍵を集める',
        'about_unlock_tail' => 'と、迷宮のどこかで壁が開きます。古代の遺物を入手して、迷宮の出口へ向かいましょう。',
        'controls_title' => '操作説明',
        // 04 CONTROLS：PC・スマホ・CONFIGの操作説明。
        'controls_pc' => '3D MODEでは、WASD・矢印キー（↑・↓・←・→）で移動します。
マウスで視点を操作。ゲーム中にCキーでCONFIGを開き、Escキーで閉じられます。
RETRO MODEでは、A・D（←・→）で90度回転、W・S（↑・↓）で1マスずつ前進・後退します。',
        'controls_mobile' => '画面上の方向ボタンで移動・方向転換します。ゲーム中は右下のCONFIGボタンから設定を開けます。
RETRO MODEでは、1回のタップで1マス移動します。',
        'controls_mobile_label' => 'スマホ',
        'controls_note' => 'CONFIGでは、音量・描画品質・3D/RETRO MODE・表示言語（日本語／英語）を切り替えられます。',
        'controls_pc_alt' => 'PC keyboard and mouse controls diagram',
        'controls_mobile_alt' => 'Smartphone directional buttons and CONFIG controls diagram',
        'controls_config_alt' => 'Audio, shadow, mode, and language settings diagram',

        // 05 GOODS：見出し、商品名、説明、予定価格、販売先。価格未定時は仮表記。
        'goods_heading1' => 'オフィシャル',
        'goods_zoom' => '拡大表示',
        'goods_close' => '閉じる',
        'goods_dialog_title' => '商品画像の拡大表示',
        'goods_heading2' => 'グッズ',
        'goods_intro1' => 'ラインナップ第一弾',
        // 商品別の予定販売価格（税込）。価格を変更する場合は日英の各キーを更新する。
        'goods_keychain_price' => '予定販売価格：1,000円（税込）',
        'goods_stand_price' => '予定販売価格：1,500円（税込）',
        'goods_section_aria' => 'RusTrata official goods',
        'goods_card1_title' => 'ロゴ・アクリル・キーホルダー',
        'goods_card1_desc' => 'RusTrataロゴをそのまま活かした、透明感のあるアクリルキーホルダー。左チェーン仕様の存在感あるデザインです。',
        'goods_card2_title' => 'オルリック・アクリル・スタンド',
        'goods_card2_desc' => 'ランタンを携えた老練の冒険者「オルリック」を立体感あるアクリルスタンドに。透明台座付きの記念アイテムです。',
        'goods_image_label' => '商品画像',
        'goods_description_label' => '商品説明',

        'goods_sales_text' => 'Bandcamp・ライブ会場にて販売予定',
        'goods_keychain_alt' => 'RusTrata 公式アクリルキーホルダーの商品イメージ。仕様：サイズ約70mm、厚さ3mm、素材アクリル。',
        'goods_stand_alt' => 'RusTrata 公式アクリルスタンドの商品イメージ',

        // ENTRANCE：ログインフォームの案内・ボタン・エラーメッセージ。
        'login_subheading' => '探索者認証',
        'login_button' => 'ENTER THE DUNGEON',
        'login_note' => '認証後、ゲーム画面へ移動します。ゲーム画面にログイン情報は埋め込まれません。',
        'login_error' => 'LOGIN ID または PASSWORD が正しくありません。',
        'placeholder_id' => 'LOGIN IDを入力',
        'placeholder_password' => 'PASSWORDを入力',
    ],
    'en' => [
        // 検索結果等に使われるページ概要。
        'page_description' => 'RusTrata // Dungeon Drone Crawler. Explore a sunken sanctuary in this first-person dark fantasy dungeon crawler.',
        'brand_top' => 'RusTrata home',
        'nav_label' => 'Page navigation',
        'change_language' => 'Choose display language',
        'menu_open' => 'Open navigation menu',
        'menu_close' => 'Close navigation menu',
        'menu_label' => 'MENU',
        'fullscreen_on' => 'FULLSCREEN',
        'fullscreen_off' => 'EXIT FULLSCREEN',
        'fullscreen_error' => 'Fullscreen is unavailable in this browser. You can continue in the normal view.',
        'language_japanese' => 'Switch to Japanese',
        'language_english' => 'Switch to English',
        // HEROのキャッチコピー（1行目・2行目）。
        'hero_line1' => 'Enter a sanctuary where no light reaches.',
        'hero_line2' => 'Find the five keys and open the sealed passage.',
        'hero_gift_note' => 'This game is a special gift for those who attended Hirotsugu Takubo’s live performance, offering them a key to the dungeon.',
        // 01 ABOUT：見出し、本文、強調箇所。text2_timer / text2_highlight は強調表示される。
        'about_heading1' => 'In the depths of darkness,',
        'about_heading2' => 'a forgotten sanctuary awaits.',
        'about_text1_before' => 'Somewhere in the world lies a network of underground labyrinths known as the “One-Way Corridor of No Return,” where an ancient relic is said to rest. It is feared that no one who enters can return alive. Orlik, a seasoned adventurer, arrives at the entrance. In this first-person dungeon crawler, play as Orlik and brave ',
        'about_text1_highlight' => 'a labyrinth randomly selected from four',
        'about_text1_after' => ' as you retrieve the ancient relic and seek a way out.',
        'about_text2_before' => 'Collect the key near the entrance to start the ',
        'about_text2_timer' => 'ten-minute countdown',
        'about_text2_after_timer' => '. Find all ',
        'about_text2_highlight' => 'five keys',
        'about_text2_after' => ' hidden in the labyrinth and venture beyond the sealed wall.',
        // 02 SOUND：見出しと音楽紹介。
        'sound_heading1' => 'Sound reveals',
        'sound_heading2' => 'another labyrinth.',
        'sound_text1' => 'The RusTrata soundtrack features drone music designed by Hirotsugu Takubo.',
        'sound_text2' => 'Rather than guiding explorers with a prominent melody, sustained tones with shifting light and shade evoke cold stone, flickering torchlight, and the feeling of being enveloped in darkness.',
        'sound_text3' => 'Listen closely to the soundtrack of each of the four labyrinths and to your footsteps, and enjoy exploring to the resonance of sound.',
        'sound_definition_title' => 'WHAT IS DRONE MUSIC?',
        'sound_definition' => 'Drone music is an experimental form of music that strips melody and rhythm to a minimum, focusing on sustained tones, subtle fluctuations, overtones, and sonic textures. Established in the 1960s by pioneers such as La Monte Young, it later spread into ambient music, contemporary music, rock, and metal.',
        // 06 CREDITS：見出しと制作スタッフ紹介。改行は表示幅に応じて折り返す。
        'credits_heading' => 'THE CREATORS',
        'credits_director_bio' => 'As a sound designer, he explores primitive drone music through electronic and acoustic approaches. Drawing on his experience in game music production, he conceived an entirely new fusion of 3D dungeon exploration and drone music, leading to the development of RusTrata. His other activities include exploring avant-garde music with the AI band Zulu Butterfly and his dungeon synth project Sylvan Echoes, which has received over 200,000 streams on Spotify.',
        'credits_game_designer_bio' => 'Through game, web, and UI/UX design, he shapes the world of RusTrata and the experience of exploring it. From the dungeon environments and controls to the portal website, his design work seeks to combine intuitive play with immersive dark fantasy.',
        'credits_special_thanks' => 'Everyone who attended the live performance',
        // 03 VIEWS：見出し、導入文、各画像の説明・代替テキスト。
        'views_heading1' => 'GLIMPSES OF',
        'views_heading2' => 'THE LABYRINTH',
        'views_intro1' => 'Stone walls. Firelight. Silence.',
        'views_intro2' => 'Explore the depths of the labyrinth from two different perspectives.',
        'views_3d_alt' => 'Actual development screenshot of RusTrata 3D MODE, showing a key inside a stone corridor',
        'views_retro_alt' => 'Actual development screenshot of RusTrata RETRO MODE with pixelated corridor walls and a minimap',
        'views_torch_alt' => 'Close view of a wall-mounted torch in the RusTrata game',
        'views_3d_caption' => 'Journey into the darkness on your own two feet.',
        'views_retro_caption' => 'One step at a time.',
        'views_torch_caption' => 'Torchlight is your only guide.',
        'views_screenshot' => 'DEVELOPMENT SCREENSHOT',
        // 04 CONTROLS：見出しと導入文。
        'controls_heading1' => 'THE EXPLORER’S',
        'controls_heading2' => 'FIELD GUIDE',
        'controls_intro1' => 'For first-time explorers.',
        'controls_intro2' => 'Review the controls here.',
        // 01 ABOUT：3枚のカード（探索モード・鍵・封印解除）。
        'about_mode_title' => 'Two ways to explore',
        'about_mode_before' => ' offers smooth, free movement. ',
        'about_mode_after' => ' offers classic dungeon exploration with grid-based movement and turning.',
        'about_key_title' => 'Collect five keys',
        'about_key_before' => 'Search the dungeon for hidden keys. Collecting the key near the entrance starts a ',
        'about_key_highlight' => 'ten-minute countdown',
        'about_key_after' => '.',
        'about_unlock_title' => 'Break the seal',
        'about_unlock_highlight' => 'Gather all five keys',
        'about_unlock_tail' => ' to open a wall somewhere in the labyrinth. Obtain the ancient relic and make your way to the labyrinth’s exit.',
        'controls_title' => 'HOW TO PLAY',
        // 04 CONTROLS：PC・スマホ・CONFIGの操作説明。
        'controls_pc' => 'In 3D MODE, use WASD or the arrow keys to move. Use the mouse to look around. Press C during play to open CONFIG and Esc to close it. In RETRO MODE, A/D (←/→) turn 90 degrees, and W/S (↑/↓) move one tile forward or backward.',
        'controls_mobile' => 'Use the on-screen directional buttons to move or turn. Tap CONFIG in the lower-right corner during play to open settings. In RETRO MODE, each movement tap advances or retreats one tile.',
        'controls_mobile_label' => 'MOBILE',
        'controls_note' => 'In CONFIG, adjust the volume and graphics quality, switch between 3D/RETRO MODE, and choose Japanese or English.',
        'controls_pc_alt' => 'PC keyboard and mouse controls diagram',
        'controls_mobile_alt' => 'Smartphone directional buttons and CONFIG controls diagram',
        'controls_config_alt' => 'Audio, shadow, mode, and language settings diagram',

        // 05 GOODS：見出し、商品名、説明、予定価格、販売先。価格未定時は仮表記。
        'goods_heading1' => 'OFFICIAL',
        'goods_zoom' => 'View larger image',
        'goods_close' => 'Close',
        'goods_dialog_title' => 'Enlarged product image',
        'goods_heading2' => 'GOODS',
        'goods_intro1' => 'FIRST LINEUP',
        // 商品別の予定販売価格（税込）。価格を変更する場合は日英の各キーを更新する。
        'goods_keychain_price' => 'Planned price: 1,000 JPY (tax included)',
        'goods_stand_price' => 'Planned price: 1,500 JPY (tax included)',
        'goods_section_aria' => 'RusTrata official goods',
        'goods_card1_title' => 'LOGO ACRYLIC KEYCHAIN',
        'goods_card1_desc' => 'A clear acrylic keychain featuring the original RusTrata logo, with a distinctive left-side chain attachment.',
        'goods_card2_title' => 'ORLIK ACRYLIC STAND',
        'goods_card2_desc' => 'A commemorative acrylic stand depicting Orlik, the seasoned adventurer carrying a lantern, with a three-dimensional look and a clear base.',
        'goods_image_label' => 'PRODUCT IMAGE',
        'goods_description_label' => 'DESCRIPTION',

        'goods_sales_text' => 'Planned for sale on Bandcamp and at live venues.',
        'goods_keychain_alt' => 'RusTrata logo acrylic keychain concept image. Specifications: approximately 70 mm; 3 mm thick; acrylic.',
        'goods_stand_alt' => 'Orlik acrylic stand concept image, with high-definition printing, clear acrylic and a transparent base.',

        // ENTRANCE：ログインフォームの案内・ボタン・エラーメッセージ。
        'login_subheading' => 'EXPLORER AUTHENTICATION',
        'login_button' => 'ENTER THE DUNGEON',
        'login_note' => 'After authentication, you will be taken to the game. Your login credentials are not embedded in the game page.',
        'login_error' => 'Incorrect LOGIN ID or PASSWORD.',
        'placeholder_id' => 'Enter your login ID',
        'placeholder_password' => 'Enter your password',
    ],
];

// Only translated, project-owned strings are rendered; no user input is echoed.
$t = static fn(string $key): string => htmlspecialchars($translations[$lang][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
?>
<!doctype html>
<html lang="<?= $lang ?>">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" id="rustrata-viewport">
    <script>
      /* 端末判定：スマホ・タブレットの端末情報を優先する。
         不明なタッチ端末は短辺768px/1024pxを目安にする。
         PCのウィンドウ縮小は従来のPC比例縮小モードを維持する。 */
      (() => {
        const ua = navigator.userAgent || '';
        const isIPad = /iPad/i.test(ua) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const shortSide = Math.min(Number(screen.width) || 9999, Number(screen.height) || 9999);
        const touchPrimary = navigator.maxTouchPoints > 0 &&
          (matchMedia('(pointer: coarse)').matches || matchMedia('(hover: none)').matches);
        const explicitTablet = /Tablet|PlayBook|Silk|Kindle/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
        const explicitPhone = /iPhone|iPod|Windows Phone|Android.*Mobile/i.test(ua);
        const isTablet = isIPad || explicitTablet || (!explicitPhone && touchPrimary && shortSide >= 768 && shortSide < 1024);
        const isPhone = !isTablet && (explicitPhone || (touchPrimary && shortSide < 768));
        if (isPhone) {
          const root = document.documentElement;
          root.classList.add('rustrata-phone');
          // Use the phone's portrait width for orientation-independent entrance typography.
          if (shortSide > 0 && shortSide < 600) {
            root.style.setProperty('--rustrata-portrait-vw', `${shortSide / 100}px`);
          }
          // Freeze the initial visible height. Browser chrome and the keyboard
          // may resize the visual viewport; neither should rescale the page.
          // Only a real layout-width change (e.g. device rotation) remeasures.
          let layoutWidth = 0;
          let rotationTimer;
          function capturePhoneViewport() {
            const width = root.clientWidth || window.innerWidth;
            if (!width || width === layoutWidth) return;
            const visual = window.visualViewport;
            const height = visual && Math.abs(visual.scale - 1) < .01 &&
              Math.abs(visual.width - width) < 3 ? visual.height : window.innerHeight;
            if (!(height > 0)) return;
            layoutWidth = width;
            root.style.setProperty('--rustrata-initial-vh', `${height / 100}px`);
            // Keep the release ribbon from jumping when Safari changes its
            // bottom safe-area inset as the toolbar collapses.
            root.style.setProperty('--rustrata-safe-probe', 'env(safe-area-inset-bottom, 0px)');
            const inset = getComputedStyle(root).getPropertyValue('--rustrata-safe-probe').trim();
            if (/^[0-9.]+px$/.test(inset)) root.style.setProperty('--rustrata-initial-safe-bottom', inset);
            root.style.removeProperty('--rustrata-safe-probe');
          }
          capturePhoneViewport();
          const onWidthChange = () => {
            if ((root.clientWidth || window.innerWidth) === layoutWidth) return;
            clearTimeout(rotationTimer);
            rotationTimer = setTimeout(capturePhoneViewport, 180);
          };
          window.addEventListener('resize', onWidthChange, {passive: true});
          window.addEventListener('orientationchange', onWidthChange, {passive: true});
          return;
        }
        if (!isTablet) return;

        // タブレットはFHD基準の仮想CSS画面を使用し、PCと同じメディアクエリ・列構成を共有する。
        // initial-scale/max-scale/user-scalableを固定しないため、ピンチズームと横方向の移動は可能。
        const root = document.documentElement;
        root.classList.add('rustrata-tablet-pc');
        document.getElementById('rustrata-viewport').content = 'width=1920,viewport-fit=cover';
        let lastPortrait, lastPhysicalWidth, measured = false, timer;
        function physicalPortrait() {
          const type = screen.orientation?.type;
          if (type?.startsWith('portrait')) return true;
          if (type?.startsWith('landscape')) return false;
          if (typeof window.orientation === 'number') return Math.abs(window.orientation) !== 90;
          return matchMedia('(orientation: portrait)').matches;
        }
        function captureTabletViewport() {
          const portrait = physicalPortrait();
          const vv = window.visualViewport;
          const width = root.clientWidth || window.innerWidth;
          // ピンチ中やviewportメタ反映前は再計算しない。実際の回転・ウィンドウ幅変更時だけ計測する。
          root.classList.toggle('rustrata-tablet-portrait', portrait);
          if (lastPortrait !== portrait) {
            measured = false;
            root.style.removeProperty('--rustrata-initial-vh');
          }
          lastPortrait = portrait;
          if (width < 1900 || (vv && Math.abs(vv.width - width) > 4)) return;
          const physicalWidth = vv ? vv.width * vv.scale : width;
          if (measured && Math.abs(physicalWidth - lastPhysicalWidth) < 3) return;
          const height = vv?.height || window.innerHeight;
          if (!(height > 0)) return;
          lastPhysicalWidth = physicalWidth;
          measured = true;
          root.style.setProperty('--rustrata-initial-vh', `${height / 100}px`);
        }
        function scheduleTabletViewport() {
          clearTimeout(timer);
          timer = setTimeout(captureTabletViewport, 180);
        }
        captureTabletViewport();
        document.addEventListener('DOMContentLoaded', scheduleTabletViewport, {once:true});
        window.addEventListener('pageshow', scheduleTabletViewport);
        window.addEventListener('resize', scheduleTabletViewport, {passive:true});
        window.addEventListener('orientationchange', scheduleTabletViewport, {passive:true});
        screen.orientation?.addEventListener?.('change', scheduleTabletViewport);
        window.visualViewport?.addEventListener('resize', scheduleTabletViewport, {passive:true});

        // V33：通常倍率では横方向の文書スクロールを発生させない。
        // 仮想FHDの初期倍率は端末により1未満。visualViewport.scaleを初期倍率と比較し、
        // ツールバーの高さ変化や数pxの丸め誤差だけでは拡大扱いにしない。
        const tabletVisual = window.visualViewport;
        let horizontalPending = false;
        let fitScale = 0, fitWidth = 0, fitDeviceWidth = 0, fitPortrait;
        function syncTabletHorizontal() {
          horizontalPending = false;
          const layoutWidth = root.clientWidth || window.innerWidth;
          const portrait = physicalPortrait();
          let zoomed = false;
          if (tabletVisual && layoutWidth >= 1900 && tabletVisual.width > 0 && tabletVisual.scale > 0) {
            const deviceWidth = tabletVisual.width * tabletVisual.scale;
            const fitsLayout = Math.abs(tabletVisual.width - layoutWidth) <= 4;
            // 回転・実際の表示幅変更時のみ基準を更新。高さだけの変化では更新しない。
            const widthChanged = Math.abs(deviceWidth - fitDeviceWidth) > Math.max(12, fitDeviceWidth * .05);
            if (!fitScale || fitPortrait !== portrait || fitWidth !== layoutWidth || widthChanged) {
              fitScale = deviceWidth / layoutWidth;
              fitWidth = layoutWidth;
              fitDeviceWidth = deviceWidth;
              fitPortrait = portrait;
            } else if (fitsLayout) {
              fitScale = tabletVisual.scale;
              fitDeviceWidth = deviceWidth;
            }
            // 拡大開始は1.5%以上、解除は0.5%以内。小さな変動による切替を防ぐ。
            const threshold = root.classList.contains('rustrata-tablet-zoomed') ? 1.005 : 1.015;
            zoomed = tabletVisual.scale > fitScale * threshold &&
              tabletVisual.width < layoutWidth - (threshold - 1) * layoutWidth;
          }
          const wasZoomed = root.classList.contains('rustrata-tablet-zoomed');
          root.classList.toggle('rustrata-tablet-zoomed', zoomed);
          // 通常倍率に戻る際の残留位置だけを補正。縦スクロール中の連続補正はしない。
          if (wasZoomed && !zoomed && !root.classList.contains('goods-dialog-open') && Math.abs(window.scrollX) > 0.5) {
            window.scrollTo({left: 0, top: window.scrollY, behavior: 'instant'});
          }
        }
        function scheduleTabletHorizontal() {
          if (!horizontalPending) {
            horizontalPending = true;
            requestAnimationFrame(syncTabletHorizontal);
          }
        }
        syncTabletHorizontal();
        document.addEventListener('DOMContentLoaded', scheduleTabletHorizontal, {once:true});
        window.addEventListener('pageshow', scheduleTabletHorizontal);
        window.addEventListener('resize', scheduleTabletHorizontal, {passive:true});
        window.addEventListener('orientationchange', scheduleTabletHorizontal, {passive:true});
        screen.orientation?.addEventListener?.('change', scheduleTabletHorizontal);
        tabletVisual?.addEventListener('resize', scheduleTabletHorizontal, {passive:true});
      })();
    </script>
    <script>
      /* Preserve the complete FHD composition when a desktop browser is
         resized below 1200 CSS px. Scale uniformly instead of allowing
         the stacked/mobile layouts or compressed entrance padding to win. */
      (() => {
        const root = document.documentElement;
        let pending = false;
        const sync = () => {
          pending = false;
          const desktop = matchMedia('(pointer: fine)').matches &&
                          !root.classList.contains('rustrata-tablet-pc') && !root.classList.contains('rustrata-phone');
          const compact = desktop && window.innerWidth <= 1200; // PC縮小モードを開始する画面幅（px）。
          root.classList.toggle('rustrata-compact-desktop', compact);
          if (compact) {
            root.style.setProperty('--rustrata-compact-zoom',
              String(Math.min(1, window.innerWidth / 1920)) /* 1920px基準の縮小率。CSS側の基準幅とセットで変更。 */);
          } else {
            root.style.removeProperty('--rustrata-compact-zoom');
          }
        };
        const schedule = () => {
          if (!pending) {
            pending = true;
            requestAnimationFrame(sync);
          }
        };
        sync();
        window.addEventListener('resize', schedule, { passive: true });
        window.addEventListener('orientationchange', schedule, { passive: true });
      })();
    </script>
    <meta name="theme-color" content="#0a0909">
    <meta name="description" content="<?= $t('page_description') ?>">
    <title>RusTrata // Dungeon Drone Crawler — The Sunken Sanctum</title>
    <link rel="stylesheet" href="portal.css?v=tablet-scrollbar-20261209-v34">
  </head>
  <body>
    <div class="ambient"></div>
    <!-- Fixed navigation is kept outside the centered shell so its background covers the entire viewport. -->
    <header class="site-header is-hero-transparent" id="site-header">
      <div class="topbar shell">
        <a class="brand" href="#top" aria-label="<?= $t('brand_top') ?>">
          <span class="brand-wordmark">
            <span class="rustrata-logo-animated rustrata-logo-animated--small" data-hourglass-logo>
              <img class="brand-logo-img" src="portal_assets/rustrata_header_footer_base.png" alt="RusTrata">
              <span class="rustrata-hourglass-rotor rustrata-hourglass-rotor--small" aria-hidden="true">
                <canvas class="rustrata-hourglass-sand" data-hourglass-sand="small" width="270" height="610"></canvas>
                <img class="rustrata-hourglass-frame" src="portal_assets/rustrata_header_footer_hourglass_frame.png?v=gravity-20261115b" alt="">
              </span>
            </span>
            <small class="brand-subtitle header-subtitle"><span><em class="subtitle-initial">D</em>ungeon</span> <span><em class="subtitle-initial">D</em>rone</span> <span><em class="subtitle-initial">C</em>rawler</span></small>
          </span>
        </a>
        <button type="button" id="mobile-fullscreen-toggle" class="mobile-fullscreen-toggle" hidden
          aria-label="<?= $t('fullscreen_on') ?>"
          data-fullscreen-on="<?= $t('fullscreen_on') ?>"
          data-fullscreen-off="<?= $t('fullscreen_off') ?>"
          data-fullscreen-error="<?= $t('fullscreen_error') ?>"
          aria-pressed="false"><span aria-hidden="true">⛶</span><span class="fullscreen-label"><?= $t('fullscreen_on') ?></span></button>
        <button
          class="mobile-menu-toggle"
          type="button"
          id="mobile-menu-toggle"
          aria-controls="site-navigation"
          aria-expanded="false"
          aria-label="<?= $t('menu_open') ?>"
          data-label-open="<?= $t('menu_open') ?>"
          data-label-close="<?= $t('menu_close') ?>"
        >
          <span class="menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="menu-toggle-label"><?= $t('menu_label') ?></span>
        </button>
        <div class="mobile-navigation-viewport">
        <nav id="site-navigation" class="site-navigation" aria-label="<?= $t('nav_label') ?>">
          <a href="#about">ABOUT</a>
          <a href="#sound">SOUND</a>
          <a href="#views">VIEWS</a>
          <a href="#controls">CONTROLS</a>
          <a href="#goods">GOODS</a>
          <a href="#credits">CREDITS</a>
          <div class="language-switch" role="group" aria-label="<?= $t('change_language') ?>">
            <a class="language-link<?= $lang === 'ja' ? ' is-active' : '' ?>" href="?lang=ja" lang="ja" hreflang="ja" aria-label="<?= $t('language_japanese') ?>" <?= $lang === 'ja' ? 'aria-current="page"' : '' ?>>JP</a>
            <a class="language-link<?= $lang === 'en' ? ' is-active' : '' ?>" href="?lang=en" lang="en" hreflang="en" aria-label="<?= $t('language_english') ?>" <?= $lang === 'en' ? 'aria-current="page"' : '' ?>>EN</a>
          </div>
        </nav>
        </div>
      </div>
    </header>
    <div id="fullscreen-message" class="fullscreen-message" role="status" aria-live="polite" hidden></div>
    <main id="top">
      <div class="hero-outer">
      <section class="hero" aria-labelledby="hero-title">
        <!-- HERO動画差し替えは下記data-desktop-src（PC/タブレット）とdata-portrait-src（スマホ）を変更。v=はキャッシュ更新用。 -->
        <!-- ページ表示時にHERO動画を自動再生する。 -->
        <div class="hero-cinema" aria-hidden="true">
          <video id="hero-cinema-video" class="hero-cinema-video"
                 autoplay loop muted playsinline webkit-playsinline preload="auto"
                 disablepictureinpicture controlslist="nodownload noremoteplayback"
                 aria-hidden="true">
            <source data-desktop-src="portal_assets/RusTrata_Hero_Movie_2027.mp4?v=20261208-v27" data-portrait-src="portal_assets/RusTrata_Hero_Movie_Portrait_2027.mp4?v=20261207-v6-ios-level40" type="video/mp4">
          </video>
        </div>
        <div class="hero-layout shell">
          <div class="hero-inner">
          <div class="hero-title-lockup">
            <span class="rustrata-logo-animated rustrata-logo-animated--hero" data-hourglass-logo aria-hidden="true">
              <img class="hero-main-logo" src="portal_assets/rustrata_hero_base.png" alt="">
              <span class="rustrata-hourglass-rotor rustrata-hourglass-rotor--hero" aria-hidden="true">
                <canvas class="rustrata-hourglass-sand" data-hourglass-sand="hero" width="328" height="734"></canvas>
                <img class="rustrata-hourglass-frame" src="portal_assets/rustrata_hero_hourglass_frame.png?v=gravity-20261115b" alt="">
              </span>
            </span>
            <h1 id="hero-title" class="visually-hidden">RusTrata — Dungeon Drone Crawler</h1>
          </div>
          <p class="hero-copy hero-copy-mincho"><?= $t('hero_line1') ?><br><?= $t('hero_line2') ?></p>
          </div>
            <!-- The same login form moves to the phone entrance slot only on phones. -->
            <span id="desktop-entrance-anchor" hidden></span>
            <aside class="entrance-panel hero-entrance" id="entrance" aria-label="ENTRANCE">
              <div class="login-top"><span>ENTRANCE</span><span class="login-symbol">✦</span></div>
              <h3>ACCESS THE RusTrata</h3>
              <p class="login-subheading"><?= $t('login_subheading') ?></p>
              <form action="login.php" method="post">
                <label for="username">LOGIN ID</label>
                <input id="username" name="username" autocomplete="username" required maxlength="128" placeholder="<?= $t('placeholder_id') ?>">
                <label for="password">PASSWORD</label>
                <input id="password" type="password" name="password" autocomplete="current-password" required placeholder="<?= $t('placeholder_password') ?>">
                <button type="submit"><?= $t('login_button') ?> <span>↗</span></button>
              </form>
              <p class="error" id="error" role="alert"><?= isset($_GET['error']) ? $t('login_error') : '' ?></p>
              <p class="login-note"><?= $t('login_note') ?></p>
            </aside>
        </div>
      </section>
      <!-- 発売告知帯: 文字を変更する際は表示文字とaria-labelを揃える。 -->
      <div class="release-announcement" aria-label="Coming in Spring 2027">Coming in Spring 2027</div>
    </div><!-- /.hero-outer: centred FHD stage -->
      <div class="phone-entrance-slot" id="phone-entrance-slot" hidden></div>
      <section class="about shell section" id="about">
        <div class="about-overline-row">
          <span class="overline">01 — ABOUT</span>
        </div>
        <div class="section-heading">
          <h2><?= $t('about_heading1') ?><br><em><?= $t('about_heading2') ?></em></h2>
        </div>
        <div class="about-body">
          <p><?= $t('about_text1_before') ?><strong><?= $t('about_text1_highlight') ?></strong><?= $t('about_text1_after') ?></p>
          <p><?= $t('about_text2_before') ?><strong><?= $t('about_text2_timer') ?></strong><?= $t('about_text2_after_timer') ?><strong><?= $t('about_text2_highlight') ?></strong><?= $t('about_text2_after') ?></p>
          <div class="stats" aria-label="Dungeon game statistics">
            <div><strong>05</strong><span>KEYS</span></div>
            <div><strong>10<span class="unit">MIN</span></strong><span>LIMIT</span></div>
            <div><strong>02</strong><span>MODE</span></div>
          </div>
        </div>
        <!-- The three exploration cards now follow the ABOUT key/time/mode metrics. -->
        <div class="about-grid">
          <article class="about-card">
            <span class="card-num">01 / EXPLORE</span>
            <span class="card-metric" aria-label="02 MODE"><strong>02</strong><span>MODE</span></span>
            <div class="card-glyph">⌖</div>
            <h3><?= $t('about_mode_title') ?></h3>
            <p><strong>3D MODE</strong><?= $t('about_mode_before') ?><strong>RETRO MODE</strong><?= $t('about_mode_after') ?></p>
          </article>
          <article class="about-card">
            <span class="card-num">02 / COLLECT</span>
            <span class="card-metric" aria-label="10 MIN LIMIT"><strong>10<span class="card-metric-unit">MIN</span></strong><span>LIMIT</span></span>
            <div class="card-glyph">⚿</div>
            <h3><?= $t('about_key_title') ?></h3>
            <p><?= $t('about_key_before') ?><strong><?= $t('about_key_highlight') ?></strong><?= $t('about_key_after') ?></p>
          </article>
          <article class="about-card">
            <span class="card-num">03 / UNSEAL</span>
            <span class="card-metric" aria-label="05 KEYS"><strong>05</strong><span>KEYS</span></span>
            <div class="card-glyph">◇</div>
            <h3><?= $t('about_unlock_title') ?></h3>
            <p><strong><?= $t('about_unlock_highlight') ?></strong><?= $t('about_unlock_tail') ?></p>
          </article>
        </div>
      </section>
      <!-- 02: An editorial introduction to the game's drone-music atmosphere. -->
      <section class="sound-section section" id="sound" aria-labelledby="sound-heading">
        <div class="shell">
          <div class="sound-overline-row">
            <span class="overline">02 — SOUND</span>
          </div>
          <div class="sound-layout">
            <div class="sound-description">
              <h2 id="sound-heading"><?= $t('sound_heading1') ?><br><em><?= $t('sound_heading2') ?></em></h2>
              <p><?= $t('sound_text1') ?></p>
              <p><?= $t('sound_text2') ?></p>
              <p><?= $t('sound_text3') ?></p>
              <div class="sound-definition">
                <span class="sound-definition-mark" aria-hidden="true">✧</span>
                <div>
                  <h3><?= $t('sound_definition_title') ?></h3>
                  <p><?= $t('sound_definition') ?></p>
                </div>
              </div>
            </div>
            <div class="sound-bandcamp-only" aria-label="Bandcamp: Live at hisomine, October 2026">
              <div class="sound-bandcamp-frame">
                <iframe
                  class="sound-bandcamp-player"
                  title="Live at hisomine, October 2026 — Hirotsugu Takubo (Bandcamp)"
                  src="https://bandcamp.com/EmbeddedPlayer/album=3851380802/size=large/bgcol=333333/linkcol=a78e68/tracklist=false/transparent=true/"
                  loading="lazy"
                  referrerpolicy="strict-origin-when-cross-origin"
                  seamless><a href="https://hirotsugutakubo.bandcamp.com/album/live-at-hisomine-october-2026">Live at hisomine, October 2026 by Hirotsugu Takubo</a></iframe>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="views section" id="views">
        <div class="shell">
          <div class="views-overline-row">
            <span class="overline">03 — VIEWS</span>
          </div>
          <div class="section-top">
            <div>
              <h2><?= $t('views_heading1') ?><?= $lang === 'en' ? ' ' : '' ?><em><?= $t('views_heading2') ?></em></h2>
            </div>
            <p><?= $t('views_intro1') ?><br><?= $t('views_intro2') ?></p>
          </div>
          <div class="views-grid">
            <figure class="shot shot-wide">
              <img loading="lazy" src="portal_assets/3dmode.webp" alt="<?= $t('views_3d_alt') ?>">
              <figcaption>
                <span>01 / 3D MODE</span>
                <strong><?= $t('views_3d_caption') ?></strong>
                <small><?= $t('views_screenshot') ?></small>
              </figcaption>
            </figure>
            <figure class="shot">
              <img loading="lazy" src="portal_assets/retromode.webp" alt="<?= $t('views_retro_alt') ?>">
              <figcaption>
                <span>02 / RETRO MODE</span>
                <strong><?= $t('views_retro_caption') ?></strong>
                <small><?= $t('views_screenshot') ?></small>
              </figcaption>
            </figure>
            <figure class="shot">
              <img loading="lazy" src="portal_assets/taimatsu.webp" alt="<?= $t('views_torch_alt') ?>">
              <figcaption>
                <span>03 / THE ATMOSPHERE</span>
                <strong><?= $t('views_torch_caption') ?></strong>
                <small><?= $t('views_screenshot') ?></small>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section class="controls-section section" id="controls">
        <div class="shell controls-inner">
        <div class="controls-overline-row">
          <span class="overline">04 — CONTROLS</span>
        </div>
        <div class="section-top controls-section-top">
          <div>
            <h2><?= $t('controls_heading1') ?><?= $lang === 'en' ? ' ' : '' ?><em><?= $t('controls_heading2') ?></em></h2>
          </div>
          <p><?= $t('controls_intro1') ?><br><?= $t('controls_intro2') ?></p>
        </div>
        <div class="controls-panel">
          <h3><?= $t('controls_title') ?></h3>
          <div class="controls-cards">
            <article class="control-card">
              <figure class="control-figure" aria-hidden="true">
                <img loading="lazy" src="portal_assets/control_pc.svg?v=controls-aligned-readable-v3-20261115" alt="<?= $t('controls_pc_alt') ?>">
              </figure>
              <div class="control-copy">
                <h4>PC</h4>
                <p class="controls-description"><?= $t('controls_pc') ?></p>
              </div>
            </article>
            <article class="control-card">
              <figure class="control-figure" aria-hidden="true">
                <img loading="lazy" src="portal_assets/control_mobile.svg?v=controls-aligned-readable-v3-20261115" alt="<?= $t('controls_mobile_alt') ?>">
              </figure>
              <div class="control-copy">
                <h4><?= $t('controls_mobile_label') ?></h4>
                <p class="controls-description"><?= $t('controls_mobile') ?></p>
              </div>
            </article>
            <article class="control-card">
              <figure class="control-figure" aria-hidden="true">
                <img loading="lazy" src="portal_assets/control_config.svg?v=controls-aligned-readable-v3-20261115" alt="<?= $t('controls_config_alt') ?>">
              </figure>
              <div class="control-copy">
                <h4>CONFIG</h4>
                <p class="muted controls-description"><?= $t('controls_note') ?></p>
              </div>
            </article>
          </div>
        </div>
        </div>
      </section>

      <section class="goods-section section" id="goods" aria-labelledby="goods-heading">
        <div class="shell goods-inner">
          <div class="goods-overline-row">
            <span class="overline">05 — GOODS</span>
          </div>
          <div class="section-top goods-section-top">
            <div>
              <h2 id="goods-heading"><?= $t('goods_heading1') ?><?= $lang === 'en' ? ' ' : '' ?><em><?= $t('goods_heading2') ?></em></h2>
            </div>
            <p><?= $t('goods_intro1') ?></p>
          </div>
          <div class="goods-panel" aria-label="<?= $t('goods_section_aria') ?>">
            <div class="goods-grid">
              <article class="goods-card">
                <figure class="goods-card-image">
                  <a class="goods-image-trigger" href="portal_assets/goods_keychain<?= $lang === 'en' ? '_en' : '' ?>.png?v=20261208-v25" aria-haspopup="dialog" aria-label="<?= $t('goods_keychain_alt') ?> — <?= $t('goods_zoom') ?>">
                    <img loading="lazy" src="portal_assets/goods_keychain<?= $lang === 'en' ? '_en' : '' ?>.png?v=20261208-v25" alt="<?= $t('goods_keychain_alt') ?>">
                    <span class="goods-zoom-hint" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5M7 10h6m-3-3v6"/></svg><?= $t('goods_zoom') ?></span>
                  </a>
                </figure>
                <div class="goods-card-copy">
                  <span class="goods-label"><?= $t('goods_image_label') ?></span>
                  <h3><?= $t('goods_card1_title') ?></h3>
                  <span class="goods-label goods-label-description"><?= $t('goods_description_label') ?></span>
                  <p class="goods-price"><?= $t('goods_keychain_price') ?></p>
                  <p><?= $t('goods_card1_desc') ?></p>
                </div>
              </article>
              <article class="goods-card">
                <figure class="goods-card-image">
                  <a class="goods-image-trigger" href="portal_assets/goods_acrylic_stand<?= $lang === 'en' ? '_en' : '' ?>.png" aria-haspopup="dialog" aria-label="<?= $t('goods_stand_alt') ?> — <?= $t('goods_zoom') ?>">
                    <img loading="lazy" src="portal_assets/goods_acrylic_stand<?= $lang === 'en' ? '_en' : '' ?>.png" alt="<?= $t('goods_stand_alt') ?>">
                    <span class="goods-zoom-hint" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5M7 10h6m-3-3v6"/></svg><?= $t('goods_zoom') ?></span>
                  </a>
                </figure>
                <div class="goods-card-copy">
                  <span class="goods-label"><?= $t('goods_image_label') ?></span>
                  <h3><?= $t('goods_card2_title') ?></h3>
                  <span class="goods-label goods-label-description"><?= $t('goods_description_label') ?></span>
                  <p class="goods-price"><?= $t('goods_stand_price') ?></p>
                  <p><?= $t('goods_card2_desc') ?></p>
                </div>
              </article>
            </div>
            <div class="goods-sales">
              <p><?= $t('goods_sales_text') ?></p>
            </div>
          </div>
        </div>
      </section>

      <!-- 06: Production credits, in the requested order and spelling. -->
      <section class="credits-section section" id="credits" aria-labelledby="credits-heading">
        <div class="shell">
          <div class="credits-header">
            <span class="overline">06 — CREDITS</span>
          </div>
          <div class="credits-layout">
            <div class="credits-intro">
              <h2 id="credits-heading"><?= $t('credits_heading') ?></h2>
            </div>
            <div class="credits-names">
              <dl class="credits-list">
                <div class="credits-entry">
                  <dt>
                    <span class="credits-role">DIRECTION / SOUND DESIGN</span>
                    <span class="credits-person-name">HIROTSUGU TAKUBO</span>
                  </dt>
                  <dd class="credits-person-bio credits-director-bio"><?= $t('credits_director_bio') ?></dd>
                </div>
                <div class="credits-entry">
                  <dt>
                    <span class="credits-role">GAME/WEB/UI/UX DESIGN</span>
                    <span class="credits-person-name">TSUTOMU KANEKO</span>
                  </dt>
                  <dd class="credits-person-bio"><?= $t('credits_game_designer_bio') ?></dd>
                </div>
              </dl>
              <div class="credits-thanks">
                <span>SPECIAL THANKS</span>
                <p><?= $t('credits_special_thanks') ?></p>
              </div>
            </div>
          </div>
          <p class="credits-gift-note"><?php if ($lang === 'ja'): ?><?= $t('hero_gift_note_prefix') ?><span class="credits-gift-word"><?= $t('hero_gift_note_keyword') ?></span><?= $t('hero_gift_note_suffix') ?><?php else: ?><?= $t('hero_gift_note') ?><?php endif; ?></p>
        </div>
      </section>
    </main>
    <dialog id="goods-image-dialog" class="goods-image-dialog" aria-label="<?= $t('goods_dialog_title') ?>">
      <div class="goods-dialog-content">
        <button type="button" class="goods-dialog-close" aria-label="<?= $t('goods_close') ?>" autofocus><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5L19 19M19 5L5 19"/></svg></button>
        <img class="goods-dialog-image" alt="">
      </div>
    </dialog>
    <script>
      (() => {
        const dialog = document.getElementById('goods-image-dialog');
        if (!dialog || typeof dialog.showModal !== 'function') return;
        const image = dialog.querySelector('.goods-dialog-image');
        const close = dialog.querySelector('.goods-dialog-close');
        let opener = null;
        let scrollPosition = null;
        const root = document.documentElement;
        function lockPage() {
          scrollPosition = { x: window.scrollX, y: window.scrollY };
          root.style.setProperty('--goods-scroll-top', `${-scrollPosition.y}px`);
          root.classList.add('goods-dialog-open');
        }
        function unlockPage() {
          if (!scrollPosition) return;
          const saved = scrollPosition;
          scrollPosition = null;
          root.classList.remove('goods-dialog-open');
          root.style.removeProperty('--goods-scroll-top');
          window.scrollTo({left:saved.x, top:saved.y, behavior:'instant'});
        }
        function blockScroll(event) { if (dialog.open) event.preventDefault(); }
        document.addEventListener('wheel', blockScroll, {passive:false, capture:true});
        document.addEventListener('touchmove', blockScroll, {passive:false, capture:true});
        document.addEventListener('keydown', event => {
          if (dialog.open && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(event.key) && !(event.key === ' ' && event.target === close)) event.preventDefault();
        }, true);
        document.querySelectorAll('#goods .goods-image-trigger').forEach(link => {
          link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            opener = link;
            image.src = link.href;
            image.alt = link.querySelector('img').alt;
            lockPage();
            try { dialog.showModal(); } catch (error) { unlockPage(); return; }
          });
        });
        close.addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', event => {
          if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener('close', () => {
          unlockPage();
          image.removeAttribute('src');
          if (opener) opener.focus({preventScroll:true});
        });
      })();
    </script>
    <footer class="footer shell">
      <a class="brand footer-brand" href="#top" aria-label="<?= $t('brand_top') ?>">
        <span class="brand-wordmark">
          <span class="rustrata-logo-animated rustrata-logo-animated--small" data-hourglass-logo>
              <img class="brand-logo-img" src="portal_assets/rustrata_header_footer_base.png" alt="RusTrata">
              <span class="rustrata-hourglass-rotor rustrata-hourglass-rotor--small" aria-hidden="true">
                <canvas class="rustrata-hourglass-sand" data-hourglass-sand="small" width="270" height="610"></canvas>
                <img class="rustrata-hourglass-frame" src="portal_assets/rustrata_header_footer_hourglass_frame.png?v=gravity-20261115b" alt="">
              </span>
            </span>
          <small class="brand-subtitle footer-subtitle"><em class="subtitle-initial">D</em>ungeon <em class="subtitle-initial">D</em>rone <em class="subtitle-initial">C</em>rawler</small>
        </span>
      </a>
      <small>© 2027 STUDIO APOGEE</small>
    </footer>
    <script>
      (() => {
        const header = document.getElementById('site-header');
        const toggle = document.getElementById('mobile-menu-toggle');
        const nav = document.getElementById('site-navigation');
        const mobileBreakpoint = window.matchMedia('(max-width: 820px), (pointer: coarse) and (orientation: landscape) and (max-height: 600px) and (max-width: 1000px)');

        // Use the rendered header edge, including its border and desktop zoom,
        // for native anchor navigation. No extra offset or external shadow.
        const root = document.documentElement;
        let edgeFrame = 0;
        function syncHeaderEdge() {
          edgeFrame = 0;
          const edge = header.getBoundingClientRect().bottom;
          root.style.setProperty('--rustrata-header-edge', `${edge}px`);

        }
        function scheduleHeaderEdge() {
          if (!edgeFrame) edgeFrame = requestAnimationFrame(syncHeaderEdge);
        }
        syncHeaderEdge();
        window.addEventListener('resize', scheduleHeaderEdge, {passive: true});
        window.addEventListener('orientationchange', scheduleHeaderEdge, {passive: true});
        document.fonts?.ready.then(scheduleHeaderEdge);
        if ('ResizeObserver' in window) {
          const observer = new ResizeObserver(scheduleHeaderEdge);
          observer.observe(header);
        }



        function setMenuOpen(open) {
          const mobile = mobileBreakpoint.matches && !root.classList.contains('rustrata-tablet-pc');
          const isOpen = Boolean(open && mobile);
          header.classList.toggle('menu-open', isOpen);
          toggle.setAttribute('aria-expanded', String(isOpen));
          toggle.setAttribute('aria-label', toggle.dataset[isOpen ? 'labelClose' : 'labelOpen']);
          // Keep hidden mobile links out of the keyboard/screen-reader focus order.
          if (mobile) {
            nav.setAttribute('aria-hidden', String(!isOpen));
            nav.inert = !isOpen;
          } else {
            nav.removeAttribute('aria-hidden');
            nav.inert = false;
          }
        }

        toggle.addEventListener('click', () => {
          setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
        });

        // Closing on section selection keeps the chosen destination visible.
        nav.addEventListener('click', (event) => {
          const link = event.target.closest('a');
          if (!link) return;
          setMenuOpen(false);
          if (link.getAttribute('href') === '#goods' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            const goods = document.getElementById('goods');
            if (!goods) return;
            try { if (location.hash !== '#goods') history.pushState(null, '', '#goods'); } catch (_) {}
            // Use one physical offset: the actual fixed-header bottom (includes CSS zoom).
            const target = window.scrollY + goods.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
            window.scrollTo({top:Math.max(0,target), behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
          }
        });
        document.addEventListener('click', (event) => {
          if (!header.contains(event.target)) setMenuOpen(false);
        });
        document.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && header.classList.contains('menu-open')) {
            setMenuOpen(false);
            toggle.focus();
          }
        });
        if (mobileBreakpoint.addEventListener) {
          mobileBreakpoint.addEventListener('change', () => setMenuOpen(false));
        } else {
          mobileBreakpoint.addListener(() => setMenuOpen(false));
        }
        setMenuOpen(false); // Initialize hidden-link focus state.

        // A webpage cannot programmatically remove browser UI. Fullscreen is
        // offered only after a tap and only when the browser supports its API.
        // When turning back to portrait, release fullscreen to restore chrome.
        const fsButton = document.getElementById('mobile-fullscreen-toggle');
        const fsMessage = document.getElementById('fullscreen-message');
        const landscapePhone = window.matchMedia('(orientation: landscape) and (max-height: 650px) and (max-width: 1000px) and (pointer: coarse)');
        const canFullscreen = typeof document.documentElement.requestFullscreen === 'function' &&
                              typeof document.exitFullscreen === 'function';
        function updateFullscreenUI() {
          const active = Boolean(document.fullscreenElement);
          const visible = canFullscreen && landscapePhone.matches;
          fsButton.hidden = !visible;
          fsButton.setAttribute('aria-pressed', String(active));
          fsButton.setAttribute('aria-label', active ? fsButton.dataset.fullscreenOff : fsButton.dataset.fullscreenOn);
          fsButton.querySelector('.fullscreen-label').textContent = active ? fsButton.dataset.fullscreenOff : fsButton.dataset.fullscreenOn;
          if (!landscapePhone.matches && active) {
            document.exitFullscreen().catch(() => {});
          }
          if (!landscapePhone.matches) {
            fsMessage.hidden = true;
            fsMessage.textContent = '';
          }
        }
        fsButton.addEventListener('click', async () => {
          fsMessage.hidden = true;
          fsMessage.textContent = '';
          try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen({navigationUI: 'hide'});
          } catch (error) {
            // iOS Safari or browser policy may reject Fullscreen API requests.
            fsMessage.textContent = fsButton.dataset.fullscreenError;
            fsMessage.hidden = false;
          }
          updateFullscreenUI();
        });
        document.addEventListener('fullscreenchange', updateFullscreenUI);
        window.addEventListener('resize', updateFullscreenUI, {passive: true});
        window.addEventListener('orientationchange', updateFullscreenUI, {passive: true});
        if (landscapePhone.addEventListener) landscapePhone.addEventListener('change', updateFullscreenUI);
        else landscapePhone.addListener(updateFullscreenUI);
        updateFullscreenUI();
      })();
    </script>
    <script>
      (() => {
        // Keep Bandcamp's original large-player viewport (350 x 470) intact.
        // Resize only the entire rendered player, not its internal layout.
        const frame = document.querySelector('#sound .sound-bandcamp-frame');
        if (!frame) return;
        const desktop = window.matchMedia('(pointer: fine), (min-width: 1001px) and (pointer: coarse)');
        function syncBandcampSize() {
          if (!desktop.matches) {
            frame.style.removeProperty('--rustrata-bandcamp-scale');
            return;
          }
          const width = frame.offsetWidth; // unscaled layout pixels; CSS zoom is applied once by the parent
          if (!width) return;
          frame.style.setProperty('--rustrata-bandcamp-scale',
            String(Math.min(1.5, width / 350)) /* Bandcampの拡大上限1.5倍、プレイヤー基準幅350px。 */);
        }
        if ('ResizeObserver' in window) {
          const resizeObserver = new ResizeObserver(syncBandcampSize);
          resizeObserver.observe(frame);
        }
        window.addEventListener('resize', syncBandcampSize, {passive: true});
        if (desktop.addEventListener) desktop.addEventListener('change', syncBandcampSize);
        else desktop.addListener(syncBandcampSize);
        syncBandcampSize();
      })();
    </script>

    <script>
      (() => {
        // Desktop ABOUT: center the three-card group between the second
        // about paragraph's bottom and the section's physical bottom edge.
        // The CSS grid provides the no-JavaScript fallback.
        const section = document.getElementById('about');
        const paragraph = section?.querySelector('.about-body > p:nth-child(2)');
        const cards = section?.querySelector(':scope > .about-grid');
        if (!section || !paragraph || !cards) return;

        const desktop = window.matchMedia('(pointer: fine), (min-width: 1001px) and (pointer: coarse)');
        let scheduled = false;
        function adjustCards() {
          scheduled = false;
          cards.style.setProperty('--rustrata-about-card-offset', '0px');
          if (!desktop.matches) return;

          const bounds = section.getBoundingClientRect();
          const text = paragraph.getBoundingClientRect();
          const group = cards.getBoundingClientRect();
          const style = getComputedStyle(section);
          const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
          const bottomInset = (parseFloat(style.paddingBottom) || 0) * zoom;
          const scale = Math.min(1, bounds.width / 1200);
          const desired = (text.bottom + bounds.bottom - group.top - group.bottom) / 2;
          // Avoid overlapping the last line or spilling below the section
          // on particularly short windows / user-scaled text.
          const earliest = text.bottom + 10 * scale - group.top;
          const latest = bounds.bottom - bottomInset - group.bottom;
          const offset = earliest <= latest
            ? Math.max(earliest, Math.min(desired, latest))
            : (document.documentElement.classList.contains('rustrata-tablet-pc') ? 0 : Math.min(desired, latest));
          cards.style.setProperty('--rustrata-about-card-offset', `${(offset / zoom).toFixed(2)}px`);
        }
        function scheduleAdjust() {
          if (scheduled) return;
          scheduled = true;
          requestAnimationFrame(adjustCards);
        }
        scheduleAdjust();
        window.addEventListener('resize', scheduleAdjust, {passive: true});
        if (desktop.addEventListener) desktop.addEventListener('change', scheduleAdjust);
        else desktop.addListener(scheduleAdjust);
        if (document.fonts?.ready) document.fonts.ready.then(scheduleAdjust);
        if ('ResizeObserver' in window) {
          const observer = new ResizeObserver(scheduleAdjust);
          observer.observe(section);
          observer.observe(paragraph);
          observer.observe(cards);
        }
      })();
    </script>
    <script>
      (() => {
        // PC版CONTROLS：見出し上の装飾線からの余白と、見出し下からカードまでの余白を揃える。
        // --rustrata-controls-center-offset は上下移動量（CSS px）。画像・文字・枠線の大きさは維持。
        const section = document.getElementById('controls');
        const heading = section?.querySelector('.controls-section-top h2');
        const rule = section?.querySelector('.controls-overline-row');
        const intro = section?.querySelector('.controls-section-top');
        const cards = section?.querySelector('.controls-cards');
        if (!section || !heading || !rule || !intro || !cards) return;
        const desktop = matchMedia('(pointer: fine)');
        const root = document.documentElement;
        let pending = false;
        function centerControls() {
          pending = false;
          cards.style.removeProperty('--rustrata-controls-center-offset');
          if ((!desktop.matches && !root.classList.contains('rustrata-tablet-pc')) || root.classList.contains('rustrata-phone')) return;
          const bounds = section.getBoundingClientRect();
          const title = heading.getBoundingClientRect();
          const group = cards.getBoundingClientRect();
          if (!group.height) return;
          const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
          // 見出し上の実測余白を下にも適用。極端に短い画面では重なり防止を優先する。
          const upperGap = Math.max(0, title.top - rule.getBoundingClientRect().bottom);
          const desired = title.bottom + upperGap - group.top;
          const earliest = intro.getBoundingClientRect().bottom + 8 * zoom - group.top;
          const latest = bounds.bottom - 8 * zoom - group.bottom;
          const offset = earliest <= latest ? Math.max(earliest, Math.min(desired, latest)) : 0;
          cards.style.setProperty('--rustrata-controls-center-offset', `${(offset / zoom).toFixed(3)}px`);
        }
        function schedule() { if (!pending) { pending = true; requestAnimationFrame(centerControls); } }
        window.addEventListener('resize', schedule, {passive:true});
        window.addEventListener('pageshow', schedule);
        desktop.addEventListener?.('change', schedule);
        if (document.fonts?.ready) document.fonts.ready.then(schedule);
        if ('ResizeObserver' in window) {
          const observer = new ResizeObserver(schedule);
          for (const element of [section, rule, heading, intro, cards]) observer.observe(element);
        }
        schedule();
      })();
    </script>
    <script>
      (() => {
        const goods = document.getElementById('goods');
        const header = document.getElementById('site-header');
        if (!goods || !header || document.documentElement.classList.contains('rustrata-phone')) return;
        let pending = false;
        function fitGoods() {
          pending = false;
          const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
          const viewport = window.visualViewport?.height || window.innerHeight;
          const available = Math.max(0, (viewport - header.getBoundingClientRect().height) / zoom);
          goods.style.setProperty('--goods-available', `${available}px`);
        }
        function schedule() { if (!pending) { pending = true; requestAnimationFrame(fitGoods); } }
        fitGoods();
        window.addEventListener('resize', schedule, {passive:true});
        window.addEventListener('orientationchange', schedule, {passive:true});
        window.visualViewport?.addEventListener('resize', schedule, {passive:true});
        if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(header);
        document.fonts?.ready.then(schedule);
      })();
    </script>
    <script>
      // 旧URL互換: 過去のブックマークを新しいセクション名へ変換する。
      (() => {
        const legacy = { '#story': '#about', '#gallery': '#views', '#guide': '#controls', '#login': '#entrance' };
        function redirectLegacyAnchor() {
          const next = legacy[location.hash];
          if (!next) return;
          history.replaceState(history.state, '', next);
          const target = document.querySelector(next);
          if (target) target.scrollIntoView({block: 'start', behavior: 'instant'});
        }
        window.addEventListener('hashchange', redirectLegacyAnchor);
        window.addEventListener('load', redirectLegacyAnchor, {once: true});
      })();
    </script>
    <script defer src="portal_hourglass.js?v=branding-20261207-v14"></script>
    <script defer src="hero_cinema.js?v=tablet-20261209-v30"></script>
  </body>
</html>
