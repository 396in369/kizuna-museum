# KIZUNA MUSEUM Ω MVP 実装ブリーフ（Codex委任）

このディレクトリ内に `index.html` 1ファイルだけを作成せよ。他のファイルは変更・削除しない。assets/ の画像は参照のみ。

## 構成（ponytail最小構成）
- 単一HTML。Three.js は CDN（unpkg or cdnjs、r160系の非module版 three.min.js が使えなければ importmap + module で可）。ビルドなし、他依存なし。
- file:// でも http でも開けること（fetch不使用）。

## 空間
- 1室の美術館：床・天井・4壁（うち入口側は開口 or 壁にタイトル）、スポットライト風照明、壁沿いに展示パネル8点（額縁付き平面）。
- タイトル表示: 入口壁 or HUDに「KIZUNA MUSEUM」と副題「Art, Space & Intelligence for Reconnection」。
- 末尾表記: HUD下部に常時小さく「Produced by KIZUNA」。

## 操作
- PC: WASD/矢印キー移動、マウスドラッグで視点回転（PointerLockは使わない。ドラッグ方式）。
- スマホ: 1本指ドラッグで視点回転、画面上の前進ボタン（長押しで前進）と左右ボタン。タッチで作品タップ判定。
- 壁・展示パネルとの簡易衝突（部屋の範囲内にクランプで可）。
- 作品クリック/タップ（ドラッグと区別: 移動量小さい場合のみ）で詳細ポップアップ（タイトル・種別・説明・リンクがあれば「作品を開く」）。閉じるボタン。
- BGM: 再生/停止ボタン。自動再生しない。音源ファイルなしのため WebAudio で生成するアンビエント（ゆっくりしたコードパッド、音量控えめ）。ボタン表示に「BGM（生成アンビエント／仮）」と明記。

## 展示データ（実作品。捏造しない）
画像作品（assets/ 内の実ファイル。ウォルト制作の生成画像、2026-12-10〜12制作）:
1. assets/art-01.jpg 「IMAGE GENESIS 試作 A」種別: 画像 / 説明: Nano Banana 3 直接生成の試験作（2026-12-10）。
2. assets/art-02.jpg 「IMAGE GENESIS 試作 B」種別: 画像 / 説明: Nano Banana 2.1 直接生成の試験作（2026-12-10）。
3. assets/art-03.jpg 「IMAGE GENESIS 試作 C」種別: 画像 / 説明: 背景生成＋フォント合成の試験作（2026-12-10）。
4. assets/art-04.jpg 「NEST ONE 広告画」種別: 画像 / 説明: Antigravity組み込み画像生成による広告画像（2026-12-12）。

音楽作品（パネルはタイトル文字をcanvasテクスチャで描画。リンクは実在のYouTube）:
5. 「△Matrix High」WalT･ransHumaN / アルバム DNA369 収録 / https://www.youtube.com/watch?v=4CgUaYKu4lQ
6. 「解脱」WalT･ransHumaN / アルバム DNA369 収録 / https://www.youtube.com/watch?v=yRLTUs3zbkI
7. 「Love is Gravity」WalT･ransHumaN / アルバム DNA369 収録 / https://www.youtube.com/watch?v=c3tGq2oFQCo
8. 「Element」WalT･ransHumaN / アルバム DNA369 収録 / https://www.youtube.com/watch?v=MYOZIdbHofE

## 品質
- 初期視点で展示壁と作品が見える構図。暗すぎない。FPS安定（requestAnimationFrame、ピクセル比上限2）。
- リサイズ対応。操作ガイドをHUDに短く表示（日本語）。
- コードは読みやすく、展示データは配列 EXHIBITS に分離（将来の差し替え容易に）。
